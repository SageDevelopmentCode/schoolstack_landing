import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createFakeSupabase, type FakeQuery } from "./fake-supabase.test-helper";
import {
  bulletinAdminReviewPath,
  bulletinAuthorPortalPath,
  notifyAdminsOfBulletinSubmission,
  notifyAuthorOfBulletinReview,
} from "./submission-notifications";

const NOW = new Date("2026-12-05T15:00:00.000Z");

function postRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "post-1",
    title: "Bake sale",
    body: "Friday at pickup. Bring cookies!",
    status: "pending",
    published_at: null,
    author_kind: "family",
    author_user_id: "user-1",
    author_guardian_id: "guardian-1",
    author_family_id: "family-1",
    author_staff_member_id: null,
    author_display_name: "Sarah M.",
    author_role_label: "Parent",
    decline_reason: null,
    ...overrides,
  };
}

function contextHandler(row: Record<string, unknown> | null) {
  const updates: FakeQuery[] = [];
  const handler = (query: FakeQuery) => {
    if (query.table === "organizations") return { data: { name: "Rooted Meadows", slug: "rooted-meadows" } };
    if (query.table === "school_bulletin_attachments") return { count: 2 };
    if (query.table === "guardians") return { data: { email: "sarah@example.com" } };
    if (query.table === "school_bulletin_posts" && query.op === "update") {
      updates.push(query);
      return { data: [] };
    }
    if (query.table === "school_bulletin_posts") return { data: row };
    return { data: [] };
  };
  return { handler, updates };
}

describe("bulletin submission paths", () => {
  it("links admins to the pending review and authors to Your posts", () => {
    assert.equal(
      bulletinAdminReviewPath("rooted-meadows", "post 1"),
      "/school/rooted-meadows/admin/bulletin?view=pending&post=post%201",
    );
    assert.equal(bulletinAuthorPortalPath("rooted-meadows", "family"), "/school/rooted-meadows/parent/portal?bulletin=mine");
    assert.equal(
      bulletinAuthorPortalPath("rooted-meadows", "staff"),
      "/school/rooted-meadows/teacher/dashboard?bulletin=mine",
    );
  });
});

