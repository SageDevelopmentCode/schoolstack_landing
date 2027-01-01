import type { SupabaseClient } from "@supabase/supabase-js";
import { PortalRouteError } from "@/lib/api/portal-route-errors";
import { getFamilyIdsForUser } from "@/lib/admissions/application-auth";
import { userHasEnrolledAccess } from "@/lib/admissions/parent-portal-access";
import { participantsFromContact, isParentPeerGuardianContact } from "@/lib/messages/participants-from-contact";
import { assertCoopPeerMessageAllowed } from "@/lib/messages/coop-peer-messaging";
import {
  findOrCreateThread,
  getThreadDetail,
  markThreadRead,
} from "@/lib/messages/threads";
import { assertSchoolAdminCanAccessThread } from "@/lib/messages/thread-access";
import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from "@/lib/messages/constants";
import type { ParentPortalAccess } from "@/lib/parent-portal/parent-portal-access-rpc";
import type { MessageContactInput, MessageParticipantInput } from "@/lib/messages/types";
import {
  getStaffMemberIdForUser,
  getTeacherPortalStaffMemberIdForUser,
} from "@/lib/staff/teacher-portal-access";
import { requireTeacherPortalUser } from "@/lib/staff/teacher-portal-access-server";
import { requireSchoolAdminUser } from "@/lib/school-admin/access";
import { recordBelongsToOrganization } from "@/lib/school-admin/org-owned-records";
import {
  filterStudentIdsInStaffScope,
  loadStaffProgramScope,
} from "@/lib/staff/staff-program-scope";

/**
 * Thread access for a parent, using the access snapshot already loaded by `withParentPortalRoute`
 * (own guardian ids, linked family ids, enrolled access) so only the participants are read.
 * Returns the parent's primary family id.
 */
export async function assertParentCanAccessThread(
  admin: SupabaseClient,
  access: ParentPortalAccess,
  organizationId: string,
  threadId: string,
): Promise<string> {
  if (!access.hasEnrolledAccess) {
    throw new PortalRouteError("You do not have access to messages.", 403, "forbidden");
  }

  const familyIds = access.familyIds;
  if (familyIds.length === 0) throw new Error("No family found for this account.");

  const guardianIds = access.guardianIds;

  const { data: participants, error } = await admin
    .from("message_thread_participants")
    .select("family_id, guardian_id, participant_kind")
    .eq("thread_id", threadId)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);

  const allowed = (participants ?? []).some((row) => {
    if (
      row.participant_kind === "guardian" &&
      row.guardian_id &&
      guardianIds.includes(String(row.guardian_id))
    ) {
      return true;
    }

    return (
      row.participant_kind === "family" &&
      row.family_id &&
      familyIds.includes(String(row.family_id))
    );
  });

  if (!allowed) {
    throw new PortalRouteError("You do not have access to this thread.", 403, "forbidden");
  }
  return familyIds[0];
}

export async function assertTeacherCanAccessThread(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
  threadId: string,
): Promise<void> {
  const { data: participants, error } = await admin
    .from("message_thread_participants")
    .select("staff_member_id, participant_kind")
    .eq("thread_id", threadId)
    .eq("organization_id", organizationId);

  if (error) throw new Error(error.message);

  const allowed = (participants ?? []).some((row) => {
    if (
      row.participant_kind === "staff_member" &&
      String(row.staff_member_id) === staffMemberId
    ) {
      return true;
    }
    if (row.participant_kind === "school_office") {
      return (participants ?? []).some(
        (inner) =>
          inner.participant_kind === "staff_member" &&
          String(inner.staff_member_id) === staffMemberId,
      );
    }
    return false;
  });

  if (!allowed) {
    throw new PortalRouteError("You do not have access to this thread.", 403, "forbidden");
  }
}

export { assertSchoolAdminCanAccessThread };

/**
 * Contact ids come from the request body and are used with the service-role client, so every
 * guardian, family and staff id must belong to this school before a thread is created with it.
 */
async function assertContactInOrganization(
  admin: SupabaseClient,
  organizationId: string,
  contact: MessageContactInput,
): Promise<void> {
  const checks: Promise<boolean>[] = [];
  if (contact.guardianId) {
    checks.push(recordBelongsToOrganization(admin, "guardians", contact.guardianId, organizationId));
  }
  if (contact.familyId) {
    checks.push(recordBelongsToOrganization(admin, "families", contact.familyId, organizationId));
  }
  if (contact.staffMemberId) {
    checks.push(
      recordBelongsToOrganization(admin, "staff_members", contact.staffMemberId, organizationId),
    );
  }
  const results = await Promise.all(checks);
  if (results.some((belongs) => !belongs)) {
    throw new PortalRouteError("This contact isn't part of this school.", 404, "not_found");
  }
}

