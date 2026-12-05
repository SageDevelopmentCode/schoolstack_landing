import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVITY_ACTIONS, logActivityEvent } from "@/lib/activity-log";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { notifyBulletinPostSubmitted } from "@/lib/discord";
import {
  buildEmailNotificationContext,
  sendBulletinSubmissionAdminEmail,
  sendBulletinSubmissionReviewedEmail,
  truncateBulletinBodyExcerpt,
} from "@/lib/emails";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { schoolParentRootPath } from "@/lib/organization-settings/parent-routes";
import { resolveBulletinSubmissionNotificationEmails } from "@/lib/notifications/org-notification-settings";
import { getRuntimeSiteUrl } from "@/lib/site";
import {
  sendBulletinSubmissionAdminPush,
  sendBulletinSubmissionReviewedPush,
} from "./bulletin-expo-push";
import type { BulletinSubmitterKind } from "./types";

/*
 * Who hears about a community bulletin post, and when:
 * - Sent:      school admins (email + push on the bulletin_submissions channel,
 *              admin activity item) and MudKitchen (Discord).
 * - Reviewed:  the author (email + push + their own activity feed).
 * Each channel runs on its own; a failure is reported through
 * logNotificationFailure (→ operational errors → Discord) and never stops the
 * others. Callers run these after the response (runAfterResponse).
 */

export const BULLETIN_REVIEW_PATH_QUERY = "view=pending";

export function bulletinAdminReviewPath(slug: string, postId: string): string {
  return `${schoolAdminPath(slug, "bulletin")}?${BULLETIN_REVIEW_PATH_QUERY}&post=${encodeURIComponent(postId)}`;
}

export function bulletinAuthorPortalPath(slug: string, kind: BulletinSubmitterKind): string {
  // The home pages, not the portal roots: the roots redirect and drop the query.
  const home = kind === "family" ? `${schoolParentRootPath(slug)}/portal` : `/school/${slug}/teacher/dashboard`;
  return `${home}?bulletin=mine`;
}

type CommunityPostRow = {
  id: string;
  title: string;
  body: string;
  status: string;
  published_at: string | null;
  author_kind: string | null;
  author_user_id: string | null;
  author_guardian_id: string | null;
  author_family_id: string | null;
  author_staff_member_id: string | null;
  author_display_name: string | null;
  author_role_label: string | null;
  decline_reason: string | null;
};

type OrgRow = { name: string; slug: string };

async function loadContext(
  admin: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<{ org: OrgRow; post: CommunityPostRow; attachmentCount: number } | null> {
  const [orgResult, postResult, attachmentResult] = await Promise.all([
    admin.from("organizations").select("name, slug").eq("id", organizationId).maybeSingle(),
    admin
      .from("school_bulletin_posts")
      .select(
        "id, title, body, status, published_at, author_kind, author_user_id, author_guardian_id, author_family_id, author_staff_member_id, author_display_name, author_role_label, decline_reason",
      )
      .eq("organization_id", organizationId)
      .eq("id", postId)
      .maybeSingle(),
    admin
      .from("school_bulletin_attachments")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId),
  ]);
  if (orgResult.error) throw orgResult.error;
  if (postResult.error) throw postResult.error;
  if (!orgResult.data?.slug || !postResult.data) return null;
  return {
    org: { name: String(orgResult.data.name ?? "Your school"), slug: String(orgResult.data.slug) },
    post: postResult.data as CommunityPostRow,
    attachmentCount: attachmentResult.count ?? 0,
  };
}

function authorKindOf(row: CommunityPostRow): BulletinSubmitterKind | null {
  return row.author_kind === "family" || row.author_kind === "staff" ? row.author_kind : null;
}

async function reportChannelFailure(
  admin: SupabaseClient,
  input: { organizationId: string; postId: string; operation: string; err: unknown },
): Promise<void> {
  await logNotificationFailure(admin, {
    organizationId: input.organizationId,
    operation: input.operation,
    error: input.err instanceof Error ? input.err : String(input.err),
    entityType: "school_bulletin_post",
    entityId: input.postId,
  }).catch(() => undefined);
}

