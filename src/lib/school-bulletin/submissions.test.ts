import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BulletinSubmissionAuthor } from "./bulletin-author";
import { BulletinError } from "./bulletin-errors";
import { createFakeSupabase, filterValue, type FakeQuery } from "./fake-supabase.test-helper";
import { mapAdminBulletinPostRow, mapBulletinPostRow, type BulletinPostRow } from "./mappers";
import {
  BULLETIN_SUBMISSION_LIMITS,
  defaultCommunityExpiry,
  reviewBulletinSubmission,
  submitBulletinPost,
  validateSubmissionContent,
  listMyBulletinSubmissions,
  withdrawBulletinSubmission,
} from "./submissions";
import type { BulletinSubmissionGate } from "./submission-settings";

const NOW = new Date("2026-12-05T15:00:00.000Z");

const openGate: BulletinSubmissionGate = {
  bulletinEnabled: true,
  familySubmissions: true,
  staffSubmissions: true,
};

const familyAuthor: BulletinSubmissionAuthor = {
  kind: "family",
  userId: "user-1",
  linkedUserIds: ["user-1", "user-1b"],
  guardianId: "guardian-1",
  familyId: "family-1",
  staffMemberId: null,
  displayName: "Sarah M.",
  roleLabel: "Parent",
  email: "sarah@example.com",
};

function pendingRow(overrides: Partial<BulletinPostRow> = {}): BulletinPostRow {
  return {
    id: "post-1",
    organization_id: "org-1",
    title: "Bake sale",
    body: "Friday at pickup.",
    status: "pending",
    audiences: ["parents"],
    program_ids: [],
    published_at: null,
    expires_at: null,
    created_by: null,
    created_at: NOW.toISOString(),
    updated_at: NOW.toISOString(),
    author_kind: "family",
    author_user_id: "user-1",
    author_guardian_id: "guardian-1",
    author_family_id: "family-1",
    author_staff_member_id: null,
    author_display_name: "Sarah M.",
    author_role_label: "Parent",
    submitted_at: NOW.toISOString(),
    reviewed_at: null,
    reviewed_by_user_id: null,
    decline_reason: null,
    ...overrides,
  };
}

/** Counts for the two rate-limit queries, then the insert returns `row`. */
function submitHandler(options: {
  pending?: number;
  daily?: number;
  onInsert?: (query: FakeQuery) => void;
}) {
  return (query: FakeQuery) => {
    if (query.table === "school_bulletin_posts" && query.head) {
      const isPending = filterValue(query, "status") === "pending";
      return { count: isPending ? (options.pending ?? 0) : (options.daily ?? 0) };
    }
    if (query.table === "school_bulletin_posts" && query.op === "insert") {
      options.onInsert?.(query);
      const payload = query.payload as Partial<BulletinPostRow>;
      return { data: pendingRow({ ...payload, id: "post-new" }) };
    }
    return { data: [] };
  };
}

function textFile(name = "flyer.pdf") {
  return new File(["hello"], name, { type: "application/pdf" });
}

async function rejectsWith(promise: Promise<unknown>, code: string, status?: number) {
  await assert.rejects(promise, (err: unknown) => {
    assert.ok(err instanceof BulletinError, `expected BulletinError, got ${String(err)}`);
    assert.equal(err.code, code);
    if (status !== undefined) assert.equal(err.status, status);
    return true;
  });
}

describe("validateSubmissionContent", () => {
  it("trims and accepts a title with a message", () => {
    assert.deepEqual(validateSubmissionContent({ title: "  Hi ", body: " there ", fileCount: 0 }), {
      title: "Hi",
      body: "there",
    });
  });

  it("needs a title, a message or file, and stays under the limits", () => {
    assert.throws(() => validateSubmissionContent({ title: " ", body: "x", fileCount: 0 }), /title/);
    assert.throws(() => validateSubmissionContent({ title: "Hi", body: "", fileCount: 0 }), /message/);
    assert.doesNotThrow(() => validateSubmissionContent({ title: "Hi", body: "", fileCount: 1 }));
    assert.throws(() =>
      validateSubmissionContent({
        title: "x".repeat(BULLETIN_SUBMISSION_LIMITS.titleMax + 1),
        body: "x",
        fileCount: 0,
      }),
    );
    assert.throws(() =>
      validateSubmissionContent({
        title: "Hi",
        body: "x".repeat(BULLETIN_SUBMISSION_LIMITS.bodyMax + 1),
        fileCount: 0,
      }),
    );
    assert.throws(() =>
      validateSubmissionContent({
        title: "Hi",
        body: "x",
        fileCount: BULLETIN_SUBMISSION_LIMITS.maxAttachments + 1,
      }),
    );
  });
});