export async function resolveParticipantsForContact(
  admin: SupabaseClient,
  organizationId: string,
  contact: MessageContactInput,
  context: {
    guardianId?: string | null;
    familyId?: string | null;
    staffMemberId?: string | null;
    programId?: string | null;
    viewer: "parent" | "teacher" | "admin";
  },
): Promise<MessageParticipantInput[]> {
  await assertContactInOrganization(admin, organizationId, contact);

  if (context.viewer === "parent") {
    if (!context.guardianId) {
      throw new Error("No guardian profile found for this account.");
    }
    if (
      isParentPeerGuardianContact(contact, {
        guardianId: context.guardianId,
      })
    ) {
      if (!context.programId?.trim() || !context.familyId) {
        throw new Error("Program context is required to message co-op families.");
      }
      await assertCoopPeerMessageAllowed(admin, {
        organizationId,
        programId: context.programId,
        fromFamilyId: context.familyId,
        toGuardianId: contact.guardianId!,
      });
    }
    return participantsFromContact(contact, { guardianId: context.guardianId });
  }

  if (context.viewer === "teacher") {
    if (!context.staffMemberId) throw new Error("Staff profile not found.");
    if (contact.kind === "platform_support") {
      return participantsFromContact(contact, {
        staffMemberId: context.staffMemberId,
      });
    }
    if (contact.kind === "guardian" && contact.guardianId) {
      const { data: guardian, error: guardianError } = await admin
        .from("guardians")
        .select("family_id")
        .eq("id", contact.guardianId)
        .eq("organization_id", organizationId)
        .maybeSingle();

      if (guardianError) throw new Error(guardianError.message);
      if (!guardian?.family_id) {
        throw new Error("You can only message guardians of your assigned students.");
      }

      const [{ data: assignments, error }, scope] = await Promise.all([
        admin
          .from("student_teacher_assignments")
          .select("student_id, students!inner(family_id)")
          .eq("organization_id", organizationId)
          .eq("staff_member_id", context.staffMemberId)
          .eq("students.family_id", guardian.family_id),
        loadStaffProgramScope(admin, organizationId, context.staffMemberId),
      ]);

      if (error) throw new Error(error.message);
      const studentIds = await filterStudentIdsInStaffScope(
        admin,
        organizationId,
        scope,
        (assignments ?? []).map((row) => String(row.student_id)),
      );
      if (studentIds.length === 0) {
        throw new Error("You can only message guardians of your assigned students.");
      }
    }
    return participantsFromContact(contact, {
      guardianId: contact.guardianId,
      staffMemberId: context.staffMemberId,
    });
  }

  if (contact.kind === "school_office") {
    throw new Error("Select a parent to open the school office thread.");
  }

  if (contact.kind === "guardian" && contact.guardianId) {
    return participantsFromContact(contact, {});
  }

  if (contact.kind === "staff_member" && contact.staffMemberId) {
    return participantsFromContact(contact, {
      staffMemberId: context.staffMemberId,
    });
  }

  throw new Error("Invalid contact.");
}

export type GroupMemberInput = {
  kind: "guardian" | "staff_member";
  guardianId?: string;
  staffMemberId?: string;
};

async function assertIdsInOrganization(
  admin: SupabaseClient,
  table: "guardians" | "staff_members",
  ids: string[],
  organizationId: string,
): Promise<void> {
  if (ids.length === 0) return;
  const { data, error } = await admin
    .from(table)
    .select("id")
    .eq("organization_id", organizationId)
    .in("id", ids);
  if (error) throw new Error(error.message);
  if ((data ?? []).length !== ids.length) {
    throw new PortalRouteError("Someone in this group isn't part of this school.", 404, "not_found");
  }
}

/**
 * Participants for an admin-created group: the school office plus each picked parent and
 * staff member. Ids come from the request body and are used with the service-role client,
 * so every id must belong to this school.
 */
export async function resolveGroupParticipants(
  admin: SupabaseClient,
  organizationId: string,
  members: unknown,
): Promise<MessageParticipantInput[]> {
  if (!Array.isArray(members)) {
    throw new PortalRouteError("Pick the people for this group.", 400, "invalid_request");
  }

  const guardianIds = new Set<string>();
  const staffMemberIds = new Set<string>();
  for (const raw of members as GroupMemberInput[]) {
    const guardianId = typeof raw?.guardianId === "string" ? raw.guardianId.trim() : "";
    const staffMemberId = typeof raw?.staffMemberId === "string" ? raw.staffMemberId.trim() : "";
    if (raw?.kind === "guardian" && guardianId) {
      guardianIds.add(guardianId);
    } else if (raw?.kind === "staff_member" && staffMemberId) {
      staffMemberIds.add(staffMemberId);
    } else {
      throw new PortalRouteError("Groups can only include parents and staff.", 400, "invalid_request");
    }
  }

  const count = guardianIds.size + staffMemberIds.size;
  if (count < GROUP_MIN_MEMBERS) {
    throw new PortalRouteError(
      `Pick at least ${GROUP_MIN_MEMBERS} people to start a group.`,
      400,
      "invalid_request",
    );
  }
  if (count > GROUP_MAX_MEMBERS) {
    throw new PortalRouteError(
      `A group can have at most ${GROUP_MAX_MEMBERS} people.`,
      400,
      "invalid_request",
    );
  }

  await Promise.all([
    assertIdsInOrganization(admin, "guardians", [...guardianIds], organizationId),
    assertIdsInOrganization(admin, "staff_members", [...staffMemberIds], organizationId),
  ]);

  return [
    { kind: "school_office" },
    ...[...guardianIds].map((guardianId) => ({ kind: "guardian" as const, guardianId })),
    ...[...staffMemberIds].map((staffMemberId) => ({
      kind: "staff_member" as const,
      staffMemberId,
    })),
  ];
}

export const GROUP_NAME_MAX_LENGTH = 80;

export function normalizeGroupName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed.slice(0, GROUP_NAME_MAX_LENGTH) : null;
}

export {
  findOrCreateThread,
  getThreadDetail,
  markThreadRead,
  requireSchoolAdminUser,
  requireTeacherPortalUser,
  getStaffMemberIdForUser,
  getTeacherPortalStaffMemberIdForUser,
  getFamilyIdsForUser,
  userHasEnrolledAccess,
};
