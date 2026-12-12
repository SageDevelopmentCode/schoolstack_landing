import type { SupabaseClient } from "@supabase/supabase-js";
import {
  logNotificationFailure,
  logSettledNotificationFailures,
} from "@/lib/admissions/notification-logging";
import {
  ACTIVITY_ACTIONS,
  logActivityEvent,
  type ActorType,
} from "@/lib/activity-log";
import {
  buildEmailNotificationContext,
  messageRecipientAudience,
  sendNewMessageEmail,
} from "@/lib/emails";
import { shouldSendMessageEmail } from "@/lib/messages/message-email-debounce";
import { stampMessageThreadReadFields } from "@/lib/messages/message-thread-read-stamps";
import {
  resolveSenderDisplayName,
  resolveThreadRecipientLabels,
} from "@/lib/messages/message-notification-labels";
import { sendExpoPushToUsers } from "@/lib/messages/expo-push";
import { sendWebPushToUsers } from "@/lib/messages/web-push";
import { loadFamilyNotificationEmails } from "@/lib/notifications/family-notification-emails";
import { notifyPlatformSupportParentMessage } from "@/lib/discord";
import { MUDKITCHEN_SUPPORT_TEAM_NAME } from "@/lib/messages/platform-support";
import { groupSenderLabel, loadGroupThreadLabel } from "@/lib/messages/group-thread-label";
import type { PortalMessage } from "./types";

export type MessageNotificationContext = {
  organizationId: string;
  organizationSlug: string;
  schoolName: string;
  threadId: string;
  senderUserId: string;
  senderName: string;
  message: PortalMessage;
  viewer: "parent" | "teacher" | "admin";
  activityMetadata?: Record<string, unknown>;
};

type Recipient = {
  userId: string;
  email: string | null;
  familyId?: string;
  portal: "parent" | "teacher" | "admin";
  href?: string;
};

function portalPath(
  slug: string,
  portal: Recipient["portal"],
  threadId: string,
): string {
  return `/school/${slug}/${portal}/messages?thread=${threadId}`;
}

/**
 * 1:1 parent threads email every guardian in the family. Group threads email only the
 * parents in the group: their co-parents aren't participants and couldn't open the link.
 */
export function shouldEmailWholeFamily(
  recipient: Pick<Recipient, "portal" | "familyId">,
  isGroup: boolean,
): boolean {
  return recipient.portal === "parent" && Boolean(recipient.familyId) && !isGroup;
}

function viewerToActorType(
  viewer: MessageNotificationContext["viewer"],
): ActorType {
  if (viewer === "parent") return "parent";
  if (viewer === "teacher") return "teacher";
  return "school_admin";
}

