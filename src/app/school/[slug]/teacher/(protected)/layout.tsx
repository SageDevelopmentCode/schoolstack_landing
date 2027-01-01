import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import SchoolTeacherBaseline from "@/components/school-teacher/SchoolTeacherBaseline";
import { getPortalAccountLinkContext } from "@/lib/auth/portal-account-link-context";
import { listSchoolPortalOptionsForUser } from "@/lib/auth/portal-switcher-server";
import { portalAccountLinkOpensInNewTab } from "@/lib/auth/portal-switcher-types";
import { getRequestUser } from "@/lib/auth/session";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { schoolTeacherLoginPath, isTeacherPortalEnabled } from "@/lib/organization-settings/teacher-routes";
import { getTeacherPortalActivityUnreadCount } from "@/lib/school-teacher/activity-notifications-server";
import {
  getCachedStaffMemberIdForUser,
  getCachedStaffUserProfile,
  getCachedTeacherFeatures,
  getCachedUserHasTeacherPortalAccess,
  getTeacherPortalPageUser,
} from "@/lib/staff/teacher-portal-access-request";
import { getStaffPortalRoleForUser } from "@/lib/staff/teacher-portal-access";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function SchoolTeacherProtectedLayout({
  children,
  params,
}: LayoutProps) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    notFound();
  }

  if (!isTeacherPortalEnabled(org.features)) {
    notFound();
  }

  const user = await getRequestUser();

  if (!user) {
    redirect(schoolTeacherLoginPath(slug));
  }

  const hasAccess = await getCachedUserHasTeacherPortalAccess(
    user.id,
    org.id,
  );

  if (!hasAccess) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-lg font-semibold text-gray-900">Access denied</h1>
          <p className="text-sm text-gray-600">
            You do not have staff access to this school. Contact your school
            administrator if you believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  const [userProfile, staffMemberId, features] = await Promise.all([
    getCachedStaffUserProfile(user.id, org.id),
    getCachedStaffMemberIdForUser(user.id, org.id),
    getCachedTeacherFeatures(user.id, org.id, org.features),
  ]);

  const initialActivityUnreadCount = staffMemberId
    ? await getTeacherPortalActivityUnreadCount(supabase, {
        organizationId: org.id,
        slug,
        staffMemberId,
        userId: user.id,
      })
    : 0;

  const [portalOptions, linkContext] = await Promise.all([
    listSchoolPortalOptionsForUser(supabase, user.id, slug, {
      org,
      hasTeacherAccess: true,
    }),
    getPortalAccountLinkContext(supabase, org.id, user.id),
  ]);

  const openPortalLinksInNewTab = portalAccountLinkOpensInNewTab(
    linkContext.groupId,
  );

  return (
    <SchoolTeacherBaseline
      slug={slug}
      organizationId={org.id}
      schoolName={org.name}
      branding={org.branding}
      features={features}
      userProfile={userProfile}
      staffMemberId={staffMemberId ?? undefined}
      initialActivityUnreadCount={initialActivityUnreadCount}
      portalOptions={portalOptions}
      openPortalLinksInNewTab={openPortalLinksInNewTab}
    >
      {children}
    </SchoolTeacherBaseline>
  );
}
