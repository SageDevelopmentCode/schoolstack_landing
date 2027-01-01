import type { SupabaseClient } from "@supabase/supabase-js";
import { getFamilyIdsForUser } from "@/lib/admissions/application-auth";
import {
  formatEnrolledStudentFirstNames,
  formatEnrolledStudentSubtitle,
  listAssignedEnrolledStudents,
  listFamilyEnrolledStudents,
  listFamilyEnrolledStudentsForMessageContacts,
} from "@/lib/school-admin/enrolled-students";
import { listStaffMembers } from "@/lib/staff/staff-members";
import { colorForKey } from "./format";
import {
  guardianDisplayPhotoUrl,
  resolveGuardianDisplayName,
  resolveGuardianProfilePhotoUrl,
  toMessageStudentRefs,
  toMessageStudentSummaries,
  type ParticipantDisplayContext,
} from "./mappers";
import { getGuardianIdForUser } from "./messages";
import { loadFamilyGuardianDisplayMaps } from "./threads";
import type { MessageContact } from "./types";
import { loadStaffProgramScope, scopedProgramIds } from "@/lib/staff/staff-program-scope";

export async function listParentMessageContacts(
  admin: SupabaseClient,
  supabase: SupabaseClient,
  organizationId: string,
  userId: string,
  schoolOfficeLabel: string,
  options?: {
    programId?: string | null;
  },
): Promise<{ familyId: string | null; guardianId: string | null; contacts: MessageContact[] }> {
  const familyIds = await getFamilyIdsForUser(supabase, userId, organizationId);
  const familyId = familyIds[0] ?? null;
  const guardianId = familyId
    ? await getGuardianIdForUser(admin, userId, organizationId, familyId)
    : null;
  const contacts: MessageContact[] = [];
  const programId = options?.programId?.trim() || null;

  contacts.push({
    key: "school_office",
    kind: "school_office",
    name: schoolOfficeLabel,
    subtitle: "Admin",
    color: "#4A6354",
  });

  if (!familyId) {
    return { familyId, guardianId, contacts };
  }

  let enrolledStudentIds: string[] | null = null;
  if (programId) {
    const { data: enrollmentRows, error: enrollmentError } = await admin
      .from("enrollments")
      .select("student_id, students!inner(family_id)")
      .eq("organization_id", organizationId)
      .eq("program_id", programId)
      .eq("status", "enrolled")
      .eq("students.family_id", familyId);

    if (enrollmentError) throw new Error(enrollmentError.message);

    enrolledStudentIds = (enrollmentRows ?? [])
      .map((row) => (row.student_id ? String(row.student_id) : null))
      .filter((id): id is string => Boolean(id));

    if (enrolledStudentIds.length === 0) {
      return { familyId, guardianId, contacts };
    }
  }

  let assignmentsQuery = admin
    .from("student_teacher_assignments")
    .select(
      `
      staff_members!inner (
        id,
        first_name,
        last_name,
        role_title,
        profile_photo_url
      ),
      students!inner (
        id,
        family_id
      )
    `,
    )
    .eq("organization_id", organizationId)
    .eq("students.family_id", familyId);

  if (enrolledStudentIds) {
    assignmentsQuery = assignmentsQuery.in("students.id", enrolledStudentIds);
  }

  const { data: assignments, error } = await assignmentsQuery;

  if (error) throw new Error(error.message);

  const teacherMap = new Map<string, MessageContact>();
  for (const row of assignments ?? []) {
    const staffRaw = row.staff_members as
      | {
          id: string;
          first_name: string;
          last_name: string;
          role_title?: string | null;
          profile_photo_url?: string | null;
        }
      | {
          id: string;
          first_name: string;
          last_name: string;
          role_title?: string | null;
          profile_photo_url?: string | null;
        }[]
      | null;
    const staff = Array.isArray(staffRaw) ? staffRaw[0] : staffRaw;
    if (!staff) continue;

    const staffMemberId = String(staff.id);
    if (teacherMap.has(staffMemberId)) continue;

    const name = [staff.first_name, staff.last_name].filter(Boolean).join(" ");
    teacherMap.set(staffMemberId, {
      key: `staff:${staffMemberId}`,
      kind: "staff_member",
      staffMemberId,
      name: name || "Teacher",
      subtitle: staff.role_title ?? "Teacher",
      color: colorForKey(staffMemberId),
      profilePhotoUrl:
        typeof staff.profile_photo_url === "string" && staff.profile_photo_url.trim()
          ? staff.profile_photo_url.trim()
          : null,
    });
  }

  contacts.push(...teacherMap.values());
  return { familyId, guardianId, contacts };
}

