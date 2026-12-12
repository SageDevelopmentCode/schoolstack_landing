import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { apiError } from "@/lib/api/route-errors";
import { requireSchoolAdminUser, SchoolAdminAuthError } from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";
import { StudentDocumentValidationError } from "./validate";

export type AdminDocumentsContext = {
  admin: SupabaseClient;
  user: User;
  organizationId: string;
};

export class StudentDocumentRouteError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "StudentDocumentRouteError";
  }
}

/** Signed-in admin of the school at `slug` (or a platform admin). */
export async function requireAdminForSchoolSlug(request: Request, slug: string): Promise<AdminDocumentsContext> {
  const supabase = await createClientFromRequest(request);
  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").select("id").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data?.id) throw new StudentDocumentRouteError("School not found.", 404, "not_found");
  const organizationId = String(data.id);
  const user = await requireSchoolAdminUser(supabase, organizationId, request);
  return { admin, user, organizationId };
}

/** Maps known errors to their status; everything else is a 500 with `fallback`. */
export function studentDocumentRouteError(
  route: string,
  request: Request,
  error: unknown,
  fallback: string,
) {
  if (error instanceof SchoolAdminAuthError) {
    return apiError(route, { request, status: error.status, error: error.message, code: error.code, cause: error });
  }
  if (error instanceof StudentDocumentRouteError) {
    return apiError(route, { request, status: error.status, error: error.message, code: error.code });
  }
  if (error instanceof StudentDocumentValidationError) {
    return apiError(route, { request, status: 400, error: error.message, code: "validation_failed" });
  }
  return apiError(route, { request, status: 500, error: fallback, cause: error, code: "internal_error" });
}
