import type { SupabaseClient } from "@supabase/supabase-js";
import { loadStaffProgramScope } from "@/lib/staff/staff-program-scope";
import { countAssignedFamiliesForTeacher } from "./audience";
import { loadTeacherClassroomOptions } from "./load-teacher-classrooms";
import {
  listClassroomSignupResponsesBySignupIds,
  listTeacherClassroomSignups,
} from "./load-teacher-signups";
import { toTeacherVisibleSignupResponses } from "./teacher-response-visibility";
import type {
  ClassroomSignup,
  ClassroomSignupResponse,
  TeacherClassroomOption,
} from "./types";

export type TeacherClassroomSignupsPageData = {
  signups: ClassroomSignup[];
  responsesBySignupId: Record<string, ClassroomSignupResponse[]>;
  classroomOptions: TeacherClassroomOption[];
  assignedFamilyCount: number;
};

export async function loadTeacherClassroomSignupsPageData(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<TeacherClassroomSignupsPageData> {
  const signups = await listTeacherClassroomSignups(
    admin,
    organizationId,
    staffMemberId,
  );
  const signupIds = signups.map((signup) => signup.id);

  const [allResponses, classroomOptions, assignedFamilyCount, scope] =
    await Promise.all([
      listClassroomSignupResponsesBySignupIds(admin, organizationId, signupIds),
      loadTeacherClassroomOptions(admin, organizationId, staffMemberId),
      countAssignedFamiliesForTeacher(admin, organizationId, staffMemberId),
      loadStaffProgramScope(admin, organizationId, staffMemberId),
    ]);

  const responsesBySignupId: Record<string, ClassroomSignupResponse[]> = {};
  const visible = await toTeacherVisibleSignupResponses(
    admin,
    organizationId,
    scope,
    Object.values(allResponses).flat(),
  );
  for (const response of visible) {
    (responsesBySignupId[response.signupId] ??= []).push(response);
  }

  return {
    signups,
    responsesBySignupId,
    classroomOptions,
    assignedFamilyCount,
  };
}
