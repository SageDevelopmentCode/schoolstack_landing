import { notFound, redirect } from "next/navigation";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { getFirstTeacherNavPath } from "@/lib/organization-settings/teacher-nav";
import { schoolTeacherPath } from "@/lib/organization-settings/teacher-routes";
import { getRequestUser } from "@/lib/auth/session";
import { getCachedTeacherFeatures } from "@/lib/staff/teacher-portal-access-request";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function SchoolTeacherIndexPage({ params }: PageProps) {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    notFound();
  }

  // The layout handles signed-out visitors; this only picks the first page they can open.
  const user = await getRequestUser();
  const features = user
    ? await getCachedTeacherFeatures(user.id, org.id, org.features)
    : org.features;

  const firstPath = getFirstTeacherNavPath(
    slug,
    features.teacher,
    features.feature_nav?.teacher,
  );

  if (firstPath) {
    redirect(schoolTeacherPath(slug, firstPath.feature, firstPath.subtab));
  }

  redirect(schoolTeacherPath(slug, "dashboard"));
}
