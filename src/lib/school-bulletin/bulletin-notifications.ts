import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { logSettledNotificationFailures } from "@/lib/admissions/notification-logging";
import {
  buildEmailNotificationContext,
  sendBulletinPublishedEmail,
  truncateBulletinBodyExcerpt,
} from "@/lib/emails";
import { mergeFeatures } from "@/lib/organization-settings/merge";
import { schoolParentRootPath } from "@/lib/organization-settings/parent-routes";
import { parseOperationalError } from "@/lib/operational-errors-client";
import { reportOperationalError } from "@/lib/operational-errors";
import { getRuntimeSiteUrl } from "@/lib/site";
import {
  formatBulletinAudiencesLabel,
  isBulletinPostActive,
} from "./bulletin-audience";
import { resolveBulletinEmailRecipients } from "./bulletin-notification-audience";
import { sendBulletinPublishedExpoPushForPost } from "./bulletin-expo-push";
import {
  mapBulletinAttachmentRow,
  mapBulletinPostRow,
  type BulletinAttachmentRow,
  BULLETIN_POST_SELECT,
  type BulletinPostRow,
} from "./mappers";
import type { BulletinPost } from "./types";

const POST_SELECT = BULLETIN_POST_SELECT;

async function listProgramNameById(
  admin: SupabaseClient,
  organizationId: string,
): Promise<Map<string, string>> {
  const { data, error } = await admin
    .from("programs")
    .select("id, name")
    .eq("organization_id", organizationId);

  if (error) throw error;

  return new Map(
    (data ?? []).map((row) => [String(row.id), String(row.name ?? "Program")]),
  );
}

