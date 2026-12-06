import type { SupabaseClient } from "@supabase/supabase-js";
import { BulletinError } from "./bulletin-errors";
import type { BulletinSubmitterKind } from "./types";

/** Who wrote a community post. Ids stay server-side; only name + role reach readers. */
export type BulletinSubmissionAuthor = {
  kind: BulletinSubmitterKind;
  userId: string;
  /** Every login linked to this person (account link group), for ownership checks. */
  linkedUserIds: string[];
  guardianId: string | null;
  familyId: string | null;
  staffMemberId: string | null;
  displayName: string;
  roleLabel: string;
  /** For the author outcome email. Never sent to readers or Discord. */
  email: string | null;
};

const ROLE_LABEL_MAX = 24;

export function staffBylineRoleLabel(roleTitle: string | null | undefined): string {
  const trimmed = roleTitle?.trim();
  if (trimmed && trimmed.length <= ROLE_LABEL_MAX) return trimmed;
  return "Teacher";
}

/** "Sarah M." (same shape as the admin activity feed's short subject labels). */
export function bylineDisplayName(
  first: string | null | undefined,
  last: string | null | undefined,
  fallback: string,
): string {
  const firstName = first?.trim();
  const lastName = last?.trim();
  if (firstName && lastName) return `${firstName} ${lastName.charAt(0).toUpperCase()}.`;
  return firstName || lastName || fallback;
}

/**
 * The guardian this parent posts as: the one in their primary family (first family
 * the access RPC returns) belonging to any linked login.
 */
export async function resolveFamilyBulletinAuthor(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    userId: string;
    linkedUserIds: string[];
    familyIds: string[];
    fallbackEmail?: string | null;
  },
): Promise<BulletinSubmissionAuthor> {
  const userIds = input.linkedUserIds.length > 0 ? input.linkedUserIds : [input.userId];
  if (input.familyIds.length === 0) {
    throw new BulletinError(
      "We couldn't find your family at this school.",
      "forbidden",
      403,
    );
  }

  const { data, error } = await admin
    .from("guardians")
    .select("id, family_id, user_id, first_name, last_name, email")
    .eq("organization_id", input.organizationId)
    .in("family_id", input.familyIds)
    .in("user_id", userIds);

  if (error) throw new BulletinError(error.message, "load_failed", 500);

  const rows = (data ?? []) as {
    id: string;
    family_id: string;
    user_id: string | null;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  }[];

  // Primary family first, then the signed-in login first.
  const ranked = [...rows].sort((a, b) => {
    const familyRank =
      input.familyIds.indexOf(String(a.family_id)) - input.familyIds.indexOf(String(b.family_id));
    if (familyRank !== 0) return familyRank;
    return (a.user_id === input.userId ? 0 : 1) - (b.user_id === input.userId ? 0 : 1);
  });
  const guardian = ranked[0];

  if (!guardian) {
    throw new BulletinError(
      "We couldn't find your guardian profile at this school.",
      "forbidden",
      403,
    );
  }

  return {
    kind: "family",
    userId: input.userId,
    linkedUserIds: userIds,
    guardianId: String(guardian.id),
    familyId: String(guardian.family_id),
    staffMemberId: null,
    displayName: bylineDisplayName(guardian.first_name, guardian.last_name, "A parent"),
    roleLabel: "Parent",
    email: guardian.email?.trim() || input.fallbackEmail?.trim() || null,
  };
}

export function resolveStaffBulletinAuthor(input: {
  userId: string;
  linkedUserIds: string[];
  staffMember: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    role_title: string | null;
  } | null;
  fallbackEmail?: string | null;
}): BulletinSubmissionAuthor {
  if (!input.staffMember) {
    throw new BulletinError(
      "We couldn't find your staff profile at this school.",
      "forbidden",
      403,
    );
  }
  const staff = input.staffMember;
  return {
    kind: "staff",
    userId: input.userId,
    linkedUserIds: input.linkedUserIds.length > 0 ? input.linkedUserIds : [input.userId],
    guardianId: null,
    familyId: null,
    staffMemberId: String(staff.id),
    displayName: bylineDisplayName(staff.first_name, staff.last_name, "A staff member"),
    roleLabel: staffBylineRoleLabel(staff.role_title),
    email: staff.email?.trim() || input.fallbackEmail?.trim() || null,
  };
}
