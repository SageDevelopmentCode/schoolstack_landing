import { Suspense } from "react";
import type { Metadata } from "next";
import AdminDocumentationPage from "@/components/school-admin/AdminDocumentationPage";
import AdminDocumentationSkeleton from "@/components/school-admin/help-center/AdminDocumentationSkeleton";
import { ParentThemeProvider } from "@/components/school-parent/ParentThemeContext";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { requireSchoolAdminPage } from "@/lib/school-admin/page-access";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    return { title: "School Not Found" };
  }

  return {
    title: `How-to guides · ${org.name} Admin`,
  };
}

export default async function SchoolAdminDocumentationRoute({ params }: PageProps) {
  const { slug } = await params;
  const { org } = await requireSchoolAdminPage(slug);

  // The Garden page and its skeleton read the school's theme from this provider.
  return (
    <ParentThemeProvider branding={org.branding}>
      <Suspense fallback={<AdminDocumentationSkeleton />}>
        <AdminDocumentationPage
          slug={slug}
          schoolName={org.name}
          branding={org.branding}
          features={org.features}
          plan={org.plan}
        />
      </Suspense>
    </ParentThemeProvider>
  );
}
