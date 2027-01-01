import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadStaffScopedLearners,
  type StaffProgramScope,
  type StaffScopedLearners,
} from "@/lib/staff/staff-program-scope";
import type { ClassroomSignupResponse } from "./types";

/** Stands in for a family that has no child in the teacher's programs. */
export const OTHER_PROGRAM_FAMILY_LABEL = "Another program";

/**
 * Hides what a limited teacher may not see. Every response stays in the list, because
 * dropping one would show a taken spot as open.
 */
export function maskSignupResponsesForTeacher(
  responses: ClassroomSignupResponse[],
  learners: Pick<StaffScopedLearners, "studentIds" | "familyNameById"> | null,
): ClassroomSignupResponse[] {
  if (!learners) return responses;

  return responses.map((response) => {
    if (learners.studentIds.has(response.studentId)) return response;

    // The family can sign up with a child from another program: only that child is hidden.
    const withoutChild = { ...response, studentId: "", studentName: "" };
    if (learners.familyNameById.has(response.familyId)) return withoutChild;

    return {
      ...withoutChild,
      familyName: OTHER_PROGRAM_FAMILY_LABEL,
      guardianName: "",
      guardianEmail: "",
      note: null,
    };
  });
}

/** Masks the responses of one or more signups for the teacher who is about to see them. */
export async function toTeacherVisibleSignupResponses(
  admin: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  responses: ClassroomSignupResponse[],
): Promise<ClassroomSignupResponse[]> {
  const learners = await loadStaffScopedLearners(
    admin,
    organizationId,
    scope,
    responses.map((response) => response.familyId),
  );
  return maskSignupResponsesForTeacher(responses, learners);
}