export type BulletinSubmissionNotifyDeps = {
  resolveAdminEmails?: typeof resolveBulletinSubmissionNotificationEmails;
  sendAdminEmail?: typeof sendBulletinSubmissionAdminEmail;
  sendAdminPush?: typeof sendBulletinSubmissionAdminPush;
  notifyDiscord?: typeof notifyBulletinPostSubmitted;
  logActivity?: typeof logActivityEvent;
  reportFailure?: typeof reportChannelFailure;
};

export type BulletinSubmissionNotifyResult = {
  emailsSent: number;
  pushRecipients: number;
  activityLogged: boolean;
  discordSent: boolean;
};

export async function notifyAdminsOfBulletinSubmission(
  admin: SupabaseClient,
  input: { organizationId: string; postId: string },
  deps: BulletinSubmissionNotifyDeps = {},
): Promise<BulletinSubmissionNotifyResult> {
  const result: BulletinSubmissionNotifyResult = {
    emailsSent: 0,
    pushRecipients: 0,
    activityLogged: false,
    discordSent: false,
  };
  const report = deps.reportFailure ?? reportChannelFailure;
  const context = await loadContext(admin, input.organizationId, input.postId);
  if (!context) return result;
  const { org, post, attachmentCount } = context;
  const kind = authorKindOf(post);
  if (!kind || post.status !== "pending") return result;

  const authorName = post.author_display_name?.trim() || (kind === "family" ? "A parent" : "A staff member");
  const authorRole = post.author_role_label?.trim() || (kind === "family" ? "Parent" : "Staff");
  const reviewUrl = `${getRuntimeSiteUrl()}${bulletinAdminReviewPath(org.slug, post.id)}`;

  // 1. Email to the bulletin submissions channel (org admins by default).
  try {
    const recipients = await (deps.resolveAdminEmails ?? resolveBulletinSubmissionNotificationEmails)(
      admin,
      input.organizationId,
    );
    if (recipients.length > 0) {
      const notificationContext = buildEmailNotificationContext({
        organizationId: input.organizationId,
        organizationSlug: org.slug,
        surface: "web",
        entityType: "school_bulletin_post",
        entityId: post.id,
      });
      const sends = await Promise.all(
        recipients.map((email) =>
          (deps.sendAdminEmail ?? sendBulletinSubmissionAdminEmail)({
            email,
            schoolName: org.name,
            authorName,
            authorRole,
            postTitle: post.title,
            excerpt: truncateBulletinBodyExcerpt(post.body),
            attachmentCount,
            reviewUrl,
            notificationContext,
          }),
        ),
      );
      result.emailsSent = sends.filter((send) => send.ok).length;
      if (result.emailsSent === 0) {
        await report(admin, {
          organizationId: input.organizationId,
          postId: post.id,
          operation: "bulletin_submission_admin_email",
          err: new Error(`Bulletin submission email did not send to ${recipients.length} admin(s).`),
        });
      }
    }
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin_submission_admin_email",
      err,
    });
  }

  // 2. Push to admins on the same channel; opens the review sheet in the app.
  try {
    result.pushRecipients = await (deps.sendAdminPush ?? sendBulletinSubmissionAdminPush)(admin, {
      organizationId: input.organizationId,
      organizationName: org.name,
      organizationSlug: org.slug,
      postId: post.id,
      postTitle: post.title,
      authorName,
      authorRole,
    });
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin.submission_admin.expo_push",
      err,
    });
  }

  // 3. Admin activity feed item ("Bulletin post to review" → Review post).
  try {
    await (deps.logActivity ?? logActivityEvent)(admin, {
      organizationId: input.organizationId,
      actorType: kind === "family" ? "parent" : "teacher",
      actorUserId: post.author_user_id,
      actorName: authorName,
      surface: kind === "family" ? "parent_portal" : "teacher_portal",
      action: ACTIVITY_ACTIONS.BULLETIN_POST_SUBMITTED,
      entityType: "school_bulletin_post",
      entityId: post.id,
      summary: `${authorName} sent "${post.title}" for the bulletin`,
      metadata: {
        postId: post.id,
        title: post.title,
        authorName,
        authorRole,
        authorKind: kind,
        familyId: post.author_family_id,
        staffMemberId: post.author_staff_member_id,
        attachmentCount,
        emailsSent: result.emailsSent,
        pushRecipients: result.pushRecipients,
      },
    });
    result.activityLogged = true;
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin_submission_activity",
      err,
    });
  }

  // 4. MudKitchen Discord (title + author only, never the message body).
  try {
    await (deps.notifyDiscord ?? notifyBulletinPostSubmitted)({
      schoolName: org.name,
      schoolSlug: org.slug,
      authorName,
      authorRole,
      authorKind: kind,
      postTitle: post.title,
      attachmentCount,
      postId: post.id,
    });
    result.discordSent = true;
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin_submission_discord",
      err,
    });
  }

  if (result.emailsSent > 0 || result.pushRecipients > 0) {
    await admin
      .from("school_bulletin_posts")
      .update({ admin_notified_at: new Date().toISOString() })
      .eq("organization_id", input.organizationId)
      .eq("id", post.id)
      .then(() => undefined, () => undefined);
  }

  return result;
}

