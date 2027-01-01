import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadStaffProgramScope,
  loadStaffScopedLearners,
  WHOLE_SCHOOL_SCOPE,
  type StaffProgramScope,
} from "@/lib/staff/staff-program-scope";
import {
  mapTeacherParentFormResponseRow,
  mapTeacherParentFormRow,
  TEACHER_PARENT_FORM_RESPONSE_SELECT,
  TEACHER_PARENT_FORM_SELECT,
  type TeacherParentFormResponseRow,
  type TeacherParentFormRow,
} from "./db-mapper";
import type { TeacherFormSignatureRow, TeacherParentForm } from "./types";

async function loadStudentNamesByIds(
  admin: SupabaseClient,
  organizationId: string,
  studentIds: string[],
): Promise<Map<string, string>> {
  if (studentIds.length === 0) return new Map();

  const { data, error } = await admin
    .from("students")
    .select("id, first_name, last_name")
    .eq("organization_id", organizationId)
    .in("id", studentIds);

  if (error) throw error;

  const map = new Map<string, string>();
  for (const student of data ?? []) {
    const name = [student.first_name, student.last_name].filter(Boolean).join(" ").trim();
    map.set(String(student.id), name || "Student");
  }
  return map;
}

function mapResponseRowWithStudents(
  row: TeacherParentFormResponseRow,
  dueDate: string | null,
  studentNameById: Map<string, string>,
): TeacherFormSignatureRow {
  const mapped = mapTeacherParentFormResponseRow(row, dueDate);
  const studentIds = (row.student_ids ?? []).map(String);
  if (studentIds.length === 0) return mapped;

  return {
    ...mapped,
    studentNames: studentIds.map((id) => studentNameById.get(id) ?? "Student"),
  };
}

/** For a limited teacher, leaves the families of other programs out of a form's audience. */
export async function limitFormFamiliesToScope(
  admin: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  forms: TeacherParentForm[],
): Promise<TeacherParentForm[]> {
  const learners = await loadStaffScopedLearners(
    admin,
    organizationId,
    scope,
    forms.flatMap((form) => form.familyIds),
  );
  if (!learners) return forms;

  return forms.map((form) => {
    const familyIds = form.familyIds.filter((id) => learners.familyNameById.has(id));
    return {
      ...form,
      familyIds,
      familyNames: familyIds.map((id) => learners.familyNameById.get(id) ?? "Family"),
    };
  });
}

/**
 * Responses as the viewer may see them: a limited teacher gets only the learners of their
 * programs, and no row for a family without one. Forms sent before the limit hold others.
 */
async function limitResponseRowsToScope(
  admin: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  rows: TeacherParentFormResponseRow[],
): Promise<TeacherParentFormResponseRow[]> {
  const learners = await loadStaffScopedLearners(
    admin,
    organizationId,
    scope,
    rows.map((row) => String(row.family_id)),
  );
  if (!learners) return rows;

  return rows.flatMap((row) => {
    if (!learners.familyNameById.has(String(row.family_id))) return [];
    const saved = (row.student_ids ?? []).map(String);
    const visible = saved.filter((id) => learners.studentIds.has(id));
    if (saved.length > 0 && visible.length === 0) return [];
    return [{ ...row, student_ids: visible }];
  });
}

export async function listTeacherParentForms(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<TeacherParentForm[]> {
  const { data, error } = await admin
    .from("teacher_parent_forms")
    .select(TEACHER_PARENT_FORM_SELECT)
    .eq("organization_id", organizationId)
    .eq("created_by_staff_member_id", staffMemberId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return limitFormFamiliesToScope(
    admin,
    organizationId,
    await loadStaffProgramScope(admin, organizationId, staffMemberId),
    ((data ?? []) as TeacherParentFormRow[]).map(mapTeacherParentFormRow),
  );
}

export async function getTeacherParentFormById(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
  formId: string,
): Promise<TeacherParentForm | null> {
  const { data, error } = await admin
    .from("teacher_parent_forms")
    .select(TEACHER_PARENT_FORM_SELECT)
    .eq("organization_id", organizationId)
    .eq("created_by_staff_member_id", staffMemberId)
    .eq("id", formId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  const [form] = await limitFormFamiliesToScope(
    admin,
    organizationId,
    await loadStaffProgramScope(admin, organizationId, staffMemberId),
    [mapTeacherParentFormRow(data as TeacherParentFormRow)],
  );
  return form ?? null;
}

/** Pass the teacher's scope when a teacher will see the result. Admins see every family. */
export async function listFormResponsesForForm(
  admin: SupabaseClient,
  organizationId: string,
  formId: string,
  dueDate: string | null,
  scope: StaffProgramScope = WHOLE_SCHOOL_SCOPE,
): Promise<TeacherFormSignatureRow[]> {
  const { data, error } = await admin
    .from("teacher_parent_form_responses")
    .select(TEACHER_PARENT_FORM_RESPONSE_SELECT)
    .eq("organization_id", organizationId)
    .eq("form_id", formId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const rows = await limitResponseRowsToScope(
    admin,
    organizationId,
    scope,
    (data ?? []) as TeacherParentFormResponseRow[],
  );
  const allStudentIds = [
    ...new Set(rows.flatMap((row) => (row.student_ids ?? []).map(String))),
  ];
  const studentNameById = await loadStudentNamesByIds(
    admin,
    organizationId,
    allStudentIds,
  );

  return rows.map((row) =>
    mapResponseRowWithStudents(row, dueDate, studentNameById),
  );
}

/** Pass the teacher's scope when a teacher will see the result. Admins see every family. */
export async function listFormResponsesByFormIds(
  admin: SupabaseClient,
  organizationId: string,
  forms: TeacherParentForm[],
  scope: StaffProgramScope = WHOLE_SCHOOL_SCOPE,
): Promise<Record<string, TeacherFormSignatureRow[]>> {
  const formIds = forms.map((form) => form.id);
  if (formIds.length === 0) return {};

  const { data, error } = await admin
    .from("teacher_parent_form_responses")
    .select(TEACHER_PARENT_FORM_RESPONSE_SELECT)
    .eq("organization_id", organizationId)
    .in("form_id", formIds)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const rows = await limitResponseRowsToScope(
    admin,
    organizationId,
    scope,
    (data ?? []) as TeacherParentFormResponseRow[],
  );
  const allStudentIds = [
    ...new Set(rows.flatMap((row) => (row.student_ids ?? []).map(String))),
  ];
  const studentNameById = await loadStudentNamesByIds(
    admin,
    organizationId,
    allStudentIds,
  );

  const dueDateByFormId = new Map(forms.map((form) => [form.id, form.dueDate]));
  const result: Record<string, TeacherFormSignatureRow[]> = {};

  for (const row of rows) {
    const formId = String(row.form_id);
    const dueDate = dueDateByFormId.get(formId) ?? null;
    const mapped = mapResponseRowWithStudents(row, dueDate, studentNameById);
    if (!result[formId]) result[formId] = [];
    result[formId].push(mapped);
  }

  return result;
}
