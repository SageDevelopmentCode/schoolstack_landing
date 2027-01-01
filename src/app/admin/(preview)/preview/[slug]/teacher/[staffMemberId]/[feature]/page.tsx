import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import SchoolTeacherComingSoon from "@/components/school-teacher/SchoolTeacherComingSoon";
import TeacherDashboardPage from "@/components/school-teacher/TeacherDashboardPage";
import TeacherMyStudentsPage from "@/components/school-teacher/TeacherMyStudentsPage";
import TeacherMessagesPage from "@/components/school-teacher/TeacherMessagesPage";
import { getTeacherPageLabel } from "@/lib/organization-settings/teacher-nav";
import { isTeacherFeatureEnabled } from "@/lib/organization-settings/teacher-routes";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import {
  getStaffPreviewContext,
} from "@/lib/staff/staff-preview-server-cache";
import {
  loadTeacherMessagesPreviewInbox,
  loadTeacherMyStudentsPreviewData,
  staffPreviewBasePath,
} from "@/lib/staff/staff-preview-access";
import { loadTeacherCalendarPreviewData } from "@/lib/school-events/load-teacher-calendar-data";
import { loadTeacherCommitteesPreviewData } from "@/lib/committees/load-teacher-committees-data";
import { loadTeacherClassroomSignupsPageData } from "@/lib/classroom-signups/load-classroom-signups-page-data";
import { loadTeacherFormsDocumentsPageData } from "@/lib/school-teacher/forms-documents/load-forms-documents-page-data";
import { mintTeacherFormUploadPreviewUrls } from "@/lib/school-teacher/forms-documents/mint-teacher-form-upload-preview-urls";
import { loadTeacherDashboardPreviewData } from "@/lib/school-teacher/load-teacher-dashboard-data";
import { loadTeacherMyHoursPreviewData } from "@/lib/school-teacher/my-hours/load-teacher-my-hours-data";
import {
  isTeacherNewslettersFeatureEnabled,
  loadParentNewsletterDetailBundleForOrganization,
  loadParentNewslettersListBundle,
} from "@/lib/parent-portal/newsletters/load-parent-newsletters";
import { staffPreviewFeaturePath } from "@/lib/staff/staff-preview-paths";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import {
  loadStaffProgramScope,
  resolveScopedTeacherFeatures,
} from "@/lib/staff/staff-program-scope";

const TeacherNewslettersPage = nextDynamic(
  () => import("@/components/school-teacher/newsletters/TeacherNewslettersPage"),
);

const TeacherCalendarPage = nextDynamic(
  () => import("@/components/school-teacher/TeacherCalendarPage"),
);

const TeacherClassroomSignupsPage = nextDynamic(
  () =>
    import(
      "@/components/classroom-signups/teacher/TeacherClassroomSignupsPage"
    ),
);

const TeacherFormsDocumentsPage = nextDynamic(
  () =>
    import(
      "@/components/school-teacher/forms-documents/TeacherFormsDocumentsPage"
    ),
);

const TeacherAttendancePage = nextDynamic(
  () => import("@/components/school-teacher/TeacherAttendancePage"),
);

const TeacherCommitteesPage = nextDynamic(
  () => import("@/components/school-teacher/committees/TeacherCommitteesPage"),
);

const TeacherMyHoursPage = nextDynamic(
  () => import("@/components/school-teacher/my-hours/TeacherMyHoursPage"),
);

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; staffMemberId: string; feature: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, feature } = await params;
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherFeatureEnabled(org.features, feature)) {
    return { title: "Preview Not Found" };
  }

  const pageName = getTeacherPageLabel(
    feature,
    org.features.feature_nav?.teacher,
  );

  return {
    title: `${pageName} · ${org.name} Staff Preview`,
  };
}

