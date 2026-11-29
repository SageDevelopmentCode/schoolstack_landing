import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import GardenRoot from "@/components/garden/GardenRoot";
import SchoolAdminAccessDenied from "@/components/school-admin/SchoolAdminAccessDenied";
import MudKitchenPortalShell from "@/components/mudkitchen-portal/MudKitchenPortalShell";
import { countDueCustomerInvoices } from "@/lib/mudkitchen-portal/customer-invoices";
import { schoolAdminLoginPath } from "@/lib/school-admin/access";
import { getSchoolAdminPageAccess } from "@/lib/school-admin/page-access";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import {
  FREE_PLAN_UPGRADE_QUERY,
  MUDKITCHEN_ACCOUNT_LABEL,
} from "@/lib/school-admin/free-plan-upgrade";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function MudKitchenPortalLayout({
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

  const { org } = access;

  // Free schools see the unlock popup on Home instead of the account pages.
  if (org.plan === "free") {
    const params = new URLSearchParams({
      [FREE_PLAN_UPGRADE_QUERY]: MUDKITCHEN_ACCOUNT_LABEL,
    });
    redirect(`${schoolAdminPath(slug, "home")}?${params.toString()}`);
  }

  const supabase = createClient(await cookies());
  const dueInvoiceCount = await countDueCustomerInvoices(supabase, org.id);

  return (
    <GardenRoot className="min-h-dvh bg-[var(--sf-cream)]">
      <MudKitchenPortalShell
        slug={slug}
        schoolName={org.name}
        branding={org.branding}
        dueInvoiceCount={dueInvoiceCount}
      >
        {children}
      </MudKitchenPortalShell>
    </GardenRoot>
  );
}