async function resolveAuthorEmail(
  admin: SupabaseClient,
  post: CommunityPostRow,
): Promise<string | null> {
  if (post.author_guardian_id) {
    const { data } = await admin
      .from("guardians")
      .select("email")
      .eq("id", post.author_guardian_id)
      .maybeSingle();
    if (typeof data?.email === "string" && data.email.trim()) return data.email.trim();
  }
  if (post.author_staff_member_id) {
    const { data } = await admin
      .from("staff_members")
      .select("email")
      .eq("id", post.author_staff_member_id)
      .maybeSingle();
    if (typeof data?.email === "string" && data.email.trim()) return data.email.trim();
  }
  if (post.author_user_id) {
    const { data } = await admin.auth.admin
      .getUserById(post.author_user_id)
      .catch(() => ({ data: null }));
    const email = data?.user?.email?.trim();
    if (email) return email;
  }
  return null;
}

function formatPublishLabel(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

export type BulletinReviewNotifyDeps = {
  sendEmail?: typeof sendBulletinSubmissionReviewedEmail;
  sendPush?: typeof sendBulletinSubmissionReviewedPush;
  logActivity?: typeof logActivityEvent;
  reportFailure?: typeof reportChannelFailure;
  now?: () => Date;
};

/** Tell the author how review went (email + push + their activity feed). */
export async function notifyAuthorOfBulletinReview(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    postId: string;
    reviewerUserId: string;
    reviewerName?: string | null;
  },
  deps: BulletinReviewNotifyDeps = {},
): Promise<void> {
  const report = deps.reportFailure ?? reportChannelFailure;
  const context = await loadContext(admin, input.organizationId, input.postId);
  if (!context) return;
  const { org, post } = context;
  const kind = authorKindOf(post);
  if (!kind) return;
  if (post.status !== "published" && post.status !== "declined") return;

  const now = deps.now?.() ?? new Date();
  const outcome: "published" | "scheduled" | "declined" =
    post.status === "declined"
      ? "declined"
      : post.published_at && new Date(post.published_at) > now
        ? "scheduled"
        : "published";
  const portal = kind === "family" ? "parent" : "teacher";
  const portalUrl = `${getRuntimeSiteUrl()}${bulletinAuthorPortalPath(org.slug, kind)}`;

  let email: string | null = null;
  try {
    email = await resolveAuthorEmail(admin, post);
    if (email) {
      const sent = await (deps.sendEmail ?? sendBulletinSubmissionReviewedEmail)({
        email,
        schoolName: org.name,
        postTitle: post.title,
        outcome,
        publishLabel: outcome === "scheduled" ? formatPublishLabel(post.published_at) : null,
        declineReason: post.decline_reason,
        portalUrl,
        audience: portal,
        notificationContext: buildEmailNotificationContext({
          organizationId: input.organizationId,
          organizationSlug: org.slug,
          surface: "web",
          entityType: "school_bulletin_post",
          entityId: post.id,
        }),
      });
      if (!sent.ok) {
        await report(admin, {
          organizationId: input.organizationId,
          postId: post.id,
          operation: "bulletin_submission_reviewed_email",
          err: new Error("Bulletin review email did not send."),
        });
      }
    }
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin_submission_reviewed_email",
      err,
    });
  }

  try {
    if (post.author_user_id) {
      await (deps.sendPush ?? sendBulletinSubmissionReviewedPush)(admin, {
        organizationId: input.organizationId,
        organizationName: org.name,
        organizationSlug: org.slug,
        postId: post.id,
        postTitle: post.title,
        userIds: [post.author_user_id],
        portal,
        recipientEmail: email,
        outcome,
      });
    }
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin.submission_reviewed.expo_push",
      err,
    });
  }

  try {
    const approved = outcome !== "declined";
    await (deps.logActivity ?? logActivityEvent)(admin, {
      organizationId: input.organizationId,
      actorType: "school_admin",
      actorUserId: input.reviewerUserId,
      actorName: input.reviewerName ?? null,
      surface: "school_admin",
      action: approved
        ? ACTIVITY_ACTIONS.BULLETIN_POST_APPROVED
        : ACTIVITY_ACTIONS.BULLETIN_POST_DECLINED,
      entityType: "school_bulletin_post",
      entityId: post.id,
      summary: approved
        ? `Approved bulletin post "${post.title}"`
        : `Declined bulletin post "${post.title}"`,
      metadata: {
        postId: post.id,
        title: post.title,
        outcome,
        authorKind: kind,
        authorName: post.author_display_name,
        familyId: post.author_family_id,
        staffMemberId: post.author_staff_member_id,
      },
    });
  } catch (err) {
    await report(admin, {
      organizationId: input.organizationId,
      postId: post.id,
      operation: "bulletin_submission_review_activity",
      err,
    });
  }
}

