import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import {
  seedDraftApplication,
  seedFeeEnabledForm,
  type DraftApplicationSeed,
} from "@/test/integration/seed-admissions";

/**
 * 20261179: parents can no longer write server-owned columns or read other families' files
 * by calling PostgREST / Storage directly with their own session.
 *
 * Seed: two draft applications (family A, family B) in the test school, a parent login on
 * each family, an org admin, a second school for cross-school checks.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

type TestUser = { id: string; email: string; client: SupabaseClient };

function publishableKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) {
    throw new Error("Lockdown tests require NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }
  return key;
}

function createPublicClient(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, publishableKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws as never },
  });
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

  const client = createPublicClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;

  return { id: data.user.id, email, client };
}

function assertDenied(error: { code?: string; message: string } | null, label: string) {
  assert.ok(error, `${label}: expected an error`);
  assert.ok(
    error.code === "42501" || /row-level security|permission|not allowed|only/i.test(error.message),
    `${label}: unexpected error ${error.code} ${error.message}`,
  );
}

describeIntegration("parent write lockdown (20261179)", () => {
  let admin: SupabaseClient;
  let organizationId: string;
  let otherOrganizationId: string;
  let appA: DraftApplicationSeed;
  let appB: DraftApplicationSeed;
  let parentA: TestUser;
  let parentB: TestUser;
  let orgAdmin: TestUser;
  let billingAccountAId: string;
  let fileBPath: string;
  let studentPhotoPath: string;
  const users: TestUser[] = [];

  before(async () => {
    admin = createTestAdminClient();
    const form = await seedFeeEnabledForm(admin);
    organizationId = form.organizationId;
    appA = await seedDraftApplication(admin, { form });
    appB = await seedDraftApplication(admin, { form });

    parentA = await createUser(admin, "lock-parent-a");
    parentB = await createUser(admin, "lock-parent-b");
    orgAdmin = await createUser(admin, "lock-org-admin");
    users.push(parentA, parentB, orgAdmin);

    for (const [seed, user] of [
      [appA, parentA],
      [appB, parentB],
    ] as const) {
      const { error } = await admin
        .from("guardians")
        .update({ user_id: user.id })
        .eq("id", seed.guardianId);
      if (error) throw error;
    }

    for (const [user, role] of [
      [parentA, "parent"],
      [parentB, "parent"],
      [orgAdmin, "admin"],
    ] as const) {
      const { error } = await admin.from("organization_memberships").insert({
        organization_id: organizationId,
        user_id: user.id,
        role,
        status: "active",
      });
      if (error) throw error;
    }

    const { data: account, error: accountError } = await admin
      .from("tuition_billing_accounts")
      .insert({ organization_id: organizationId, family_id: appA.familyId })
      .select("id")
      .single();
    if (accountError) throw accountError;
    billingAccountAId = String(account.id);

    const { error: pmError } = await admin.from("family_payment_methods").insert({
      organization_id: organizationId,
      family_id: appA.familyId,
      billing_account_id: billingAccountAId,
      stripe_payment_method_id: `pm_lock_${randomUUID()}`,
    });
    if (pmError) throw pmError;

    fileBPath = `${organizationId}/applications/${appB.applicationId}/field-id/${randomUUID()}_id-card.pdf`;
    const { error: uploadError } = await admin.storage
      .from("application-files")
      .upload(fileBPath, new Blob(["family B private"], { type: "application/pdf" }));
    if (uploadError) throw uploadError;

    studentPhotoPath = `${organizationId}/${randomUUID()}/photo.webp`;
    const { error: photoError } = await admin.storage
      .from("student-photos")
      .upload(studentPhotoPath, new Blob(["photo"], { type: "image/webp" }));
    if (photoError) throw photoError;

    const { data: otherOrg, error: otherOrgError } = await admin
      .from("organizations")
      .insert({ slug: `lock-other-${randomUUID().slice(0, 8)}`, name: "Lockdown Other School" })
      .select("id")
      .single();
    if (otherOrgError) throw otherOrgError;
    otherOrganizationId = String(otherOrg.id);
  });

  after(async () => {
    await admin.storage.from("application-files").remove([fileBPath]);
    await admin.storage.from("student-photos").remove([studentPhotoPath]);
    await admin.from("activity_events").delete().in("actor_user_id", users.map((u) => u.id));
    await admin.from("family_payment_methods").delete().eq("family_id", appA.familyId);
    await admin.from("tuition_billing_accounts").delete().eq("family_id", appA.familyId);
    await admin.from("applications").delete().in("id", [appA.applicationId, appB.applicationId]);
    await admin.from("applications").delete().in("created_by_user_id", users.map((u) => u.id));
    await admin.from("guardians").delete().in("family_id", [appA.familyId, appB.familyId]);
    await admin.from("families").delete().in("id", [appA.familyId, appB.familyId]);
    await admin.from("organizations").delete().eq("id", otherOrganizationId);
    for (const user of users) {
      await admin
        .from("organization_memberships")
        .delete()
        .eq("organization_id", organizationId)
        .eq("user_id", user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
  });

  describe("application-files storage", () => {
    it("a parent cannot download another family's application file", async () => {
      const { data, error } = await parentA.client.storage
        .from("application-files")
        .download(fileBPath);
      assert.equal(data, null);
      assert.ok(error, "download should fail");
    });

    it("the owning parent and an org admin can still download it", async () => {
      for (const user of [parentB, orgAdmin]) {
        const { data, error } = await user.client.storage
          .from("application-files")
          .download(fileBPath);
        assert.equal(error, null, `${user.email}: ${error?.message}`);
        assert.equal(await data!.text(), "family B private");
      }
    });
  });

  describe("applications column guard", () => {
    it("a parent can still save draft answers", async () => {
      const { error } = await parentA.client
        .from("applications")
        .update({ responses: { student_first_name: "Saved" }, acknowledgments: { a: true } })
        .eq("id", appA.applicationId);
      assert.equal(error, null);

      const { data } = await admin
        .from("applications")
        .select("responses")
        .eq("id", appA.applicationId)
        .single();
      assert.equal((data?.responses as Record<string, unknown>).student_first_name, "Saved");
    });

    it("a parent cannot accept, enroll or mark their own fee paid", async () => {
      for (const patch of [
        { status: "accepted" },
        { status: "enrolled" },
        { fee_status: "paid", fee_paid_at: new Date().toISOString() },
        { responses: { x: 1 }, status: "submitted" },
      ]) {
        const { error } = await parentA.client
          .from("applications")
          .update(patch)
          .eq("id", appA.applicationId);
        assertDenied(error, JSON.stringify(patch));
      }

      const { data } = await admin
        .from("applications")
        .select("status, fee_status, fee_paid_at")
        .eq("id", appA.applicationId)
        .single();
      assert.equal(data?.status, "draft");
      assert.equal(data?.fee_status, "pending");
      assert.equal(data?.fee_paid_at, null);
    });

    it("a parent cannot insert an application that is already accepted or paid", async () => {
      const base = {
        organization_id: organizationId,
        program_id: appA.programId,
        form_version_id: appA.formVersionId,
        family_id: appA.familyId,
        created_by_user_id: parentA.id,
      };
      for (const extra of [
        { status: "accepted", fee_status: "pending" },
        { status: "draft", fee_status: "paid" },
      ]) {
        const { error } = await parentA.client.from("applications").insert({ ...base, ...extra });
        assertDenied(error, JSON.stringify(extra));
      }
    });

    it("an org admin can still change status with their own session", async () => {
      const { error } = await orgAdmin.client
        .from("applications")
        .update({ status: "submitted" })
        .eq("id", appB.applicationId);
      assert.equal(error, null);
      await admin.from("applications").update({ status: "draft" }).eq("id", appB.applicationId);
    });
  });

  describe("billing tables", () => {
    it("a parent cannot turn autopay on or change the default card directly", async () => {
      await parentA.client
        .from("tuition_billing_accounts")
        .update({ autopay_enabled: true, default_payment_method_id: "pm_attacker" })
        .eq("id", billingAccountAId);

      const { data } = await admin
        .from("tuition_billing_accounts")
        .select("autopay_enabled, default_payment_method_id")
        .eq("id", billingAccountAId)
        .single();
      assert.equal(data?.autopay_enabled, false);
      assert.equal(data?.default_payment_method_id, null);
    });

    it("a parent cannot insert or delete payment method rows but still reads their own", async () => {
      const { error: insertError } = await parentA.client.from("family_payment_methods").insert({
        organization_id: organizationId,
        family_id: appA.familyId,
        billing_account_id: billingAccountAId,
        stripe_payment_method_id: "pm_attacker",
      });
      assertDenied(insertError, "insert payment method");

      await parentA.client.from("family_payment_methods").delete().eq("family_id", appA.familyId);
      const { count } = await admin
        .from("family_payment_methods")
        .select("id", { count: "exact", head: true })
        .eq("family_id", appA.familyId);
      assert.equal(count, 1);

      const { data: own, error: readError } = await parentA.client
        .from("family_payment_methods")
        .select("id")
        .eq("family_id", appA.familyId);
      assert.equal(readError, null);
      assert.equal(own?.length, 1);
    });
  });

  describe("organizations", () => {
    it("an org admin cannot change their school's plan, status or slug", async () => {
      for (const patch of [{ plan: "free" }, { status: "churned" }, { slug: "taken-over" }]) {
        const { error } = await orgAdmin.client
          .from("organizations")
          .update(patch)
          .eq("id", organizationId);
        assertDenied(error, JSON.stringify(patch));
      }
      const { data } = await admin
        .from("organizations")
        .select("plan, slug")
        .eq("id", organizationId)
        .single();
      assert.equal(data?.plan, "custom");
      assert.equal(data?.slug, "rooted-meadows-school");
    });
  });

  describe("profile photo buckets", () => {
    it("anyone can still open a known photo URL", async () => {
      const { data } = admin.storage.from("student-photos").getPublicUrl(studentPhotoPath);
      const response = await fetch(data.publicUrl);
      assert.equal(response.status, 200);
    });

    it("anonymous users and parents can no longer list photos", async () => {
      const folder = studentPhotoPath.split("/").slice(0, 2).join("/");
      for (const client of [createPublicClient(), parentA.client]) {
        const { data } = await client.storage.from("student-photos").list(folder);
        assert.deepEqual(data ?? [], []);
      }
      const { data: adminList } = await orgAdmin.client.storage
        .from("student-photos")
        .list(folder);
      assert.equal(adminList?.length, 1);
    });
  });

  describe("activity_events", () => {
    const row = (org: string, actor: string) => ({
      organization_id: org,
      actor_type: "parent",
      actor_user_id: actor,
      surface: "parent_portal",
      action: "lockdown.test",
      summary: "Lockdown test event",
    });

    it("a parent cannot post events into another school", async () => {
      const { error } = await parentA.client
        .from("activity_events")
        .insert(row(otherOrganizationId, parentA.id));
      assertDenied(error, "foreign org event");
    });

    it("a parent can still log events for their own school", async () => {
      const { error } = await parentA.client
        .from("activity_events")
        .insert(row(organizationId, parentA.id));
      assert.equal(error, null, error?.message);
    });
  });

  describe("message threads", () => {
    it("a thread participant cannot add another family to the thread", async () => {
      const { data: thread, error: threadError } = await admin
        .from("message_threads")
        .insert({
          organization_id: organizationId,
          participant_signature: `lockdown-${randomUUID()}`,
        })
        .select("id")
        .single();
      if (threadError) throw threadError;
      const threadId = String(thread.id);

      try {
        const { error: seedError } = await admin.from("message_thread_participants").insert({
          thread_id: threadId,
          organization_id: organizationId,
          participant_kind: "guardian",
          guardian_id: appA.guardianId,
        });
        if (seedError) throw seedError;

        const { error } = await parentA.client.from("message_thread_participants").insert({
          thread_id: threadId,
          organization_id: organizationId,
          participant_kind: "guardian",
          guardian_id: appB.guardianId,
        });
        assertDenied(error, "add participant");
      } finally {
        await admin.from("message_thread_participants").delete().eq("thread_id", threadId);
        await admin.from("message_threads").delete().eq("id", threadId);
      }
    });
  });
});
