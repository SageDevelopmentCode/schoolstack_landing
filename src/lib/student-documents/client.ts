import type {
  ParentStudentDocument,
  SchoolStudentDocument,
  StudentDocument,
  StudentDocumentInput,
  StudentDocumentPatch,
  StudentDocumentPersonOption,
  TeacherStudentDocument,
} from "./types";

/** Browser calls for student documents (admin, staff and parent portals). */

export class StudentDocumentsClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StudentDocumentsClientError";
  }
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new StudentDocumentsClientError(
      typeof payload.error === "string" && payload.error ? payload.error : fallback,
      response.status,
    );
  }
  return payload;
}

export type StudentDocumentFileLink = { url: string; fileName: string; mimeType: string | null };

/** Opens (or saves, with `download`) one document: returns a short-lived link. */
export type FetchStudentDocumentFile = (documentId: string, download: boolean) => Promise<StudentDocumentFileLink>;

/* ---------------- Admin ---------------- */

const adminBase = (slug: string, studentId: string) =>
  `/api/school/${encodeURIComponent(slug)}/students/${encodeURIComponent(studentId)}/documents`;

export type AdminStudentDocumentsPayload = {
  documents: StudentDocument[];
  studentTeachers: StudentDocumentPersonOption[];
  staffOptions: StudentDocumentPersonOption[];
};

export async function fetchAdminStudentDocuments(slug: string, studentId: string) {
  return readJson<AdminStudentDocumentsPayload>(
    await fetch(adminBase(slug, studentId), { cache: "no-store" }),
    "Failed to load documents.",
  );
}

export async function fetchSchoolStudentDocuments(slug: string) {
  return readJson<{
    documents: SchoolStudentDocument[];
    staffOptions: StudentDocumentPersonOption[];
    students: StudentDocumentPersonOption[];
  }>(
    await fetch(`/api/school/${encodeURIComponent(slug)}/student-documents`, { cache: "no-store" }),
    "Failed to load student documents.",
  );
}

export async function uploadAdminStudentDocument(
  slug: string,
  studentId: string,
  input: StudentDocumentInput & { notifyFamily: boolean },
  file: File,
) {
  const form = new FormData();
  form.set("file", file);
  form.set("title", input.title);
  form.set("description", input.description);
  form.set("category", input.category);
  form.set("familyVisible", String(input.familyVisible));
  form.set("staffAccess", input.staffAccess);
  form.set("selectedStaffIds", JSON.stringify(input.selectedStaffIds));
  form.set("notifyFamily", String(input.notifyFamily));
  return readJson<{ document: StudentDocument; notified: boolean }>(
    await fetch(adminBase(slug, studentId), { method: "POST", body: form }),
    "Failed to upload the document.",
  );
}

export async function updateAdminStudentDocument(
  slug: string,
  studentId: string,
  documentId: string,
  patch: StudentDocumentPatch & { notifyFamily?: boolean },
) {
  return readJson<{ document: StudentDocument; notified: boolean }>(
    await fetch(`${adminBase(slug, studentId)}/${encodeURIComponent(documentId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
    "Failed to update the document.",
  );
}

export function adminStudentDocumentFileFetcher(slug: string, studentId: string): FetchStudentDocumentFile {
  return async (documentId, download) =>
    readJson<StudentDocumentFileLink>(
      await fetch(
        `${adminBase(slug, studentId)}/${encodeURIComponent(documentId)}/file${download ? "?download=1" : ""}`,
        { cache: "no-store" },
      ),
      "Failed to open the document.",
    );
}

/* ---------------- Staff portal ---------------- */

const teacherBase = (studentId: string) =>
  `/api/teacher-portal/students/${encodeURIComponent(studentId)}/documents`;

export async function fetchTeacherStudentDocuments(organizationId: string, studentId: string) {
  const params = new URLSearchParams({ organizationId });
  return readJson<{ documents: TeacherStudentDocument[] }>(
    await fetch(`${teacherBase(studentId)}?${params}`, { cache: "no-store" }),
    "Failed to load documents.",
  );
}

export function teacherStudentDocumentFileFetcher(organizationId: string, studentId: string): FetchStudentDocumentFile {
  return async (documentId, download) => {
    const params = new URLSearchParams({ organizationId });
    if (download) params.set("download", "1");
    return readJson<StudentDocumentFileLink>(
      await fetch(`${teacherBase(studentId)}/${encodeURIComponent(documentId)}/file?${params}`, { cache: "no-store" }),
      "Failed to open the document.",
    );
  };
}

/* ---------------- Parent portal ---------------- */

const parentBase = (studentId: string) =>
  `/api/parent-portal/students/${encodeURIComponent(studentId)}/documents`;

export async function fetchParentStudentDocuments(organizationId: string, studentId: string) {
  const params = new URLSearchParams({ organizationId });
  return readJson<{ documents: ParentStudentDocument[] }>(
    await fetch(`${parentBase(studentId)}?${params}`, { cache: "no-store" }),
    "Failed to load documents.",
  );
}

export function parentStudentDocumentFileFetcher(organizationId: string, studentId: string): FetchStudentDocumentFile {
  return async (documentId, download) => {
    const params = new URLSearchParams({ organizationId });
    if (download) params.set("download", "1");
    return readJson<StudentDocumentFileLink>(
      await fetch(`${parentBase(studentId)}/${encodeURIComponent(documentId)}/file?${params}`, { cache: "no-store" }),
      "Failed to open the document.",
    );
  };
}

export async function acknowledgeParentStudentDocument(organizationId: string, studentId: string, documentId: string) {
  return readJson<{ document: ParentStudentDocument }>(
    await fetch(`${parentBase(studentId)}/${encodeURIComponent(documentId)}/acknowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId }),
    }),
    "Failed to save.",
  );
}
