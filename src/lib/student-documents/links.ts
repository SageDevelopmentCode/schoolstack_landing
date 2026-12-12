/** Where a family opens a child's documents (My Children → Documents). */
export function parentStudentDocumentsHref(
  parentBase: string,
  studentId: string,
  documentId?: string | null,
): string {
  const params = new URLSearchParams({ student: studentId, section: "documents" });
  if (documentId) params.set("document", documentId);
  return `${parentBase}/children?${params.toString()}`;
}

/** The admin student drawer, opened on its Documents tab. */
export function adminStudentDocumentsHref(studentsPath: string, studentId: string): string {
  const params = new URLSearchParams({ student: studentId, tab: "documents" });
  return `${studentsPath}?${params.toString()}`;
}