export default async function StaffTeacherPreviewFeaturePage({
  params,
  searchParams,
}: PageProps) {
  const { slug, staffMemberId, feature } = await params;
  const resolvedSearchParams = await searchParams;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);

  if (!org || !isTeacherFeatureEnabled(org.features, feature)) {
    notFound();
  }

  const pageName = getTeacherPageLabel(
    feature,
    org.features.feature_nav?.teacher,
  );

  const previewContext = await getStaffPreviewContext(
    supabase,
    org.id,
    staffMemberId,
  );

  if (!previewContext.portalRole || previewContext.membershipStatus !== "active") {
    notFound();
  }

  const previewBasePath = staffPreviewBasePath(slug, staffMemberId);
  const admin = createAdminClient();
  const features = await resolveScopedTeacherFeatures(
    admin,
    org.id,
    org.features,
    await loadStaffProgramScope(admin, org.id, staffMemberId),
  );
  if (!isTeacherFeatureEnabled(features, feature)) {
    notFound();
  }

  if (feature === "dashboard") {
    const initialSummary = await loadTeacherDashboardPreviewData({
      organizationId: org.id,
      slug,
      features,
      staffMemberId,
      schoolName: org.name,
    });

    return (
      <TeacherDashboardPage
        organizationId={org.id}
        slug={slug}
        schoolName={org.name}
        branding={org.branding}
        features={features}
        userProfile={previewContext.userProfile}
        roleTitle={previewContext.roleTitle}
        portalRole={previewContext.portalRole}
        initialSummary={initialSummary}
        previewMode
        teacherBasePath={previewBasePath}
      />
    );
  }

  if (feature === "my_students") {
    const initialData = await loadTeacherMyStudentsPreviewData(
      admin,
      org.id,
      staffMemberId,
    );

    return (
      <TeacherMyStudentsPage
        organizationId={org.id}
        branding={org.branding}
        slug={slug}
        staffMemberId={initialData.staffMemberId}
        initialStudents={initialData.students}
        initialClassrooms={initialData.staffClassrooms}
        programIds={initialData.programIds}
        previewMode
      />
    );
  }

  if (feature === "messages") {
    const initialInbox = await loadTeacherMessagesPreviewInbox(
      admin,
      org.id,
      staffMemberId,
      org.name,
    );

    return (
      <TeacherMessagesPage
        organizationId={org.id}
        organizationSlug={slug}
        schoolName={org.name}
        branding={org.branding}
        staffMemberId={staffMemberId}
        initialInbox={initialInbox}
        previewMode
      />
    );
  }

  if (feature === "calendar") {
    const initialData = await loadTeacherCalendarPreviewData({
      organizationId: org.id,
      staffMemberId: previewContext.staffMemberId,
      portalRole: previewContext.portalRole,
      membershipStatus: previewContext.membershipStatus,
    });

    return (
      <TeacherCalendarPage
        branding={org.branding}
        initialData={initialData}
        organizationId={org.id}
        previewMode
      />
    );
  }

  if (feature === "forms_documents") {
    const pageData = await loadTeacherFormsDocumentsPageData(
      admin,
      org.id,
      staffMemberId,
    );
    const uploadPreviewUrlsByFormId = await mintTeacherFormUploadPreviewUrls(
      admin,
      org.id,
      pageData.forms,
    );

    return (
      <TeacherFormsDocumentsPage
        organizationId={org.id}
        slug={slug}
        staffMemberId={staffMemberId}
        initialForms={pageData.forms}
        initialResponsesByFormId={pageData.responsesByFormId}
        classroomOptions={pageData.classroomOptions}
        previewMode
        uploadPreviewUrlsByFormId={uploadPreviewUrlsByFormId}
      />
    );
  }

  if (feature === "newsletters") {
    const editionId =
      typeof resolvedSearchParams.edition === "string" ? resolvedSearchParams.edition : null;
    const [initialList, detail] = await Promise.all([
      loadParentNewslettersListBundle(admin, org.id),
      editionId
        ? loadParentNewsletterDetailBundleForOrganization(admin, org.id, editionId, {
            isFeatureEnabled: isTeacherNewslettersFeatureEnabled,
          })
        : Promise.resolve(null),
    ]);
    return (
      <TeacherNewslettersPage
        organizationId={org.id}
        slug={slug}
        basePath={staffPreviewFeaturePath(slug, staffMemberId, "newsletters")}
        branding={org.branding}
        initialList={initialList}
        detailBundle={detail?.ok ? detail.bundle : null}
        previewMode
      />
    );
  }

  if (feature === "attendance") {
    return (
      <TeacherAttendancePage
        organizationId={org.id}
        branding={org.branding}
        slug={slug}
        previewMode
      />
    );
  }

  if (feature === "committees") {
    const selectedCommitteeId =
      typeof resolvedSearchParams.committee === "string"
        ? resolvedSearchParams.committee
        : null;
    const initialData = await loadTeacherCommitteesPreviewData({
      organizationId: org.id,
      staffMemberId,
      schoolSlug: slug,
      selectedCommitteeId,
    });
    const staffName =
      previewContext.userProfile.displayName ||
      previewContext.userProfile.email ||
      "Staff member";

    return (
      <TeacherCommitteesPage
        organizationId={org.id}
        schoolSlug={slug}
        schoolName={org.name}
        branding={org.branding}
        staffName={staffName}
        previewMode
        initialData={initialData}
      />
    );
  }

  if (feature === "classroom_signups") {
    const admin = createAdminClient();
    const pageData = await loadTeacherClassroomSignupsPageData(
      admin,
      org.id,
      staffMemberId,
    );

    return (
      <TeacherClassroomSignupsPage
        slug={slug}
        organizationId={org.id}
        teacherName={previewContext.userProfile.displayName}
        staffMemberId={staffMemberId}
        initialSignups={pageData.signups}
        initialResponsesBySignupId={pageData.responsesBySignupId}
        classroomOptions={pageData.classroomOptions}
        assignedFamilyCount={pageData.assignedFamilyCount}
        teacherBasePath={previewBasePath}
        previewMode
      />
    );
  }

  if (feature === "my_hours") {
    const initialData = await loadTeacherMyHoursPreviewData(
      admin,
      org.id,
      staffMemberId,
    );

    return (
      <TeacherMyHoursPage
        branding={org.branding}
        organizationId={org.id}
        slug={slug}
        initialData={initialData}
        previewMode
      />
    );
  }

  return (
    <SchoolTeacherComingSoon branding={org.branding} featureLabel={pageName} />
  );
}
