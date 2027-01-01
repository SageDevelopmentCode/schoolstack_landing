import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TeacherDocumentationPage from "@/components/school-teacher/TeacherDocumentationPage";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import {
  isTeacherPortalEnabled,
  teacherDocumentationPath,
} from "@/lib/organization-settings/teacher-routes";
import {
  getCachedTeacherFeatures,
  getTeacherPortalPageUser,
} from "@/lib/staff/teacher-portal-access-request";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherPortalEnabled(org.features)) {
    return { title: "School Not Found" };
  }

  return {
    title: `How-to guides · ${org.name} Staff Portal`,
  };
}

export default async function SchoolTeacherDocumentationRoute({ params }: PageProps) {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherPortalEnabled(org.features)) {
    notFound();
  }

  const user = await getTeacherPortalPageUser(org.id);
  const features = await getCachedTeacherFeatures(user.id, org.id, org.features);

  const documentationBasePath = teacherDocumentationPath(slug);
  const bulletinEnabled = Boolean(org.features.admin?.bulletin);

  return (
    <Suspense fallback={null}>
      <TeacherDocumentationPage
        slug={slug}
        schoolName={org.name}
        branding={org.branding}
        features={features}
        bulletinEnabled={bulletinEnabled}
        documentationBasePath={documentationBasePath}
      />
    </Suspense>
  );
}
