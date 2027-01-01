import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countAssignedFamiliesForTeacher } from "@/lib/classroom-signups/audience";
import { loadTeacherClassroomOptions } from "@/lib/classroom-signups/load-teacher-classrooms";
import { ClassroomSignupScopeError, publishClassroomSignup } from "@/lib/classroom-signups/mutations";
import { resolveParticipantsForContact } from "@/lib/messages/api-helpers";
import { listTeacherMessageContacts } from "@/lib/messages/contacts";
import { mergeFeatures } from "@/lib/organization-settings/merge";
import {
  assertStudentEligibleForAttendance,
  loadAttendanceRoster,
} from "@/lib/school-admin/attendance/attendance-roster";
import { assertCanManageEventPrograms, OrganizationEventManageAuthError } from "@/lib/school-events/event-manage-access";
import { listEventsForOrg } from "@/lib/school-events/events";
import { assertTeacherCanOpenStudentAttendance } from "@/lib/school-teacher/attendance/require-teacher-attendance-access";
import { loadTeacherFormFamilyOptions } from "@/lib/school-teacher/forms-documents/load-form-family-options";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import { addStaffPortalAccess, listStaffMembers, updateStaffMember } from "./staff-members";
import {
  eventAudienceForStaffScope,
  isStudentInStaffScope,
  loadStaffProgramScope,
  resolveScopedTeacherFeatures,
  scopedProgramIds,
} from "./staff-program-scope";

/**
 * Server code that reads with the service role skips the database rules, so it has to apply
 * a staff member's program limit itself. Every learner here is assigned to both teachers:
 * the limit must win over an assignment.
 *
 * School: Co-op (Cora) and Grades (Gus, Gia). Cora and Gus share the Shared family.
 */
const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

const TODAY = new Date().toISOString().slice(0, 10);
const FEATURES = { parent: { portal: true, attendance: true }, teacher: { attendance: true } };

