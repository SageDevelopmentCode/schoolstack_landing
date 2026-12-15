import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { logSettledNotificationFailures } from "@/lib/admissions/notification-logging";
import type { CommitteeWorkspaceSection } from "@/lib/committees/types";
import type { MobilePushNotificationKind } from "@/lib/notifications/mobile-push-catalog";
import { getParentBadgeCountForPush } from "@/lib/notifications/parent-badge-count";
import { logPushNotificationDelivery } from "@/lib/notifications/push-notification-deliveries";

export type ExpoPushPortal = "parent" | "teacher" | "admin";

export type ExpoPushChannelId =
  | "messages"
  | "committees"
  | "bulletin"
  | "gallery"
  | "attendance"
  | "staff_hours";

export type MessageExpoPushData = {
  kind: "message";
  portal: ExpoPushPortal;
  organizationSlug: string;
  threadId: string;
};

export type CommitteeExpoPushData = {
  kind: "committee";
  portal: ExpoPushPortal;
  organizationSlug: string;
  committeeId: string;
  section?: CommitteeWorkspaceSection;
  /** When set, mobile opens the committees list (e.g. join request for admins). */
  intent?: "join_request";
};

export type BulletinExpoPushData = {
  kind: "bulletin";
  portal: ExpoPushPortal;
  organizationSlug: string;
  postId: string;
  /**
   * `review`: admin opens the post's review sheet (Pending tab).
   * `mine`: the author opens their post (or "Your posts" when it isn't live).
   * Optional so older app builds that don't know it fall back to the post route.
   */
  intent?: "review" | "mine";
  /** With `mine`: whether the post is live, so the app knows where to land. */
  outcome?: "published" | "scheduled" | "declined";
};

export type GalleryExpoPushData = {
  kind: "gallery";
  portal: "parent";
  organizationSlug: string;
  uploadBatchId?: string;
};

export type NewsletterExpoPushData = {
  kind: "newsletter";
  portal: "parent";
  organizationSlug: string;
  editionId: string;
};

export type AttendanceExpoPushData = {
  kind: "attendance";
  portal: "parent";
  organizationSlug: string;
  studentId: string;
  intent: "present" | "pickup";
};

export type ClassroomSignupExpoPushData = {
  kind: "classroom_signup";
  portal: "parent";
  organizationSlug: string;
  signupId: string;
};

export type StaffHoursExpoPushData = {
  kind: "staff_hours";
  portal: "teacher";
  organizationSlug: string;
};

export type ExpoPushData =
  | MessageExpoPushData
  | CommitteeExpoPushData
  | BulletinExpoPushData
  | GalleryExpoPushData
  | NewsletterExpoPushData
  | AttendanceExpoPushData
  | StaffHoursExpoPushData
  | ClassroomSignupExpoPushData;

export type ExpoPushPayload = {
  organizationId: string;
  organizationName: string;
  userIds: string[];
  title: string;
  body: string;
  channelId?: ExpoPushChannelId;
  recipientPortal?: ExpoPushPortal;
  recipientEmail?: string | null;
  data: ExpoPushData;
  notificationKind: MobilePushNotificationKind;
  /** Overrides default operation name for failure logging */
  failureOperation?: string;
  /**
   * App icon badge number. Left out, a push to one parent gets their badge count
   * (unread messages + unopened bulletin posts and newsletters); other pushes send none.
   */
  badge?: number;
};

type ExpoPushMessage = {
  to: string;
  title: string;
  body: string;
  sound: "default";
  channelId: ExpoPushChannelId;
  data: ExpoPushData;
  badge?: number;
};

type ExpoPushTicket = {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
};

type ExpoPushTokenRow = {
  user_id: string;
  push_token: string;
};

function getExpoAccessToken(): string | null {
  const token = process.env.EXPO_ACCESS_TOKEN?.trim() ?? "";
  return token || null;
}

function isStaleExpoTokenError(ticket: ExpoPushTicket): boolean {
  if (ticket.status !== "error") return false;
  const errorCode = ticket.details?.error ?? ticket.message ?? "";
  return (
    errorCode === "DeviceNotRegistered" ||
    errorCode.includes("InvalidCredentials") ||
    errorCode.includes("Unable to retrieve the FCM server key")
  );
}

function resolveChannelId(payload: ExpoPushPayload): ExpoPushChannelId {
  if (payload.channelId) return payload.channelId;
  switch (payload.data.kind) {
    case "committee":
      return "committees";
    case "bulletin":
      return "bulletin";
    case "gallery":
      return "gallery";
    case "newsletter":
    case "classroom_signup":
      return "bulletin";
    case "attendance":
      return "attendance";
    case "staff_hours":
      return "staff_hours";
    case "message":
    default:
      return "messages";
  }
}

function resolveRecipientPortal(payload: ExpoPushPayload): ExpoPushPortal {
  return payload.recipientPortal ?? payload.data.portal;
}

function resolveDeliveryThreadId(data: ExpoPushData): string | null {
  if (data.kind === "message") return data.threadId;
  return null;
}

function buildDeliveryBase(payload: ExpoPushPayload, recipientUserId: string) {
  return {
    organizationId: payload.organizationId,
    organizationName: payload.organizationName,
    organizationSlug: payload.data.organizationSlug,
    recipientUserId,
    recipientPortal: resolveRecipientPortal(payload),
    recipientEmail: payload.recipientEmail ?? null,
    title: payload.title,
    body: payload.body,
    threadId: resolveDeliveryThreadId(payload.data),
    notificationKind: payload.notificationKind,
  };
}

