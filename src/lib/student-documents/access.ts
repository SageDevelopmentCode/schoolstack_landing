import type { StudentDocumentStaffAccess } from "./types";

/**
 * Who may open a student document. Mirrors `user_can_view_student_document`
 * in 20261195_add_student_documents.sql; API routes use the service-role
 * client, so they check here before returning rows or signed URLs.
 */

export type StudentDocumentAccessFields = {
  familyVisible: boolean;
  archivedAt: string | null;
  staffAccess: StudentDocumentStaffAccess;
  selectedStaffIds: string[];
};

export type StudentDocumentViewer =
  | { kind: "admin" }
  | { kind: "guardian" }
  | {
      kind: "staff";
      /** This staff member's id at the school (null when they have no staff record). */
      staffMemberId: string | null;
      /** Direct assignment or lead teacher of one of the student's classrooms. */
      isStudentTeacher: boolean;
    };

export function canViewStudentDocument(
  viewer: StudentDocumentViewer,
  doc: StudentDocumentAccessFields,
): boolean {
  if (viewer.kind === "admin") return true;
  if (doc.archivedAt) return false;

  if (viewer.kind === "guardian") return doc.familyVisible;

  switch (doc.staffAccess) {
    case "all_staff":
      return true;
    case "assigned_teachers":
      return viewer.isStudentTeacher;
    case "selected_staff":
      return viewer.staffMemberId != null && doc.selectedStaffIds.includes(viewer.staffMemberId);
    default:
      return false;
  }
}