describeIntegration("staff program access in service-role code", () => {
  let admin: SupabaseClient;
  let orgId: string;
  let coopId: string;
  let gradesId: string;
  let limitedId: string;
  let wholeId: string;
  let limitedUserId: string;
  let sharedGuardianId: string;
  let gradesGuardianId: string;
  let coopClassroomId: string;
  let gradesClassroomId: string;
  const students: Record<string, string> = {};
  const userIds: string[] = [];

  async function insert(table: string, values: Record<string, unknown>): Promise<string> {
    const { data, error } = await admin.from(table).insert(values).select("id").single();
    if (error || !data) throw new Error(`${table}: ${error?.message ?? "empty"}`);
    return String(data.id);
  }

  async function addTeacher(label: string, programIds?: string[]) {
    const member = await addStaffPortalAccess(admin, {
      organizationId: orgId,
      email: `spa-${label}-${randomUUID()}@example.test`,
      firstName: "Spa",
      lastName: label,
      roleTitle: "Teacher",
      portalRole: "teacher",
      programAccess: programIds ? { programAccess: "selected", programIds } : undefined,
    });
    userIds.push(member.userId!);
    return member;
  }

  before(async () => {
    admin = createTestAdminClient();
    orgId = await insert("organizations", { slug: `spa-srv-${randomUUID().slice(0, 8)}`, name: "Scope School" });
    const { error: settingsError } = await admin
      .from("organization_settings")
      .upsert({ organization_id: orgId, features: FEATURES }, { onConflict: "organization_id" });
    if (settingsError) throw settingsError;

    const program = { organization_id: orgId, type: "school_year", status: "open" };
    coopId = await insert("programs", { ...program, name: "Co-op", portal_slug: randomUUID() });
    gradesId = await insert("programs", { ...program, name: "Grades", portal_slug: randomUUID() });

    const limited = await addTeacher("Limited", [coopId]);
    limitedId = limited.id;
    limitedUserId = limited.userId!;
    wholeId = (await addTeacher("Whole")).id;

    const sharedFamily = await insert("families", { organization_id: orgId, name: "Shared" });
    const gradesFamily = await insert("families", { organization_id: orgId, name: "GradesOnly" });
    const guardian = { organization_id: orgId, last_name: "Spa" };
    sharedGuardianId = await insert("guardians", { ...guardian, family_id: sharedFamily, first_name: "Shay" });
    gradesGuardianId = await insert("guardians", { ...guardian, family_id: gradesFamily, first_name: "Greer" });
    coopClassroomId = await insert("classrooms", { organization_id: orgId, name: "Co-op room", program_id: coopId });
    gradesClassroomId = await insert("classrooms", { organization_id: orgId, name: "Grades room", program_id: gradesId });

    for (const [name, familyId, programId, classroomId] of [
      ["Cora", sharedFamily, coopId, coopClassroomId],
      ["Gus", sharedFamily, gradesId, gradesClassroomId],
      ["Gia", gradesFamily, gradesId, gradesClassroomId],
    ] as const) {
      students[name] = await insert("students", {
        organization_id: orgId,
        family_id: familyId,
        first_name: name,
        last_name: "Spa",
      });
      const enrollmentId = await insert("enrollments", {
        organization_id: orgId,
        student_id: students[name],
        program_id: programId,
        status: "enrolled",
      });
      const { error } = await admin
        .from("enrollment_classrooms")
        .insert({ organization_id: orgId, enrollment_id: enrollmentId, classroom_id: classroomId });
      if (error) throw error;
      for (const staffMemberId of [limitedId, wholeId]) {
        const { error: assignError } = await admin
          .from("student_teacher_assignments")
          .insert({ organization_id: orgId, student_id: students[name], staff_member_id: staffMemberId });
        if (assignError) throw assignError;
      }
    }

    for (const [title, programId] of [
      ["Break", null],
      ["Co-op day", coopId],
      ["Grades day", gradesId],
    ]) {
      await insert("organization_events", {
        organization_id: orgId,
        title,
        event_date: TODAY,
        is_all_day: true,
        event_type: "other",
        program_id: programId,
      });
    }
  });

  after(async () => {
    if (!admin) return;
    if (orgId) await admin.from("organizations").delete().eq("id", orgId);
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  const scopeOf = (staffMemberId: string) => loadStaffProgramScope(admin, orgId, staffMemberId);

  it("saves the limit when adding someone, and the whole school when it isn't mentioned", async () => {
    assert.deepEqual(await scopeOf(limitedId), { mode: "selected", programIds: [coopId] });
    assert.deepEqual(await scopeOf(wholeId), { mode: "all" });

    const byId = new Map((await listStaffMembers(admin, orgId)).map((member) => [member.id, member]));
    assert.equal(byId.get(limitedId)?.programAccess, "selected");
    assert.deepEqual(byId.get(limitedId)?.programIds, [coopId]);
    assert.equal(byId.get(wholeId)?.programAccess, "all");
  });

  it("keeps the limit when an edit doesn't mention it", async () => {
    const edited = await updateStaffMember(admin, {
      organizationId: orgId,
      staffMemberId: limitedId,
      roleTitle: "Co-op Teacher",
    });
    assert.equal(edited.programAccess, "selected");
    assert.deepEqual(await scopeOf(limitedId), { mode: "selected", programIds: [coopId] });
  });

  it("changes only program access when that is all an edit sends", async () => {
    const change = (programIds: string[]) =>
      updateStaffMember(admin, {
        organizationId: orgId,
        staffMemberId: wholeId,
        programAccess: programIds.length
          ? { programAccess: "selected", programIds }
          : { programAccess: "all", programIds: [] },
      });
    const limited = await change([gradesId]);
    assert.deepEqual(limited.programIds, [gradesId]);
    assert.equal(limited.roleTitle, "Teacher");
    await assert.rejects(() => change([randomUUID()]), /isn't at this school/);
    assert.deepEqual(await scopeOf(wholeId), { mode: "selected", programIds: [gradesId] });
    assert.equal((await change([])).programAccess, "all");
  });

  it("limits the attendance roster and who can be marked", async () => {
    const roster = async (staffMemberId: string) => {
      const programIds = scopedProgramIds(await scopeOf(staffMemberId));
      const { students: rows } = await loadAttendanceRoster(admin, orgId, TODAY, { programIds });
      return rows.map((row) => row.firstName).sort();
    };
    assert.deepEqual(await roster(limitedId), ["Cora"]);
    assert.deepEqual(await roster(wholeId), ["Cora", "Gia", "Gus"]);

    const programIds = [coopId];
    await assertStudentEligibleForAttendance(admin, orgId, students.Cora, TODAY, { programIds });
    await assert.rejects(
      () => assertStudentEligibleForAttendance(admin, orgId, students.Gus, TODAY, { programIds }),
      /not eligible/,
    );
  });

  it("blocks attendance history and pickup contacts of other programs", async () => {
    const scope = await scopeOf(limitedId);
    await assertTeacherCanOpenStudentAttendance(admin, orgId, scope, students.Cora);
    await assert.rejects(() => assertTeacherCanOpenStudentAttendance(admin, orgId, scope, students.Gus));
    assert.equal(await isStudentInStaffScope(admin, orgId, await scopeOf(wholeId), students.Gus), true);
  });

  it("hides attendance when the program doesn't take it", async () => {
    const { error } = await admin
      .from("programs")
      .update({ parent_portal_settings: { mode: "isolated", features: { attendance: false } } })
      .eq("id", coopId);
    assert.equal(error, null);
    const features = mergeFeatures(FEATURES);
    assert.equal(features.teacher.attendance, true);
    const scoped = await resolveScopedTeacherFeatures(admin, orgId, features, await scopeOf(limitedId));
    assert.equal(scoped.teacher.attendance, false);
    await admin.from("programs").update({ parent_portal_settings: {} }).eq("id", coopId);
  });

  it("lists the shared family's parent without naming the sibling", async () => {
    const limited = await listTeacherMessageContacts(admin, orgId, limitedId);
    assert.deepEqual(limited.map((contact) => contact.guardianId), [sharedGuardianId]);
    assert.ok(!JSON.stringify(limited).includes("Gus"));
    assert.ok(!JSON.stringify(limited).includes(students.Gus));

    const whole = await listTeacherMessageContacts(admin, orgId, wholeId);
    assert.deepEqual(whole.map((contact) => contact.guardianId).sort(), [sharedGuardianId, gradesGuardianId].sort());
    assert.ok(JSON.stringify(whole).includes("Gus"));
  });

  it("only starts threads with families in scope", async () => {
    const start = (staffMemberId: string, guardianId: string) =>
      resolveParticipantsForContact(
        admin,
        orgId,
        { key: `guardian:${guardianId}`, kind: "guardian", guardianId, name: "Parent" },
        { staffMemberId, viewer: "teacher" },
      );
    await start(limitedId, sharedGuardianId);
    await start(wholeId, gradesGuardianId);
    await assert.rejects(() => start(limitedId, gradesGuardianId), /assigned students/);
  });

  it("limits calendar reads and event edits", async () => {
    const titles = async (staffMemberId: string) =>
      (
        await listEventsForOrg(admin, orgId, {
          audienceScope: eventAudienceForStaffScope(await scopeOf(staffMemberId)),
        })
      )
        .map((event) => event.title)
        .sort();
    assert.deepEqual(await titles(limitedId), ["Break", "Co-op day"]);
    assert.deepEqual(await titles(wholeId), ["Break", "Co-op day", "Grades day"]);

    const edit = (programIds: (string | null)[]) =>
      assertCanManageEventPrograms(admin, { organizationId: orgId, userId: limitedUserId, programIds });
    await edit([null, coopId]);
    await assert.rejects(() => edit([gradesId]), OrganizationEventManageAuthError);
    await assert.rejects(() => edit([gradesId, coopId]), OrganizationEventManageAuthError);
  });

  it("limits classrooms, signups and form families", async () => {
    const rooms = async (staffMemberId: string) =>
      (await loadTeacherClassroomOptions(admin, orgId, staffMemberId)).map((room) => room.name);
    assert.deepEqual(await rooms(limitedId), ["Co-op room"]);
    assert.deepEqual(await rooms(wholeId), ["Co-op room", "Grades room"]);

    assert.equal(await countAssignedFamiliesForTeacher(admin, orgId, limitedId), 1);
    assert.equal(await countAssignedFamiliesForTeacher(admin, orgId, wholeId), 2);

    const families = await loadTeacherFormFamilyOptions(admin, orgId, limitedId);
    assert.deepEqual(families.map((family) => family.studentNames), [["Cora Spa"]]);

    const publish = (staffMemberId: string, classroomId: string) =>
      publishClassroomSignup(admin, orgId, staffMemberId, {
        title: "Snacks",
        description: "",
        signupType: "time_slots",
        audience: "classrooms",
        classroomId: null,
        classroomIds: [classroomId],
        classroomName: null,
        responseDeadline: null,
        config: {},
        status: "draft",
      });
    await publish(limitedId, coopClassroomId);
    await publish(wholeId, gradesClassroomId);
    await assert.rejects(() => publish(limitedId, gradesClassroomId), ClassroomSignupScopeError);
  });

  it("sees nothing, not everything, once the last program is deleted", async () => {
    const { error } = await admin.from("programs").delete().eq("id", coopId);
    assert.equal(error, null, error?.message);
    assert.deepEqual(await scopeOf(limitedId), { mode: "selected", programIds: [] });
    assert.deepEqual(await listTeacherMessageContacts(admin, orgId, limitedId), []);
    const { students: rows } = await loadAttendanceRoster(admin, orgId, TODAY, { programIds: [] });
    assert.deepEqual(rows, []);
  });
});
