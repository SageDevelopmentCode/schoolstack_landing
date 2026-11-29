import { cookies } from "next/headers";
import type { Metadata } from "next";
import MudKitchenPortalOverview from "@/components/mudkitchen-portal/MudKitchenPortalOverview";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { fetchOrganizationProgressLog } from "@/lib/organization-progress";
import { fetchDueCustomerInvoices } from "@/lib/mudkitchen-portal/customer-invoices";
import { requireSchoolAdminPage } from "@/lib/school-admin/page-access";
import { createClient } from "@/utils/supabase/server";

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
    title: `MudKitchen · ${org.name}`,
  };
}

export default async function MudKitchenPortalOverviewPage({ params }: PageProps) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  // Before any data loads: the layout's check does not run on client-side navigations.
  const { org } = await requireSchoolAdminPage(slug);

  const progressEntries = await fetchOrganizationProgressLog(supabase, slug);
  const dueInvoices = await fetchDueCustomerInvoices(supabase, org.id);

  return (
    <MudKitchenPortalOverview
      slug={slug}
      schoolName={org.name}
      latestProgressEntry={progressEntries[0] ?? null}
      dueInvoices={dueInvoices}
    />
  );
}
