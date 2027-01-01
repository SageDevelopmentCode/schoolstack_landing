import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { getRequestUser } from "@/lib/auth/session";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import {
  resolveScopedTeacherFeatures,
  type StaffProgramScope,
} from "@/lib/staff/staff-program-scope";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import {
  TeacherPortalAuthError,
  getTeacherPortalProgramScopeForUser,
  getTeacherPortalStaffMemberIdForUser,
  getStaffUserProfile,
  userHasTeacherPortalAccess,
} from "@/lib/staff/teacher-portal-access";

export const getCachedUserHasTeacherPortalAccess = cache(
  async (userId: string, organizationId: string): Promise<boolean> => {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    return userHasTeacherPortalAccess(supabase, userId, organizationId);
  },
);

export const getCachedStaffMemberIdForUser = cache(
  async (userId: string, organizationId: string): Promise<string | null> => {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    return getTeacherPortalStaffMemberIdForUser(supabase, userId, organizationId);
  },
);

export const getCachedTeacherProgramScope = cache(
  async (userId: string, organizationId: string): Promise<StaffProgramScope> => {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    return getTeacherPortalProgramScopeForUser(supabase, userId, organizationId);
  },
);

/** The school's features as the signed-in staff member gets them. */
export const getCachedTeacherFeatures = cache(
  async (
    userId: string,
    organizationId: string,
    features: OrganizationFeatures,
  ): Promise<OrganizationFeatures> => {
    const scope = await getCachedTeacherProgramScope(userId, organizationId);
    return resolveScopedTeacherFeatures(
      createAdminClient(),
      organizationId,
      features,
      scope,
    );
  },
);

export const getCachedStaffUserProfile = cache(
  async (userId: string, organizationId: string) => {
    const user = await getRequestUser();
    if (!user) {
      throw new TeacherPortalAuthError(
        "You must be signed in to continue. (missing_token)",
        "unauthenticated",
        401,
      );
    }

    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    return getStaffUserProfile(supabase, userId, organizationId, user);
  },
);

/** Teacher `[feature]` RSC pages: layout already redirects unauthenticated users. */
export async function getTeacherPortalPageUser(
  organizationId: string,
): Promise<User> {
  const user = await getRequestUser();
  if (!user) {
    throw new TeacherPortalAuthError(
      "You must be signed in to continue. (missing_token)",
      "unauthenticated",
      401,
    );
  }

  const allowed = await getCachedUserHasTeacherPortalAccess(
    user.id,
    organizationId,
  );
  if (!allowed) {
    throw new TeacherPortalAuthError(
      "You do not have staff access to this school.",
      "forbidden",
      403,
    );
  }

  return user;
}