describe("notifyAdminsOfBulletinSubmission", () => {
  it("sends every channel and keeps the body out of Discord", async () => {
    const { handler, updates } = contextHandler(postRow());
    const { client } = createFakeSupabase(handler);
    const seen: { discord?: Record<string, unknown>; push?: Record<string, unknown> } = {};
    let activityAction = "";

    const result = await notifyAdminsOfBulletinSubmission(
      client,
      { organizationId: "org-1", postId: "post-1" },
      {
        resolveAdminEmails: async () => ["admin@school.test"],
        sendAdminEmail: async () => ({ ok: true }) as never,
        sendAdminPush: async (_admin, input) => {
          seen.push = input as unknown as Record<string, unknown>;
          return 1;
        },
        logActivity: async (_admin, event) => {
          activityAction = event.action;
          return undefined as never;
        },
        notifyDiscord: async (payload) => {
          seen.discord = payload as unknown as Record<string, unknown>;
        },
        reportFailure: async () => assert.fail("nothing should fail"),
      },
    );

    assert.deepEqual(result, {
      emailsSent: 1,
      pushRecipients: 1,
      activityLogged: true,
      discordSent: true,
    });
    assert.ok(activityAction.toLowerCase().includes("submitted"));
    assert.equal(seen.push?.postId, "post-1");
    assert.ok(seen.discord);
    assert.ok(!JSON.stringify(seen.discord).includes("cookies"), "Discord must not get the body");
    assert.equal(seen.discord.attachmentCount, 2);
    assert.equal(updates.length, 1, "stamps admin_notified_at");
  });

  it("keeps going when one channel throws and reports it", async () => {
    const { handler } = contextHandler(postRow());
    const { client } = createFakeSupabase(handler);
    const reported: string[] = [];

    const result = await notifyAdminsOfBulletinSubmission(
      client,
      { organizationId: "org-1", postId: "post-1" },
      {
        resolveAdminEmails: async () => {
          throw new Error("settings unreadable");
        },
        sendAdminPush: async () => {
          throw new Error("expo down");
        },
        logActivity: async () => undefined as never,
        notifyDiscord: async () => undefined,
        reportFailure: async (_admin, input) => {
          reported.push(input.operation);
        },
      },
    );

    assert.deepEqual(reported, [
      "bulletin_submission_admin_email",
      "bulletin.submission_admin.expo_push",
    ]);
    assert.equal(result.activityLogged, true);
    assert.equal(result.discordSent, true);
  });

  it("reports when every admin email fails to send", async () => {
    const { handler } = contextHandler(postRow());
    const { client } = createFakeSupabase(handler);
    const reported: string[] = [];
    await notifyAdminsOfBulletinSubmission(
      client,
      { organizationId: "org-1", postId: "post-1" },
      {
        resolveAdminEmails: async () => ["a@school.test", "b@school.test"],
        sendAdminEmail: async () => ({ ok: false }) as never,
        sendAdminPush: async () => 0,
        logActivity: async () => undefined as never,
        notifyDiscord: async () => undefined,
        reportFailure: async (_admin, input) => void reported.push(input.operation),
      },
    );
    assert.deepEqual(reported, ["bulletin_submission_admin_email"]);
  });

  it("does nothing once the post is no longer pending", async () => {
    const { handler } = contextHandler(postRow({ status: "published" }));
    const { client } = createFakeSupabase(handler);
    const result = await notifyAdminsOfBulletinSubmission(
      client,
      { organizationId: "org-1", postId: "post-1" },
      {
        resolveAdminEmails: async () => assert.fail("should not email"),
        notifyDiscord: async () => assert.fail("should not post"),
      },
    );
    assert.equal(result.emailsSent, 0);
    assert.equal(result.discordSent, false);
  });
});

describe("notifyAuthorOfBulletinReview", () => {
  async function run(row: Record<string, unknown>) {
    const { handler } = contextHandler(row);
    const { client } = createFakeSupabase(handler);
    const sent: { outcome?: string; declineReason?: string | null; email?: string } = {};
    let pushOutcome = "";
    let action = "";
    await notifyAuthorOfBulletinReview(
      client,
      { organizationId: "org-1", postId: "post-1", reviewerUserId: "admin-1" },
      {
        now: () => NOW,
        sendEmail: async (input) => {
          Object.assign(sent, input);
          return { ok: true } as never;
        },
        sendPush: async (_admin, input) => {
          pushOutcome = input.outcome;
          return undefined as never;
        },
        logActivity: async (_admin, event) => {
          action = event.action;
          return undefined as never;
        },
        reportFailure: async (_admin, input) => assert.fail(`unexpected failure ${input.operation}`),
      },
    );
    return { sent, pushOutcome, action };
  }

  it("tells the author their post is live", async () => {
    const { sent, pushOutcome, action } = await run(
      postRow({ status: "published", published_at: NOW.toISOString() }),
    );
    assert.equal(sent.outcome, "published");
    assert.equal(sent.email, "sarah@example.com");
    assert.equal(pushOutcome, "published");
    assert.ok(action.toLowerCase().includes("approved"));
  });

  it("says scheduled when the publish date is ahead", async () => {
    const { sent } = await run(
      postRow({ status: "published", published_at: "2026-12-08T15:00:00.000Z" }),
    );
    assert.equal(sent.outcome, "scheduled");
  });

  it("passes the decline reason along", async () => {
    const { sent, pushOutcome, action } = await run(
      postRow({ status: "declined", decline_reason: "Please use the class chat." }),
    );
    assert.equal(sent.outcome, "declined");
    assert.equal(sent.declineReason, "Please use the class chat.");
    assert.equal(pushOutcome, "declined");
    assert.ok(action.toLowerCase().includes("declined"));
  });
});
