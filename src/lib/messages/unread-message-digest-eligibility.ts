import { shouldEmailWholeFamily } from "@/lib/messages/message-notifications";

export type UnreadDigestEligibilityInput = {
  messageCreatedAt: string;
  senderUserId: string;
  recipientUserId: string;
  lastReadAt: string | null;
  lastDigestNotifiedAt: string | null;
};

export function isMessageEligibleForUnreadDigest(
  input: UnreadDigestEligibilityInput,
): boolean {
  if (input.senderUserId === input.recipientUserId) {
    return false;
  }

  const created = new Date(input.messageCreatedAt).getTime();
  if (Number.isNaN(created)) {
    return false;
  }

  const readCutoff = input.lastReadAt
    ? new Date(input.lastReadAt).getTime()
    : Number.NEGATIVE_INFINITY;
  if (Number.isNaN(readCutoff) || created <= readCutoff) {
    return false;
  }

  const digestCutoff = input.lastDigestNotifiedAt
    ? new Date(input.lastDigestNotifiedAt).getTime()
    : Number.NEGATIVE_INFINITY;
  if (Number.isNaN(digestCutoff) || created <= digestCutoff) {
    return false;
  }

  return true;
}

export type UnreadDigestBucketKind = "teacher" | "family" | "guardian";

/**
 * Which digest an unread thread lands in for one recipient. Same rule as the direct email
 * path (`shouldEmailWholeFamily`): 1:1 parent threads go to the whole family's digest, group
 * threads only to the guardian in the group, so co-parents outside it never see its previews.
 */
export function unreadDigestBucketKind(
  recipient: { portal: "parent" | "teacher" | "admin"; familyId?: string },
  isGroup: boolean,
): UnreadDigestBucketKind | null {
  if (recipient.portal === "teacher") return "teacher";
  if (recipient.portal !== "parent") return null;
  if (shouldEmailWholeFamily(recipient, isGroup)) return "family";
  return isGroup ? "guardian" : null;
}
