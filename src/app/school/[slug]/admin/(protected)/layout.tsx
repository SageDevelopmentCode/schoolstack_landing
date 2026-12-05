import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import SchoolAdminAccessDenied from "@/components/school-admin/SchoolAdminAccessDenied";
import SchoolAdminBaseline from "@/components/school-admin/SchoolAdminBaseline";
import {
  getSchoolAdminUserProfile,
  schoolAdminLoginPath,
} from "@/lib/school-admin/access";
import { getSchoolAdminPageAccess } from "@/lib/school-admin/page-access";
import { getPortalAccountLinkContext } from "@/lib/auth/portal-account-link-context";
import { portalAccountLinkOpensInNewTab } from "@/lib/auth/portal-switcher-types";
import { getAdminMessagesUnreadCount } from "@/lib/messages/unread-count-api";
import { fetchUnreadActivityNotificationCount } from "@/lib/school-admin/activity-notifications";
import { loadAdminNavCounts } from "@/lib/school-admin/admin-nav-counts";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function SchoolAdminProtectedLayout({
  children,
  params,
}: LayoutProps) {
  const { slug } = await params;
  const access = await getSchoolAdminPageAccess(slug);

  if (access.status === "not_found") {
    notFound();
  }

  if (access.status === "unauthenticated") {
    redirect(schoolAdminLoginPath(slug));
  }

  if (access.status === "forbidden") {
    return (
      <SchoolAdminAccessDenied
        branding={access.org.branding}
        schoolName={access.org.name}
        userEmail={access.userEmail}
      />
    );
  }

  const { org, user } = access;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const userProfile = getSchoolAdminUserProfile(user);
  const admin = createAdminClient();
  const messagesEnabled = Boolean(org.features.admin.messages);
  const navCountFlags = {
    staffHoursPending: Boolean(org.features.admin.my_school),
    applicationsToReview: Boolean(org.features.admin.admissions),
    committeeJoinRequests: Boolean(org.features.admin.committees),
    bulletinPending: Boolean(org.features.admin.bulletin),
  };
  const [
    initialMessagesUnreadCount,
    initialActivityUnreadCount,
    initialNavCounts,
    linkContext,
  ] = await Promise.all([
    messagesEnabled
      ? getAdminMessagesUnreadCount(admin, org.id, user.id, org.name).catch(() => 0)
      : Promise.resolve(0),
    fetchUnreadActivityNotificationCount(admin, user.id, org.id).catch(() => 0),
    loadAdminNavCounts(admin, org.id, navCountFlags, {
      organizationName: org.name,
      organizationSlug: slug,
    }).catch(() => null),
    getPortalAccountLinkContext(supabase, org.id, user.id),
  ]);

  const openPortalLinksInNewTab = portalAccountLinkOpensInNewTab(
    linkContext.groupId,
  );

  return (
    <SchoolAdminBaseline
      slug={slug}
      organizationId={org.id}
      schoolName={org.name}
      branding={org.branding}
      features={org.features}
      userProfile={userProfile}
      initialMessagesUnreadCount={initialMessagesUnreadCount}
      initialActivityUnreadCount={initialActivityUnreadCount}
      initialNavCounts={initialNavCounts ?? undefined}
      openPortalLinksInNewTab={openPortalLinksInNewTab}
      fridayBranchParentPortalPaused={org.fridayBranchSettings.parent_portal_paused}
      plan={org.plan}
    >
      {children}
    </SchoolAdminBaseline>
  );
}
