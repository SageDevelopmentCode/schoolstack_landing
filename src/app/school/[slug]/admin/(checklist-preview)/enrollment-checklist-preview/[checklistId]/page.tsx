import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EnrollmentChecklistPreviewPageClient from "@/components/school-admin/admissions/EnrollmentChecklistPreviewPageClient";
import { getEnrollmentChecklistWithItems } from "@/lib/admissions/enrollment-checklist-templates";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { requireSchoolAdminPage } from "@/lib/school-admin/page-access";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; checklistId: string }>;
  searchParams: Promise<{ item?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    return { title: "Preview Not Found" };
  }

  return {
    title: `Enrollment Checklist Preview · ${org.name} Admin`,
  };
}

export default async function EnrollmentChecklistPreviewPage({
  params,
  searchParams,
}: PageProps) {
  const { slug, checklistId } = await params;
  const { item: initialItemId } = await searchParams;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  // Before any data loads: the layout's check does not run on client-side navigations.
  const { org } = await requireSchoolAdminPage(slug);

  const loaded = await getEnrollmentChecklistWithItems(supabase, checklistId);
  if (!loaded || loaded.template.organizationId !== org.id) {
    notFound();
  }

  return (
    <EnrollmentChecklistPreviewPageClient
      branding={org.branding}
      schoolName={org.name}
      slug={slug}
      enrollmentPath={loaded.template.enrollmentPath}
      title={loaded.template.name}
      items={loaded.items}
      initialItemId={initialItemId}
    />
  );
}
