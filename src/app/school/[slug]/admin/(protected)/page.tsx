import { redirect } from "next/navigation";
import { getFirstAdminNavPath } from "@/lib/organization-settings/admin-nav";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import SchoolAdminEmptyState from "@/components/school-admin/SchoolAdminEmptyState";
import { requireSchoolAdminPage } from "@/lib/school-admin/page-access";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function SchoolAdminPage({ params }: PageProps) {
  const { slug } = await params;
  const { org } = await requireSchoolAdminPage(slug);

  if (org.plan === "free") {
    redirect(schoolAdminPath(slug, "home"));
  }

  const firstPath = getFirstAdminNavPath(
    org.features.admin,
    org.features.feature_nav?.admin,
  );

  if (firstPath) {
    redirect(schoolAdminPath(slug, firstPath.feature, firstPath.subtab));
  }

  return <SchoolAdminEmptyState branding={org.branding} />;
}
