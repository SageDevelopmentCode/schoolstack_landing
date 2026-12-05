import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { logSettledNotificationFailures } from "@/lib/admissions/notification-logging";
import { truncateBulletinBodyExcerpt } from "@/lib/emails";
import { listOrganizationMemberships } from "@/lib/admin/organization-memberships";
import { sendExpoPushToUsers } from "@/lib/notifications/expo-push";
import { resolveBulletinSubmissionNotificationEmails } from "@/lib/notifications/org-notification-settings";
import {
  resolveBulletinPushRecipients,
  type ExpoPushRecipient,
} from "@/lib/notifications/push-recipients";
import type { BulletinPost } from "@/lib/school-bulletin/types";

function truncatePushBody(text: string, maxLength = 160): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1)}…`;
}

export async function sendBulletinPublishedExpoPush(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    post: Pick<BulletinPost, "id" | "title" | "body" | "audiences" | "programIds">;
  },
  recipients: ExpoPushRecipient[],
): Promise<void> {
  if (recipients.length === 0) return;

  const title = `${input.organizationName} — Bulletin`;
  const body = truncatePushBody(
    input.post.title.trim() || truncateBulletinBodyExcerpt(input.post.body),
  );

  const results = await Promise.allSettled(
    recipients.map((recipient) =>
      sendExpoPushToUsers(admin, {
        organizationId: input.organizationId,
        organizationName: input.organizationName,
        userIds: [recipient.userId],
        title,
        body,
        channelId: "bulletin",
        recipientPortal: recipient.portal,
        recipientEmail: recipient.email,
        notificationKind: "bulletin.published",
        failureOperation: "bulletin.published.expo_push",
        data: {
          kind: "bulletin",
          portal: recipient.portal,
          organizationSlug: input.organizationSlug,
          postId: input.post.id,
        },
      }),
    ),
  );

  await logSettledNotificationFailures(
    admin,
    {
      organizationId: input.organizationId,
      operation: "bulletin.published.expo_push",
      entityType: "school_bulletin_post",
      entityId: input.post.id,
      metadata: { recipientCount: recipients.length },
    },
    results,
  );
}

export async function sendBulletinPublishedExpoPushForPost(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    post: Pick<BulletinPost, "id" | "title" | "body" | "audiences" | "programIds">;
    /** The community author (they get "your post is live" instead). */
    excludeUserIds?: string[];
  },
): Promise<void> {
  const excluded = new Set(input.excludeUserIds ?? []);
  const recipients = (
    await resolveBulletinPushRecipients(
      admin,
      input.organizationId,
      input.post.audiences,
      input.post.programIds,
    )
  ).filter((recipient) => !excluded.has(recipient.userId));
  await sendBulletinPublishedExpoPush(admin, input, recipients);
}

export type BulletinAdminPushRecipient = { userId: string; email: string | null };

/**
 * Active org members whose email is on the bulletin submissions channel (org
 * admins by default, plus any extra addresses), like the committee channel.
 */
export async function resolveBulletinSubmissionAdminPushRecipients(
  admin: SupabaseClient,
  organizationId: string,
): Promise<BulletinAdminPushRecipient[]> {
  const [channelEmails, memberships] = await Promise.all([
    resolveBulletinSubmissionNotificationEmails(admin, organizationId),
    listOrganizationMemberships(admin, organizationId),
  ]);
  const emailSet = new Set(channelEmails.map((email) => email.trim().toLowerCase()));
  if (emailSet.size === 0) return [];

  const byUserId = new Map<string, BulletinAdminPushRecipient>();
  for (const membership of memberships) {
    if (membership.status !== "active") continue;
    const email = membership.email?.trim().toLowerCase() ?? "";
    if (!email || !emailSet.has(email)) continue;
    byUserId.set(membership.userId, { userId: membership.userId, email: membership.email });
  }
  return [...byUserId.values()];
}

export async function sendBulletinSubmissionAdminPush(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    postId: string;
    postTitle: string;
    authorName: string;
    authorRole: string;
  },
  deps: { resolveRecipients?: typeof resolveBulletinSubmissionAdminPushRecipients } = {},
): Promise<number> {
  const recipients = await (deps.resolveRecipients ??
    resolveBulletinSubmissionAdminPushRecipients)(admin, input.organizationId);
  if (recipients.length === 0) return 0;

  const title = `${input.organizationName} — Bulletin post to review`;
  const body = truncatePushBody(
    `${input.authorName} (${input.authorRole}) sent "${input.postTitle.trim()}"`,
  );

  const results = await Promise.allSettled(
    recipients.map((recipient) =>
      sendExpoPushToUsers(admin, {
        organizationId: input.organizationId,
        organizationName: input.organizationName,
        userIds: [recipient.userId],
        title,
        body,
        channelId: "bulletin",
        recipientPortal: "admin",
        recipientEmail: recipient.email,
        notificationKind: "bulletin.submission_admin",
        failureOperation: "bulletin.submission_admin.expo_push",
        data: {
          kind: "bulletin",
          portal: "admin",
          organizationSlug: input.organizationSlug,
          postId: input.postId,
          intent: "review",
        },
      }),
    ),
  );

  await logSettledNotificationFailures(
    admin,
    {
      organizationId: input.organizationId,
      operation: "bulletin.submission_admin.expo_push",
      entityType: "school_bulletin_post",
      entityId: input.postId,
      metadata: { recipientCount: recipients.length },
    },
    results,
  );
  return recipients.length;
}

export async function sendBulletinSubmissionReviewedPush(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    postId: string;
    postTitle: string;
    userIds: string[];
    portal: "parent" | "teacher";
    recipientEmail: string | null;
    outcome: "published" | "scheduled" | "declined";
  },
): Promise<void> {
  if (input.userIds.length === 0) return;
  const title =
    input.outcome === "declined"
      ? `${input.organizationName} — Bulletin post not approved`
      : `${input.organizationName} — Bulletin post approved`;
  const body = truncatePushBody(
    input.outcome === "published"
      ? `"${input.postTitle.trim()}" is live on the bulletin.`
      : input.outcome === "scheduled"
        ? `"${input.postTitle.trim()}" will go on the bulletin soon.`
        : `"${input.postTitle.trim()}" won't be shared on the bulletin.`,
  );

  await sendExpoPushToUsers(admin, {
    organizationId: input.organizationId,
    organizationName: input.organizationName,
    userIds: input.userIds,
    title,
    body,
    channelId: "bulletin",
    recipientPortal: input.portal,
    recipientEmail: input.recipientEmail,
    notificationKind: "bulletin.submission_reviewed",
    failureOperation: "bulletin.submission_reviewed.expo_push",
    data: {
      kind: "bulletin",
      portal: input.portal,
      organizationSlug: input.organizationSlug,
      postId: input.postId,
      intent: "mine",
      outcome: input.outcome,
    },
  });
}
