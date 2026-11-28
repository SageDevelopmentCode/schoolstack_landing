export type AcceptedEnrollmentCopyInput = {
  /** The Start enrollment button is showing (program has a checklist, not sent yet). */
  showStartEnrollment: boolean;
  /** The family's enrollment checklist exists (enrollment was started). */
  hasEnrollmentChecklist: boolean;
  programName?: string | null;
  enrollmentChecklistName?: string | null;
};

/**
 * Description under the "Enrollment" heading in the submission drawer for an
 * accepted or enrolling application. Only says the program has no checklist
 * when there really is none.
 */
export function describeAcceptedEnrollment({
  showStartEnrollment,
  hasEnrollmentChecklist,
  programName,
  enrollmentChecklistName,
}: AcceptedEnrollmentCopyInput): string {
  if (showStartEnrollment) {
    if (enrollmentChecklistName && programName) {
      return `Uses ${enrollmentChecklistName} for ${programName}. Choose the enrollment agreement and send the checklist to the family.`;
    }
    if (enrollmentChecklistName) {
      return `Uses ${enrollmentChecklistName}. Choose the enrollment agreement and send the checklist to the family.`;
    }
    return "Choose the enrollment agreement and send the checklist to the family.";
  }

  if (hasEnrollmentChecklist) {
    return "Checklist sent to the family. Mark enrolled once they finish, or now if you handled the rest offline.";
  }

  if (programName) {
    return `${programName} has no enrollment checklist — mark enrolled when paperwork and fees were handled offline.`;
  }

  return "Complete enrollment on the family's behalf when paperwork and fees were handled offline.";
}
