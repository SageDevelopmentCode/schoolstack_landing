import type { SupabaseClient, User } from "@supabase/supabase-js";
import { mergeFeatures } from "@/lib/organization-settings/merge";
import { isTeacherFeatureEnabled } from "@/lib/organization-settings/teacher-routes";
import {
  TeacherPortalAuthError,
  getTeacherPortalProgramScopeForUser,
} from "@/lib/staff/teacher-portal-access";
import {
  isStudentInStaffScope,
  resolveScopedTeacherFeatures,
  type StaffProgramScope,
} from "@/lib/staff/staff-program-scope";
import { requireTeacherPortalUser } from "@/lib/staff/teacher-portal-access-server";
import { createAdminClient } from "@/utils/supabase/admin";

export { TeacherPortalAuthError };

async function loadTeacherAttendanceFeatures(
  supabase: SupabaseClient,
  organizationId: string,
) {
  const { data, error } = await supabase
    .from("organization_settings_public")
    .select("features")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return mergeFeatures(
    data.features as Record<string, unknown> | null | undefined,
  );
}

export async function requireTeacherAttendanceAccess(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<{ user: User; programScope: StaffProgramScope }> {
  const user = await requireTeacherPortalUser(supabase, organizationId);

  const features = await loadTeacherAttendanceFeatures(supabase, organizationId);
  if (!features) {
    throw new TeacherPortalAuthError(
      "School not found.",
      "forbidden",
      403,
    );
  }

  if (!isTeacherFeatureEnabled(features, "attendance")) {
    throw new TeacherPortalAuthError(
      "Attendance is not enabled for this school.",
      "forbidden",
      403,
    );
  }

  const programScope = await getTeacherPortalProgramScopeForUser(
    supabase,
    user.id,
    organizationId,
  );
  if (programScope.mode === "selected") {
    const scoped = await resolveScopedTeacherFeatures(
      createAdminClient(),
      organizationId,
      features,
      programScope,
    );
    if (!isTeacherFeatureEnabled(scoped, "attendance")) {
      throw new TeacherPortalAuthError(
        "Attendance is not enabled for your programs.",
        "forbidden",
        403,
      );
    }
  }

  return { user, programScope };
}

/** For routes that take a student id from the request and read with the service role. */
export async function assertTeacherCanOpenStudentAttendance(
  admin: SupabaseClient,
  organizationId: string,
  programScope: StaffProgramScope,
  studentId: string,
): Promise<void> {
  if (await isStudentInStaffScope(admin, organizationId, programScope, studentId)) return;
  throw new TeacherPortalAuthError(
    "You do not have access to this student.",
    "forbidden",
    403,
  );
}
