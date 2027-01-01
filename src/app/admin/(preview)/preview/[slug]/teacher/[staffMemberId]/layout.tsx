import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import StaffPreviewShell from "@/components/admin/StaffPreviewShell";
import { PreviewPortalOptionsProvider } from "@/components/admin/PreviewPortalOptionsProvider";
import SchoolTeacherBaseline from "@/components/school-teacher/SchoolTeacherBaseline";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { isTeacherPortalEnabled } from "@/lib/organization-settings/teacher-routes";
import { listTeacherPreviewPortalOptionsForStaff } from "@/lib/staff/staff-preview-portal-options";
import { getStaffPreviewContext } from "@/lib/staff/staff-preview-server-cache";
import { staffPreviewBasePath } from "@/lib/staff/staff-preview-access";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import {
  loadStaffProgramScope,
  resolveScopedTeacherFeatures,
} from "@/lib/staff/staff-program-scope";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string; staffMemberId: string }>;
};

export default async function StaffTeacherPreviewLayout({
  children,
  params,
}: LayoutProps) {
  const { slug, staffMemberId } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherPortalEnabled(org.features)) {
    notFound();
  }

  let previewContext;
  try {
    previewContext = await getStaffPreviewContext(
      supabase,
      org.id,
      staffMemberId,
    );
  } catch {
    notFound();
  }

  if (
    !previewContext.portalRole ||
    previewContext.membershipStatus !== "active"
  ) {
    notFound();
  }

  const previewBasePath = staffPreviewBasePath(slug, staffMemberId);
  const admin = createAdminClient();
  const [portalOptions, features] = await Promise.all([
    listTeacherPreviewPortalOptionsForStaff(admin, {
      slug,
      staffMemberId,
      userId: previewContext.userId,
      org,
    }),
    loadStaffProgramScope(admin, org.id, staffMemberId).then((scope) =>
      resolveScopedTeacherFeatures(admin, org.id, org.features, scope),
    ),
  ]);

  return (
    <Suspense fallback={null}>
      <PreviewPortalOptionsProvider options={portalOptions}>
        <StaffPreviewShell
          schoolName={org.name}
          userProfile={previewContext.userProfile}
        >
          <SchoolTeacherBaseline
            slug={slug}
            organizationId={org.id}
            schoolName={org.name}
            branding={org.branding}
            features={features}
            userProfile={previewContext.userProfile}
            previewMode
            previewBasePath={previewBasePath}
            previewStaffMemberId={staffMemberId}
            staffMemberId={staffMemberId}
            portalOptions={portalOptions}
          >
            {children}
          </SchoolTeacherBaseline>
        </StaffPreviewShell>
      </PreviewPortalOptionsProvider>
    </Suspense>
  );
}
