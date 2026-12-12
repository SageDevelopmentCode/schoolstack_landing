import type { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchClassroomLeadTeachersByStudentIds,
  fetchTeacherAssignmentsByStudentIds,
  type AssignedTeacher,
} from "@/lib/school-admin/enrolled-students";
import { chunkArray, fetchAllPostgrestRows } from "@/lib/supabase/fetch-all-rows";
import { canViewStudentDocument, type StudentDocumentViewer } from "./access";
import { parseStudentDocumentCategory, parseStudentDocumentStaffAccess } from "./validate";
import type {
  ParentStudentDocument,
  SchoolStudentDocument,
  StudentDocument,
  StudentDocumentAcknowledgement,
  StudentDocumentPersonOption,
  TeacherStudentDocument,
} from "./types";

export const STUDENT_DOCUMENT_SELECT = `
  id,
  organization_id,
  student_id,
  title,
  description,
  category,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  family_visible,
  staff_access,
  uploaded_by_name,
  shared_with_family_at,
  archived_at,
  created_at,
  updated_at,
  student_document_staff_access ( staff_member_id ),
  student_document_acknowledgements ( user_id, acknowledged_by_name, acknowledged_at )
`;

export type StudentDocumentRow = {
  id: string;
  organization_id: string;
  student_id: string;
  title: string;
  description: string | null;
  category: string;
  storage_path: string;
  file_name: string;
  mime_type: string | null;
  size_bytes: number | string | null;
  family_visible: boolean;
  staff_access: string;
  uploaded_by_name: string | null;
  shared_with_family_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  student_document_staff_access?: { staff_member_id: string }[] | null;
  student_document_acknowledgements?:
    | { user_id: string; acknowledged_by_name: string | null; acknowledged_at: string }[]
    | null;
};

/** A document plus the storage path (server only; never sent to the browser). */
export type StudentDocumentRecord = StudentDocument & { storagePath: string };

export function mapStudentDocumentRow(row: StudentDocumentRow): StudentDocumentRecord {
  const acknowledgements: StudentDocumentAcknowledgement[] = (row.student_document_acknowledgements ?? [])
    .map((ack) => ({
      userId: String(ack.user_id),
      name: ack.acknowledged_by_name?.trim() || null,
      acknowledgedAt: String(ack.acknowledged_at),
    }))
    .sort((a, b) => a.acknowledgedAt.localeCompare(b.acknowledgedAt));

  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    studentId: String(row.student_id),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    category: parseStudentDocumentCategory(row.category),
    fileName: String(row.file_name ?? "document"),
    mimeType: row.mime_type ?? null,
    sizeBytes: Number(row.size_bytes ?? 0) || 0,
    familyVisible: Boolean(row.family_visible),
    staffAccess: parseStudentDocumentStaffAccess(row.staff_access) ?? "admins_only",
    selectedStaffIds: (row.student_document_staff_access ?? []).map((entry) => String(entry.staff_member_id)),
    uploadedByName: row.uploaded_by_name?.trim() || null,
    sharedWithFamilyAt: row.shared_with_family_at ?? null,
    archivedAt: row.archived_at ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    acknowledgements,
    storagePath: String(row.storage_path),
  };
}

export function toAdminStudentDocument(record: StudentDocumentRecord): StudentDocument {
  const { storagePath: _storagePath, ...doc } = record;
  void _storagePath;
  return doc;
}

export function toTeacherStudentDocument(record: StudentDocumentRecord): TeacherStudentDocument {
  return {
    id: record.id,
    studentId: record.studentId,
    title: record.title,
    description: record.description,
    category: record.category,
    fileName: record.fileName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    familyVisible: record.familyVisible,
    uploadedByName: record.uploadedByName,
    createdAt: record.createdAt,
  };
}

export function toParentStudentDocument(
  record: StudentDocumentRecord,
  familyUserIds: Set<string>,
  viewerUserId: string,
): ParentStudentDocument {
  const familyAcks = record.acknowledgements.filter((ack) => familyUserIds.has(ack.userId));
  return {
    id: record.id,
    studentId: record.studentId,
    title: record.title,
    description: record.description,
    category: record.category,
    fileName: record.fileName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    sharedAt: record.sharedWithFamilyAt ?? record.createdAt,
    myAcknowledgedAt: familyAcks.find((ack) => ack.userId === viewerUserId)?.acknowledgedAt ?? null,
    acknowledgements: familyAcks,
  };
}

