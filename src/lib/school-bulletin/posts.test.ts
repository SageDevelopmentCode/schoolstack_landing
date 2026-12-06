import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BulletinError } from "./bulletin-errors";
import { createFakeSupabase, filterValue, type FakeQuery } from "./fake-supabase.test-helper";
import { createBulletinPost, updateBulletinPost } from "./posts";

const pendingRow = {
  id: "post-1",
  organization_id: "org-1",
  title: "Bake sale",
  body: "Friday",
  status: "pending",
  audiences: ["parents"],
  program_ids: [],
  published_at: null,
  expires_at: null,
  created_by: null,
  created_at: "2026-12-05T15:00:00.000Z",
  updated_at: "2026-12-05T15:00:00.000Z",
  author_kind: "family",
  author_user_id: "user-1",
  author_display_name: "Sarah M.",
  author_role_label: "Parent",
  submitted_at: "2026-12-05T15:00:00.000Z",
};

function handler(query: FakeQuery) {
  if (query.table === "school_bulletin_posts" && query.op === "select") return { data: pendingRow };
  if (query.table === "school_bulletin_posts") {
    assert.fail(`unexpected ${query.op} on posts`);
  }
  return { data: [] };
}

function isCode(code: string) {
  return (err: unknown) => err instanceof BulletinError && err.code === code;
}

describe("admin bulletin writes and community review", () => {
  it("won't publish or archive a pending post through PATCH", async () => {
    const { client } = createFakeSupabase(handler);
    for (const status of ["published", "archived", "draft"] as const) {
      await assert.rejects(
        updateBulletinPost(client, { organizationId: "org-1", postId: "post-1", status }),
        isCode("use_review"),
      );
    }
  });

  /** `rows` is what each successive post read returns; `updated` the guarded update's row. */
  function editHandler(rows: (Record<string, unknown> | null)[], updated: unknown) {
    let reads = 0;
    return (query: FakeQuery) => {
      if (query.table === "school_bulletin_posts" && query.op === "select") {
        const row = rows[Math.min(reads, rows.length - 1)];
        reads += 1;
        return { data: row };
      }
      if (query.table === "school_bulletin_posts" && query.op === "update") {
        return { data: updated };
      }
      return { data: [] };
    };
  }

  it("guards an edit on the status it read", async () => {
    const edited = { ...pendingRow, title: "Bake sale moved" };
    const { client, calls } = createFakeSupabase(editHandler([pendingRow], edited));
    const post = await updateBulletinPost(client, {
      organizationId: "org-1",
      postId: "post-1",
      title: "Bake sale moved",
    });
    const update = calls.find((call) => call.op === "update")!;
    assert.equal(filterValue(update, "status"), "pending");
    assert.equal((update.payload as Record<string, unknown>).status, "pending");
    assert.equal(post.title, "Bake sale moved");
  });

  it("won't undo a review that landed while a pending post was being edited", async () => {
    const declined = { ...pendingRow, status: "declined" };
    const { client } = createFakeSupabase(editHandler([pendingRow, declined], null));
    await assert.rejects(
      updateBulletinPost(client, { organizationId: "org-1", postId: "post-1", title: "Edited" }),
      isCode("already_reviewed"),
    );
  });

  it("409s when a non-pending post changed status mid-edit", async () => {
    const published = { ...pendingRow, status: "published", author_kind: null, author_user_id: null };
    const archived = { ...published, status: "archived" };
    const { client } = createFakeSupabase(editHandler([published, archived], null));
    await assert.rejects(
      updateBulletinPost(client, { organizationId: "org-1", postId: "post-1", title: "Edited" }),
      isCode("post_changed"),
    );
  });

  it("404s when the post was deleted mid-edit", async () => {
    const { client } = createFakeSupabase(editHandler([pendingRow, null], null));
    await assert.rejects(
      updateBulletinPost(client, { organizationId: "org-1", postId: "post-1", title: "Edited" }),
      isCode("not_found"),
    );
  });

  it("won't let an admin create a pending or declined post", async () => {
    const { client } = createFakeSupabase(handler);
    for (const status of ["pending", "declined"] as const) {
      await assert.rejects(
        createBulletinPost(client, {
          organizationId: "org-1",
          title: "Hi",
          body: "There",
          audiences: ["school_wide"],
          programIds: [],
          status,
        }),
        isCode("invalid_status"),
      );
    }
  });
});
