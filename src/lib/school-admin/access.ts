import type { SupabaseClient, User } from "@supabase/supabase-js";
import { userIsOrgAdmin } from "@/lib/admissions/application-auth";
import { freePlanSchoolAdminApiDenial } from "@/lib/school-admin/free-plan-api-guard";
import {
  getBearerAccessToken,
  signedInErrorMessage,
} from "@/lib/supabase/bearer-token";

export class SchoolAdminAuthError extends Error {
  code: "unauthenticated" | "forbidden";
  status: number;

  constructor(
    message: string,
    code: "unauthenticated" | "forbidden",
    status: number,
  ) {
    super(message);
    this.name = "SchoolAdminAuthError";
    this.code = code;
    this.status = status;
  }
}

export async function isPlatformAdmin(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data?.role === "admin";
}

export async function userCanAccessSchoolAdmin(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
): Promise<boolean> {
  const [platformAdmin, orgAdmin] = await Promise.all([
    isPlatformAdmin(supabase, userId),
    userIsOrgAdmin(supabase, userId, organizationId),
  ]);

  return platformAdmin || orgAdmin;
}

export async function canManageOrganization(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
): Promise<boolean> {
  return userCanAccessSchoolAdmin(supabase, userId, organizationId);
}

export async function requireSchoolAdminUser(
  supabase: SupabaseClient,
  organizationId: string,
  request?: Request,
): Promise<User> {
  const accessToken = request ? getBearerAccessToken(request) : null;
  const {
    data: { user },
    error,
  } = accessToken
    ? await supabase.auth.getUser(accessToken)
    : await supabase.auth.getUser();

  if (error || !user) {
    throw new SchoolAdminAuthError(
      signedInErrorMessage(accessToken, error),
      "unauthenticated",
      401,
    );
  }

  const allowed = await userCanAccessSchoolAdmin(
    supabase,
    user.id,
    organizationId,
  );

  if (!allowed) {
    throw new SchoolAdminAuthError(
      "You do not have admin access to this school.",
      "forbidden",
      403,
    );
  }

  if (request) {
    const denial = await freePlanSchoolAdminApiDenial({
      organizationId,
      pathname: new URL(request.url).pathname,
      method: request.method,
    });
    if (denial) {
      throw new SchoolAdminAuthError(denial, "forbidden", 403);
    }
  }

  return user;
}

export function schoolAdminLoginPath(slug: string): string {
  return `/school/${slug}/admin/login`;
}

export type SchoolAdminUserProfile = {
  displayName: string;
  email: string;
};

export function getSchoolAdminUserProfile(user: User): SchoolAdminUserProfile {
  const metadata = user.user_metadata ?? {};
  const metadataFullName =
    typeof metadata.full_name === "string" ? metadata.full_name.trim() : "";
  const metadataFirstName =
    typeof metadata.first_name === "string" ? metadata.first_name.trim() : "";
  const metadataLastName =
    typeof metadata.last_name === "string" ? metadata.last_name.trim() : "";

  const email = user.email?.trim() ?? "";
  const displayName =
    metadataFullName ||
    [metadataFirstName, metadataLastName].filter(Boolean).join(" ") ||
    email ||
    "Account";

  return { email, displayName };
}
