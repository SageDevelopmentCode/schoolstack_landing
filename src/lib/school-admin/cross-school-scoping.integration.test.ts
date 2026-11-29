import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PortalRouteError } from "@/lib/api/portal-route-errors";
import { resolveParticipantsForContact } from "@/lib/messages/api-helpers";
import { resolveThreadRecipients } from "@/lib/messages/message-notifications";
import { assertSchoolAdminCanAccessThread } from "@/lib/messages/thread-access";
import { loadFamilyNotificationEmails } from "@/lib/notifications/family-notification-emails";
import { loadAttendancePickupContacts } from "@/lib/school-admin/attendance/attendance-pickup-contacts";
import {
  loadOrganizationIdentity,
  recordBelongsToOrganization,
} from "@/lib/school-admin/org-owned-records";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import { TEST_ORG_SLUG } from "../../../e2e/helpers/constants";

/**
 * School admin routes authorize the caller for one school, then use ids from the request with
 * the service-role client. These checks keep another school's ids from working.
 *
 * Seed: the test school ("home") and a second school ("other"), each with a family, guardian,
 * student, staff member and a message thread.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

type SchoolSeed = {
  organizationId: string;
  familyId: string;
  guardianId: string;
  studentId: string;
  staffMemberId: string;
  threadId: string;
};

async function insertId(
  admin: SupabaseClient,
  table: string,
  row: Record<string, unknown>,
): Promise<string> {
  const { data, error } = await admin.from(table).insert(row).select("id").single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return String(data.id);
}

async function seedSchool(admin: SupabaseClient, organizationId: string, label: string) {
  const familyId = await insertId(admin, "families", {
    organization_id: organizationId,
    name: `Scope ${label} Family`,
    primary_email: `scope-${label}-${randomUUID()}@example.test`,
    notification_emails: [`scope-notify-${label}-${randomUUID()}@example.test`],
  });
  const guardianId = await insertId(admin, "guardians", {
    organization_id: organizationId,
    family_id: familyId,
    first_name: "Scope",
    last_name: label,
    email: `scope-guardian-${label}-${randomUUID()}@example.test`,
  });
  const studentId = await insertId(admin, "students", {
    organization_id: organizationId,
    family_id: familyId,
    first_name: "Scope",
    last_name: `${label} Kid`,
  });
  const staffMemberId = await insertId(admin, "staff_members", {
    organization_id: organizationId,
    first_name: "Scope",
    last_name: `${label} Teacher`,
    email: `scope-staff-${label}-${randomUUID()}@example.test`,
  });
  const threadId = await insertId(admin, "message_threads", {
    organization_id: organizationId,
    participant_signature: `scope-${label}-${randomUUID()}`,
  });
  const { error } = await admin.from("message_thread_participants").insert([
    { thread_id: threadId, organization_id: organizationId, participant_kind: "guardian", guardian_id: guardianId },
    { thread_id: threadId, organization_id: organizationId, participant_kind: "school_office" },
  ]);
  if (error) throw error;
  return { organizationId, familyId, guardianId, studentId, staffMemberId, threadId };
}

async function rejectsAsNotFound(promise: Promise<unknown>, label: string) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof PortalRouteError, `${label}: expected PortalRouteError`);
    assert.equal(error.status, 404, label);
    return true;
  });
}

describeIntegration("cross-school id scoping", () => {
  let admin: SupabaseClient;
  let home: SchoolSeed;
  let other: SchoolSeed;
  let otherOrganizationId: string;

  before(async () => {
    admin = createTestAdminClient();
    const { data: homeOrg, error } = await admin
      .from("organizations")
      .select("id")
      .eq("slug", TEST_ORG_SLUG)
      .single();
    if (error) throw error;

    otherOrganizationId = await insertId(admin, "organizations", {
      slug: `scope-other-${randomUUID().slice(0, 8)}`,
      name: "Scope Other School",
    });

    home = await seedSchool(admin, String(homeOrg.id), "home");
    other = await seedSchool(admin, otherOrganizationId, "other");
  });

  after(async () => {
    for (const seed of [home, other].filter(Boolean)) {
      await admin.from("message_thread_participants").delete().eq("thread_id", seed.threadId);
      await admin.from("message_threads").delete().eq("id", seed.threadId);
      await admin.from("staff_members").delete().eq("id", seed.staffMemberId);
      await admin.from("students").delete().eq("id", seed.studentId);
      await admin.from("guardians").delete().eq("id", seed.guardianId);
      await admin.from("families").delete().eq("id", seed.familyId);
    }
    await admin.from("organizations").delete().eq("id", otherOrganizationId);
  });

  it("recordBelongsToOrganization only accepts the school's own rows", async () => {
    assert.equal(await recordBelongsToOrganization(admin, "families", home.familyId, home.organizationId), true);
    assert.equal(await recordBelongsToOrganization(admin, "families", other.familyId, home.organizationId), false);
    assert.equal(await recordBelongsToOrganization(admin, "guardians", other.guardianId, home.organizationId), false);
    assert.equal(await recordBelongsToOrganization(admin, "staff_members", "not-a-uuid", home.organizationId), false);
    assert.equal(await recordBelongsToOrganization(admin, "families", "", home.organizationId), false);
  });

  it("an admin cannot open a thread with another school's guardian or staff member", async () => {
    await rejectsAsNotFound(
      resolveParticipantsForContact(
        admin,
        home.organizationId,
        { key: "g", kind: "guardian", guardianId: other.guardianId, name: "x" },
        { viewer: "admin" },
      ),
      "foreign guardian",
    );
    await rejectsAsNotFound(
      resolveParticipantsForContact(
        admin,
        home.organizationId,
        { key: "s", kind: "staff_member", staffMemberId: other.staffMemberId, name: "x" },
        { viewer: "admin" },
      ),
      "foreign staff member",
    );

    const own = await resolveParticipantsForContact(
      admin,
      home.organizationId,
      { key: "g", kind: "guardian", guardianId: home.guardianId, name: "x" },
      { viewer: "admin" },
    );
    assert.ok(
      own.some(
        (participant) =>
          participant.kind === "guardian" && participant.guardianId === home.guardianId,
      ),
    );
  });

  it("thread access rejects another school's thread", async () => {
    await rejectsAsNotFound(
      assertSchoolAdminCanAccessThread(admin, home.organizationId, other.threadId),
      "foreign thread",
    );
    await assertSchoolAdminCanAccessThread(admin, home.organizationId, home.threadId);
  });

  it("pickup contacts are empty for another school's family or a mismatched student", async () => {
    assert.deepEqual(
      await loadAttendancePickupContacts(admin, home.organizationId, other.studentId, other.familyId),
      [],
    );
    assert.deepEqual(
      await loadAttendancePickupContacts(admin, home.organizationId, home.studentId, other.familyId),
      [],
    );
  });

  it("family notification emails are empty for another school's family when scoped", async () => {
    assert.deepEqual(
      await loadFamilyNotificationEmails(admin, other.familyId, {
        organizationId: home.organizationId,
      }),
      [],
    );
    const own = await loadFamilyNotificationEmails(admin, home.familyId, {
      organizationId: home.organizationId,
    });
    assert.ok(own.length > 0, "own family still has recipients");
  });

  it("thread recipients ignore participants from another school", async () => {
    // Give the other school's guardian a login, so only the school scoping keeps them out.
    const { data: created, error: userError } = await admin.auth.admin.createUser({
      email: `scope-login-${randomUUID()}@example.test`,
      password: `Pw-${randomUUID()}`,
      email_confirm: true,
    });
    if (userError || !created.user) throw userError ?? new Error("createUser failed");
    const otherUserId = created.user.id;
    await admin.from("guardians").update({ user_id: otherUserId }).eq("id", other.guardianId);

    // A participant row pointing at another school's guardian (as an old IDOR could create).
    const { error } = await admin.from("message_thread_participants").insert({
      thread_id: home.threadId,
      organization_id: home.organizationId,
      participant_kind: "guardian",
      guardian_id: other.guardianId,
    });
    if (error) throw error;
    try {
      const recipients = await resolveThreadRecipients(
        admin,
        home.organizationId,
        home.threadId,
        randomUUID(),
      );
      assert.ok(
        !recipients.some((recipient) => recipient.userId === otherUserId),
        "another school's guardian is not a recipient",
      );
    } finally {
      await admin
        .from("message_thread_participants")
        .delete()
        .eq("thread_id", home.threadId)
        .eq("guardian_id", other.guardianId);
      await admin.from("guardians").update({ user_id: null }).eq("id", other.guardianId);
      await admin.auth.admin.deleteUser(otherUserId);
    }
  });

  it("loadOrganizationIdentity returns the stored name and slug", async () => {
    const identity = await loadOrganizationIdentity(admin, home.organizationId);
    assert.equal(identity.slug, TEST_ORG_SLUG);
    assert.ok(identity.name.length > 0);
  });
});
