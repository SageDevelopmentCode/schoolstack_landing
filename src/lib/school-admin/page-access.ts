import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  fetchOrganizationWithSettings,
  type OrganizationWithSettings,
} from "@/lib/organization-settings/fetch";
import {
  requireSchoolAdminUser,
  SchoolAdminAuthError,
  schoolAdminLoginPath,
} from "@/lib/school-admin/access";
import { createClient } from "@/utils/supabase/server";

export type SchoolAdminPageAccess =
  | { status: "ok"; org: OrganizationWithSettings; user: User }
  | { status: "unauthenticated"; org: OrganizationWithSettings }
  | { status: "forbidden"; org: OrganizationWithSettings; userEmail: string | null }
  | { status: "not_found" };

/**
 * One admin check per request for `/school/[slug]/admin/*`, shared by layouts and pages.
 *
 * Layouts are not enough on their own: on a client-side navigation Next renders only the
 * segments that changed, so a layout's check does not run and a crafted RSC request reaches
 * the page directly. Every admin page therefore calls `requireSchoolAdminPage` too; `cache`
 * makes the second call free when the layout already ran in the same request.
 */
export const getSchoolAdminPageAccess = cache(
  async (slug: string): Promise<SchoolAdminPageAccess> => {
    const org = await fetchOrganizationWithSettings(slug);
    if (!org) return { status: "not_found" };

    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    try {
      const user = await requireSchoolAdminUser(supabase, org.id);
      return { status: "ok", org, user };
    } catch (error) {
      if (!(error instanceof SchoolAdminAuthError)) throw error;
      if (error.code === "unauthenticated") return { status: "unauthenticated", org };

      const {
        data: { user },
      } = await supabase.auth.getUser();
      return { status: "forbidden", org, userEmail: user?.email ?? null };
    }
  },
);

/** For admin pages: the org and signed-in admin, or a redirect / 404 before any data loads. */
export async function requireSchoolAdminPage(
  slug: string,
): Promise<{ org: OrganizationWithSettings; user: User }> {
  const access = await getSchoolAdminPageAccess(slug);
  if (access.status === "not_found") notFound();
  if (access.status === "unauthenticated") redirect(schoolAdminLoginPath(slug));
  if (access.status === "forbidden") notFound();
  return { org: access.org, user: access.user };
}
