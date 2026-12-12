import nextDynamic from "next/dynamic";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import AdminPageSkeleton from "@/components/school-admin/AdminPageSkeleton";
import AdminGardenRouteSkeleton from "@/components/school-admin/garden/AdminGardenRouteSkeleton";
import ApplicationSubmissionsPageShell from "@/components/school-admin/admissions/ApplicationSubmissionsPageShell";
import ApplicationSubmissionsTableLoader from "@/components/school-admin/admissions/ApplicationSubmissionsTableLoader";
import ApplicationSubmissionsTableSkeleton from "@/components/school-admin/admissions/ApplicationSubmissionsTableSkeleton";
import SchoolAdminComingSoon from "@/components/school-admin/SchoolAdminComingSoon";
import {
  getAdminPageLabel,
  getAdminSubtabLabel,
} from "@/lib/organization-settings/admin-nav";
import { isAdminNavPathEnabled } from "@/lib/organization-settings/admin-routes";
import { fetchStudentsPageMeta } from "@/lib/school-admin/students-page-meta";
import { fetchSubmissionPageMeta } from "@/lib/school-admin/submissions-page-meta";
import StudentsPageShell from "@/components/school-admin/students/StudentsPageShell";
import StudentsTableLoader from "@/components/school-admin/students/StudentsTableLoader";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import {
  freePlanLockedUpgradeLabel,
  freePlanUpgradePath,
} from "@/lib/school-admin/free-plan-upgrade";
import { isSchoolGalleryEnabled } from "@/lib/school-gallery/gallery-enabled";
import { loadNewsletterWorkspaceForAdmin } from "@/lib/school-admin/newsletter/newsletter-db";
import { newsletterPrimaryFromBranding } from "@/lib/school-admin/newsletter/newsletter-branding-meta";
import { createEmptyNewsletterWorkspace } from "@/lib/school-admin/newsletter/newsletter-workspace-storage";
import { parseProgramParentPortalOrgConfig } from "@/lib/admissions/program-parent-portal-governance";
import { parseAdmissionsOrgSettings } from "@/lib/admissions/admissions-org-settings";
import { ParentThemeProvider } from "@/components/school-parent/ParentThemeContext";
import { requireSchoolAdminPage } from "@/lib/school-admin/page-access";
import { loadAdminStaffHoursPageData } from "@/lib/school-admin/staff-hours/load-admin-staff-hours-page-data";
import { loadAdminFormsDocumentsPageData } from "@/lib/school-admin/forms-documents/load-forms-documents-page-data";
import { getStaffMemberIdForUser } from "@/lib/staff/teacher-portal-access";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

const ProgramsPage = nextDynamic(
  () => import("@/components/school-admin/admissions/ProgramsPage"),
  { loading: () => <AdminPageSkeleton label="Loading programs" /> },
);
import EnrollmentFlowsPageShell from "@/components/school-admin/admissions/EnrollmentFlowsPageShell";
import EnrollmentFlowsListLoader from "@/components/school-admin/admissions/EnrollmentFlowsListLoader";
const PaymentsSetupPage = nextDynamic(
  () => import("@/components/school-admin/admissions/PaymentsSetupPage"),
  { loading: () => <AdminPageSkeleton label="Loading payments setup" /> },
);
const FinancesRevenuePage = nextDynamic(
  () => import("@/components/school-admin/finances/FinancesRevenuePage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading revenue" layout="table" /> },
);
const FinancesTransactionsPage = nextDynamic(
  () => import("@/components/school-admin/finances/FinancesTransactionsPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading transactions" layout="table" /> },
);
import TuitionPageShell from "@/components/school-admin/tuition/TuitionPageShell";
import TuitionDashboardLoader from "@/components/school-admin/tuition/TuitionDashboardLoader";
import { fetchTuitionSetupStatus } from "@/lib/tuition/setup-status";
const StaffPage = nextDynamic(
  () => import("@/components/school-admin/staff/StaffPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading staff" layout="split" /> },
);
const StudentDocumentsPage = nextDynamic(
  () => import("@/components/school-admin/student-documents/StudentDocumentsPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading student documents" layout="table" /> },
);
const ClassroomsPage = nextDynamic(
  () => import("@/components/school-admin/classrooms/ClassroomsPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading classrooms" layout="split" /> },
);
const AdminFormsDocumentsPage = nextDynamic(
  () => import("@/components/school-admin/forms-documents/AdminFormsDocumentsPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading forms" layout="table" /> },
);
const FridayBranchPage = nextDynamic(
  () => import("@/components/school-admin/friday-branch/FridayBranchPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading Friday Branch" layout="table" /> },
);
const GardenAttendancePage = nextDynamic(
  () => import("@/components/school-admin/attendance/GardenAttendancePage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading attendance" layout="table" /> },
);
const StaffHoursPage = nextDynamic(
  () => import("@/components/school-admin/staff-hours/StaffHoursPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading staff hours" /> },
);
const SchoolProfilePage = nextDynamic(
  () => import("@/components/school-admin/school-profile/SchoolProfilePage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading school profile" /> },
);
const NewsletterPage = nextDynamic(
  () => import("@/components/school-admin/newsletter/NewsletterPage"),
  { loading: () => <AdminGardenRouteSkeleton label="Loading newsletters" layout="table" /> },
);

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; feature: string; subtab: string }>;
  searchParams: Promise<{ edition?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, feature, subtab } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    return { title: "School Not Found" };
  }

  if (freePlanLockedUpgradeLabel(org.plan, feature, subtab)) {
    return { title: `Upgrade · ${org.name} Admin` };
  }

  if (!isAdminNavPathEnabled(org.features, feature, subtab)) {
    return { title: "School Not Found" };
  }

  const subtabLabel = getAdminSubtabLabel(
    feature,
    subtab,
    org.features.feature_nav?.admin,
  );
  const parentLabel = getAdminPageLabel(
    feature,
    org.features.feature_nav?.admin,
  );

  return {
    title: `${subtabLabel} · ${parentLabel} · ${org.name} Admin`,
  };
}