describe("submitBulletinPost", () => {
  const baseInput = {
    organizationId: "org-1",
    gate: openGate,
    author: familyAuthor,
    title: "Bake sale",
    body: "Friday at pickup.",
    audience: "families" as const,
    files: [] as File[],
  };

  it("refuses when the toggle for this kind of author is off", async () => {
    const { client, calls } = createFakeSupabase(() => ({ data: [] }));
    await rejectsWith(
      submitBulletinPost(client, { ...baseInput, gate: { ...openGate, familySubmissions: false } }),
      "submissions_disabled",
      403,
    );
    assert.equal(calls.length, 0);
  });

  it("refuses when the plan has the bulletin off, even with the toggle on", async () => {
    const { client } = createFakeSupabase(() => ({ data: [] }));
    await rejectsWith(
      submitBulletinPost(client, { ...baseInput, gate: { ...openGate, bulletinEnabled: false } }),
      "submissions_disabled",
    );
  });

  it("limits pending posts and posts per day across linked logins", async () => {
    const pending = createFakeSupabase(submitHandler({ pending: 3 }));
    await rejectsWith(submitBulletinPost(pending.client, baseInput), "too_many_pending", 429);
    const linked = pending.calls.find((call) => call.head);
    assert.deepEqual(filterValue(linked!, "author_user_id", "in"), ["user-1", "user-1b"]);

    const daily = createFakeSupabase(submitHandler({ daily: 5 }));
    await rejectsWith(submitBulletinPost(daily.client, baseInput), "daily_limit", 429);
  });

  it("saves a pending post with the author snapshot and program audience", async () => {
    let insertPayload: Record<string, unknown> | null = null;
    const { client } = createFakeSupabase(
      submitHandler({ onInsert: (query) => (insertPayload = query.payload as Record<string, unknown>) }),
    );

    const post = await submitBulletinPost(
      client,
      { ...baseInput, programId: "program-9" },
      { now: () => NOW, insertAttachments: async () => undefined },
    );

    assert.ok(insertPayload);
    const payload = insertPayload as Record<string, unknown>;
    assert.equal(payload.status, "pending");
    assert.deepEqual(payload.audiences, ["parents"]);
    assert.deepEqual(payload.program_ids, ["program-9"]);
    assert.equal(payload.author_kind, "family");
    assert.equal(payload.author_display_name, "Sarah M.");
    assert.equal(payload.author_guardian_id, "guardian-1");
    assert.equal(payload.submitted_at, NOW.toISOString());

    assert.equal(post.status, "pending");
    assert.deepEqual(post.author, { kind: "family", name: "Sarah M.", roleLabel: "Parent" });
    assert.equal(post.submission.submittedAt, NOW.toISOString());
  });

  it("ignores a program id for staff authors", async () => {
    let insertPayload: Record<string, unknown> | null = null;
    const { client } = createFakeSupabase(
      submitHandler({ onInsert: (query) => (insertPayload = query.payload as Record<string, unknown>) }),
    );
    await submitBulletinPost(
      client,
      {
        ...baseInput,
        author: { ...familyAuthor, kind: "staff", guardianId: null, familyId: null, staffMemberId: "staff-1" },
        audience: "staff",
        programId: "program-9",
      },
      { now: () => NOW, insertAttachments: async () => undefined },
    );
    assert.deepEqual(insertPayload!.audiences, ["teachers"]);
    assert.deepEqual(insertPayload!.program_ids, []);
  });

  it("removes uploaded files and the row when an upload fails", async () => {
    const { client, calls } = createFakeSupabase(submitHandler({}));
    let removed: string[] = [];
    let uploads = 0;

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf"), textFile("b.pdf")] },
        {
          now: () => NOW,
          upload: async (_admin, _org, _post, file) => {
            uploads += 1;
            if (uploads === 2) throw new Error("storage down");
            return {
              id: "att-1",
              fileName: file.name,
              storagePath: `org-1/post-new/${file.name}`,
              mimeType: file.type,
              sizeBytes: file.size,
            };
          },
          removeFiles: async (_admin, paths) => {
            removed = paths;
          },
          insertAttachments: async () => undefined,
        },
      ),
      "upload_failed",
      500,
    );

    assert.deepEqual(removed, ["org-1/post-new/a.pdf"]);
    const deleted = calls.find((call) => call.op === "delete");
    assert.ok(deleted, "row should be deleted");
    assert.equal(filterValue(deleted, "id"), "post-new");
  });

  it("rejects a file type it can't attach before writing anything", async () => {
    const { client, calls } = createFakeSupabase(submitHandler({}));
    await rejectsWith(
      submitBulletinPost(client, {
        ...baseInput,
        files: [new File(["x"], "virus.exe", { type: "application/x-msdownload" })],
      }),
      "invalid_attachment",
      400,
    );
    assert.equal(calls.length, 0);
  });
});

