import type { SupabaseClient } from "@supabase/supabase-js";
import { apiError } from "@/lib/api/route-errors";
import { SchoolAdminAuthError } from "@/lib/school-admin/access";
import { BulletinError } from "./bulletin-errors";

export async function resolveBulletinOrganizationId(
  admin: SupabaseClient,
  slug: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data?.id ? String(data.id) : null;
}

/** Maps known bulletin/admin errors to their status; anything else is a reported 500. */
export function bulletinRouteError(
  route: string,
  request: Request,
  error: unknown,
  fallbackMessage: string,
): Response {
  if (error instanceof SchoolAdminAuthError || error instanceof BulletinError) {
    return apiError(route, {
      request,
      status: error.status,
      error: error.message,
      code: error.code,
      cause: error,
    });
  }
  return apiError(route, {
    request,
    status: 500,
    error: fallbackMessage,
    code: "internal_error",
    cause: error,
  });
}