/** Activity record when an author withdraws or takes down their own post. */
export async function logBulletinSubmissionWithdrawn(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    postId: string;
    title: string;
    outcome: "withdrawn" | "taken_down";
    kind: BulletinSubmitterKind;
    actorUserId: string;
    actorName: string;
    familyId?: string | null;
    staffMemberId?: string | null;
  },
): Promise<void> {
  try {
    await logActivityEvent(admin, {
      organizationId: input.organizationId,
      actorType: input.kind === "family" ? "parent" : "teacher",
      actorUserId: input.actorUserId,
      actorName: input.actorName,
      surface: input.kind === "family" ? "parent_portal" : "teacher_portal",
      action: ACTIVITY_ACTIONS.BULLETIN_POST_WITHDRAWN,
      entityType: "school_bulletin_post",
      entityId: input.postId,
      summary:
        input.outcome === "withdrawn"
          ? `${input.actorName} withdrew "${input.title}" before review`
          : `${input.actorName} took down "${input.title}" from the bulletin`,
      metadata: {
        postId: input.postId,
        title: input.title,
        outcome: input.outcome,
        authorKind: input.kind,
        familyId: input.familyId ?? null,
        staffMemberId: input.staffMemberId ?? null,
      },
    });
  } catch (err) {
    await reportChannelFailure(admin, {
      organizationId: input.organizationId,
      postId: input.postId,
      operation: "bulletin_submission_withdraw_activity",
      err,
    });
  }
}
