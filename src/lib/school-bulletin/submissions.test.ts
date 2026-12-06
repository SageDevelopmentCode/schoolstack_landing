import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BulletinSubmissionAuthor } from "./bulletin-author";
import { BulletinError } from "./bulletin-errors";
import { createFakeSupabase, filterValue, type FakeQuery } from "./fake-supabase.test-helper";
import { mapAdminBulletinPostRow, mapBulletinPostRow, type BulletinPostRow } from "./mappers";
import {
  BULLETIN_SUBMISSION_LIMITS,
  defaultCommunityExpiry,
  countPendingBulletinSubmissions,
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
  insertError?: string;
  attemptError?: string;
  /** An admin reviewed the post first, so the guarded rollback delete matches nothing. */
  reviewedFirst?: boolean;
  /** The guarded rollback delete itself fails. */
  deleteError?: string;
}) {
  return (query: FakeQuery) => {
    if (query.table === "school_bulletin_posts" && query.op === "delete") {
      if (options.deleteError) return { data: null, error: { message: options.deleteError } };
      return { data: options.reviewedFirst ? [] : [{ id: "post-new" }] };
    }
    if (query.table === "school_bulletin_submission_attempts" && query.head) {
      return { count: options.daily ?? 0 };
    }
    if (query.table === "school_bulletin_posts" && query.head) {
      return { count: options.pending ?? 0 };
    }
    if (query.table === "school_bulletin_posts" && query.op === "insert") {
      options.onInsert?.(query);
      if (options.insertError) return { data: null, error: { message: options.insertError } };
      const payload = query.payload as Partial<BulletinPostRow>;
      return { data: pendingRow({ ...payload, id: payload.id ?? "post-new" }) };
    }
    if (query.table === "school_bulletin_submission_attempts" && query.op === "insert") {
      if (options.attemptError) return { data: null, error: { message: options.attemptError } };
      return { data: [{ id: "attempt-1" }] };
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
    const pendingCount = pending.calls.find(
      (call) => call.head && call.table === "school_bulletin_posts",
    );
    assert.equal(filterValue(pendingCount!, "status"), "pending");
    assert.deepEqual(filterValue(pendingCount!, "author_user_id", "in"), ["user-1", "user-1b"]);

    const daily = createFakeSupabase(submitHandler({ daily: 5 }));
    await rejectsWith(submitBulletinPost(daily.client, baseInput), "daily_limit", 429);
    const dailyCount = daily.calls.find(
      (call) => call.head && call.table === "school_bulletin_submission_attempts",
    );
    assert.ok(dailyCount, "daily cap counts submission attempts, not posts that still exist");
    assert.deepEqual(filterValue(dailyCount!, "author_user_id", "in"), ["user-1", "user-1b"]);
    assert.ok(filterValue(dailyCount!, "submitted_at", "gte"));
  });

  it("saves a pending post with the author snapshot and program audience", async () => {
    let insertPayload: Record<string, unknown> | null = null;
    const { client, calls } = createFakeSupabase(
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

    const attempt = calls.find(
      (call) => call.op === "insert" && call.table === "school_bulletin_submission_attempts",
    );
    assert.deepEqual(attempt?.payload, {
      organization_id: "org-1",
      author_user_id: "user-1",
      post_id: post.id,
      submitted_at: NOW.toISOString(),
    });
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

  function fakeUpload(log: string[], failOn?: number) {
    let uploads = 0;
    return async (_admin: unknown, _org: string, postId: string, file: File) => {
      uploads += 1;
      log.push(`upload:${postId}`);
      if (uploads === failOn) throw new Error("storage down");
      return {
        id: `att-${uploads}`,
        fileName: file.name,
        storagePath: `org-1/${postId}/${file.name}`,
        mimeType: file.type,
        sizeBytes: file.size,
      };
    };
  }

  it("stores every file before the post enters the pending queue", async () => {
    const log: string[] = [];
    let insertedId: unknown;
    const { client } = createFakeSupabase(
      submitHandler({
        onInsert: (query) => {
          insertedId = (query.payload as Record<string, unknown>).id;
          log.push("insert-post");
        },
      }),
    );

    const post = await submitBulletinPost(
      client,
      { ...baseInput, files: [textFile("a.pdf"), textFile("b.pdf")] },
      {
        now: () => NOW,
        upload: fakeUpload(log),
        insertAttachments: async (_admin, _org, postId) => {
          log.push(`insert-attachments:${postId}`);
        },
      },
    );

    assert.equal(typeof insertedId, "string");
    assert.deepEqual(log, [
      `upload:${insertedId}`,
      `upload:${insertedId}`,
      "insert-post",
      `insert-attachments:${insertedId}`,
    ]);
    assert.equal(post.id, insertedId);
    assert.equal(post.attachments.length, 2);
  });

  it("writes no post when a file upload fails, and removes the files already stored", async () => {
    const { client, calls } = createFakeSupabase(submitHandler({}));
    const log: string[] = [];
    let removed: string[] = [];

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf"), textFile("b.pdf")] },
        {
          now: () => NOW,
          upload: fakeUpload(log, 2),
          removeFiles: async (_admin, paths) => {
            removed = paths;
          },
          insertAttachments: async () => undefined,
        },
      ),
      "upload_failed",
      500,
    );

    assert.equal(removed.length, 1);
    assert.match(removed[0], /\/a\.pdf$/);
    assert.ok(!calls.some((call) => call.op === "insert"), "no post row should be written");
    assert.ok(!calls.some((call) => call.op === "delete"));
  });

  it("removes the stored files when the post can't be saved", async () => {
    const { client } = createFakeSupabase(submitHandler({ insertError: "db down" }));
    let removed: string[] = [];

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf")] },
        {
          now: () => NOW,
          upload: fakeUpload([]),
          removeFiles: async (_admin, paths) => {
            removed = paths;
          },
          insertAttachments: async () => undefined,
        },
      ),
      "create_failed",
      500,
    );

    assert.equal(removed.length, 1);
  });

  it("only deletes a still-pending post when its attachment rows can't be saved", async () => {
    const { client, calls } = createFakeSupabase(submitHandler({}));
    let removed: string[] = [];

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf")] },
        {
          now: () => NOW,
          upload: fakeUpload([]),
          removeFiles: async (_admin, paths) => {
            removed = paths;
          },
          insertAttachments: async () => {
            throw new Error("attachments down");
          },
        },
      ),
      "upload_failed",
      500,
    );

    const inserted = calls.find(
      (call) => call.op === "insert" && call.table === "school_bulletin_posts",
    );
    const deleted = calls.find((call) => call.op === "delete");
    assert.ok(deleted, "pending row should be deleted");
    assert.equal(filterValue(deleted, "id"), (inserted!.payload as Record<string, unknown>).id);
    assert.equal(filterValue(deleted, "status"), "pending");
    assert.equal(removed.length, 1);
    assert.equal(
      calls.some(
        (call) => call.op === "insert" && call.table === "school_bulletin_submission_attempts",
      ),
      false,
    );
  });

  it("removes the pending post when the daily-cap record can't be saved", async () => {
    const { client, calls } = createFakeSupabase(submitHandler({ attemptError: "attempts down" }));
    let removed: string[] = [];
    let reported = false;

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf")] },
        {
          now: () => NOW,
          upload: fakeUpload([]),
          removeFiles: async (_admin, paths) => {
            removed = paths;
          },
          insertAttachments: async () => undefined,
          reportError: async () => {
            reported = true;
          },
        },
      ),
      "create_failed",
      500,
    );

    assert.equal(reported, false, "the thrown 500 is reported by the route");

    const deleted = calls.find(
      (call) => call.op === "delete" && call.table === "school_bulletin_posts",
    );
    assert.equal(filterValue(deleted!, "status"), "pending");
    assert.equal(removed.length, 1);
  });

  it("keeps the files when the post was approved before the daily-cap record failed", async () => {
    const { client } = createFakeSupabase(
      submitHandler({ attemptError: "attempts down", reviewedFirst: true }),
    );
    let removeCalled = false;
    const reported: Array<{
      operation: string;
      error: string;
      organizationId?: string | null;
      entityType?: string | null;
      entityId?: string | null;
      surface: string;
      actor: { type: string; userId?: string | null; email?: string | null };
      cause: unknown;
    }> = [];

    const post = await submitBulletinPost(
      client,
      { ...baseInput, files: [textFile("a.pdf")] },
      {
        now: () => NOW,
        upload: fakeUpload([]),
        removeFiles: async () => {
          removeCalled = true;
        },
        insertAttachments: async () => undefined,
        reportError: async (input) => {
          reported.push({
            operation: input.operation,
            error: input.error,
            organizationId: input.organizationId,
            entityType: input.entityType,
            entityId: input.entityId,
            surface: input.surface,
            actor: input.actor,
            cause: input.cause,
          });
        },
      },
    );

    assert.equal(removeCalled, false, "a reviewed post's attachment rows point at these files");
    assert.equal(post.attachments.length, 1);
    assert.deepEqual(reported, [
      {
        operation: "bulletin_submission_record_attempt",
        error: "attempts down",
        organizationId: "org-1",
        entityType: "school_bulletin_post",
        entityId: post.id,
        surface: "parent_portal",
        actor: { type: "parent", userId: "user-1", email: "sarah@example.com" },
        cause: { message: "attempts down" },
      },
    ]);
  });

  it("keeps the post when the daily-cap rollback delete fails and reports both errors", async () => {
    const { client } = createFakeSupabase(
      submitHandler({ attemptError: "attempts down", deleteError: "delete down" }),
    );
    let removeCalled = false;
    const reported: Array<{ operation: string; error: string; cause: unknown }> = [];

    const post = await submitBulletinPost(
      client,
      { ...baseInput, files: [textFile("a.pdf")] },
      {
        now: () => NOW,
        upload: fakeUpload([]),
        removeFiles: async () => {
          removeCalled = true;
        },
        insertAttachments: async () => undefined,
        reportError: async (input) => {
          reported.push({ operation: input.operation, error: input.error, cause: input.cause });
        },
      },
    );

    assert.equal(removeCalled, false);
    assert.equal(post.attachments.length, 1);
    assert.deepEqual(reported, [
      {
        operation: "bulletin_submission_record_attempt",
        error: "attempts down",
        cause: { message: "attempts down" },
      },
      {
        operation: "bulletin_submission_rollback_delete",
        error: "delete down",
        cause: { message: "delete down" },
      },
    ]);
  });

  it("keeps the files when the post was approved before its attachment rows failed", async () => {
    const { client } = createFakeSupabase(submitHandler({ reviewedFirst: true }));
    let removeCalled = false;

    await rejectsWith(
      submitBulletinPost(
        client,
        { ...baseInput, files: [textFile("a.pdf")] },
        {
          now: () => NOW,
          upload: fakeUpload([]),
          removeFiles: async () => {
            removeCalled = true;
          },
          insertAttachments: async () => {
            throw new Error("attachments down");
          },
        },
      ),
      "upload_failed",
      500,
    );

    assert.equal(removeCalled, false);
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

describe("countPendingBulletinSubmissions", () => {
  it("counts pending posts for every linked login, in both portals", async () => {
    const { client, calls } = createFakeSupabase((query) => {
      assert.equal(query.head, true);
      return { count: 3 };
    });
    const pending = await countPendingBulletinSubmissions(client, {
      organizationId: "org-1",
      linkedUserIds: ["user-1", "user-1b"],
    });
    assert.equal(pending, 3);
    const select = calls.find((call) => call.table === "school_bulletin_posts");
    assert.ok(select);
    assert.equal(filterValue(select, "organization_id"), "org-1");
    assert.equal(filterValue(select, "status"), "pending");
    assert.deepEqual(filterValue(select, "author_user_id", "in"), ["user-1", "user-1b"]);
    assert.equal(filterValue(select, "author_kind"), undefined);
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
    const deleted = calls.filter((call) => call.op === "delete");
    assert.deepEqual(
      deleted.map((call) => call.table),
      ["school_bulletin_posts"],
    );
    assert.equal(filterValue(deleted[0]!, "status"), "pending");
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

  it("saves approve edits in the same guarded update as the decision", async () => {
    const published = pendingRow({ status: "published", title: "Bake sale moved" });
    const { client, calls } = createFakeSupabase(
      reviewHandler([pendingRow(), published], [{ id: "post-1" }]),
    );
    await reviewBulletinSubmission(
      client,
      {
        ...reviewInput,
        decision: "approve",
        edits: { title: "  Bake sale moved ", body: "Now Saturday.", audiences: ["school_wide"] },
      },
      { now: () => NOW },
    );
    const updates = calls.filter((call) => call.op === "update");
    assert.equal(updates.length, 1);
    assert.equal(filterValue(updates[0], "status"), "pending");
    const payload = updates[0].payload as Record<string, unknown>;
    assert.equal(payload.status, "published");
    assert.equal(payload.title, "Bake sale moved");
    assert.equal(payload.body, "Now Saturday.");
    assert.deepEqual(payload.audiences, ["school_wide"]);
    assert.deepEqual(payload.program_ids, []);
  });

  it("changes nothing when another admin reviews first while it edits", async () => {
    const { client, calls } = createFakeSupabase(
      reviewHandler([pendingRow(), pendingRow({ status: "declined" })], []),
    );
    await rejectsWith(
      reviewBulletinSubmission(client, {
        ...reviewInput,
        decision: "approve",
        edits: { title: "Edited", audiences: ["school_wide"] },
      }),
      "already_reviewed",
      409,
    );
    const updates = calls.filter((call) => call.op === "update");
    assert.equal(updates.length, 1);
    assert.equal(filterValue(updates[0], "status"), "pending");
  });

  it("writes nothing when an approve with edits has a bad date", async () => {
    const { client, calls } = createFakeSupabase(reviewHandler([pendingRow()], [{ id: "post-1" }]));
    await rejectsWith(
      reviewBulletinSubmission(
        client,
        {
          ...reviewInput,
          decision: "approve",
          edits: {
            title: "Edited",
            publishedAt: "2026-12-10T12:00:00.000Z",
            expiresAt: "2026-12-09T12:00:00.000Z",
          },
        },
        { now: () => NOW },
      ),
      "invalid_date",
      400,
    );
    assert.equal(calls.filter((call) => call.op === "update").length, 0);
  });

  it("rejects an empty title edit without writing", async () => {
    const { client, calls } = createFakeSupabase(reviewHandler([pendingRow()], [{ id: "post-1" }]));
    await rejectsWith(
      reviewBulletinSubmission(client, { ...reviewInput, decision: "approve", edits: { title: "   " } }),
      "invalid_title",
      400,
    );
    assert.equal(calls.filter((call) => call.op === "update").length, 0);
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
