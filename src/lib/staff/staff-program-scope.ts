import type { SupabaseClient } from "@supabase/supabase-js";
import { getOrderedPortalAccountUserIds } from "@/lib/auth/portal-account-link-context";
import type { OrganizationEventAudienceScope } from "@/lib/school-events/events";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { buildProgramAttendanceEnabledMap } from "@/lib/school-admin/attendance/program-attendance-enabled";
import { chunkArray, fetchAllPostgrestRows } from "@/lib/supabase/fetch-all-rows";

/**
 * Which programs a staff member's portal covers.
 *
 * Reads made with the staff member's own session are already limited by the restrictive
 * policies in `20261202_staff_program_access.sql`. Everything here is for server code that
 * uses the service role, which skips those policies, so it must apply the same rules.
 */
export type StaffProgramScope =
  | { mode: "all" }
  | { mode: "selected"; programIds: string[] };

export type StaffProgramAccessMode = StaffProgramScope["mode"];

export const WHOLE_SCHOOL_SCOPE: StaffProgramScope = { mode: "all" };

/** Columns to select on `staff_members` to know the limit. */
export const STAFF_PROGRAM_ACCESS_SELECT =
  "program_access, staff_program_access ( program_id )";

export type StaffProgramAccessRow = {
  program_access?: unknown;
  staff_program_access?: unknown;
};

/** The limit saved on one staff record. An unknown mode counts as limited. */
export function staffProgramScopeFromRow(
  row: StaffProgramAccessRow | null | undefined,
): StaffProgramScope {
  const mode = row?.program_access;
  if (mode === undefined || mode === null || mode === "all") return WHOLE_SCHOOL_SCOPE;

  const related = row?.staff_program_access;
  const rows = Array.isArray(related) ? related : related ? [related] : [];
  const programIds = rows
    .map((entry) => (entry as { program_id?: unknown }).program_id)
    .filter((id): id is string => typeof id === "string" && id !== "");

  return { mode: "selected", programIds: [...new Set(programIds)] };
}

export type StaffProgramLogin = {
  /** Role of the login's active membership. */
  role: string;
  scope: StaffProgramScope;
};

/**
 * Linked logins are one person: limited only when every active staff login is, and never
 * when one of them is a school admin. Mirrors `staff_program_limited_org_ids()` in SQL.
 */
export function combineStaffProgramScopes(
  logins: StaffProgramLogin[],
): StaffProgramScope {
  if (logins.some((login) => login.role === "owner" || login.role === "admin")) {
    return WHOLE_SCHOOL_SCOPE;
  }

  const staffLogins = logins.filter(
    (login) => login.role === "teacher" || login.role === "staff",
  );
  if (staffLogins.length === 0) return WHOLE_SCHOOL_SCOPE;

  const programIds = new Set<string>();
  for (const { scope } of staffLogins) {
    if (scope.mode === "all") return WHOLE_SCHOOL_SCOPE;
    for (const id of scope.programIds) programIds.add(id);
  }
  return { mode: "selected", programIds: [...programIds] };
}

/** Program ids to filter a query by, or undefined when nothing needs filtering. */
export function scopedProgramIds(scope: StaffProgramScope): string[] | undefined {
  return scope.mode === "all" ? undefined : scope.programIds;
}

/** Calendar filter for the same scope: school-wide events plus the programs' own. */
export function eventAudienceForStaffScope(
  scope: StaffProgramScope,
): OrganizationEventAudienceScope {
  return scope.mode === "all"
    ? { mode: "all" }
    : { mode: "programs", programIds: scope.programIds };
}

/** A row with no program (a school-wide event, a shared classroom) is in every scope. */
export function isProgramInStaffScope(
  scope: StaffProgramScope,
  programId: string | null | undefined,
): boolean {
  return scope.mode === "all" || !programId || scope.programIds.includes(programId);
}

async function loadLoginScopes(
  client: SupabaseClient,
  organizationId: string,
  userId: string,
): Promise<StaffProgramLogin[]> {
  const userIds = await getOrderedPortalAccountUserIds(client, organizationId, userId);
  const [memberships, staff] = await Promise.all([
    client
      .from("organization_memberships")
      .select("user_id, role")
      .eq("organization_id", organizationId)
      .eq("status", "active")
      .in("user_id", userIds),
    client
      .from("staff_members")
      .select(`user_id, ${STAFF_PROGRAM_ACCESS_SELECT}`)
      .eq("organization_id", organizationId)
      .in("user_id", userIds),
  ]);
  if (memberships.error) throw memberships.error;
  if (staff.error) throw staff.error;

  const scopeByUserId = new Map(
    (staff.data ?? []).map((row) => [String(row.user_id), staffProgramScopeFromRow(row)]),
  );
  return (memberships.data ?? []).map((row) => ({
    role: String(row.role),
    scope: scopeByUserId.get(String(row.user_id)) ?? WHOLE_SCHOOL_SCOPE,
  }));
}

