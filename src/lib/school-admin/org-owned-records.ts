import type { SupabaseClient } from "@supabase/supabase-js";

const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * True for any value Postgres's `uuid` type accepts (8-4-4-4-12 hex). Deliberately not the strict
 * RFC 4122 check: some imported rows (e.g. guardians and families at one school) have hand-made
 * ids with a non-RFC version or variant, and rejecting them here reported real records as
 * "not part of this school".
 */
export function isUuidShaped(value: string): boolean {
  return UUID_SHAPE.test(value);
}

/**
 * Tables whose rows carry `organization_id`. School admin routes authorize the caller for one
 * organization, then often receive child ids (family, guardian, staff member…) in the request.
 * With the service-role client nothing stops an id from another school, so check ownership
 * before using the id.
 */
export type OrgOwnedTable =
  | "families"
  | "guardians"
  | "staff_members"
  | "students"
  | "message_threads";

/** True when `id` is a row of `table` in `organizationId`. Malformed ids are simply false. */
export async function recordBelongsToOrganization(
  admin: SupabaseClient,
  table: OrgOwnedTable,
  id: string | null | undefined,
  organizationId: string,
): Promise<boolean> {
  const trimmed = id?.trim() ?? "";
  if (!trimmed || !isUuidShaped(trimmed) || !isUuidShaped(organizationId)) return false;

  const { data, error } = await admin
    .from(table)
    .select("id")
    .eq("id", trimmed)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

/**
 * The school's stored name and slug. Use these, never request values, for anything that
 * reaches other people (email subjects, "School Office" labels, links in notifications).
 */
export async function loadOrganizationIdentity(
  admin: SupabaseClient,
  organizationId: string,
): Promise<{ name: string; slug: string }> {
  const { data, error } = await admin
    .from("organizations")
    .select("name, slug")
    .eq("id", organizationId)
    .single();

  if (error) throw error;
  return { name: String(data.name), slug: String(data.slug) };
}
