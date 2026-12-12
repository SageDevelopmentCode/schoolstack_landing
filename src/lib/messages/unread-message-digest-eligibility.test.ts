import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isMessageEligibleForUnreadDigest,
  unreadDigestBucketKind,
} from "./unread-message-digest-eligibility";

describe("isMessageEligibleForUnreadDigest", () => {
  const recipientUserId = "recipient-user";
  const senderUserId = "sender-user";

  it("rejects messages from the recipient", () => {
    assert.equal(
      isMessageEligibleForUnreadDigest({
        messageCreatedAt: "2026-09-28T18:00:00.000Z",
        senderUserId: recipientUserId,
        recipientUserId,
        lastReadAt: null,
        lastDigestNotifiedAt: null,
      }),
      false,
    );
  });

  it("rejects messages already read", () => {
    assert.equal(
      isMessageEligibleForUnreadDigest({
        messageCreatedAt: "2026-09-28T18:00:00.000Z",
        senderUserId,
        recipientUserId,
        lastReadAt: "2026-09-28T19:00:00.000Z",
        lastDigestNotifiedAt: null,
      }),
      false,
    );
  });

  it("rejects messages already covered by a digest reminder", () => {
    assert.equal(
      isMessageEligibleForUnreadDigest({
        messageCreatedAt: "2026-09-28T18:00:00.000Z",
        senderUserId,
        recipientUserId,
        lastReadAt: null,
        lastDigestNotifiedAt: "2026-09-28T19:00:00.000Z",
      }),
      false,
    );
  });

  it("accepts unread messages not yet digest-reminded", () => {
    assert.equal(
      isMessageEligibleForUnreadDigest({
        messageCreatedAt: "2026-09-28T20:00:00.000Z",
        senderUserId,
        recipientUserId,
        lastReadAt: "2026-09-28T18:00:00.000Z",
        lastDigestNotifiedAt: "2026-09-28T19:00:00.000Z",
      }),
      true,
    );
  });

  it("treats never-read sentinel lastReadAt like an unread thread", () => {
    assert.equal(
      isMessageEligibleForUnreadDigest({
        messageCreatedAt: "2026-09-28T20:00:00.000Z",
        senderUserId,
        recipientUserId,
        lastReadAt: "1970-01-01T00:00:00.000Z",
        lastDigestNotifiedAt: null,
      }),
      true,
    );
  });
});

describe("unreadDigestBucketKind", () => {
  it("sends 1:1 parent threads to the whole family's digest", () => {
    assert.equal(unreadDigestBucketKind({ portal: "parent", familyId: "f-1" }, false), "family");
  });

  it("keeps group threads to the guardian in the group", () => {
    assert.equal(unreadDigestBucketKind({ portal: "parent", familyId: "f-1" }, true), "guardian");
    assert.equal(unreadDigestBucketKind({ portal: "parent" }, true), "guardian");
  });

  it("skips 1:1 parent threads with no family", () => {
    assert.equal(unreadDigestBucketKind({ portal: "parent" }, false), null);
  });

  it("routes teachers to their own digest and skips admins", () => {
    assert.equal(unreadDigestBucketKind({ portal: "teacher" }, true), "teacher");
    assert.equal(unreadDigestBucketKind({ portal: "admin" }, false), null);
  });
});
