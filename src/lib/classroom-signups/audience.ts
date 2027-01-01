import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClassroomSignup } from "./types";
import { loadStaffProgramScope, scopedProgramIds } from "@/lib/staff/staff-program-scope";

type FamilyStudentRow = {
  family_id: string;
  student_id: string;
};

async function assignedFamilyStudents(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<FamilyStudentRow[]> {
  const [{ data: assignments, error: assignmentError }, scope] = await Promise.all([
    admin
      .from("student_teacher_assignments")
      .select("student_id")
      .eq("organization_id", organizationId)
      .eq("staff_member_id", staffMemberId),
    loadStaffProgramScope(admin, organizationId, staffMemberId),
  ]);

  if (assignmentError) throw assignmentError;

  const studentIds = (assignments ?? []).map((row) => String(row.student_id));
  if (studentIds.length === 0) return [];

  const { data: students, error: studentsError } = await admin
    .from("students")
    .select("id, family_id")
    .eq("organization_id", organizationId)
    .in("id", studentIds);

  if (studentsError) throw studentsError;

  const enrolledStudentIds = new Set<string>();
  let enrollmentsQuery = admin
    .from("enrollments")
    .select("student_id")
    .eq("organization_id", organizationId)
    .eq("status", "enrolled")
    .in("student_id", studentIds);
  const programIds = scopedProgramIds(scope);
  if (programIds) enrollmentsQuery = enrollmentsQuery.in("program_id", programIds);

  const { data: enrollments, error: enrollmentsError } = await enrollmentsQuery;

  if (enrollmentsError) throw enrollmentsError;
  for (const row of enrollments ?? []) {
    enrolledStudentIds.add(String(row.student_id));
  }

  return (students ?? [])
    .filter((row) => enrolledStudentIds.has(String(row.id)))
    .map((row) => ({
      family_id: String(row.family_id),
      student_id: String(row.id),
    }));
}

async function classroomFamilyStudents(
  admin: SupabaseClient,
  organizationId: string,
  classroomId: string,
  programIds?: string[],
): Promise<FamilyStudentRow[]> {
  let junctionQuery = admin
    .from("enrollment_classrooms")
    .select("enrollments!inner ( student_id, status, students ( family_id ) )")
    .eq("organization_id", organizationId)
    .eq("classroom_id", classroomId)
    .eq("enrollments.status", "enrolled");
  if (programIds) {
    junctionQuery = junctionQuery.in("enrollments.program_id", programIds);
  }

  const { data: junctionRows, error } = await junctionQuery;

  if (error) throw error;

  const rows: FamilyStudentRow[] = [];
  for (const junctionRow of junctionRows ?? []) {
    const enrollment = junctionRow.enrollments as
      | {
          student_id?: string;
          students?: { family_id?: string } | { family_id?: string }[] | null;
        }
      | {
          student_id?: string;
          students?: { family_id?: string } | { family_id?: string }[] | null;
        }[]
      | null;
    const enrollmentRow = Array.isArray(enrollment) ? enrollment[0] : enrollment;
    if (!enrollmentRow?.student_id) continue;

    const student = enrollmentRow.students;
    const studentRow = Array.isArray(student) ? student[0] : student;
    if (!studentRow?.family_id) continue;

    rows.push({
      family_id: String(studentRow.family_id),
      student_id: String(enrollmentRow.student_id),
    });
  }
  return rows;
}

export async function countAssignedFamiliesForTeacher(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<number> {
  const rows = await assignedFamilyStudents(admin, organizationId, staffMemberId);
  return new Set(rows.map((row) => row.family_id)).size;
}

/**
 * The families a signup is for. When its teacher is limited to certain programs, a shared
 * classroom only counts for the families of those programs.
 */
export async function resolveAudienceFamilyIds(
  admin: SupabaseClient,
  signup: Pick<
    ClassroomSignup,
    | "organizationId"
    | "audience"
    | "classroomId"
    | "classroomIds"
    | "createdByStaffMemberId"
  >,
): Promise<string[]> {
  if (signup.audience === "classrooms" || signup.audience === "classroom") {
    const classroomIds =
      signup.audience === "classrooms"
        ? signup.classroomIds
        : signup.classroomId
          ? [signup.classroomId]
          : [];
    if (classroomIds.length === 0) return [];

    const scope = await loadStaffProgramScope(
      admin,
      signup.organizationId,
      signup.createdByStaffMemberId,
    );
    const { familyIds } = await countFamiliesForClassroomIds(
      admin,
      signup.organizationId,
      classroomIds,
      { programIds: scopedProgramIds(scope) },
    );
    return familyIds;
  }

  const rows = await assignedFamilyStudents(
    admin,
    signup.organizationId,
    signup.createdByStaffMemberId,
  );
  return [...new Set(rows.map((row) => row.family_id))];
}

export async function countFamiliesForClassroomIds(
  admin: SupabaseClient,
  organizationId: string,
  classroomIds: string[],
  options: {
    /** Only learners of these programs (limited staff). */
    programIds?: string[];
  } = {},
): Promise<{ familyIds: string[]; count: number }> {
  const uniqueFamilyIds = new Set<string>();

  for (const classroomId of classroomIds) {
    const rows = await classroomFamilyStudents(
      admin,
      organizationId,
      classroomId,
      options.programIds,
    );
    for (const row of rows) {
      uniqueFamilyIds.add(row.family_id);
    }
  }

  const familyIds = [...uniqueFamilyIds];
  return { familyIds, count: familyIds.length };
}

export async function isFamilyInSignupAudience(
  admin: SupabaseClient,
  signup: Pick<
    ClassroomSignup,
    | "organizationId"
    | "audience"
    | "classroomId"
    | "classroomIds"
    | "createdByStaffMemberId"
  >,
  familyId: string,
): Promise<boolean> {
  const familyIds = await resolveAudienceFamilyIds(admin, signup);
  return familyIds.includes(familyId);
}

export async function familyHasAssignedStudentWithTeacher(
  admin: SupabaseClient,
  organizationId: string,
  familyId: string,
  staffMemberId: string,
): Promise<boolean> {
  const rows = await assignedFamilyStudents(admin, organizationId, staffMemberId);
  return rows.some((row) => row.family_id === familyId);
}

export async function familyHasStudentInClassroom(
  admin: SupabaseClient,
  organizationId: string,
  familyId: string,
  classroomId: string,
): Promise<boolean> {
  const rows = await classroomFamilyStudents(admin, organizationId, classroomId);
  return rows.some((row) => row.family_id === familyId);
}