describe("listMyBulletinSubmissions", () => {
  it("only lists posts sent from this portal", async () => {
    const { client, calls } = createFakeSupabase(() => ({ data: [] }));
    await listMyBulletinSubmissions(client, {
      organizationId: "org-1",
      authorKind: "staff",
      linkedUserIds: ["user-1"],
      now: NOW,
    });
    const select = calls.find((call) => call.table === "school_bulletin_posts");
    assert.equal(filterValue(select!, "author_kind"), "staff");
  });
});

describe("withdrawBulletinSubmission", () => {
  function withdrawHandler(row: Partial<BulletinPostRow> | null, deletedRows = [{ id: "post-1" }]) {
    return (query: FakeQuery) => {
      if (query.table === "school_bulletin_posts" && query.op === "select") {
        return { data: row ? pendingRow(row) : null };
      }
      if (query.table === "school_bulletin_posts" && query.op === "delete") {
        return { data: deletedRows };
      }
      if (query.table === "school_bulletin_attachments") {
        return { data: [{ storage_path: "org-1/post-1/a.pdf" }] };
      }
      return { data: [] };
    };
  }

  it("hides posts that belong to someone else", async () => {
    const { client } = createFakeSupabase(withdrawHandler({ author_user_id: "someone-else" }));
    await rejectsWith(
      withdrawBulletinSubmission(client, {
        organizationId: "org-1",
        postId: "post-1",
        authorKind: "family",
        linkedUserIds: ["user-1"],
      }),
      "not_found",
      404,
    );
  });

  it("hides the same person's posts from their other portal", async () => {
    const { client } = createFakeSupabase(withdrawHandler({ author_kind: "family" }));
    await rejectsWith(
      withdrawBulletinSubmission(client, {
        organizationId: "org-1",
        postId: "post-1",
        authorKind: "staff",
        linkedUserIds: ["user-1"],
      }),
      "not_found",
      404,
    );
  });

  it("deletes a pending post and its files for any linked login", async () => {
    const { client, calls } = createFakeSupabase(withdrawHandler({ author_user_id: "user-1b" }));
    let removed: string[] = [];
    const result = await withdrawBulletinSubmission(
      client,
      {
        organizationId: "org-1",
        postId: "post-1",
        authorKind: "family",
        linkedUserIds: ["user-1", "user-1b"],
      },
      { removeFiles: async (_admin, paths) => void (removed = paths) },
    );
    assert.equal(result.outcome, "withdrawn");
    assert.deepEqual(removed, ["org-1/post-1/a.pdf"]);
    const deleted = calls.find((call) => call.op === "delete");
    assert.equal(filterValue(deleted!, "status"), "pending");
  });

  it("returns 409 when the school reviewed it first", async () => {
    const { client } = createFakeSupabase(withdrawHandler({}, []));
    await rejectsWith(
      withdrawBulletinSubmission(client, {
        organizationId: "org-1",
        postId: "post-1",
        authorKind: "family",
        linkedUserIds: ["user-1"],
      }),
      "already_reviewed",
      409,
    );
  });

  it("takes a live post down by archiving it", async () => {
    const { client, calls } = createFakeSupabase(withdrawHandler({ status: "published" }));
    const result = await withdrawBulletinSubmission(client, {
      organizationId: "org-1",
      postId: "post-1",
      authorKind: "family",
      linkedUserIds: ["user-1"],
    });
    assert.equal(result.outcome, "taken_down");
    const update = calls.find((call) => call.op === "update");
    assert.deepEqual(update?.payload, { status: "archived" });
    assert.equal(filterValue(update!, "status"), "published");
  });

  it("won't withdraw a declined post", async () => {
    const { client } = createFakeSupabase(withdrawHandler({ status: "declined" }));
    await rejectsWith(
      withdrawBulletinSubmission(client, {
        organizationId: "org-1",
        postId: "post-1",
        authorKind: "family",
        linkedUserIds: ["user-1"],
      }),
      "not_withdrawable",
      409,
    );
  });
});

