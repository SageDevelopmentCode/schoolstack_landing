import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BulletinError } from "./bulletin-errors";
import { createFakeSupabase, type FakeQuery } from "./fake-supabase.test-helper";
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
