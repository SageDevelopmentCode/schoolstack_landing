/**
 * Student documents: files a school attaches to one student (an education
 * plan, an evaluation, a progress report). Admins decide whether the family
 * can see each one and which staff can.
 */

export const STUDENT_DOCUMENT_CATEGORIES = [
  "education_plan",
  "evaluation",
  "progress_report",
  "medical",
  "other",
] as const;

export type StudentDocumentCategory = (typeof STUDENT_DOCUMENT_CATEGORIES)[number];

export const STUDENT_DOCUMENT_STAFF_ACCESS = [
  "admins_only",
  "assigned_teachers",
  "all_staff",
  "selected_staff",
] as const;

export type StudentDocumentStaffAccess = (typeof STUDENT_DOCUMENT_STAFF_ACCESS)[number];

export const STUDENT_DOCUMENT_CATEGORY_LABELS: Record<StudentDocumentCategory, string> = {
  education_plan: "Education plan",
  evaluation: "Evaluation",
  progress_report: "Progress report",
  medical: "Medical",
  other: "Other",
};

export const STUDENT_DOCUMENT_STAFF_ACCESS_LABELS: Record<StudentDocumentStaffAccess, string> = {
  admins_only: "Admins only",
  assigned_teachers: "Student's teachers",
  all_staff: "All staff",
  selected_staff: "Specific staff",
};

export function studentDocumentCategoryLabel(category: StudentDocumentCategory): string {
  return STUDENT_DOCUMENT_CATEGORY_LABELS[category] ?? "Other";
}

export function studentDocumentStaffAccessLabel(
  access: StudentDocumentStaffAccess,
  selectedStaffCount = 0,
): string {
  if (access === "selected_staff") {
    return selectedStaffCount === 1 ? "1 staff member" : `${selectedStaffCount} staff members`;
  }
  return STUDENT_DOCUMENT_STAFF_ACCESS_LABELS[access] ?? "Admins only";
}

export type StudentDocumentAcknowledgement = {
  userId: string;
  name: string | null;
  acknowledgedAt: string;
};

/** What admins see (drawer tab and the school-wide list). */
export type StudentDocument = {
  id: string;
  organizationId: string;
  studentId: string;
  title: string;
  description: string;
  category: StudentDocumentCategory;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number;
  familyVisible: boolean;
  staffAccess: StudentDocumentStaffAccess;
  selectedStaffIds: string[];
  uploadedByName: string | null;
  sharedWithFamilyAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  acknowledgements: StudentDocumentAcknowledgement[];
};

export type SchoolStudentDocument = StudentDocument & {
  studentName: string;
  studentFirstName: string;
  familyName: string | null;
};

/** What a teacher sees: no access settings, no family read receipts. */
export type TeacherStudentDocument = {
  id: string;
  studentId: string;
  title: string;
  description: string;
  category: StudentDocumentCategory;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number;
  familyVisible: boolean;
  uploadedByName: string | null;
  createdAt: string;
};

/** What a family sees. */
export type ParentStudentDocument = {
  id: string;
  studentId: string;
  title: string;
  description: string;
  category: StudentDocumentCategory;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number;
  sharedAt: string;
  /** When this signed-in guardian acknowledged it. */
  myAcknowledgedAt: string | null;
  /** Everyone in the family who acknowledged it. */
  acknowledgements: StudentDocumentAcknowledgement[];
};

export type StudentDocumentPersonOption = {
  id: string;
  name: string;
};

export type StudentDocumentInput = {
  title: string;
  description: string;
  category: StudentDocumentCategory;
  familyVisible: boolean;
  staffAccess: StudentDocumentStaffAccess;
  selectedStaffIds: string[];
};

export type StudentDocumentPatch = Partial<StudentDocumentInput> & {
  archived?: boolean;
};

export function formatStudentDocumentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isPdfStudentDocument(doc: { mimeType: string | null; fileName: string }): boolean {
  return doc.mimeType === "application/pdf" || doc.fileName.toLowerCase().endsWith(".pdf");
}

export function isImageStudentDocument(doc: { mimeType: string | null }): boolean {
  return doc.mimeType === "image/jpeg" || doc.mimeType === "image/png";
}