async function loadBulletinPostForNotifications(
  admin: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<BulletinPost | null> {
  const { data, error } = await admin
    .from("school_bulletin_posts")
    .select(POST_SELECT)
    .eq("organization_id", organizationId)
    .eq("id", postId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { data: attachments, error: attachmentError } = await admin
    .from("school_bulletin_attachments")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  if (attachmentError) throw attachmentError;

  const programNameById = await listProgramNameById(admin, organizationId);
  const programIds = (data as BulletinPostRow).program_ids ?? [];
  const programNames = programIds
    .map((id) => programNameById.get(String(id)))
    .filter((name): name is string => Boolean(name));

  return mapBulletinPostRow(
    data as BulletinPostRow,
    (attachments ?? []).map((row) =>
      mapBulletinAttachmentRow(row as BulletinAttachmentRow),
    ),
    programNames,
  );
}

type OrganizationBulletinContext = {
  schoolName: string;
  schoolSlug: string;
  bulletinEnabled: boolean;
};

async function loadOrganizationBulletinContext(
  admin: SupabaseClient,
  organizationId: string,
): Promise<OrganizationBulletinContext | null> {
  const { data: org, error } = await admin
    .from("organizations")
    .select(
      `
      name,
      slug,
      organization_settings (
        features
      )
    `,
    )
    .eq("id", organizationId)
    .maybeSingle();

  if (error) throw error;
  if (!org?.slug) return null;

  const settings = org.organization_settings as
    | { features?: Record<string, unknown> }
    | { features?: Record<string, unknown> }[]
    | null;
  const settingsRow = Array.isArray(settings) ? settings[0] : settings;

  const features = mergeFeatures(
    settingsRow?.features as Record<string, unknown> | null | undefined,
  );

  return {
    schoolName: String(org.name ?? "Your school"),
    schoolSlug: String(org.slug),
    bulletinEnabled: Boolean(features.admin?.bulletin),
  };
}

async function loadPublisherName(
  admin: SupabaseClient,
  staffMemberId?: string | null,
): Promise<string | null> {
  if (!staffMemberId) return null;

  const { data, error } = await admin
    .from("staff_members")
    .select("first_name, last_name")
    .eq("id", staffMemberId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const name = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
  return name || null;
}

async function tryClaimBulletinPublishedEmailSend(
  admin: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("school_bulletin_posts")
    .update({ published_email_sent_at: new Date().toISOString() })
    .eq("organization_id", organizationId)
    .eq("id", postId)
    .is("published_email_sent_at", null)
    .select("id");

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function clearBulletinPublishedEmailSent(
  admin: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<void> {
  const { error } = await admin
    .from("school_bulletin_posts")
    .update({ published_email_sent_at: null })
    .eq("organization_id", organizationId)
    .eq("id", postId);

  if (error) throw error;
}

export type BulletinAuthorExclusions = {
  userIds: string[];
  emails: string[];
};

/**
 * The author of a community post hears "your post is live" instead of the
 * generic "new bulletin" email/push, so leave them out of the fan-out.
 */
async function loadBulletinAuthorExclusions(
  admin: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<BulletinAuthorExclusions> {
  const { data, error } = await admin
    .from("school_bulletin_posts")
    .select("author_kind, author_user_id, author_guardian_id, author_staff_member_id")
    .eq("organization_id", organizationId)
    .eq("id", postId)
    .maybeSingle();
  if (error) throw error;
  const row = data as {
    author_kind?: string | null;
    author_user_id?: string | null;
    author_guardian_id?: string | null;
    author_staff_member_id?: string | null;
  } | null;
  if (!row || (row.author_kind !== "family" && row.author_kind !== "staff")) {
    return { userIds: [], emails: [] };
  }

  const emails = new Set<string>();
  const addEmail = (value: unknown) => {
    if (typeof value === "string" && value.trim()) emails.add(value.trim().toLowerCase());
  };

  if (row.author_guardian_id) {
    const { data: guardian } = await admin
      .from("guardians")
      .select("email")
      .eq("id", row.author_guardian_id)
      .maybeSingle();
    addEmail(guardian?.email);
  }
  if (row.author_staff_member_id) {
    const { data: staff } = await admin
      .from("staff_members")
      .select("email")
      .eq("id", row.author_staff_member_id)
      .maybeSingle();
    addEmail(staff?.email);
  }
  if (row.author_user_id) {
    const { data: authUser } = await admin.auth.admin
      .getUserById(row.author_user_id)
      .catch(() => ({ data: null }));
    addEmail(authUser?.user?.email);
  }

  return {
    userIds: row.author_user_id ? [row.author_user_id] : [],
    emails: [...emails],
  };
}

export type SendBulletinPublishedEmailNotificationsInput = {
  organizationId: string;
  post: BulletinPost;
  publisherStaffId?: string | null;
  emailSurface?: "web" | "cron";
};

export type BulletinNotificationDeps = {
  loadOrganizationContext?: typeof loadOrganizationBulletinContext;
  loadPublisherName?: typeof loadPublisherName;
  resolveRecipients?: typeof resolveBulletinEmailRecipients;
  sendEmail?: typeof sendBulletinPublishedEmail;
  tryClaimSent?: typeof tryClaimBulletinPublishedEmailSend;
  clearSent?: typeof clearBulletinPublishedEmailSent;
  logSettledNotificationFailures?: typeof logSettledNotificationFailures;
  loadAuthorExclusions?: typeof loadBulletinAuthorExclusions;
};

export async function sendBulletinPublishedEmailNotifications(
  admin: SupabaseClient,
  input: SendBulletinPublishedEmailNotificationsInput,
  deps: BulletinNotificationDeps = {},
): Promise<{ emailsAttempted: number; emailsSucceeded: number }> {
  const loadOrganizationContext =
    deps.loadOrganizationContext ?? loadOrganizationBulletinContext;
  const resolvePublisherName = deps.loadPublisherName ?? loadPublisherName;
  const resolveRecipients = deps.resolveRecipients ?? resolveBulletinEmailRecipients;
  const sendEmail = deps.sendEmail ?? sendBulletinPublishedEmail;
  const tryClaimSent =
    deps.tryClaimSent ?? tryClaimBulletinPublishedEmailSend;
  const clearSent = deps.clearSent ?? clearBulletinPublishedEmailSent;
  const logFailures =
    deps.logSettledNotificationFailures ?? logSettledNotificationFailures;

  const org = await loadOrganizationContext(admin, input.organizationId);
  if (!org?.bulletinEnabled) {
    return { emailsAttempted: 0, emailsSucceeded: 0 };
  }

  const programNameById = await listProgramNameById(admin, input.organizationId);
  const audienceLabel = formatBulletinAudiencesLabel(
    input.post.audiences,
    programNameById,
    input.post.programIds,
  );
  const excerpt = truncateBulletinBodyExcerpt(input.post.body);
  // Community posts are "from" their author, not the admin who approved them.
  const publisherName =
    input.post.author?.name ?? (await resolvePublisherName(admin, input.publisherStaffId));

  const exclusions: BulletinAuthorExclusions = input.post.author
    ? await (deps.loadAuthorExclusions ?? loadBulletinAuthorExclusions)(
        admin,
        input.organizationId,
        input.post.id,
      ).catch(() => ({ userIds: [], emails: [] }))
    : { userIds: [], emails: [] };
  const excludedEmails = new Set(exclusions.emails);

  const recipients = (
    await resolveRecipients(
      admin,
      input.organizationId,
      input.post.audiences,
      input.post.programIds,
    )
  ).filter((recipient) => !excludedEmails.has(recipient.email.trim().toLowerCase()));

  const claimed = await tryClaimSent(
    admin,
    input.organizationId,
    input.post.id,
  );
  if (!claimed) {
    return { emailsAttempted: 0, emailsSucceeded: 0 };
  }

  void sendBulletinPublishedExpoPushForPost(admin, {
    organizationId: input.organizationId,
    organizationName: org.schoolName,
    organizationSlug: org.schoolSlug,
    post: input.post,
    excludeUserIds: exclusions.userIds,
  }).catch((err) => {
    const parsed = parseOperationalError(err);
    void reportOperationalError({
      supabase: admin,
      surface: "system",
      organizationId: input.organizationId,
      organizationName: org.schoolName,
      organizationSlug: org.schoolSlug,
      operation: "bulletin.published.expo_push",
      error:
        parsed.message ||
        "Failed to send bulletin published push notifications.",
      code: parsed.code,
      entityType: "school_bulletin_post",
      entityId: input.post.id,
      actor: { type: "system" },
      cause: err,
    });
  });

  if (recipients.length === 0) {
    return { emailsAttempted: 0, emailsSucceeded: 0 };
  }

  const parentPortalUrl = `${getRuntimeSiteUrl()}${schoolParentRootPath(org.schoolSlug)}`;
  const teacherPortalUrl = `${getRuntimeSiteUrl()}/school/${org.schoolSlug}/teacher`;
  const emailNotificationContext = buildEmailNotificationContext({
    organizationId: input.organizationId,
    organizationSlug: org.schoolSlug,
    surface: input.emailSurface ?? "web",
    entityType: "school_bulletin_post",
    entityId: input.post.id,
  });

  const emailSendPromises = recipients.map((recipient) =>
    sendEmail({
      to: recipient.email,
      schoolName: org.schoolName,
      postTitle: input.post.title,
      audienceLabel,
      excerpt,
      attachmentCount: input.post.attachments.length,
      portalUrl:
        recipient.portal === "teacher" ? teacherPortalUrl : parentPortalUrl,
      publisherName,
      recipientAudience:
        recipient.portal === "teacher" ? "teacher" : "parent",
      notificationContext: emailNotificationContext,
    }),
  );

  const emailResults = await Promise.allSettled(emailSendPromises);
  await logFailures(
    admin,
    {
      organizationId: input.organizationId,
      operation: "bulletin_post_published_email",
      entityType: "school_bulletin_post",
      entityId: input.post.id,
    },
    emailResults,
  );

  const emailsSucceeded = emailResults.filter(
    (result) => result.status === "fulfilled" && result.value.ok,
  ).length;

  if (emailsSucceeded !== recipients.length) {
    await clearSent(admin, input.organizationId, input.post.id);
  }

  return {
    emailsAttempted: recipients.length,
    emailsSucceeded,
  };
}

export async function maybeSendBulletinEmailsOnPublish(
  admin: SupabaseClient,
  input: SendBulletinPublishedEmailNotificationsInput,
  deps?: BulletinNotificationDeps,
): Promise<void> {
  if (!isBulletinPostActive(input.post)) {
    return;
  }

  await sendBulletinPublishedEmailNotifications(admin, input, deps);
}

export function fireBulletinPublishedEmailNotifications(
  admin: SupabaseClient,
  promise: Promise<void>,
  input: { organizationId: string; postId: string },
): void {
  void promise.catch((err) => {
    void reportOperationalError({
      supabase: admin,
      surface: "system",
      organizationId: input.organizationId,
      operation: "bulletin_post_published_email",
      error:
        err instanceof Error
          ? err.message
          : "Failed to send bulletin published email notifications.",
      entityType: "school_bulletin_post",
      entityId: input.postId,
      actor: { type: "system" },
      cause: err,
    });
  });
}

export type PendingBulletinEmailCronResult = {
  postsProcessed: number;
  emailsAttempted: number;
  emailsSucceeded: number;
  failures: number;
};

export async function sendPendingScheduledBulletinEmailsForOrganization(
  admin: SupabaseClient,
  organizationId: string,
  deps?: BulletinNotificationDeps,
): Promise<PendingBulletinEmailCronResult> {
  const org = await (deps?.loadOrganizationContext ?? loadOrganizationBulletinContext)(
    admin,
    organizationId,
  );
  if (!org?.bulletinEnabled) {
    return {
      postsProcessed: 0,
      emailsAttempted: 0,
      emailsSucceeded: 0,
      failures: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const { data: rows, error } = await admin
    .from("school_bulletin_posts")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("status", "published")
    .is("published_email_sent_at", null)
    .lte("published_at", nowIso);

  if (error) throw error;

  let postsProcessed = 0;
  let emailsAttempted = 0;
  let emailsSucceeded = 0;
  let failures = 0;

  for (const row of rows ?? []) {
    const postId = String(row.id);
    const post = await loadBulletinPostForNotifications(admin, organizationId, postId);
    if (!post || !isBulletinPostActive(post)) continue;

    postsProcessed += 1;
    try {
      const result = await sendBulletinPublishedEmailNotifications(
        admin,
        {
          organizationId,
          post,
          publisherStaffId: post.createdBy,
          emailSurface: "cron",
        },
        deps,
      );
      emailsAttempted += result.emailsAttempted;
      emailsSucceeded += result.emailsSucceeded;
      if (result.emailsAttempted > 0 && result.emailsSucceeded === 0) {
        failures += 1;
      }
    } catch {
      failures += 1;
    }
  }

  return {
    postsProcessed,
    emailsAttempted,
    emailsSucceeded,
    failures,
  };
}
