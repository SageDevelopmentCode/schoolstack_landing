import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import { TEST_ORG_SLUG } from "../../../e2e/helpers/constants";

/**
 * Student documents (20261195): who can read a document with their own
 * session. Families see only what's shared with them for their own child;
 * staff follow each document's staff rule; other schools see nothing.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

type TestUser = { id: string; client: SupabaseClient };

async function createUser(admin: SupabaseClient, label: string): Promise<TestUser> {
  const email = `${label}-${randomUUID()}@example.test`;
  const password = `Pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("Student document RLS tests require NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws as never },
  });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

async function mustId(
  result: PromiseLike<{ data: { id: unknown } | null; error: { message: string } | null }>,
): Promise<string> {
  const { data, error } = await result;
  if (error || !data) throw new Error(error?.message ?? "empty result");
  return String(data.id);
}

describeIntegration("student documents RLS", () => {
  let admin: SupabaseClient;
  let organizationId: string;
  let otherOrganizationId: string;
  let familyId: string;
  let otherFamilyId: string;
  let studentId: string;
  let otherStudentId: string;
  let parent: TestUser;
  let otherParent: TestUser;
  let assignedTeacher: TestUser;
  let unassignedTeacher: TestUser;
  let selectedTeacher: TestUser;
  let outsideTeacher: TestUser;
  // Admin at the other school who also teaches at this one.
  let crossAdmin: TestUser;
  let crossAdminStaffId: string;
  let outsideFamilyId: string;
  let outsideStudentId: string;
  const outsideDocIds: string[] = [];
  const staffIds: string[] = [];
  const users: TestUser[] = [];
  const docs: Record<string, string> = {};

  async function addMembership(orgId: string, user: TestUser, role: string) {
    const { error } = await admin
      .from("organization_memberships")
      .insert({ organization_id: orgId, user_id: user.id, role, status: "active" });
    if (error) throw new Error(error.message);
  }

  async function addStaff(orgId: string, user: TestUser, label: string): Promise<string> {
    const id = await mustId(
      admin
        .from("staff_members")
        .insert({
          organization_id: orgId,
          user_id: user.id,
          first_name: "Doc",
          last_name: label,
          email: `doc-${label}-${randomUUID()}@example.test`,
        })
        .select("id")
        .single(),
    );
    staffIds.push(id);
    return id;
  }

  async function addDocument(
    key: string,
    values: { familyVisible: boolean; staffAccess: string; archived?: boolean; student?: string },
  ) {
    const id = randomUUID();
    const target = values.student ?? studentId;
    const { error } = await admin.from("student_documents").insert({
      id,
      organization_id: organizationId,
      student_id: target,
      title: `Doc ${key}`,
      category: "education_plan",
      storage_path: `${organizationId}/students/${target}/${id}/x_${key}.pdf`,
      file_name: `${key}.pdf`,
      mime_type: "application/pdf",
      size_bytes: 1024,
      family_visible: values.familyVisible,
      staff_access: values.staffAccess,
      shared_with_family_at: values.familyVisible ? new Date().toISOString() : null,
      archived_at: values.archived ? new Date().toISOString() : null,
    });
    if (error) throw new Error(error.message);
    docs[key] = id;
    return id;
  }

  before(async () => {
    admin = createTestAdminClient();
    organizationId = await mustId(admin.from("organizations").select("id").eq("slug", TEST_ORG_SLUG).maybeSingle());
    otherOrganizationId = await mustId(
      admin
        .from("organizations")
        .insert({ slug: `doc-rls-${randomUUID().slice(0, 8)}`, name: "Doc RLS Other School" })
        .select("id")
        .single(),
    );

    parent = await createUser(admin, "doc-parent");
    otherParent = await createUser(admin, "doc-other-parent");
    assignedTeacher = await createUser(admin, "doc-assigned");
    unassignedTeacher = await createUser(admin, "doc-unassigned");
    selectedTeacher = await createUser(admin, "doc-selected");
    outsideTeacher = await createUser(admin, "doc-outside");
    crossAdmin = await createUser(admin, "doc-cross-admin");
    users.push(parent, otherParent, assignedTeacher, unassignedTeacher, selectedTeacher, outsideTeacher, crossAdmin);

    familyId = await mustId(
      admin.from("families").insert({ organization_id: organizationId, name: "Doc Family" }).select("id").single(),
    );
    otherFamilyId = await mustId(
      admin.from("families").insert({ organization_id: organizationId, name: "Doc Other Family" }).select("id").single(),
    );
    for (const [user, fam] of [
      [parent, familyId],
      [otherParent, otherFamilyId],
    ] as const) {
      const { error } = await admin.from("guardians").insert({
        organization_id: organizationId,
        family_id: fam,
        user_id: user.id,
        first_name: "Parent",
        last_name: "DocTest",
      });
      if (error) throw new Error(error.message);
      await addMembership(organizationId, user, "parent");
    }

    studentId = await mustId(
      admin
        .from("students")
        .insert({ organization_id: organizationId, family_id: familyId, first_name: "Ada", last_name: "DocTest" })
        .select("id")
        .single(),
    );
    otherStudentId = await mustId(
      admin
        .from("students")
        .insert({ organization_id: organizationId, family_id: otherFamilyId, first_name: "Ben", last_name: "DocTest" })
        .select("id")
        .single(),
    );

    for (const user of [assignedTeacher, unassignedTeacher, selectedTeacher]) {
      await addMembership(organizationId, user, "teacher");
    }
    await addMembership(otherOrganizationId, outsideTeacher, "teacher");

    const assignedStaffId = await addStaff(organizationId, assignedTeacher, "Assigned");
    await addStaff(organizationId, unassignedTeacher, "Unassigned");
    const selectedStaffId = await addStaff(organizationId, selectedTeacher, "Selected");
    await addStaff(otherOrganizationId, outsideTeacher, "Outside");

    await addMembership(otherOrganizationId, crossAdmin, "admin");
    await addMembership(organizationId, crossAdmin, "teacher");
    crossAdminStaffId = await addStaff(organizationId, crossAdmin, "CrossAdmin");
    outsideFamilyId = await mustId(
      admin.from("families").insert({ organization_id: otherOrganizationId, name: "Doc Outside Family" }).select("id").single(),
    );
    outsideStudentId = await mustId(
      admin
        .from("students")
        .insert({
          organization_id: otherOrganizationId,
          family_id: outsideFamilyId,
          first_name: "Cy",
          last_name: "DocTest",
        })
        .select("id")
        .single(),
    );

    const { error: assignError } = await admin.from("student_teacher_assignments").insert({
      organization_id: organizationId,
      student_id: studentId,
      staff_member_id: assignedStaffId,
    });
    if (assignError) throw new Error(assignError.message);

    await addDocument("sharedTeachers", { familyVisible: true, staffAccess: "assigned_teachers" });
    await addDocument("hiddenAllStaff", { familyVisible: false, staffAccess: "all_staff" });
    await addDocument("sharedSelected", { familyVisible: true, staffAccess: "selected_staff" });
    await addDocument("adminsOnly", { familyVisible: false, staffAccess: "admins_only" });
    await addDocument("archived", { familyVisible: true, staffAccess: "all_staff", archived: true });
    await addDocument("otherChild", { familyVisible: true, staffAccess: "all_staff", student: otherStudentId });

    const { error: accessError } = await admin
      .from("student_document_staff_access")
      .insert({ organization_id: organizationId, document_id: docs.sharedSelected, staff_member_id: selectedStaffId });
    if (accessError) throw new Error(accessError.message);
  });

  after(async () => {
    const ids = [...Object.values(docs), ...outsideDocIds];
    if (ids.length) {
      await admin.from("student_document_acknowledgements").delete().in("document_id", ids);
      await admin.from("student_document_staff_access").delete().in("document_id", ids);
      await admin.from("student_documents").delete().in("id", ids);
    }
    await admin.from("student_teacher_assignments").delete().eq("student_id", studentId);
    await admin.from("students").delete().in("id", [studentId, otherStudentId, outsideStudentId].filter(Boolean));
    await admin.from("staff_members").delete().in("id", staffIds);
    await admin.from("guardians").delete().in("family_id", [familyId, otherFamilyId].filter(Boolean));
    await admin.from("families").delete().in("id", [familyId, otherFamilyId, outsideFamilyId].filter(Boolean));
    for (const user of users) {
      await admin.from("organization_memberships").delete().eq("user_id", user.id);
      await admin.auth.admin.deleteUser(user.id);
    }
    if (otherOrganizationId) await admin.from("organizations").delete().eq("id", otherOrganizationId);
  });

  async function visibleKeys(user: TestUser): Promise<string[]> {
    const { data, error } = await user.client.from("student_documents").select("id").in("id", Object.values(docs));
    assert.equal(error, null, error?.message);
    const byId = new Map(Object.entries(docs).map(([key, id]) => [id, key]));
    return (data ?? []).map((row) => byId.get(String(row.id))!).sort();
  }

  it("a guardian sees only shared, active documents for their own child", async () => {
    assert.deepEqual(await visibleKeys(parent), ["sharedSelected", "sharedTeachers"]);
    assert.deepEqual(await visibleKeys(otherParent), ["otherChild"]);
  });

  it("staff follow each document's staff rule", async () => {
    assert.deepEqual(await visibleKeys(assignedTeacher), ["hiddenAllStaff", "otherChild", "sharedTeachers"]);
    assert.deepEqual(await visibleKeys(unassignedTeacher), ["hiddenAllStaff", "otherChild"]);
    assert.deepEqual(await visibleKeys(selectedTeacher), ["hiddenAllStaff", "otherChild", "sharedSelected"]);
  });

  it("another school's staff see nothing", async () => {
    assert.deepEqual(await visibleKeys(outsideTeacher), []);
  });

  it("staff can't read the selected-staff list or acknowledgements", async () => {
    const { data, error } = await selectedTeacher.client
      .from("student_document_staff_access")
      .select("document_id")
      .eq("document_id", docs.sharedSelected);
    assert.equal(error, null);
    assert.equal(data?.length ?? 0, 0);
  });

  it("a guardian can acknowledge a shared document but not a hidden or archived one", async () => {
    const insertAck = (documentId: string) =>
      parent.client.from("student_document_acknowledgements").insert({
        document_id: documentId,
        organization_id: organizationId,
        family_id: familyId,
        user_id: parent.id,
        acknowledged_by_name: "Parent DocTest",
      });

    const ok = await insertAck(docs.sharedTeachers);
    assert.equal(ok.error, null, ok.error?.message);

    for (const key of ["hiddenAllStaff", "archived", "otherChild"]) {
      const denied = await insertAck(docs[key]);
      assert.ok(denied.error, `guardian acknowledged ${key}`);
    }

    const { data } = await parent.client
      .from("student_document_acknowledgements")
      .select("document_id")
      .in("document_id", Object.values(docs));
    assert.deepEqual((data ?? []).map((row) => row.document_id), [docs.sharedTeachers]);

    const { data: otherView } = await otherParent.client
      .from("student_document_acknowledgements")
      .select("document_id")
      .in("document_id", Object.values(docs));
    assert.equal(otherView?.length ?? 0, 0);
  });

  it("a guardian can't acknowledge on someone else's behalf", async () => {
    const { error } = await parent.client.from("student_document_acknowledgements").insert({
      document_id: docs.sharedSelected,
      organization_id: organizationId,
      family_id: familyId,
      user_id: otherParent.id,
    });
    assert.ok(error);
  });

  it("guardians and teachers can't change documents", async () => {
    for (const user of [parent, assignedTeacher]) {
      const { data } = await user.client
        .from("student_documents")
        .update({ family_visible: true, staff_access: "all_staff" })
        .eq("id", docs.adminsOnly)
        .select("id");
      assert.equal(data?.length ?? 0, 0);
    }
    const { data: unchanged } = await admin
      .from("student_documents")
      .select("family_visible, staff_access")
      .eq("id", docs.adminsOnly)
      .single();
    assert.deepEqual(unchanged, { family_visible: false, staff_access: "admins_only" });
  });

  it("only admins can touch the storage bucket", async () => {
    const path = `${organizationId}/students/${studentId}/${docs.sharedTeachers}/x_sharedTeachers.pdf`;
    for (const user of [parent, assignedTeacher]) {
      const { error } = await user.client.storage
        .from("student-documents")
        .upload(`${organizationId}/students/${studentId}/${randomUUID()}/x.pdf`, new Blob(["%PDF-1.4"]), {
          contentType: "application/pdf",
        });
      assert.ok(error, "non-admin uploaded a student document");
      const signed = await user.client.storage.from("student-documents").createSignedUrl(path, 60);
      assert.ok(signed.error || !signed.data?.signedUrl, "non-admin signed a student document URL");
    }
  });
  describe("an admin of another school who also teaches here", () => {
    function outsideDocument(overrides: { student?: string; storagePath?: string } = {}) {
      const id = randomUUID();
      const target = overrides.student ?? outsideStudentId;
      outsideDocIds.push(id);
      return {
        id,
        organization_id: otherOrganizationId,
        student_id: target,
        title: "Cross-school doc",
        category: "other",
        storage_path: overrides.storagePath ?? `${otherOrganizationId}/students/${target}/${id}/x_cross.pdf`,
        file_name: "cross.pdf",
        mime_type: "application/pdf",
        size_bytes: 10,
        family_visible: false,
        staff_access: "admins_only",
      };
    }

    it("can't grant themself selected-staff access to this school's document", async () => {
      const { error } = await crossAdmin.client.from("student_document_staff_access").insert({
        organization_id: otherOrganizationId,
        document_id: docs.adminsOnly,
        staff_member_id: crossAdminStaffId,
      });
      assert.ok(error, "cross-school access row was accepted");
      assert.equal((await visibleKeys(crossAdmin)).includes("adminsOnly"), false);
    });

    it("still can't read the document through an access row from another school", async () => {
      await admin.from("student_documents").update({ staff_access: "selected_staff" }).eq("id", docs.adminsOnly);
      try {
        const { error: injectError } = await admin.from("student_document_staff_access").insert({
          organization_id: otherOrganizationId,
          document_id: docs.adminsOnly,
          staff_member_id: crossAdminStaffId,
        });
        assert.equal(injectError, null, injectError?.message);
        assert.equal((await visibleKeys(crossAdmin)).includes("adminsOnly"), false);
      } finally {
        await admin.from("student_document_staff_access").delete().eq("document_id", docs.adminsOnly);
        await admin.from("student_documents").update({ staff_access: "admins_only" }).eq("id", docs.adminsOnly);
      }
    });

    it("can't attach a document to this school's student", async () => {
      const { error } = await crossAdmin.client
        .from("student_documents")
        .insert(outsideDocument({ student: studentId }));
      assert.ok(error, "document for another school's student was accepted");
    });

    it("can't point a document at this school's files", async () => {
      const stolenPath = `${organizationId}/students/${studentId}/${docs.adminsOnly}/x_adminsOnly.pdf`;
      const { error } = await crossAdmin.client
        .from("student_documents")
        .insert(outsideDocument({ storagePath: stolenPath }));
      assert.ok(error, "document pointing at another school's file was accepted");
    });

    it("can still add a document for their own school", async () => {
      const { error } = await crossAdmin.client.from("student_documents").insert(outsideDocument());
      assert.equal(error, null, error?.message);
    });
  });
});