export async function listTeacherMessageContacts(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
): Promise<MessageContact[]> {
  const programIds = scopedProgramIds(
    await loadStaffProgramScope(admin, organizationId, staffMemberId),
  );
  const students = await listAssignedEnrolledStudents(
    admin,
    organizationId,
    staffMemberId,
    { programIds },
  );

  const studentsByFamily = new Map<string, typeof students>();
  for (const student of students) {
    if (!student.familyId) continue;
    const familyStudents = studentsByFamily.get(student.familyId) ?? [];
    familyStudents.push(student);
    studentsByFamily.set(student.familyId, familyStudents);
  }

  const familyIds = [...studentsByFamily.keys()];
  const [guardianMaps, enrolledStudentsByFamily] = await Promise.all([
    loadFamilyGuardianDisplayMaps(admin, organizationId, familyIds),
    listFamilyEnrolledStudents(admin, organizationId, familyIds, { programIds }),
  ]);

  const displayContext: ParticipantDisplayContext = {
    families: guardianMaps.families,
    staffMembers: new Map(),
    guardians: guardianMaps.guardians,
    familyPrimaryGuardianIds: guardianMaps.familyPrimaryGuardianIds,
    familyFirstGuardianIds: guardianMaps.familyFirstGuardianIds,
    familyEnrolledStudents: enrolledStudentsByFamily,
    schoolOfficeLabel: "",
    currentUserId: "",
  };

  const contacts: MessageContact[] = [];
  for (const [guardianId, guardian] of guardianMaps.guardians) {
    const familyId = guardian.familyId;
    if (!familyId || !familyIds.includes(familyId)) continue;
    const enrolledStudents = enrolledStudentsByFamily.get(familyId) ?? [];
    if (enrolledStudents.length === 0) continue;
    contacts.push({
      key: `guardian:${guardianId}`,
      kind: "guardian",
      guardianId,
      familyId,
      name: resolveGuardianDisplayName(guardianId, displayContext) ?? "Parent",
      subtitle:
        enrolledStudents.length > 0
          ? formatEnrolledStudentSubtitle(enrolledStudents)
          : undefined,
      subtitleStudents: toMessageStudentRefs(enrolledStudents),
      subtitleStudentSummaries: toMessageStudentSummaries(enrolledStudents),
      color: colorForKey(guardianId),
      profilePhotoUrl: guardianDisplayPhotoUrl(guardianId, displayContext),
    });
  }

  return contacts.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listAdminMessageContacts(
  admin: SupabaseClient,
  organizationId: string,
  schoolOfficeLabel: string,
): Promise<MessageContact[]> {
  const contacts: MessageContact[] = [];

  const guardiansQuery = admin
    .from("guardians")
    .select("id, first_name, last_name, family_id, profile_photo_url")
    .eq("organization_id", organizationId)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .limit(500);

  const [{ data: guardianRows, error: guardiansError }, staffMembers] =
    await Promise.all([guardiansQuery, listStaffMembers(admin, organizationId)]);

  if (guardiansError) throw new Error(guardiansError.message);

  const familyIds = [
    ...new Set(
      (guardianRows ?? [])
        .map((row) => (row.family_id ? String(row.family_id) : null))
        .filter((familyId): familyId is string => Boolean(familyId)),
    ),
  ];

  const enrolledStudentsByFamily =
    familyIds.length > 0
      ? await listFamilyEnrolledStudentsForMessageContacts(
          admin,
          organizationId,
          familyIds,
        )
      : new Map();

  for (const guardian of guardianRows ?? []) {
    const guardianId = String(guardian.id);
    const familyId = guardian.family_id ? String(guardian.family_id) : null;
    const name = [guardian.first_name, guardian.last_name].filter(Boolean).join(" ");
    const enrolledStudents = familyId ? enrolledStudentsByFamily.get(familyId) ?? [] : [];
    if (enrolledStudents.length === 0) continue;

    contacts.push({
      key: `guardian:${guardianId}`,
      kind: "guardian",
      guardianId,
      familyId: familyId ?? undefined,
      name: name || "Parent",
      subtitle:
        enrolledStudents.length > 0
          ? formatEnrolledStudentFirstNames(enrolledStudents)
          : "Parent",
      subtitleStudents: toMessageStudentRefs(enrolledStudents),
      subtitleStudentSummaries: toMessageStudentSummaries(enrolledStudents),
      color: colorForKey(guardianId),
      profilePhotoUrl: resolveGuardianProfilePhotoUrl(
        typeof guardian.profile_photo_url === "string" ? guardian.profile_photo_url : null,
        enrolledStudents,
      ),
    });
  }

  for (const staff of staffMembers) {
    if (staff.employmentStatus !== "active") continue;
    const name = [staff.firstName, staff.lastName].filter(Boolean).join(" ");
    contacts.push({
      key: `staff:${staff.id}`,
      kind: "staff_member",
      staffMemberId: staff.id,
      name: name || "Staff",
      subtitle: staff.roleTitle ?? staff.portalRole ?? "Staff",
      color: colorForKey(staff.id),
      profilePhotoUrl: staff.profilePhotoUrl,
    });
  }

  return contacts;
}
