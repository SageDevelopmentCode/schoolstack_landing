import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import { BULLETIN_VIEWER_POST_SELECT } from "@/lib/school-bulletin/mappers";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import { TEST_ORG_SLUG } from "../../../e2e/helpers/constants";

/**
 * 20261183: readers (staff here; parents share the same column grant) can read a
 * published community post's public columns, but never the author ids or review fields.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

const PRIVATE_COLUMNS = [
  "author_user_id",
  "author_guardian_id",
  "author_family_id",
  "author_staff_member_id",
  "reviewed_by_user_id",
  "submitted_at",
  "reviewed_at",
  "decline_reason",
  "admin_notified_at",
] as const;

type TestUser = { id: string; client: SupabaseClient };

function requirePublishableKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) {
    throw new Error(
      "Bulletin column tests require NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from `supabase status`.",
    );
  }
  return key;
}

async function createUser(admin: SupabaseClient, label: string): Promise<TestUser> {
  const email = `${label}-${randomUUID()}@example.test`;
  const password = `Pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");

  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, requirePublishableKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws as never },
  });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

describeIntegration("bulletin private author columns (20261183)", () => {
  let admin: SupabaseClient;
  let organizationId: string;
  let teacher: TestUser;
  let author: TestUser;
  let postId: string;

  before(async () => {
    admin = createTestAdminClient();
    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("id")
      .eq("slug", TEST_ORG_SLUG)
      .maybeSingle();
    if (orgError || !org) throw new Error(orgError?.message ?? "test org missing");
    organizationId = String(org.id);

    teacher = await createUser(admin, "bulletin-cols-teacher");
    author = await createUser(admin, "bulletin-cols-author");

    const { error: membershipError } = await admin.from("organization_memberships").insert({
      organization_id: organizationId,
      user_id: teacher.id,
      role: "teacher",
      status: "active",
    });
    if (membershipError) throw new Error(membershipError.message);

    const now = new Date().toISOString();
    const { data: post, error: postError } = await admin
      .from("school_bulletin_posts")
      .insert({
        organization_id: organizationId,
        title: "Community post column test",
        body: "Hello",
        status: "published",
        audiences: ["school_wide"],
        published_at: now,
        author_kind: "family",
        author_user_id: author.id,
        author_display_name: "Sarah M.",
        author_role_label: "Parent",
        submitted_at: now,
        reviewed_at: now,
        reviewed_by_user_id: author.id,
      })
      .select("id")
      .single();
    if (postError || !post) throw new Error(postError?.message ?? "post insert failed");
    postId = String(post.id);
  });

  after(async () => {
    if (postId) await admin.from("school_bulletin_posts").delete().eq("id", postId);
    for (const user of [teacher, author]) {
      if (!user) continue;
      await admin
        .from("organization_memberships")
        .delete()
        .eq("organization_id", organizationId)
        .eq("user_id", user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
  });

  it("reader can read the public byline columns", async () => {
    const { data, error } = await teacher.client
      .from("school_bulletin_posts")
      .select(BULLETIN_VIEWER_POST_SELECT)
      .eq("id", postId)
      .maybeSingle();
    assert.equal(error, null);
    const row = data as { author_display_name?: string; author_role_label?: string } | null;
    assert.equal(row?.author_display_name, "Sarah M.");
    assert.equal(row?.author_role_label, "Parent");
  });

  for (const column of PRIVATE_COLUMNS) {
    it(`reader cannot select ${column}`, async () => {
      const { data, error } = await teacher.client
        .from("school_bulletin_posts")
        .select(`id, ${column}`)
        .eq("id", postId);
      assert.equal(data, null);
      assert.match(error?.message ?? "", /permission denied/i);
    });
  }

  it("reader cannot select *", async () => {
    const { error } = await teacher.client.from("school_bulletin_posts").select("*").eq("id", postId);
    assert.match(error?.message ?? "", /permission denied/i);
  });

  it("service role still reads private columns", async () => {
    const { data, error } = await admin
      .from("school_bulletin_posts")
      .select("author_user_id, reviewed_by_user_id")
      .eq("id", postId)
      .single();
    assert.equal(error, null);
    assert.equal(data?.author_user_id, author.id);
  });
});