export async function resolveThreadRecipients(
  admin: SupabaseClient,
  organizationId: string,
  threadId: string,
  senderUserId: string,
): Promise<Recipient[]> {
  const { data: participants, error } = await admin
    .from("message_thread_participants")
    .select("participant_kind, family_id, guardian_id, staff_member_id")
    .eq("thread_id", threadId)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);

  const recipients = new Map<string, Recipient>();
  const addRecipient = (
    userId: string | null | undefined,
    email: string | null,
    portal: Recipient["portal"],
    familyId?: string,
    href?: string,
  ) => {
    if (!userId || userId === senderUserId) return;
    const existing = recipients.get(userId);
    if (!existing) {
      recipients.set(userId, { userId, email, portal, familyId, href });
      return;
    }
    if (href && !existing.href) {
      existing.href = href;
    }
  };

  // One query per participant kind (not per participant), always scoped to this school.
  const participantRows = participants ?? [];
  const guardianIds = [
    ...new Set(
      participantRows
        .filter((row) => row.participant_kind === "guardian" && row.guardian_id)
        .map((row) => String(row.guardian_id)),
    ),
  ];
  const familyIds = [
    ...new Set(
      participantRows
        .filter((row) => row.participant_kind === "family" && row.family_id)
        .map((row) => String(row.family_id)),
    ),
  ];
  const staffMemberIds = [
    ...new Set(
      participantRows
        .filter((row) => row.participant_kind === "staff_member" && row.staff_member_id)
        .map((row) => String(row.staff_member_id)),
    ),
  ];

  const [guardianResult, familyGuardianResult, staffResult] = await Promise.all([
    guardianIds.length > 0
      ? admin
          .from("guardians")
          .select("id, user_id, email, family_id")
          .eq("organization_id", organizationId)
          .in("id", guardianIds)
      : Promise.resolve({ data: [], error: null }),
    familyIds.length > 0
      ? admin
          .from("guardians")
          .select("user_id, email, family_id")
          .eq("organization_id", organizationId)
          .in("family_id", familyIds)
      : Promise.resolve({ data: [], error: null }),
    staffMemberIds.length > 0
      ? admin
          .from("staff_members")
          .select("id, user_id, email")
          .eq("organization_id", organizationId)
          .in("id", staffMemberIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (guardianResult.error) throw new Error(guardianResult.error.message);
  if (familyGuardianResult.error) throw new Error(familyGuardianResult.error.message);
  if (staffResult.error) throw new Error(staffResult.error.message);

  type ContactRow = {
    id?: unknown;
    user_id: unknown;
    email: unknown;
    family_id?: unknown;
  };
  const guardiansById = new Map(
    ((guardianResult.data ?? []) as ContactRow[]).map((row) => [String(row.id), row]),
  );
  const guardiansByFamily = new Map<string, ContactRow[]>();
  for (const row of (familyGuardianResult.data ?? []) as ContactRow[]) {
    const familyId = String(row.family_id);
    const list = guardiansByFamily.get(familyId) ?? [];
    list.push(row);
    guardiansByFamily.set(familyId, list);
  }
  const staffById = new Map(
    ((staffResult.data ?? []) as ContactRow[]).map((row) => [String(row.id), row]),
  );

  for (const participant of participantRows) {
    if (participant.participant_kind === "guardian" && participant.guardian_id) {
      const guardian = guardiansById.get(String(participant.guardian_id));
      addRecipient(
        guardian?.user_id ? String(guardian.user_id) : null,
        typeof guardian?.email === "string" ? guardian.email : null,
        "parent",
        guardian?.family_id ? String(guardian.family_id) : undefined,
      );
    }

    if (participant.participant_kind === "family" && participant.family_id) {
      for (const guardian of guardiansByFamily.get(String(participant.family_id)) ?? []) {
        addRecipient(
          guardian.user_id ? String(guardian.user_id) : null,
          typeof guardian.email === "string" ? guardian.email : null,
          "parent",
          String(participant.family_id),
        );
      }
    }

    if (participant.participant_kind === "staff_member" && participant.staff_member_id) {
      const staff = staffById.get(String(participant.staff_member_id));
      addRecipient(
        staff?.user_id ? String(staff.user_id) : null,
        typeof staff?.email === "string" ? staff.email : null,
        "teacher",
      );
    }

    if (participant.participant_kind === "school_office") {
      const { data: admins } = await admin
        .from("organization_memberships")
        .select("user_id")
        .eq("organization_id", organizationId)
        .eq("status", "active")
        .in("role", ["owner", "admin"]);

      for (const adminMembership of admins ?? []) {
        const userId = String(adminMembership.user_id);
        const { data: authUser } = await admin.auth.admin.getUserById(userId);
        addRecipient(userId, authUser.user?.email ?? null, "admin");
      }
    }

    if (participant.participant_kind === "platform_support") {
      const { data: profiles, error: profilesError } = await admin
        .from("profiles")
        .select("id")
        .eq("role", "admin");

      if (profilesError) throw new Error(profilesError.message);

      for (const profile of profiles ?? []) {
        const userId = String(profile.id);
        const { data: authUser } = await admin.auth.admin.getUserById(userId);
        addRecipient(
          userId,
          authUser.user?.email ?? null,
          "admin",
          undefined,
          `/admin/support?thread=${threadId}`,
        );
      }
    }
  }

  return [...recipients.values()];
}

type ThreadReadState = {
  lastReadAt: string | null;
  lastEmailNotifiedAt: string | null;
};

async function loadThreadReadStates(
  admin: SupabaseClient,
  threadId: string,
  userIds: string[],
): Promise<Map<string, ThreadReadState>> {
  const states = new Map<string, ThreadReadState>();
  if (userIds.length === 0) return states;

  const { data, error } = await admin
    .from("message_thread_reads")
    .select("user_id, last_read_at, last_email_notified_at")
    .eq("thread_id", threadId)
    .in("user_id", userIds);

  if (error) throw new Error(error.message);

  for (const row of data ?? []) {
    states.set(String(row.user_id), {
      lastReadAt: row.last_read_at ? String(row.last_read_at) : null,
      lastEmailNotifiedAt:
        row.last_email_notified_at != null
          ? String(row.last_email_notified_at)
          : null,
    });
  }

  return states;
}

async function stampMessageEmailNotified(
  admin: SupabaseClient,
  threadId: string,
  userId: string,
  notifiedAt: string,
): Promise<void> {
  await stampMessageThreadReadFields(
    admin,
    [{ threadId, userId }],
    { last_email_notified_at: notifiedAt },
  );
}

export async function dispatchMessageNotifications(
  admin: SupabaseClient,
  context: MessageNotificationContext,
): Promise<void> {
  const [recipients, groupLabel] = await Promise.all([
    resolveThreadRecipients(
      admin,
      context.organizationId,
      context.threadId,
      context.senderUserId,
    ),
    loadGroupThreadLabel(admin, context.organizationId, context.threadId),
  ]);
  const isGroup = groupLabel !== null;
  // "Ana Smith in Field trip" so a group message isn't mistaken for a private one.
  const notificationSenderName = groupSenderLabel(context.senderName, groupLabel);

  const preview =
    context.message.body.trim() ||
    (context.message.attachments.length > 0
      ? `Sent ${context.message.attachments.length} attachment(s)`
      : "New message");

  const notifySupportDiscord =
    (context.viewer === "parent" && context.message.senderKind === "guardian") ||
    (context.viewer === "teacher" && context.message.senderKind === "staff_member");

  if (notifySupportDiscord) {
    const { data: supportParticipant, error: supportParticipantError } =
      await admin
        .from("message_thread_participants")
        .select("id")
        .eq("thread_id", context.threadId)
        .eq("organization_id", context.organizationId)
        .eq("participant_kind", "platform_support")
        .maybeSingle();

    if (!supportParticipantError && supportParticipant) {
      void notifyPlatformSupportParentMessage({
        organizationName: context.schoolName,
        threadId: context.threadId,
        parentName: context.senderName,
        preview,
        senderLabel: context.viewer === "teacher" ? "Staff" : "Parent",
      }).catch((err) => {
        void logNotificationFailure(admin, {
          organizationId: context.organizationId,
          operation: "messages.platform_support_discord",
          error: err,
          entityType: "message_thread",
          entityId: context.threadId,
        });
      });
    }
  }

  if (recipients.length === 0) return;

  const now = new Date();
  const readStates = await loadThreadReadStates(
    admin,
    context.threadId,
    recipients.map((recipient) => recipient.userId),
  );

  const familyEmailCache = new Map<string, string[]>();
  const emailedFamilies = new Set<string>();

  const notificationResults = await Promise.allSettled(
    recipients.map(async (recipient) => {
      const threadUrl =
        recipient.href ??
        portalPath(context.organizationSlug, recipient.portal, context.threadId);

      const readState = readStates.get(recipient.userId);
      const emailDecision = shouldSendMessageEmail({
        now,
        lastReadAt: readState?.lastReadAt ?? null,
        lastEmailNotifiedAt: readState?.lastEmailNotifiedAt ?? null,
      });

      if (emailDecision.send) {
        let emailsToNotify: string[] = [];

        if (shouldEmailWholeFamily(recipient, isGroup) && recipient.familyId) {
          if (!emailedFamilies.has(recipient.familyId)) {
            if (!familyEmailCache.has(recipient.familyId)) {
              familyEmailCache.set(
                recipient.familyId,
                await loadFamilyNotificationEmails(
                  admin,
                  recipient.familyId,
                  { organizationId: context.organizationId },
                ),
              );
            }
            emailsToNotify = familyEmailCache.get(recipient.familyId) ?? [];
            if (emailsToNotify.length > 0) {
              emailedFamilies.add(recipient.familyId);
            }
          }
        } else if (recipient.email) {
          emailsToNotify = [recipient.email];
        }

        let emailed = false;
        for (const email of emailsToNotify) {
          const result = await sendNewMessageEmail({
            email,
            schoolName: context.schoolName,
            senderName: notificationSenderName,
            preview,
            threadUrl,
            recipientAudience: messageRecipientAudience(recipient.portal),
            notificationContext: buildEmailNotificationContext({
              organizationId: context.organizationId,
              organizationSlug: context.organizationSlug,
              surface: "web",
              entityType: "message_thread",
              entityId: context.threadId,
            }),
          });

          if (result.ok) {
            emailed = true;
          }
        }

        if (emailed) {
          const familyRecipientIds = [...recipients.values()]
            .filter((entry) =>
              recipient.familyId && !isGroup
                ? entry.familyId === recipient.familyId
                : entry.userId === recipient.userId,
            )
            .map((entry) => entry.userId);

          await Promise.all(
            familyRecipientIds.map((userId) =>
              stampMessageEmailNotified(
                admin,
                context.threadId,
                userId,
                now.toISOString(),
              ),
            ),
          );
        }
      }

      const pushTitle = `${context.schoolName} — ${notificationSenderName}`;

      await sendWebPushToUsers(admin, {
        organizationId: context.organizationId,
        userIds: [recipient.userId],
        title: pushTitle,
        body: preview,
        url: threadUrl,
      });

      await sendExpoPushToUsers(admin, {
        organizationId: context.organizationId,
        organizationName: context.schoolName,
        userIds: [recipient.userId],
        title: pushTitle,
        body: preview,
        recipientPortal: recipient.portal,
        recipientEmail: recipient.email,
        notificationKind: "message.new",
        data: {
          kind: "message",
          portal: recipient.portal,
          organizationSlug: context.organizationSlug,
          threadId: context.threadId,
        },
      });
    }),
  );

  await logSettledNotificationFailures(
    admin,
    {
      organizationId: context.organizationId,
      operation: "messages.dispatch_notification",
      entityType: "message_thread",
      entityId: context.threadId,
      metadata: {
        senderUserId: context.senderUserId,
        recipientCount: recipients.length,
      },
    },
    notificationResults,
  );

  const schoolOfficeLabel = `${context.schoolName} Office`;
  const [senderName, recipientLabels] = await Promise.all([
    resolveSenderDisplayName(
      admin,
      context.organizationId,
      context.senderUserId,
      context.viewer,
      schoolOfficeLabel,
    ),
    resolveThreadRecipientLabels(
      admin,
      context.organizationId,
      context.threadId,
      context.senderUserId,
      schoolOfficeLabel,
      context.viewer,
    ),
  ]);

  const messageMetadata = {
    threadId: context.threadId,
    senderUserId: context.senderUserId,
    senderName:
      context.message.senderKind === "platform_support"
        ? MUDKITCHEN_SUPPORT_TEAM_NAME
        : senderName,
    senderPortal: context.viewer,
    recipientLabels,
    preview,
    ...(context.activityMetadata ?? {}),
  };

  if (context.viewer !== "admin") {
    await logActivityEvent(admin, {
      organizationId: context.organizationId,
      actorType: viewerToActorType(context.viewer),
      actorUserId: context.senderUserId,
      surface: "api",
      action: ACTIVITY_ACTIONS.MESSAGES_RECEIVED,
      summary: preview,
      metadata: messageMetadata,
    });
  } else {
    await logActivityEvent(admin, {
      organizationId: context.organizationId,
      actorType: viewerToActorType(context.viewer),
      actorUserId: context.senderUserId,
      surface: "api",
      action: ACTIVITY_ACTIONS.MESSAGES_RECEIVED,
      summary: preview,
      metadata: {
        ...messageMetadata,
        recipientPortal: isGroup ? "group" : "parent",
        ...(isGroup ? { groupLabel } : {}),
      },
    });
  }
}
