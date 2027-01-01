import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  countAssignedFamiliesForTeacher,
  isFamilyInSignupAudience,
  resolveAudienceFamilyIds,
} from "@/lib/classroom-signups/audience";
import { loadTeacherClassroomSignupsPageData } from "@/lib/classroom-signups/load-classroom-signups-page-data";
import {
  getParentVisibleClassroomSignup,
  listParentVisibleSignupIds,
  loadParentClassroomSignupsPageData,
} from "@/lib/classroom-signups/load-parent-signups";
import { loadTeacherClassroomOptions } from "@/lib/classroom-signups/load-teacher-classrooms";
import {
  ClassroomSignupScopeError,
  publishClassroomSignup,
  upsertClassroomSignupResponse,
  withdrawClassroomSignupResponse,
} from "@/lib/classroom-signups/mutations";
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
import { loadTeacherFormsDocumentsPageData } from "@/lib/school-teacher/forms-documents/load-forms-documents-page-data";
import { getTeacherParentFormById } from "@/lib/school-teacher/forms-documents/load-teacher-forms";
import {
  publishTeacherParentForm,
  updateTeacherParentForm,
} from "@/lib/school-teacher/forms-documents/mutations";
import { sendTeacherParentFormPublishedNotifications } from "@/lib/school-teacher/forms-documents/teacher-parent-form-notifications";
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
  let sharedFamilyId: string;
  let gradesFamilyId: string;
  let sharedClassroomId: string;
  const enrollmentIds: string[] = [];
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
    sharedFamilyId = sharedFamily;
    gradesFamilyId = gradesFamily;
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
      enrollmentIds.push(enrollmentId);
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

  describe("in a shared classroom", () => {
    before(async () => {
      sharedClassroomId = await insert("classrooms", { organization_id: orgId, name: "Shared room" });
      for (const enrollment_id of enrollmentIds) {
        const { error } = await admin
          .from("enrollment_classrooms")
          .insert({ organization_id: orgId, enrollment_id, classroom_id: sharedClassroomId });
        if (error) throw error;
      }
      for (const staff_member_id of [limitedId, wholeId]) {
        await insert("classroom_staff_assignments", {
          organization_id: orgId,
          classroom_id: sharedClassroomId,
          staff_member_id,
        });
      }
    });

    const publishSignup = (
      staffMemberId: string,
      audience: "classroom" | "classrooms" = "classrooms",
    ) =>
      publishClassroomSignup(admin, orgId, staffMemberId, {
        title: "Shared snacks",
        description: "",
        signupType: "time_slots",
        audience,
        classroomId: audience === "classroom" ? sharedClassroomId : null,
        classroomIds: audience === "classrooms" ? [sharedClassroomId] : [],
        classroomName: null,
        responseDeadline: null,
        config: {
          slots: [{ id: "slot-1", label: "Morning", date: TODAY, startTime: "09:00", endTime: "10:00", capacity: 2 }],
        },
        status: "open",
      });

    const publishForm = (staffMemberId: string, audienceType: "classrooms" | "families", familyIds: string[] = []) =>
      publishTeacherParentForm(admin, orgId, staffMemberId, {
        title: "Shared form",
        description: "",
        formType: "builder",
        audienceType,
        classroomIds: audienceType === "classrooms" ? [sharedClassroomId] : [],
        familyIds,
        dueDate: null,
        requireSignature: true,
        fields: [{ id: "sig", type: "signature", label: "Sign", required: true }],
        status: "active",
      } as never);

    /** Limits the whole-school teacher for one check, as an admin would later on. */
    async function whileLimited<T>(staffMemberId: string, run: () => Promise<T>): Promise<T> {
      const change = (programIds: string[]) =>
        updateStaffMember(admin, {
          organizationId: orgId,
          staffMemberId,
          programAccess: programIds.length
            ? { programAccess: "selected", programIds }
            : { programAccess: "all", programIds: [] },
        });
      await change([coopId]);
      try {
        return await run();
      } finally {
        await change([]);
      }
    }

    it("counts only learners of their programs in the picker", async () => {
      const count = async (staffMemberId: string) =>
        (await loadTeacherClassroomOptions(admin, orgId, staffMemberId)).map((room) => [room.name, room.familyCount]);
      assert.deepEqual(await count(limitedId), [["Shared room", 1]]);
      assert.deepEqual(await count(wholeId), [["Shared room", 3]]);
    });

    it("sends a signup only to families of their programs", async () => {
      for (const audience of ["classroom", "classrooms"] as const) {
        const limited = await publishSignup(limitedId, audience);
        assert.equal(limited.familyCount, 1);
        assert.deepEqual(await resolveAudienceFamilyIds(admin, limited), [sharedFamilyId]);
        assert.equal(await isFamilyInSignupAudience(admin, limited, sharedFamilyId), true);
        assert.equal(await isFamilyInSignupAudience(admin, limited, gradesFamilyId), false);

        const whole = await publishSignup(wholeId, audience);
        assert.equal(whole.familyCount, 2);
        assert.equal(await isFamilyInSignupAudience(admin, whole, gradesFamilyId), true);
      }
    });

    it("sends a form only to learners of their programs", async () => {
      const savedStudents = async (formId: string) => {
        const { data, error } = await admin
          .from("teacher_parent_form_responses")
          .select("student_ids")
          .eq("form_id", formId);
        if (error) throw error;
        return (data ?? []).flatMap((row) => row.student_ids as string[]).sort();
      };
      const emailedStudents = async (staffMemberId: string, form: Awaited<ReturnType<typeof publishForm>>) => {
        const names: string[] = [];
        await sendTeacherParentFormPublishedNotifications(
          admin,
          {
            organizationId: orgId,
            form,
            publisherName: "Spa",
            staffMemberId,
            actorUserId: limitedUserId,
            actorName: "Spa",
            actorEmail: "spa@example.test",
            programIds: scopedProgramIds(await scopeOf(staffMemberId)),
          },
          {
            loadFamilyNotificationEmails: async () => ["parent@example.test"],
            sendPublishedEmail: (async (input: { studentNames: string[] }) => {
              names.push(...input.studentNames);
              return { ok: true };
            }) as never,
          },
        );
        return names.sort();
      };

      for (const [audienceType, familyIds] of [
        ["classrooms", []],
        ["families", [sharedFamilyId]],
      ] as const) {
        const form = await publishForm(limitedId, audienceType, [...familyIds]);
        assert.equal(form.totalFamilies, 1);
        assert.deepEqual(await savedStudents(form.id), [students.Cora]);
        assert.deepEqual(await emailedStudents(limitedId, form), ["Cora Spa"]);
      }

      const whole = await publishForm(wholeId, "classrooms");
      assert.deepEqual(await savedStudents(whole.id), [students.Cora, students.Gia, students.Gus].sort());
      assert.deepEqual(await emailedStudents(wholeId, whole), ["Cora Spa", "Gia Spa", "Gus Spa"]);
    });

    it("hides other programs in forms sent before the limit", async () => {
      await publishForm(wholeId, "classrooms");
      const picked = await publishForm(wholeId, "families", [gradesFamilyId, sharedFamilyId]);

      const before = JSON.stringify(await loadTeacherFormsDocumentsPageData(admin, orgId, wholeId));
      assert.ok(before.includes("Gus") && before.includes("Gia"));

      await whileLimited(wholeId, async () => {
        const page = await loadTeacherFormsDocumentsPageData(admin, orgId, wholeId);
        assert.deepEqual(
          page.responsesByFormId[picked.id]?.map((row) => [row.familyName, row.studentNames]),
          [["Shared", ["Cora Spa"]]],
        );
        const form = page.forms.find((entry) => entry.id === picked.id);
        assert.deepEqual(form?.familyIds, [sharedFamilyId]);
        assert.deepEqual(form?.familyNames, ["Shared"]);
        assert.doesNotMatch(JSON.stringify(page), /Gus|Gia|GradesOnly/);
      });
    });

    it("counts only the families a limited teacher can see, without changing the saved totals", async () => {
      const room = await publishForm(wholeId, "classrooms");
      const picked = await publishForm(wholeId, "families", [gradesFamilyId, sharedFamilyId]);
      for (const form of [room, picked]) {
        const { error } = await admin.rpc("sign_teacher_parent_form_response_atomic", {
          p_organization_id: orgId,
          p_form_id: form.id,
          p_family_id: sharedFamilyId,
          p_responses: {},
          p_signed_at: new Date().toISOString(),
        });
        assert.equal(error, null, error?.message);
      }

      const counts = (form: { signedFamilies: number; totalFamilies: number } | null | undefined) =>
        form && [form.signedFamilies, form.totalFamilies];

      await whileLimited(wholeId, async () => {
        const page = await loadTeacherFormsDocumentsPageData(admin, orgId, wholeId);
        for (const { id } of [room, picked]) {
          assert.deepEqual(counts(page.forms.find((form) => form.id === id)), [1, 1]);
          assert.deepEqual(page.responsesByFormId[id]?.map((row) => row.status), ["signed"]);
          assert.deepEqual(counts(await getTeacherParentFormById(admin, orgId, wholeId, id)), [1, 1]);
        }

        const renamed = await updateTeacherParentForm(admin, orgId, wholeId, room.id, { title: "Renamed" });
        assert.equal(renamed.title, "Renamed");
        assert.deepEqual(counts(renamed), [1, 1]);
      });

      const { data, error } = await admin
        .from("teacher_parent_forms")
        .select("signed_families, total_families")
        .in("id", [room.id, picked.id]);
      assert.equal(error, null, error?.message);
      assert.deepEqual(data, [
        { signed_families: 1, total_families: 2 },
        { signed_families: 1, total_families: 2 },
      ]);
      assert.deepEqual(counts(await getTeacherParentFormById(admin, orgId, wholeId, room.id)), [1, 2]);
    });

    it("keeps a saved signup reachable for its family until it withdraws", async () => {
      const answered = await publishSignup(wholeId);
      const unanswered = await publishSignup(wholeId);
      await upsertClassroomSignupResponse(admin, {
        organizationId: orgId,
        signupId: answered.id,
        familyId: gradesFamilyId,
        studentId: students.Gia,
        selectedSlotIds: ["slot-1"],
        selectedRoleIds: [],
        note: null,
      });

      /** What the family sees of one signup: in its list, on its own page, in notifications. */
      const seen = async (signupId: string) => {
        const items = await loadParentClassroomSignupsPageData(admin, orgId, gradesFamilyId);
        const item = items.find((entry) => entry.signup.id === signupId);
        const detail = await getParentVisibleClassroomSignup(admin, orgId, gradesFamilyId, signupId);
        const notified = await listParentVisibleSignupIds(admin, orgId, gradesFamilyId, [signupId]);
        return {
          list: item ? [item.listStatus, item.signup.outsideAudience ?? false] : null,
          detail: detail ? [detail.status, detail.outsideAudience ?? false] : null,
          notified: notified.has(signupId),
        };
      };
      const hidden = { list: null, detail: null, notified: false };

      assert.deepEqual(await seen(answered.id), {
        list: ["signed_up", false],
        detail: ["open", false],
        notified: true,
      });

      await whileLimited(wholeId, async () => {
        assert.deepEqual(await resolveAudienceFamilyIds(admin, answered), [sharedFamilyId]);
        assert.deepEqual(await seen(answered.id), {
          list: ["signed_up", true],
          detail: ["open", true],
          notified: true,
        });
        assert.deepEqual(await seen(unanswered.id), hidden);

        await withdrawClassroomSignupResponse(admin, orgId, answered.id, gradesFamilyId);
        assert.deepEqual(await seen(answered.id), hidden);
      });
    });

    it("masks other programs in signup responses but keeps their spots", async () => {
      const signup = await publishSignup(wholeId);
      for (const [familyId, studentId] of [
        [sharedFamilyId, students.Gus],
        [gradesFamilyId, students.Gia],
      ]) {
        await upsertClassroomSignupResponse(admin, {
          organizationId: orgId,
          signupId: signup.id,
          familyId,
          studentId,
          selectedSlotIds: ["slot-1"],
          selectedRoleIds: [],
          note: "See you there",
        });
      }

      const responses = async () =>
        (await loadTeacherClassroomSignupsPageData(admin, orgId, wholeId)).responsesBySignupId[signup.id] ?? [];
      assert.match(JSON.stringify(await responses()), /Gus.*Gia|Gia.*Gus/);

      await whileLimited(wholeId, async () => {
        const masked = await responses();
        assert.deepEqual(masked.map((row) => row.familyName).sort(), ["Another program", "Shared"]);
        assert.ok(masked.every((row) => row.selectedSlotIds.includes("slot-1")));
        const json = JSON.stringify(masked);
        assert.doesNotMatch(json, /Gus|Gia|GradesOnly/);
        for (const id of [students.Gus, students.Gia]) assert.ok(!json.includes(id));
      });
    });
  });

  it("sees nothing, not everything, once the last program is deleted", async () => {
    const signup = await publishClassroomSignup(admin, orgId, limitedId, {
      title: "Left over",
      description: "",
      signupType: "time_slots",
      audience: "classrooms",
      classroomId: null,
      classroomIds: [sharedClassroomId],
      classroomName: null,
      responseDeadline: null,
      config: {},
      status: "open",
    });
    const { error } = await admin.from("programs").delete().eq("id", coopId);
    assert.equal(error, null, error?.message);
    assert.deepEqual(await scopeOf(limitedId), { mode: "selected", programIds: [] });
    assert.deepEqual(await listTeacherMessageContacts(admin, orgId, limitedId), []);
    assert.deepEqual(await resolveAudienceFamilyIds(admin, signup), []);
    const { students: rows } = await loadAttendanceRoster(admin, orgId, TODAY, { programIds: [] });
    assert.deepEqual(rows, []);
  });
});
