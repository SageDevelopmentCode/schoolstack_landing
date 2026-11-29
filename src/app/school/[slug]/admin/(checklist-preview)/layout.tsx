import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import SchoolAdminAccessDenied from "@/components/school-admin/SchoolAdminAccessDenied";
import SchoolAdminChecklistPreviewShell from "@/components/school-admin/SchoolAdminChecklistPreviewShell";
import { schoolAdminLoginPath } from "@/lib/school-admin/access";
import { getSchoolAdminPageAccess } from "@/lib/school-admin/page-access";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export default async function SchoolAdminChecklistPreviewLayout({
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

  return (
    <SchoolAdminChecklistPreviewShell branding={org.branding}>
      {children}
    </SchoolAdminChecklistPreviewShell>
  );
}