function sortNewestFirst<T extends { createdAt: string }>(docs: T[]): T[] {
  return [...docs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listStudentDocumentRecords(
  admin: SupabaseClient,
  organizationId: string,
  studentId: string,
): Promise<StudentDocumentRecord[]> {
  const { data, error } = await admin
    .from("student_documents")
    .select(STUDENT_DOCUMENT_SELECT)
    .eq("organization_id", organizationId)
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return sortNewestFirst(((data ?? []) as StudentDocumentRow[]).map(mapStudentDocumentRow));
}

export async function getStudentDocumentRecord(
  admin: SupabaseClient,
  organizationId: string,
  documentId: string,
): Promise<StudentDocumentRecord | null> {
  const { data, error } = await admin
    .from("student_documents")
    .select(STUDENT_DOCUMENT_SELECT)
    .eq("organization_id", organizationId)
    .eq("id", documentId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapStudentDocumentRow(data as StudentDocumentRow) : null;
}

type StudentNameRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  families: { name: string | null } | { name: string | null }[] | null;
};

/** Keeps each student-name `.in()` under PostgREST's row cap and URL length. */
const STUDENT_NAME_LOOKUP_CHUNK_SIZE = 200;

export async function listSchoolStudentDocuments(
  admin: SupabaseClient,
  organizationId: string,
): Promise<SchoolStudentDocument[]> {
  const rows = await fetchAllPostgrestRows(async (from, to) =>
    admin
      .from("student_documents")
      .select(STUDENT_DOCUMENT_SELECT)
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to),
  );

  const records = (rows as StudentDocumentRow[]).map(mapStudentDocumentRow);
  const studentIds = [...new Set(records.map((record) => record.studentId))];
  const students = new Map<string, StudentNameRow>();
  for (const studentIdChunk of chunkArray(studentIds, STUDENT_NAME_LOOKUP_CHUNK_SIZE)) {
    const { data: studentRows, error: studentError } = await admin
      .from("students")
      .select("id, first_name, last_name, families ( name )")
      .eq("organization_id", organizationId)
      .in("id", studentIdChunk);
    if (studentError) throw studentError;
    for (const row of (studentRows ?? []) as StudentNameRow[]) students.set(String(row.id), row);
  }

  return records.map((record) => {
    const student = students.get(record.studentId);
    const family = Array.isArray(student?.families) ? student?.families[0] : student?.families;
    const firstName = student?.first_name?.trim() ?? "";
    return {
      ...toAdminStudentDocument(record),
      studentFirstName: firstName || "Student",
      studentName: [firstName, student?.last_name?.trim()].filter(Boolean).join(" ") || "Student",
      familyName: family?.name?.trim() || null,
    };
  });
}

/** The student's teachers: direct assignments plus lead teachers of their classrooms. */
export async function loadStudentTeachers(
  admin: SupabaseClient,
  organizationId: string,
  studentId: string,
): Promise<AssignedTeacher[]> {
  const [direct, leads] = await Promise.all([
    fetchTeacherAssignmentsByStudentIds(admin, organizationId, [studentId]),
    fetchClassroomLeadTeachersByStudentIds(admin, organizationId, [studentId]),
  ]);
  const byId = new Map<string, AssignedTeacher>();
  for (const teacher of [...(direct.get(studentId) ?? []), ...(leads.get(studentId) ?? [])]) {
    byId.set(teacher.id, teacher);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function listActiveStaffOptions(
  admin: SupabaseClient,
  organizationId: string,
): Promise<StudentDocumentPersonOption[]> {
  const { data, error } = await admin
    .from("staff_members")
    .select("id, first_name, last_name, status")
    .eq("organization_id", organizationId)
    .order("first_name", { ascending: true });
  if (error) throw error;
  return (data ?? [])
    .filter((row) => row.status !== "inactive")
    .map((row) => ({
      id: String(row.id),
      name: [row.first_name, row.last_name].filter(Boolean).join(" ").trim() || "Staff member",
    }));
}

export function filterDocumentsForViewer(
  records: StudentDocumentRecord[],
  viewer: StudentDocumentViewer,
): StudentDocumentRecord[] {
  return records.filter((record) => canViewStudentDocument(viewer, record));
}

/**
 * Family-visible documents for the requested students, newest shared first.
 * Students with nothing shared still get an empty list so the caller can tell
 * "loaded, none" from "not loaded".
 */
export function groupParentStudentDocuments(
  records: StudentDocumentRecord[],
  familyUserIds: Set<string>,
  viewerUserId: string,
  studentIds: string[],
): Record<string, ParentStudentDocument[]> {
  const requested = new Set(studentIds);
  const byStudent = new Map<string, ParentStudentDocument[]>();
  for (const studentId of studentIds) byStudent.set(studentId, []);

  for (const record of filterDocumentsForViewer(records, { kind: "guardian" })) {
    const list = byStudent.get(record.studentId);
    if (!list || !requested.has(record.studentId)) continue;
    list.push(toParentStudentDocument(record, familyUserIds, viewerUserId));
  }

  const grouped: Record<string, ParentStudentDocument[]> = {};
  for (const [studentId, docs] of byStudent) {
    grouped[studentId] = [...docs].sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
  }
  return grouped;
}

/** Guardian user ids for a family (to scope read receipts to this family). */
export async function loadFamilyGuardianUserIds(
  admin: SupabaseClient,
  familyId: string | null,
): Promise<Set<string>> {
  if (!familyId) return new Set();
  const { data, error } = await admin.from("guardians").select("user_id").eq("family_id", familyId);
  if (error) throw error;
  return new Set((data ?? []).map((row) => (row.user_id ? String(row.user_id) : "")).filter(Boolean));
}

/**
 * Documents a family can see, keyed by student. Used by family preview, where
 * the signed-in user is a school admin rather than a guardian.
 */
export async function loadParentStudentDocumentsByStudentId(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    familyId: string;
    studentIds: string[];
    viewerUserId: string | null;
  },
): Promise<Record<string, ParentStudentDocument[]>> {
  const studentIds = [...new Set(input.studentIds.filter(Boolean))];
  if (studentIds.length === 0) return {};

  const [documentsResult, familyUserIds] = await Promise.all([
    admin
      .from("student_documents")
      .select(STUDENT_DOCUMENT_SELECT)
      .eq("organization_id", input.organizationId)
      .in("student_id", studentIds)
      .eq("family_visible", true)
      .is("archived_at", null)
      .order("created_at", { ascending: false }),
    loadFamilyGuardianUserIds(admin, input.familyId),
  ]);
  if (documentsResult.error) throw documentsResult.error;

  if (input.viewerUserId) familyUserIds.add(input.viewerUserId);
  const records = ((documentsResult.data ?? []) as StudentDocumentRow[]).map(mapStudentDocumentRow);
  return groupParentStudentDocuments(records, familyUserIds, input.viewerUserId ?? "", studentIds);
}

export type StudentDocumentStudent = {
  id: string;
  firstName: string;
  name: string;
  familyId: string | null;
};

export async function loadStudentForDocuments(
  admin: SupabaseClient,
  organizationId: string,
  studentId: string,
): Promise<StudentDocumentStudent | null> {
  const { data, error } = await admin
    .from("students")
    .select("id, first_name, last_name, family_id")
    .eq("organization_id", organizationId)
    .eq("id", studentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const firstName = String(data.first_name ?? "").trim() || "Student";
  return {
    id: String(data.id),
    firstName,
    name: [data.first_name, data.last_name].filter(Boolean).join(" ").trim() || "Student",
    familyId: data.family_id ? String(data.family_id) : null,
  };
}

/** Enrolled students at the school, for the upload dialog's student picker. */
export async function listEnrolledStudentOptions(
  admin: SupabaseClient,
  organizationId: string,
): Promise<StudentDocumentPersonOption[]> {
  const { data, error } = await admin
    .from("enrollments")
    .select("student_id, students!inner ( id, first_name, last_name )")
    .eq("organization_id", organizationId)
    .eq("status", "enrolled")
    .limit(2000);
  if (error) throw error;
  const byId = new Map<string, StudentDocumentPersonOption>();
  for (const row of data ?? []) {
    const student = (Array.isArray(row.students) ? row.students[0] : row.students) as
      | { id: string; first_name: string | null; last_name: string | null }
      | null;
    if (!student?.id) continue;
    byId.set(String(student.id), {
      id: String(student.id),
      name: [student.first_name, student.last_name].filter(Boolean).join(" ").trim() || "Student",
    });
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}
