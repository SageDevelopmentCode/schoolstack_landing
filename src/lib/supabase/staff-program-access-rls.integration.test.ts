import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import { listFamilyChildrenForHome } from "@/lib/admissions/parent-portal-access";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";

/**
 * Program-limited staff (20261202). A staff member set to "selected" programs reads
 * only those programs' learners, families, health items and events with their own
 * session. Everyone else reads exactly what they did before.
 *
 * School: Co-op (Cora) and Grades (Gus, Gia). Cora and Gus share the Shared family.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

type TestUser = { id: string; client: SupabaseClient };

async function createUser(admin: SupabaseClient, label: string): Promise<TestUser> {
  const email = `${label}-${randomUUID()}@example.test`;
  const password = `Pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("Program access RLS tests require NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: ws as never },
  });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

describeIntegration("staff program access RLS", () => {
  let admin: SupabaseClient;
  let orgId: string;
  let otherOrgId: string;
  let coopId: string;
  let gradesId: string;
  let otherProgramId: string;
  let sharedFamilyId: string;
  let gradesFamilyId: string;
  let coopApplicationFile: string;
  let gradesApplicationFile: string;
  const students: Record<string, string> = {};
  const staff: Record<string, string> = {};
  const users: Record<string, TestUser> = {};
  const bucketPaths: string[] = [];

  async function insert(table: string, values: Record<string, unknown>): Promise<string> {
    const { data, error } = await admin.from(table).insert(values).select("id").single();
    if (error || !data) throw new Error(`${table}: ${error?.message ?? "empty"}`);
    return String(data.id);
  }

  async function addStaff(label: string, role: string, org = orgId) {
    users[label] = await createUser(admin, `spa-${label}`);
    await insert("organization_memberships", {
      organization_id: org,
      user_id: users[label].id,
      role,
      status: "active",
    });
    staff[label] = await insert("staff_members", {
      organization_id: org,
      user_id: users[label].id,
      first_name: "Spa",
      last_name: label,
      email: `${label}-${randomUUID()}@example.test`,
    });
  }

  function setAccess(label: string, mode: string, programIds: string[], org = orgId) {
    return admin.rpc("set_staff_program_access", {
      p_organization_id: org,
      p_staff_member_id: staff[label],
      p_program_access: mode,
      p_program_ids: programIds,
    });
  }

  async function limit(label: string, programIds: string[]) {
    const { error } = await setAccess(label, "selected", programIds);
    if (error) throw new Error(error.message);
  }

  async function link(org: string, primary: TestUser, ...others: TestUser[]) {
    const groupId = await insert("organization_portal_account_link_groups", {
      organization_id: org,
      primary_user_id: primary.id,
    });
    for (const user of [primary, ...others]) {
      await insert("organization_portal_account_link_members", {
        organization_id: org,
        group_id: groupId,
        user_id: user.id,
      });
    }
  }

  async function names(user: TestUser): Promise<string[]> {
    const { data, error } = await user.client.from("students").select("first_name").eq("organization_id", orgId);
    assert.equal(error, null, error?.message);
    return (data ?? []).map((row) => String(row.first_name)).sort();
  }

  async function column(user: TestUser, table: string, field: string): Promise<string[]> {
    const { data, error } = await user.client.from(table).select(field).eq("organization_id", orgId);
    assert.equal(error, null, `${table}: ${error?.message}`);
    return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => String(row[field])).sort();
  }

  before(async () => {
    admin = createTestAdminClient();
    const suffix = randomUUID().slice(0, 8);
    orgId = await insert("organizations", { slug: `spa-${suffix}`, name: "Program Access School" });
    otherOrgId = await insert("organizations", { slug: `spa-other-${suffix}`, name: "Program Access Other" });
    coopId = await insert("programs", { organization_id: orgId, name: "Co-op", type: "school_year", status: "open", portal_slug: randomUUID() });
    gradesId = await insert("programs", { organization_id: orgId, name: "Grades", type: "school_year", status: "open", portal_slug: randomUUID() });
    otherProgramId = await insert("programs", {
      organization_id: otherOrgId,
      name: "Elsewhere",
      type: "school_year",
      status: "open",
      portal_slug: randomUUID(),
    });

    sharedFamilyId = await insert("families", { organization_id: orgId, name: "Shared" });
    gradesFamilyId = await insert("families", { organization_id: orgId, name: "GradesOnly" });

    for (const [name, familyId, programId] of [
      ["Cora", sharedFamilyId, coopId],
      ["Gus", sharedFamilyId, gradesId],
      ["Gia", gradesFamilyId, gradesId],
    ] as const) {
      students[name] = await insert("students", {
        organization_id: orgId,
        family_id: familyId,
        first_name: name,
        last_name: "Spa",
      });
      await insert("enrollments", {
        organization_id: orgId,
        student_id: students[name],
        program_id: programId,
        status: "enrolled",
      });
      await insert("student_health_items", {
        organization_id: orgId,
        student_id: students[name],
        item_type: "allergy",
        payload: { name },
      });
      const documentId = randomUUID();
      await insert("student_documents", {
        id: documentId,
        organization_id: orgId,
        student_id: students[name],
        title: name,
        category: "other",
        storage_path: `${orgId}/students/${students[name]}/${documentId}/x.pdf`,
        file_name: "x.pdf",
        mime_type: "application/pdf",
        size_bytes: 10,
        family_visible: false,
        staff_access: "all_staff",
      });
    }
    for (const familyId of [sharedFamilyId, gradesFamilyId]) {
      await insert("guardians", {
        organization_id: orgId,
        family_id: familyId,
        first_name: familyId === sharedFamilyId ? "SharedParent" : "GradesParent",
        last_name: "Spa",
      });
    }
    for (const [title, programId] of [
      ["Break", null],
      ["Co-op day", coopId],
      ["Grades day", gradesId],
    ] as const) {
      await insert("organization_events", {
        organization_id: orgId,
        title,
        event_date: "2030-01-01",
        is_all_day: true,
        event_type: "other",
        program_id: programId,
      });
    }

    await Promise.all([
      addStaff("limited", "teacher"),
      addStaff("whole", "teacher"),
      addStaff("boss", "admin"),
      addStaff("parentTeacher", "teacher"),
      addStaff("orphan", "staff"),
      addStaff("linkedLimited", "teacher"),
      addStaff("linkedAdmin", "admin"),
      addStaff("linkedTeacher", "teacher"),
    ]);
    await limit("limited", [coopId]);
    await limit("parentTeacher", [coopId]);
    await limit("linkedLimited", [coopId]);
    await limit("linkedTeacher", [coopId]);

    // parentTeacher is Gia's parent.
    await insert("guardians", {
      organization_id: orgId,
      family_id: gradesFamilyId,
      user_id: users.parentTeacher.id,
      first_name: "TeacherParent",
      last_name: "Spa",
    });
  });

  after(async () => {
    if (bucketPaths.length) await admin.storage.from("application-files").remove(bucketPaths);
    // Created by this file: removing the two schools cascades to everything in them.
    for (const id of [orgId, otherOrgId].filter(Boolean)) {
      await admin.from("students").delete().eq("organization_id", id);
      await admin.from("organizations").delete().eq("id", id);
    }
    await Promise.all(Object.values(users).map((user) => admin.auth.admin.deleteUser(user.id)));
  });

  it("limited staff read only their program's learners and families", async () => {
    assert.deepEqual(await names(users.limited), ["Cora"]);
    assert.deepEqual(await column(users.limited, "families", "name"), ["Shared"]);
    assert.deepEqual(await column(users.limited, "guardians", "first_name"), ["SharedParent"]);
    assert.deepEqual(await column(users.limited, "enrollments", "program_id"), [coopId]);
  });

  it("limited staff read only their program's health items and documents", async () => {
    assert.deepEqual(await column(users.limited, "student_health_items", "student_id"), [students.Cora]);
    assert.deepEqual(await column(users.limited, "student_documents", "title"), ["Cora"]);
  });

  it("limited staff see school-wide events and their own program's events", async () => {
    assert.deepEqual(await column(users.limited, "organization_events", "title"), ["Break", "Co-op day"]);
  });

  it("nothing changes for whole-school staff and admins", async () => {
    for (const user of [users.whole, users.boss]) {
      assert.deepEqual(await names(user), ["Cora", "Gia", "Gus"]);
      assert.deepEqual(await column(user, "organization_events", "title"), ["Break", "Co-op day", "Grades day"]);
      assert.equal((await column(user, "student_health_items", "id")).length, 3);
      assert.equal((await column(user, "families", "id")).length, 2);
    }
  });

  it("a limited teacher who is also a parent still sees their own child", async () => {
    assert.deepEqual(await names(users.parentTeacher), ["Cora", "Gia"]);
    assert.deepEqual(await column(users.parentTeacher, "organization_events", "title"), [
      "Break",
      "Co-op day",
      "Grades day",
    ]);
  });

  it("a limited login linked to an admin login isn't limited", async () => {
    assert.deepEqual(await names(users.linkedLimited), ["Cora"]);
    await link(orgId, users.linkedAdmin, users.linkedLimited);
    assert.deepEqual(await names(users.linkedLimited), ["Cora", "Gia", "Gus"]);
  });

  it("deleting a limited person's only program leaves them with nothing, not everything", async () => {
    const tempId = await insert("programs", {
      organization_id: orgId,
      name: "Temp",
      type: "school_year",
      status: "open",
      portal_slug: randomUUID(),
    });
    await limit("orphan", [tempId]);
    await admin.from("programs").delete().eq("id", tempId);
    assert.deepEqual(await names(users.orphan), []);
  });

  it("limited calendar managers can't add, edit or delete another program's event", async () => {
    await admin.from("organization_settings").upsert(
      {
        organization_id: orgId,
        schedule: { event_permissions: { roles: { teacher: true, staff: false }, staff_member_ids: [] } },
      },
      { onConflict: "organization_id" },
    );
    const event = (programId: string | null) => ({
      organization_id: orgId,
      title: "Added",
      event_date: "2030-02-01",
      is_all_day: true,
      event_type: "other",
      program_id: programId,
    });
    const { client } = users.limited;
    assert.ok((await client.from("organization_events").insert(event(gradesId))).error);
    const own = await client.from("organization_events").insert(event(coopId)).select("id").single();
    assert.equal(own.error, null, own.error?.message);
    assert.ok(
      (await client.from("organization_events").update({ program_id: gradesId }).eq("id", own.data!.id)).error,
      "moved an event into another program",
    );
    await client.from("organization_events").delete().eq("organization_id", orgId).eq("program_id", gradesId);
    assert.equal(
      (await admin.from("organization_events").select("id").eq("organization_id", orgId).eq("program_id", gradesId)).data
        ?.length,
      1,
    );
    await admin.from("organization_events").delete().eq("id", own.data!.id);
  });

  it("limited staff can't open another program's application files", async () => {
    for (const [name, programId, familyId] of [
      ["Cora", coopId, sharedFamilyId],
      ["Gia", gradesId, gradesFamilyId],
    ] as const) {
      const { data: form, error: formError } = await admin
        .from("application_form_versions")
        .insert({ organization_id: orgId, program_id: programId, title: name, version: name === "Cora" ? 1 : 2, status: "published" })
        .select("id")
        .single();
      if (formError) throw new Error(formError.message);
      const applicationId = await insert("applications", {
        organization_id: orgId,
        program_id: programId,
        form_version_id: form.id,
        family_id: familyId,
        student_id: students[name],
        status: "submitted",
      });
      const path = `${orgId}/applications/${applicationId}/${randomUUID()}.pdf`;
      const { error } = await admin.storage
        .from("application-files")
        .upload(path, new Blob(["%PDF-1.4"], { type: "application/pdf" }), { contentType: "application/pdf" });
      if (error) throw new Error(error.message);
      bucketPaths.push(path);
      await insert("application_files", {
        organization_id: orgId,
        application_id: applicationId,
        field_id: "f",
        file_name: "x.pdf",
        storage_path: path,
        mime_type: "application/pdf",
        size_bytes: 8,
      });
      if (name === "Cora") coopApplicationFile = path;
      else gradesApplicationFile = path;
    }
    const open = async (user: TestUser, path: string) =>
      Boolean((await user.client.storage.from("application-files").createSignedUrl(path, 60)).data?.signedUrl);
    assert.equal(await open(users.limited, coopApplicationFile), true);
    assert.equal(await open(users.limited, gradesApplicationFile), false);
    assert.equal(await open(users.whole, gradesApplicationFile), true);
    assert.deepEqual(await column(users.limited, "applications", "program_id"), [coopId]);
  });

  it("a limited teacher with a separate linked parent login still sees that login's children", async () => {
    const teacher = users.linkedTeacher;
    // Gia's parent, on a login of their own.
    const parent = (users.linkedParent = await createUser(admin, "spa-linkedParent"));
    await insert("organization_memberships", {
      organization_id: orgId,
      user_id: parent.id,
      role: "parent",
      status: "active",
    });
    await insert("guardians", {
      organization_id: orgId,
      family_id: gradesFamilyId,
      user_id: parent.id,
      first_name: "LinkedParent",
      last_name: "Spa",
    });
    const formId = await insert("application_form_versions", {
      organization_id: orgId,
      program_id: gradesId,
      title: "Linked",
      version: 3,
      status: "published",
    });
    const application = (values: Record<string, unknown>) =>
      insert("applications", {
        organization_id: orgId,
        program_id: gradesId,
        form_version_id: formId,
        ...values,
      });
    const giaApplication = await application({
      family_id: gradesFamilyId,
      student_id: students.Gia,
      status: "submitted",
      responses: { student_first_name: "Gia", student_last_name: "Spa" },
    });
    const parentDraft = await application({ created_by_user_id: parent.id, status: "draft" });
    const gusApplication = await application({
      family_id: sharedFamilyId,
      student_id: students.Gus,
      status: "submitted",
      responses: { student_first_name: "Gus", student_last_name: "Spa" },
    });
    // Cora is in the teacher's program; her place in another program stays hidden.
    const coraGrades = await insert("enrollments", {
      organization_id: orgId,
      student_id: students.Cora,
      program_id: gradesId,
      status: "enrolled",
    });
    const visible = async (ids: string[]) => {
      const { data, error } = await teacher.client.from("applications").select("id").in("id", ids);
      assert.equal(error, null, error?.message);
      return (data ?? []).map((row) => String(row.id)).sort();
    };
    const applicationIds = [giaApplication, parentDraft, gusApplication];

    assert.deepEqual(await names(teacher), ["Cora"]);
    assert.deepEqual(await visible(applicationIds), []);

    // Linked at another school only: nothing changes here.
    await link(otherOrgId, parent, teacher);
    assert.deepEqual(await names(teacher), ["Cora"]);
    assert.deepEqual(await visible(applicationIds), []);

    await link(orgId, parent, teacher);
    assert.deepEqual(await names(teacher), ["Cora", "Gia"]);
    assert.deepEqual(await column(teacher, "families", "name"), ["GradesOnly", "Shared"]);
    assert.ok((await column(teacher, "guardians", "first_name")).includes("LinkedParent"));
    assert.deepEqual(
      await column(teacher, "student_health_items", "student_id"),
      [students.Cora, students.Gia].sort(),
    );
    assert.deepEqual(
      await column(teacher, "enrollments", "student_id"),
      [students.Cora, students.Gia].sort(),
    );
    assert.ok(!(await column(teacher, "enrollments", "id")).includes(coraGrades));
    assert.deepEqual(await visible(applicationIds), [giaApplication, parentDraft].sort());
    assert.deepEqual(await column(teacher, "organization_events", "title"), ["Break", "Co-op day", "Grades day"]);

    // What the parent Children page loads with this login.
    const children = await listFamilyChildrenForHome(teacher.client, orgId, teacher.id);
    assert.deepEqual(
      children.map((child) => [child.studentId, child.enrolledPrograms?.map((program) => program.programId)]),
      [[students.Gia, [gradesId]]],
    );

    await admin.from("enrollments").delete().eq("id", coraGrades);
  });

  it("set_staff_program_access rejects bad input and can't be called by staff", async () => {
    assert.match((await setAccess("whole", "selected", [])).error?.message ?? "", /no_programs/);
    assert.match((await setAccess("whole", "selected", [otherProgramId])).error?.message ?? "", /invalid_program/);
    assert.match((await setAccess("whole", "some", [coopId])).error?.message ?? "", /invalid_mode/);
    assert.match((await setAccess("whole", "all", [], otherOrgId)).error?.message ?? "", /staff_not_found/);

    const { error } = await users.limited.client.rpc("set_staff_program_access", {
      p_organization_id: orgId,
      p_staff_member_id: staff.limited,
      p_program_access: "all",
      p_program_ids: [],
    });
    assert.equal(error?.code, "42501");

    // No direct writes either.
    await users.limited.client.from("staff_members").update({ program_access: "all" }).eq("id", staff.limited);
    const { error: insertError } = await users.limited.client
      .from("staff_program_access")
      .insert({ organization_id: orgId, staff_member_id: staff.limited, program_id: gradesId });
    assert.ok(insertError);
    assert.deepEqual(await names(users.limited), ["Cora"]);
  });

  it("switching back to the whole school restores access", async () => {
    await limit("whole", [coopId]);
    assert.deepEqual(await names(users.whole), ["Cora"]);
    assert.equal((await setAccess("whole", "all", [])).error, null);
    assert.deepEqual(await names(users.whole), ["Cora", "Gia", "Gus"]);
  });
});
