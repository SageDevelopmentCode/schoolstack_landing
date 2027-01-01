import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadStaffProgramScope,
  loadStaffScopedLearners,
  WHOLE_SCHOOL_SCOPE,
  type StaffProgramScope,
  type StaffScopedLearners,
} from "@/lib/staff/staff-program-scope";
import { chunkArray, fetchAllPostgrestRows } from "@/lib/supabase/fetch-all-rows";
import {
  mapTeacherParentFormResponseRow,
  mapTeacherParentFormRow,
  TEACHER_PARENT_FORM_RESPONSE_SELECT,
  TEACHER_PARENT_FORM_SELECT,
  type TeacherParentFormResponseRow,
  type TeacherParentFormRow,
} from "./db-mapper";
import type { TeacherFormSignatureRow, TeacherParentForm } from "./types";

/** Keeps each `.in()` under the row cap (when ids are unique) and the URL length limit. */
const ID_LOOKUP_CHUNK_SIZE = 200;

async function loadStudentNamesByIds(
  admin: SupabaseClient,
  organizationId: string,
  studentIds: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const studentIdChunk of chunkArray(studentIds, ID_LOOKUP_CHUNK_SIZE)) {
    const { data, error } = await admin
      .from("students")
      .select("id, first_name, last_name")
      .eq("organization_id", organizationId)
      .in("id", studentIdChunk);

    if (error) throw error;

    for (const student of data ?? []) {
      const name = [student.first_name, student.last_name].filter(Boolean).join(" ").trim();
      map.set(String(student.id), name || "Student");
    }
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

/**
 * The responses a limited teacher may see: only the learners of their programs, and no row
 * for a family without one. Forms sent before the limit hold others.
 */
function visibleResponseRows<
  Row extends Pick<TeacherParentFormResponseRow, "family_id" | "student_ids">,
>(rows: Row[], learners: StaffScopedLearners): Row[] {
  return rows.flatMap((row) => {
    if (!learners.familyNameById.has(String(row.family_id))) return [];
    const saved = (row.student_ids ?? []).map(String);
    const visible = saved.filter((id) => learners.studentIds.has(id));
    if (saved.length > 0 && visible.length === 0) return [];
    return [{ ...row, student_ids: visible }];
  });
}

type ResponseCountRow = Pick<
  TeacherParentFormResponseRow,
  "form_id" | "family_id" | "student_ids" | "status"
>;

/**
 * For a limited teacher, leaves the families of other programs out of a form's audience and
 * its signature counts. The totals saved on the form still cover everyone it was sent to.
 */
export async function limitFormsToScope(
  admin: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  forms: TeacherParentForm[],
): Promise<TeacherParentForm[]> {
  if (scope.mode === "all" || forms.length === 0) return forms;

  const formIds = forms.map((form) => form.id);
  const responses: ResponseCountRow[] = [];
  for (const formIdChunk of chunkArray(formIds, ID_LOOKUP_CHUNK_SIZE)) {
    const chunkRows = await fetchAllPostgrestRows<ResponseCountRow>((from, to) =>
      admin
        .from("teacher_parent_form_responses")
        .select("form_id, family_id, student_ids, status")
        .eq("organization_id", organizationId)
        .in("form_id", formIdChunk)
        .order("id", { ascending: true })
        .range(from, to),
    );
    for (const row of chunkRows) responses.push(row);
  }
  const learners = await loadStaffScopedLearners(admin, organizationId, scope, [
    ...forms.flatMap((form) => form.familyIds),
    ...responses.map((row) => String(row.family_id)),
  ]);
  if (!learners) return forms;

  const countsByFormId = new Map<string, { total: number; signed: number }>();
  for (const row of visibleResponseRows(responses, learners)) {
    const formId = String(row.form_id);
    const counts = countsByFormId.get(formId) ?? { total: 0, signed: 0 };
    counts.total += 1;
    if (row.status === "signed") counts.signed += 1;
    countsByFormId.set(formId, counts);
  }

  return forms.map((form) => {
    const familyIds = form.familyIds.filter((id) => learners.familyNameById.has(id));
    const counts = countsByFormId.get(form.id);
    return {
      ...form,
      familyIds,
      familyNames: familyIds.map((id) => learners.familyNameById.get(id) ?? "Family"),
      totalFamilies: counts?.total ?? 0,
      signedFamilies: counts?.signed ?? 0,
    };
  });
}

/** Responses as the viewer may see them. Everyone but a limited teacher gets every row. */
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
  return learners ? visibleResponseRows(rows, learners) : rows;
}

export async function listTeacherParentForms(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<TeacherParentForm[]> {
  const rows = await fetchAllPostgrestRows(async (from, to) =>
    admin
      .from("teacher_parent_forms")
      .select(TEACHER_PARENT_FORM_SELECT)
      .eq("organization_id", organizationId)
      .eq("created_by_staff_member_id", staffMemberId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to),
  );

  return limitFormsToScope(
    admin,
    organizationId,
    await loadStaffProgramScope(admin, organizationId, staffMemberId),
    (rows as TeacherParentFormRow[]).map(mapTeacherParentFormRow),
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
  const [form] = await limitFormsToScope(
    admin,
    organizationId,
    await loadStaffProgramScope(admin, organizationId, staffMemberId),
    [mapTeacherParentFormRow(data as TeacherParentFormRow)],
  );
  return form ?? null;
}

/**
 * Every response to these forms, oldest first within a form. Sending a form adds all its
 * responses with one `created_at`, so `id` has to settle the order between pages.
 */
async function fetchFormResponseRows(
  admin: SupabaseClient,
  organizationId: string,
  formIds: string[],
): Promise<TeacherParentFormResponseRow[]> {
  const rows: TeacherParentFormResponseRow[] = [];
  for (const formIdChunk of chunkArray(formIds, ID_LOOKUP_CHUNK_SIZE)) {
    const chunkRows = await fetchAllPostgrestRows(async (from, to) =>
      admin
        .from("teacher_parent_form_responses")
        .select(TEACHER_PARENT_FORM_RESPONSE_SELECT)
        .eq("organization_id", organizationId)
        .in("form_id", formIdChunk)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    );
    for (const row of chunkRows) rows.push(row as TeacherParentFormResponseRow);
  }
  return rows;
}

/** Pass the teacher's scope when a teacher will see the result. Admins see every family. */
export async function listFormResponsesForForm(
  admin: SupabaseClient,
  organizationId: string,
  formId: string,
  dueDate: string | null,
  scope: StaffProgramScope = WHOLE_SCHOOL_SCOPE,
): Promise<TeacherFormSignatureRow[]> {
  const rows = await limitResponseRowsToScope(
    admin,
    organizationId,
    scope,
    await fetchFormResponseRows(admin, organizationId, [formId]),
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

  const rows = await limitResponseRowsToScope(
    admin,
    organizationId,
    scope,
    await fetchFormResponseRows(admin, organizationId, formIds),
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