describe("reviewBulletinSubmission", () => {
  /** `rows` is what each successive post read returns. */
  function reviewHandler(rows: (BulletinPostRow | null)[], updatedRows: unknown[]) {
    let reads = 0;
    return (query: FakeQuery) => {
      if (query.table === "school_bulletin_posts" && query.op === "select") {
        const row = rows[Math.min(reads, rows.length - 1)];
        reads += 1;
        return { data: row };
      }
      if (query.table === "school_bulletin_posts" && query.op === "update") {
        return { data: updatedRows };
      }
      return { data: [] };
    };
  }

  const reviewInput = {
    organizationId: "org-1",
    postId: "post-1",
    reviewerUserId: "admin-1",
  };

  it("409s with withdrawn when the post is gone", async () => {
    const { client } = createFakeSupabase(reviewHandler([null], []));
    await rejectsWith(
      reviewBulletinSubmission(client, { ...reviewInput, decision: "decline" }),
      "withdrawn",
      409,
    );
  });

  it("409s with already_reviewed when it isn't pending", async () => {
    const { client } = createFakeSupabase(reviewHandler([pendingRow({ status: "published" })], []));
    await rejectsWith(
      reviewBulletinSubmission(client, { ...reviewInput, decision: "approve" }),
      "already_reviewed",
      409,
    );
  });

  it("declines with a conditional update and the reason", async () => {
    const declined = pendingRow({
      status: "declined",
      decline_reason: "Please share this in the class chat.",
      reviewed_at: NOW.toISOString(),
    });
    const { client, calls } = createFakeSupabase(
      reviewHandler([pendingRow(), declined], [{ id: "post-1" }]),
    );
    const post = await reviewBulletinSubmission(
      client,
      { ...reviewInput, decision: "decline", declineReason: "  Please share this in the class chat. " },
      { now: () => NOW },
    );
    const update = calls.find((call) => call.op === "update")!;
    assert.equal(filterValue(update, "status"), "pending");
    assert.deepEqual(update.payload, {
      status: "declined",
      reviewed_at: NOW.toISOString(),
      reviewed_by_user_id: "admin-1",
      decline_reason: "Please share this in the class chat.",
    });
    assert.equal(post.status, "declined");
    assert.equal(post.submission?.declineReason, "Please share this in the class chat.");
  });

  it("loses the race cleanly when another admin flips it first", async () => {
    const { client } = createFakeSupabase(
      reviewHandler([pendingRow(), pendingRow({ status: "published" })], []),
    );
    await rejectsWith(
      reviewBulletinSubmission(client, { ...reviewInput, decision: "decline" }),
      "already_reviewed",
      409,
    );
  });

  it("rejects a decline reason over the limit", async () => {
    const { client } = createFakeSupabase(reviewHandler([pendingRow()], []));
    await rejectsWith(
      reviewBulletinSubmission(client, {
        ...reviewInput,
        decision: "decline",
        declineReason: "x".repeat(BULLETIN_SUBMISSION_LIMITS.declineReasonMax + 1),
      }),
      "invalid_reason",
      400,
    );
  });

  it("rejects an expiry before the publish date on approve", async () => {
    const { client } = createFakeSupabase(reviewHandler([pendingRow()], [{ id: "post-1" }]));
    await rejectsWith(
      reviewBulletinSubmission(
        client,
        {
          ...reviewInput,
          decision: "approve",
          edits: { publishedAt: "2026-12-10T12:00:00.000Z", expiresAt: "2026-12-09T12:00:00.000Z" },
        },
        { now: () => NOW },
      ),
      "invalid_date",
      400,
    );
  });

  it("defaults community posts to expire 14 days after publishing", () => {
    assert.equal(defaultCommunityExpiry(NOW), "2026-12-19T15:00:00.000Z");
  });
});

describe("community post mapping", () => {
  it("never exposes author ids to readers", () => {
    const row = pendingRow({ status: "published" });
    for (const post of [mapBulletinPostRow(row), mapAdminBulletinPostRow(row)]) {
      const json = JSON.stringify(post);
      for (const secret of ["user-1", "guardian-1", "family-1"]) {
        assert.ok(!json.includes(secret), `${secret} leaked`);
      }
      assert.deepEqual(post.author, { kind: "family", name: "Sarah M.", roleLabel: "Parent" });
    }
  });

  it("gives admin posts no byline", () => {
    const post = mapBulletinPostRow(
      pendingRow({ status: "published", author_kind: "admin", author_display_name: null }),
    );
    assert.equal(post.author, undefined);
  });
});
