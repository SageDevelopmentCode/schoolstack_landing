import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TeacherDocumentationPage from "@/components/school-teacher/TeacherDocumentationPage";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import {
  isTeacherPortalEnabled,
  teacherDocumentationPath,
} from "@/lib/organization-settings/teacher-routes";
import { staffPreviewBasePath } from "@/lib/staff/staff-preview-access";
import {
  loadStaffProgramScope,
  resolveScopedTeacherFeatures,
} from "@/lib/staff/staff-program-scope";
import { createAdminClient } from "@/utils/supabase/admin";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; staffMemberId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherPortalEnabled(org.features)) {
    return { title: "Preview Not Found" };
  }

  return {
    title: `How-to guides · ${org.name} Staff Preview`,
  };
}

export default async function StaffTeacherPreviewDocumentationPage({
  params,
}: PageProps) {
  const { slug, staffMemberId } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherPortalEnabled(org.features)) {
    notFound();
  }

  const admin = createAdminClient();
  const features = await resolveScopedTeacherFeatures(
    admin,
    org.id,
    org.features,
    await loadStaffProgramScope(admin, org.id, staffMemberId),
  );

  const teacherBasePath = staffPreviewBasePath(slug, staffMemberId);
  const documentationBasePath = teacherDocumentationPath(slug, { teacherBasePath });
  const bulletinEnabled = Boolean(org.features.admin?.bulletin);

  return (
    <Suspense fallback={null}>
      <TeacherDocumentationPage
        slug={slug}
        schoolName={org.name}
        branding={org.branding}
        features={features}
        bulletinEnabled={bulletinEnabled}
        teacherBasePath={teacherBasePath}
        documentationBasePath={documentationBasePath}
      />
    </Suspense>
  );
}