export default async function SchoolAdminSubtabPage({
  params,
  searchParams,
}: PageProps) {
  const { slug, feature, subtab } = await params;
  const resolvedSearchParams = await searchParams;
  const editionParam = resolvedSearchParams.edition;
  const initialEditionId =
    typeof editionParam === "string"
      ? editionParam
      : Array.isArray(editionParam)
        ? editionParam[0] ?? null
        : null;
  // Before any data loads: the layout's check does not run on client-side navigations.
  const { org, user } = await requireSchoolAdminPage(slug);
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const upgradePath = freePlanUpgradePath(slug, org.plan, feature, subtab);
  if (upgradePath) {
    redirect(upgradePath);
  }

  if (!isAdminNavPathEnabled(org.features, feature, subtab)) {
    notFound();
  }

  const subtabLabel = getAdminSubtabLabel(
    feature,
    subtab,
    org.features.feature_nav?.admin,
  );
  const parentLabel = getAdminPageLabel(
    feature,
    org.features.feature_nav?.admin,
  );

  if (
    (feature === "admissions" && subtab === "programs") ||
    (feature === "my_school" && subtab === "programs")
  ) {
    const { data: settingsRow } = await supabase
      .from("organization_settings")
      .select("admissions")
      .eq("organization_id", org.id)
      .maybeSingle();
    const programParentPortalConfig = parseProgramParentPortalOrgConfig(
      parseAdmissionsOrgSettings(settingsRow?.admissions),
    );

    return (
      <ProgramsPage
        organizationId={org.id}
        branding={org.branding}
        orgFeatures={org.features}
        slug={slug}
        programParentPortalConfig={programParentPortalConfig}
      />
    );
  }

  if (feature === "admissions" && subtab === "flows") {
    return (
      <EnrollmentFlowsPageShell
        organizationId={org.id}
        branding={org.branding}
        schoolName={org.name}
        slug={slug}
      >
        <Suspense fallback={null}>
          <EnrollmentFlowsListLoader organizationId={org.id} />
        </Suspense>
      </EnrollmentFlowsPageShell>
    );
  }

  if (feature === "admissions" && subtab === "payments") {
    return (
      <Suspense>
        <PaymentsSetupPage
          organizationId={org.id}
          orgSlug={slug}
          branding={org.branding}
          schoolName={org.name}
        />
      </Suspense>
    );
  }

  if (feature === "admissions" && subtab === "submissions") {
    const initialMeta = await fetchSubmissionPageMeta(supabase, org.id);

    return (
      <ApplicationSubmissionsPageShell
        organizationId={org.id}
        branding={org.branding}
        schoolName={org.name}
        slug={slug}
        initialMeta={initialMeta}
      >
        <Suspense fallback={<ApplicationSubmissionsTableSkeleton />}>
          <ApplicationSubmissionsTableLoader organizationId={org.id} />
        </Suspense>
      </ApplicationSubmissionsPageShell>
    );
  }

  if (feature === "finances" && subtab === "revenue") {
    return (
      <Suspense fallback={<AdminGardenRouteSkeleton label="Loading revenue" layout="table" />}>
        <FinancesRevenuePage
          organizationId={org.id}
          slug={slug}
          branding={org.branding}
          schoolName={org.name}
          transactionsEnabled={isAdminNavPathEnabled(org.features, "finances", "transactions")}
        />
      </Suspense>
    );
  }

  if (feature === "finances" && subtab === "transactions") {
    return (
      <Suspense fallback={<AdminGardenRouteSkeleton label="Loading transactions" layout="table" />}>
        <FinancesTransactionsPage
          organizationId={org.id}
          slug={slug}
          branding={org.branding}
          schoolName={org.name}
          revenueEnabled={isAdminNavPathEnabled(org.features, "finances", "revenue")}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "tuition") {
    const setupStatus = await fetchTuitionSetupStatus(supabase, org.id);

    return (
      <TuitionPageShell
        organizationId={org.id}
        branding={org.branding}
        slug={slug}
        setupStatus={setupStatus}
      >
        <Suspense fallback={null}>
          <TuitionDashboardLoader organizationId={org.id} />
        </Suspense>
      </TuitionPageShell>
    );
  }

  if (feature === "my_school" && subtab === "school_profile") {
    const { data: orgRow } = await supabase
      .from("organizations")
      .select("name, timezone")
      .eq("id", org.id)
      .maybeSingle();

    return (
      <Suspense>
        <SchoolProfilePage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
          schoolName={orgRow?.name ?? org.name}
          timezone={orgRow?.timezone ?? "America/Chicago"}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "students") {
    const initialMeta = await fetchStudentsPageMeta(supabase, org.id);

    return (
      <StudentsPageShell
        organizationId={org.id}
        branding={org.branding}
        slug={slug}
        initialMeta={initialMeta}
      >
        <Suspense fallback={null}>
          <StudentsTableLoader organizationId={org.id} />
        </Suspense>
      </StudentsPageShell>
    );
  }

  if (feature === "my_school" && subtab === "student_documents") {
    return (
      <Suspense>
        <StudentDocumentsPage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "staff") {
    return (
      <Suspense>
        <StaffPage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "classrooms") {
    return (
      <Suspense>
        <ClassroomsPage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "friday_branch") {
    return (
      <Suspense>
        <FridayBranchPage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
          initialParentPortalPaused={org.fridayBranchSettings.parent_portal_paused}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "staff_hours") {
    const admin = createAdminClient();
    const initialData = await loadAdminStaffHoursPageData(admin, org.id);

    return (
      <Suspense>
        <StaffHoursPage
          organizationId={org.id}
          slug={slug}
          branding={org.branding}
          initialData={initialData}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "attendance") {
    return (
      <Suspense>
        <GardenAttendancePage
          organizationId={org.id}
          branding={org.branding}
          slug={slug}
        />
      </Suspense>
    );
  }

  if (feature === "my_school" && subtab === "newsletters") {
    const admin = createAdminClient();
    const primaryColor = newsletterPrimaryFromBranding(org.branding);
    let initialWorkspace = createEmptyNewsletterWorkspace(org.name, primaryColor);
    try {
      initialWorkspace = await loadNewsletterWorkspaceForAdmin(admin, org.id, {
        schoolName: org.name,
        primaryColor,
      });
    } catch {
      // Local dev may be behind migrations; empty workspace still renders.
    }

    return (
      <NewsletterPage
        organizationId={org.id}
        slug={slug}
        schoolName={org.name}
        branding={org.branding}
        galleryEnabled={isSchoolGalleryEnabled(org.features)}
        initialEditionId={initialEditionId}
        initialWorkspace={initialWorkspace}
      />
    );
  }

  if (feature === "my_school" && subtab === "forms_documents") {
    const admin = createAdminClient();
    const [staffMemberId, pageData] = await Promise.all([
      getStaffMemberIdForUser(supabase, user.id, org.id),
      loadAdminFormsDocumentsPageData(admin, org.id),
    ]);

    return (
      <ParentThemeProvider branding={org.branding}>
        <AdminFormsDocumentsPage
          organizationId={org.id}
          slug={slug}
          staffMemberId={staffMemberId}
          initialForms={pageData.forms}
          initialResponsesByFormId={pageData.responsesByFormId}
          classroomOptions={pageData.classroomOptions}
        />
      </ParentThemeProvider>
    );
  }

  return (
    <SchoolAdminComingSoon
      branding={org.branding}
      pageName={`${subtabLabel} · ${parentLabel}`}
    />
  );
}
