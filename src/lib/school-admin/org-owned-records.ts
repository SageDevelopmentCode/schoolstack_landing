import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "@/lib/school-events/event-payload";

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
  if (!trimmed || !isUuid(trimmed) || !isUuid(organizationId)) return false;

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
