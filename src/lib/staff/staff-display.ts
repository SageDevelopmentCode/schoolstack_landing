import type { ParentPortalLoginDisplayStatus } from "@/components/admissions/ParentPortalLoginBadge";
import type { StaffMemberRecord, StaffPortalRole } from "@/lib/staff/staff-members";

export function staffDisplayName(
  member: Pick<StaffMemberRecord, "firstName" | "lastName"> &
    Partial<Pick<StaffMemberRecord, "email">>,
): string {
  return (
    [member.firstName, member.lastName].filter(Boolean).join(" ") ||
    member.email ||
    "Staff member"
  );
}

export function staffShortDisplayNameFromFullName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return trimmed;

  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) return trimmed;

  const first = parts[0];
  const last = parts[parts.length - 1];
  return `${first} ${last.charAt(0).toUpperCase()}.`;
}

export function employmentStatusLabel(
  status: StaffMemberRecord["employmentStatus"],
): string {
  switch (status) {
    case "active":
      return "Active";
    case "inactive":
      return "Inactive";
    case "on_leave":
      return "On leave";
    default:
      return status;
  }
}

export function portalRoleLabel(role: StaffPortalRole | null): string {
  if (role === "teacher") return "Teacher";
  if (role === "staff") return "Staff";
  return "—";
}

export type StaffProgramOption = { id: string; name: string };

/** "Kindergarten Co-op only". Null when the person covers the whole school. */
export function staffProgramAccessLabel(
  member: Pick<StaffMemberRecord, "programAccess" | "programIds">,
  programs: StaffProgramOption[],
): string | null {
  if (member.programAccess !== "selected") return null;
  const ids = member.programIds ?? [];
  if (ids.length === 0) return "No programs";
  if (ids.length === 1) {
    const name = programs.find((program) => program.id === ids[0])?.name;
    return name ? `${name} only` : "1 program only";
  }
  return `${ids.length} programs only`;
}

export function staffPortalLoginBadgeStatus(
  member: Pick<
    StaffMemberRecord,
    "isLinked" | "hasEverSignedIn" | "lastSignInAt"
  >,
): ParentPortalLoginDisplayStatus {
  return {
    accountLinked: member.isLinked,
    hasEverSignedIn: member.hasEverSignedIn ?? false,
    lastSignInAt: member.lastSignInAt ?? null,
  };
}