/** The scope of a signed-in login. Needs a client that can read the linked logins. */
export async function loadStaffProgramScopeForUser(
  client: SupabaseClient,
  organizationId: string,
  userId: string,
): Promise<StaffProgramScope> {
  return combineStaffProgramScopes(await loadLoginScopes(client, organizationId, userId));
}

/** The scope of a staff record, for previews and other service-role code. */
export async function loadStaffProgramScope(
  client: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<StaffProgramScope> {
  const { data, error } = await client
    .from("staff_members")
    .select(`user_id, ${STAFF_PROGRAM_ACCESS_SELECT}`)
    .eq("organization_id", organizationId)
    .eq("id", staffMemberId)
    .maybeSingle();
  if (error) throw error;

  // Nearly everyone stops here, so the common case costs one small read.
  const own = staffProgramScopeFromRow(data);
  if (own.mode === "all" || !data?.user_id) return own;

  const logins = await loadLoginScopes(client, organizationId, String(data.user_id));
  // No active login yet: show what this record alone would allow.
  return logins.length > 0 ? combineStaffProgramScopes(logins) : own;
}

/** The ids from `studentIds` that are enrolled in a program in scope. */
export async function filterStudentIdsInStaffScope(
  client: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  studentIds: string[],
): Promise<string[]> {
  if (scope.mode === "all" || studentIds.length === 0) return studentIds;
  if (scope.programIds.length === 0) return [];

  const { data, error } = await client
    .from("enrollments")
    .select("student_id")
    .eq("organization_id", organizationId)
    .eq("status", "enrolled")
    .in("program_id", scope.programIds)
    .in("student_id", studentIds);
  if (error) throw error;

  const allowed = new Set((data ?? []).map((row) => String(row.student_id)));
  return studentIds.filter((id) => allowed.has(id));
}

export type StaffScopedLearners = {
  studentIds: Set<string>;
  /** Names of the families with at least one learner in scope, by family id. */
  familyNameById: Map<string, string>;
};

/** Keeps each family `.in()` under the URL length limit. */
const FAMILY_LOOKUP_CHUNK_SIZE = 200;

/** Of these families, the ones in scope and their learners in scope. Null when not limited. */
export async function loadStaffScopedLearners(
  client: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  familyIds: string[],
): Promise<StaffScopedLearners | null> {
  if (scope.mode === "all") return null;

  const learners: StaffScopedLearners = { studentIds: new Set(), familyNameById: new Map() };
  const uniqueFamilyIds = [...new Set(familyIds)];
  if (scope.programIds.length === 0 || uniqueFamilyIds.length === 0) return learners;

  for (const familyIdChunk of chunkArray(uniqueFamilyIds, FAMILY_LOOKUP_CHUNK_SIZE)) {
    // A row cut off by the row cap would read as a family out of scope, so read every page.
    const rows = await fetchAllPostgrestRows(async (from, to) =>
      client
        .from("enrollments")
        .select("student_id, students!inner ( family_id, families ( name ) )")
        .eq("organization_id", organizationId)
        .eq("status", "enrolled")
        .in("program_id", scope.programIds)
        .in("students.family_id", familyIdChunk)
        .order("id", { ascending: true })
        .range(from, to),
    );

    for (const row of rows) {
      const student = firstRelation<{ family_id?: unknown; families?: unknown }>(row.students);
      if (!student?.family_id) continue;
      const family = firstRelation<{ name?: unknown }>(student.families);
      learners.studentIds.add(String(row.student_id));
      learners.familyNameById.set(String(student.family_id), String(family?.name ?? "Family"));
    }
  }
  return learners;
}

function firstRelation<T>(value: unknown): T | null {
  return ((Array.isArray(value) ? value[0] : value) as T | null | undefined) ?? null;
}

export async function isStudentInStaffScope(
  client: SupabaseClient,
  organizationId: string,
  scope: StaffProgramScope,
  studentId: string,
): Promise<boolean> {
  const ids = await filterStudentIdsInStaffScope(client, organizationId, scope, [studentId]);
  return ids.length > 0;
}

/**
 * The school's features as this staff member gets them. Attendance goes away when none of
 * their programs take it. Needs a client that can read every program (service role).
 */
export async function resolveScopedTeacherFeatures(
  admin: SupabaseClient,
  organizationId: string,
  features: OrganizationFeatures,
  scope: StaffProgramScope,
): Promise<OrganizationFeatures> {
  const teacher = features.teacher as Record<string, boolean> | undefined;
  if (scope.mode === "all" || !teacher?.attendance) return features;

  let takesAttendance = false;
  if (scope.programIds.length > 0) {
    const { data, error } = await admin
      .from("programs")
      .select("id, parent_portal_settings")
      .eq("organization_id", organizationId)
      .in("id", scope.programIds);
    if (error) throw error;
    const enabled = buildProgramAttendanceEnabledMap(features, data ?? []);
    takesAttendance = [...enabled.values()].some(Boolean);
  }

  if (takesAttendance) return features;
  return { ...features, teacher: { ...features.teacher, attendance: false } };
}

