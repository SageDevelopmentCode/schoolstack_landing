import { cookies } from "next/headers";
import { listEventsForOrg } from "./events";
import {
  resolveCanManageOrganizationEvents,
  userHasOrganizationEventManageAccess,
} from "./event-manage-access";
import type { TeacherCalendarInitialData } from "./types";
import {
  eventAudienceForStaffScope,
  loadStaffProgramScope,
  loadStaffProgramScopeForUser,
  scopedProgramIds,
} from "@/lib/staff/staff-program-scope";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export async function loadTeacherCalendarInitialData(input: {
  organizationId: string;
  userId: string;
}): Promise<TeacherCalendarInitialData> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const [events, canManageEvents, scope] = await Promise.all([
    listEventsForOrg(supabase, input.organizationId),
    userHasOrganizationEventManageAccess({
      organizationId: input.organizationId,
      userId: input.userId,
    }),
    loadStaffProgramScopeForUser(createAdminClient(), input.organizationId, input.userId),
  ]);

  return { events, canManageEvents, programIds: scopedProgramIds(scope) };
}

export async function loadTeacherCalendarPreviewData(input: {
  organizationId: string;
  staffMemberId: string;
  portalRole: "teacher" | "staff" | null;
  membershipStatus: "invited" | "active" | "disabled" | null;
}): Promise<TeacherCalendarInitialData> {
  const admin = createAdminClient();
  // The live page reads with the teacher's session; this one skips those rules, so scope it.
  const scope = await loadStaffProgramScope(admin, input.organizationId, input.staffMemberId);
  const events = await listEventsForOrg(admin, input.organizationId, {
    audienceScope: eventAudienceForStaffScope(scope),
  });

  const canManageEvents = await resolveCanManageOrganizationEvents({
    organizationId: input.organizationId,
    staffMemberId: input.staffMemberId,
    membershipRole: input.portalRole,
    membershipStatus: input.membershipStatus,
  });

  return { events, canManageEvents, programIds: scopedProgramIds(scope) };
}