function resolveFailureOperation(payload: ExpoPushPayload): string {
  if (payload.failureOperation) return payload.failureOperation;
  switch (payload.data.kind) {
    case "committee":
      return "committees.expo_push_delivery";
    case "bulletin":
      return "bulletin.expo_push_delivery";
    case "gallery":
      return "gallery.expo_push_delivery";
    case "attendance":
      return "attendance.expo_push_delivery";
    case "staff_hours":
      return "staff_hours.expo_push_delivery";
    case "message":
    default:
      return "messages.expo_push_delivery";
  }
}

export type ExpoPushSendSummary = {
  sentCount: number;
};

export type ExpoPushSendDeps = {
  fetch?: typeof fetch;
  resolveParentBadge?: typeof getParentBadgeCountForPush;
};

/** Badge only for a push to a single parent: the count is per person. */
export function shouldResolveParentBadge(payload: ExpoPushPayload): boolean {
  return (
    payload.badge === undefined &&
    payload.userIds.length === 1 &&
    resolveRecipientPortal(payload) === "parent"
  );
}

async function resolveBadge(
  admin: SupabaseClient,
  payload: ExpoPushPayload,
  deps: ExpoPushSendDeps,
): Promise<number | undefined> {
  if (payload.badge !== undefined) return payload.badge;
  if (!shouldResolveParentBadge(payload)) return undefined;
  const resolveParentBadge = deps.resolveParentBadge ?? getParentBadgeCountForPush;
  const count = await resolveParentBadge(admin, {
    userId: payload.userIds[0]!,
    organizationId: payload.organizationId,
    organizationSlug: payload.data.organizationSlug,
  }).catch(() => null);
  return count ?? undefined;
}

export async function sendExpoPushToUsers(
  admin: SupabaseClient,
  payload: ExpoPushPayload,
  deps: ExpoPushSendDeps = {},
): Promise<ExpoPushSendSummary> {
  if (payload.userIds.length === 0) return { sentCount: 0 };

  const channelId = resolveChannelId(payload);

  const { data: tokens, error } = await admin
    .from("expo_push_tokens")
    .select("user_id, push_token")
    .in("user_id", payload.userIds);
  if (error) {
    throw new Error(error.message);
  }

  const tokenRows = (tokens ?? []) as ExpoPushTokenRow[];
  const userIdsWithTokens = new Set(
    tokenRows.map((row) => String(row.user_id)),
  );

  await Promise.all(
    payload.userIds.map(async (userId) => {
      if (userIdsWithTokens.has(userId)) return;

      await logPushNotificationDelivery(admin, {
        ...buildDeliveryBase(payload, userId),
        status: "skipped_no_token",
      });
    }),
  );

  if (tokenRows.length === 0) return { sentCount: 0 };

  const badge = await resolveBadge(admin, payload, deps);

  const messages: ExpoPushMessage[] = tokenRows.map((row) => ({
    to: String(row.push_token),
    title: payload.title,
    body: payload.body,
    sound: "default",
    channelId,
    data: payload.data,
    ...(badge !== undefined ? { badge } : {}),
  }));

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const expoAccessToken = getExpoAccessToken();
  if (expoAccessToken) {
    headers.Authorization = `Bearer ${expoAccessToken}`;
  }

  const response = await (deps.fetch ?? fetch)("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers,
    body: JSON.stringify(messages),
  });

  if (!response.ok) {
    const apiError = `Expo push API returned ${response.status}`;
    await Promise.all(
      tokenRows.map((row) =>
        logPushNotificationDelivery(admin, {
          ...buildDeliveryBase(payload, String(row.user_id)),
          status: "failed",
          errorMessage: apiError,
        }),
      ),
    );
    throw new Error(apiError);
  }

  const tickets = (await response.json()) as { data?: ExpoPushTicket[] };
  const ticketList = tickets.data ?? [];

  const results = await Promise.allSettled(
    ticketList.map(async (ticket, index) => {
      const tokenRow = tokenRows[index];
      if (!tokenRow) return;

      const userId = String(tokenRow.user_id);
      const deliveryBase = buildDeliveryBase(payload, userId);

      if (ticket.status === "ok") {
        await logPushNotificationDelivery(admin, {
          ...deliveryBase,
          status: "sent",
          expoTicketId: ticket.id ?? null,
        });
        return;
      }

      const errorMessage = ticket.message ?? ticket.details?.error ?? "Expo push failed";

      if (isStaleExpoTokenError(ticket)) {
        await admin
          .from("expo_push_tokens")
          .delete()
          .eq("push_token", String(tokenRow.push_token));
        await logPushNotificationDelivery(admin, {
          ...deliveryBase,
          status: "failed",
          errorMessage,
        });
        return;
      }

      await logPushNotificationDelivery(admin, {
        ...deliveryBase,
        status: "failed",
        errorMessage,
      });
      throw new Error(errorMessage);
    }),
  );

  await logSettledNotificationFailures(
    admin,
    {
      organizationId: payload.organizationId,
      operation: resolveFailureOperation(payload),
      metadata: {
        recipientCount: payload.userIds.length,
        tokenCount: tokenRows.length,
        pushKind: payload.data.kind,
      },
    },
    results,
  );

  const sentCount = ticketList.filter((ticket) => ticket.status === "ok").length;
  return { sentCount };
}
