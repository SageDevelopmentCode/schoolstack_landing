import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import SchoolParentComingSoon from "@/components/school-parent/SchoolParentComingSoon";
import SchoolParentPageShell from "@/components/school-parent/SchoolParentPageShell";
import ParentBillingPage from "@/components/school-parent/billing/ParentBillingPage";
import ParentCalendarPageShell from "@/components/school-parent/calendar/ParentCalendarPageShell";
import ParentCalendarPreviewEventsLoader from "@/components/school-parent/calendar/ParentCalendarPreviewEventsLoader";
import ParentCommitteesPageShell from "@/components/school-parent/committees/ParentCommitteesPageShell";
import ParentHomePageShell from "@/components/school-parent/home/ParentHomePageShell";
import { fetchParentFeatureAnnouncements } from "@/lib/parent-portal/parent-feature-announcements";
import ParentHomePreviewContentLoader from "@/components/school-parent/home/ParentHomePreviewContentLoader";
import ParentMessagesPage from "@/components/school-parent/ParentMessagesPage";
import {
  familyPreviewBasePath,
  familyPreviewParentBasePath,
  familyPreviewParentPath,
  listFamilyChildrenForHomeByFamilyId,
} from "@/lib/admissions/family-preview-access";
import { loadParentAttendanceEligibleChildren } from "@/lib/parent-portal/attendance/load-parent-attendance-page-data";
import { loadParentAttendancePreviewHistory } from "@/lib/parent-portal/attendance/load-parent-attendance-preview-data";
import { loadParentFridayBranchPageBundle } from "@/lib/parent-portal/friday-branch/load-parent-friday-branch";
import { getFamilyPreviewProfile } from "@/lib/admissions/family-preview-server-cache";
import { loadParentCommitteesPreviewData } from "@/lib/committees/load-parent-committees-data";
import ParentClassroomSignupsPage from "@/components/classroom-signups/parent/ParentClassroomSignupsPage";
import ParentFormsDocumentsPage from "@/components/school-parent/forms-documents/ParentFormsDocumentsPage";
import ParentAttendancePage from "@/components/school-parent/attendance/ParentAttendancePage";
import ParentFridayBranchPage from "@/components/school-parent/friday-branch/ParentFridayBranchPage";
import ParentFridayBranchPausedState from "@/components/school-parent/friday-branch/ParentFridayBranchPausedState";
import { isFridayBranchParentPortalAvailable } from "@/lib/school-admin/friday-branch/friday-branch-org-settings";
import { buildParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import {
  loadParentClassroomSignupsPageBundle,
  loadParentSignupAttentionItems,
} from "@/lib/classroom-signups/load-parent-signups";
import {
  loadParentFormsDocumentsPageBundle,
} from "@/lib/school-parent/forms-documents/load-parent-forms";
import { mintParentFormUploadPreviewUrls } from "@/lib/school-parent/forms-documents/mint-parent-form-upload-preview-urls";
import { PREVIEW_NO_USER_ID } from "@/lib/admin/mobile-preview/access";
import { loadParentMessagesPreviewInbox } from "@/lib/messages/parent-messages";
import { buildParentQuickActions } from "@/lib/organization-settings/parent-home";
import { getParentPageLabel } from "@/lib/organization-settings/parent-nav";
import {
  getEnabledFeatureNavChildren,
  mergePortalFeatureNav,
} from "@/lib/organization-settings/feature-nav";
import { isParentFeatureEnabled } from "@/lib/organization-settings/parent-routes";
import { fetchParentPortalHomeMetaFromRpc } from "@/lib/parent-portal/parent-portal-home-meta";
import { loadParentBillingPreviewData } from "@/lib/tuition/load-parent-billing-preview-data";
import { listUpcomingEventsForOrg } from "@/lib/school-events/events";
import { loadFamilyPreviewBulletinSubmissions } from "@/lib/school-bulletin/load-family-preview-bulletin-submissions";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { resolveMainParentOrganizationFeatures } from "@/lib/organization-settings/resolve-program-parent-features";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import ParentPhotosPage from "@/components/school-parent/photos/ParentPhotosPage";
import ParentNewslettersPage from "@/components/school-parent/newsletters/ParentNewslettersPage";
import { isSchoolGalleryEnabled } from "@/lib/school-gallery/gallery-enabled";
import { isSchoolGalleryFeatureKey } from "@/lib/school-gallery/gallery-nav";
import { listGalleryPhotosPage } from "@/lib/school-gallery/photos";
import { filterPhotoPermissionChildren } from "@/lib/parent-portal/photos/filter-photo-permission-children";
import {
  buildInitialConsentsMap,
  loadStudentPhotoMediaConsents,
} from "@/lib/students/load-student-photo-media-consents";
import { loadPreviewGuardianUnreadNewsletterEditionIds } from "@/lib/parent-portal/load-parent-portal-home-preview-api-payload";
import {
  loadParentNewsletterDetailBundle,
  loadParentNewslettersListBundle,
} from "@/lib/parent-portal/newsletters/load-parent-newsletters";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; familyId: string; feature: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, feature } = await params;
  const org = await fetchOrganizationWithSettings(slug);
  const features = org
    ? resolveMainParentOrganizationFeatures(org.features)
    : null;

  if (!org || !features) {
    return { title: "Preview Not Found" };
  }

  if (isSchoolGalleryFeatureKey(feature)) {
    if (!isSchoolGalleryEnabled(org.features)) {
      return { title: "Preview Not Found" };
    }
    return {
      title: `Photos · ${org.name} Parent Preview`,
    };
  }

  if (!isParentFeatureEnabled(features, feature)) {
    return { title: "Preview Not Found" };
  }

  const pageName = getParentPageLabel(
    feature,
    features.feature_nav?.parent,
  );

  return {
    title: `${pageName} · ${org.name} Parent Preview`,
  };
}

export default async function FamilyPreviewParentFeaturePage({
  params,
  searchParams,
}: PageProps) {
  const { slug, familyId, feature } = await params;
  const resolvedSearchParams = await searchParams;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);
  const features = org
    ? resolveMainParentOrganizationFeatures(org.features)
    : null;

  if (!org || !features) {
    notFound();
  }

  if (isSchoolGalleryFeatureKey(feature)) {
    if (!isSchoolGalleryEnabled(org.features)) {
      notFound();
    }
  } else if (!isParentFeatureEnabled(features, feature)) {
    notFound();
  }

  const portalNav = mergePortalFeatureNav(
    "parent",
    features.feature_nav?.parent,
  );
  const children = getEnabledFeatureNavChildren("parent", feature, portalNav);

  if (children.length > 0) {
    redirect(familyPreviewParentPath(slug, familyId, feature, children[0].key));
  }

  const pageName = getParentPageLabel(
    feature,
    features.feature_nav?.parent,
  );
  const previewBasePath = familyPreviewBasePath(slug, familyId);
  const previewParentBasePath = familyPreviewParentBasePath(slug, familyId);
  const userProfile = await getFamilyPreviewProfile(supabase, org.id, familyId);
  const admin = createAdminClient();

  if (feature === "portal") {
    const bulletinEnabled = Boolean(org.features.admin?.bulletin);
    const [
      upcomingEvents,
      homeMeta,
      classroomSignupAttentionItems,
      bulletinPosts,
      bulletinInitialMine,
      featureAnnouncements,
    ] = await Promise.all([
      listUpcomingEventsForOrg(admin, org.id, 3),
      fetchParentPortalHomeMetaFromRpc(supabase, org.id, familyId),
      isParentFeatureEnabled(features, "classroom_signups")
        ? loadParentSignupAttentionItems(admin, org.id, familyId)
        : Promise.resolve([]),
      loadHomeBulletinPosts({
        supabase: admin,
        signedUrlClient: admin,
        organizationId: org.id,
        bulletinEnabled,
        viewer: "parent",
        limit: 25,
      }),
      loadFamilyPreviewBulletinSubmissions({
        admin,
        organizationId: org.id,
        familyId,
      }),
      fetchParentFeatureAnnouncements(admin, org.id, {
        slug,
        features,
        coopModeEnabled: false,
        bulletinEnabled,
        parentNavBasePath: previewParentBasePath,
        previewBasePath,
      }),
    ]);
    const quickActions = buildParentQuickActions(
      slug,
      features,
      previewParentBasePath,
    );

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentHomePageShell
          branding={org.branding}
          schoolSlug={slug}
          organizationId={org.id}
          familyId={familyId}
          userProfile={userProfile}
          quickActions={quickActions}
          upcomingEvents={upcomingEvents}
          homeMeta={homeMeta}
          initialSignupAttentionItems={classroomSignupAttentionItems}
          previewMode
          previewBasePath={previewBasePath}
          bulletinEnabled={bulletinEnabled}
          bulletinPosts={bulletinPosts}
          bulletinInitialMine={bulletinInitialMine}
          features={features}
          parentNavBasePath={previewParentBasePath}
          featureAnnouncements={featureAnnouncements}
        >
          <Suspense fallback={null}>
            <ParentHomePreviewContentLoader
              organizationId={org.id}
              familyId={familyId}
              slug={slug}
              features={features}
              previewBasePath={previewParentBasePath}
              fridayBranchSettings={org.fridayBranchSettings}
              bulletinEnabled={bulletinEnabled}
              previewGuardianId={
                typeof resolvedSearchParams.guardianId === "string"
                  ? resolvedSearchParams.guardianId
                  : null
              }
            />
          </Suspense>
        </ParentHomePageShell>
      </SchoolParentPageShell>
    );
  }

  if (feature === "billing") {
    const previewGuardianId =
      typeof resolvedSearchParams.guardianId === "string"
        ? resolvedSearchParams.guardianId
        : null;
    const initialData = await loadParentBillingPreviewData({
      organizationId: org.id,
      familyId,
      slug,
      previewGuardianId,
    });

    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentBillingPage
          organizationId={org.id}
          familyId={familyId}
          branding={org.branding}
          slug={slug}
          previewMode
          initialData={initialData}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "committees") {
    const selectedCommitteeId =
      typeof resolvedSearchParams.committee === "string"
        ? resolvedSearchParams.committee
        : null;
    const initialData = await loadParentCommitteesPreviewData({
      organizationId: org.id,
      familyId,
      schoolSlug: slug,
      selectedCommitteeId,
    });
    const guardianName = userProfile.displayName || userProfile.email || "Parent";
    const committeeWorkspaceOpen = Boolean(selectedCommitteeId);

    return (
      <SchoolParentPageShell
        title={pageName}
        layout={committeeWorkspaceOpen ? "embedded" : "default"}
      >
        <ParentCommitteesPageShell
          organizationId={org.id}
          schoolSlug={slug}
          schoolName={org.name}
          branding={org.branding}
          guardianName={guardianName}
          previewMode
          initialData={initialData}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "classroom_signups") {
    const familyChildren = await listFamilyChildrenForHomeByFamilyId(
      supabase,
      org.id,
      familyId,
    );
    const initialBundle = await loadParentClassroomSignupsPageBundle(
      admin,
      org.id,
      familyId,
      familyChildren
        .filter((child) => child.studentId)
        .map((child) => ({
          id: child.studentId!,
          name: child.studentName,
        })),
    );
    const initialSignupId =
      typeof resolvedSearchParams.signup === "string"
        ? resolvedSearchParams.signup
        : undefined;

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentClassroomSignupsPage
          organizationId={org.id}
          slug={slug}
          initialBundle={initialBundle}
          previewBasePath={previewBasePath}
          readOnly
          initialSignupId={initialSignupId}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "forms_documents") {
    const initialBundle = await loadParentFormsDocumentsPageBundle(
      admin,
      org.id,
      familyId,
    );
    const uploadPreviewUrlsByFormId = await mintParentFormUploadPreviewUrls(
      admin,
      org.id,
      initialBundle.items,
    );
    const initialFormId =
      typeof resolvedSearchParams.form === "string"
        ? resolvedSearchParams.form
        : undefined;

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentFormsDocumentsPage
          organizationId={org.id}
          slug={slug}
          initialBundle={initialBundle}
          readOnly
          initialFormId={initialFormId}
          uploadPreviewUrlsByFormId={uploadPreviewUrlsByFormId}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "newsletters") {
    const initialList = await loadParentNewslettersListBundle(admin, org.id);
    const editionParam =
      typeof resolvedSearchParams.edition === "string"
        ? resolvedSearchParams.edition
        : undefined;
    let detailBundle = null;
    if (editionParam) {
      detailBundle = await loadParentNewsletterDetailBundle(
        admin,
        org.id,
        editionParam,
        {
          name: org.name,
          primaryColor: org.branding.colors.accent,
        },
        org.branding,
      );
    }

    const newEditionIds = await loadPreviewGuardianUnreadNewsletterEditionIds({
      admin,
      organizationId: org.id,
      familyId,
      editions: initialList.editions,
    });

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentNewslettersPage
          organizationId={org.id}
          slug={slug}
          parentBasePath={familyPreviewParentPath(slug, familyId, "newsletters")}
          initialList={initialList}
          detailBundle={detailBundle}
          branding={org.branding}
          previewMode
          newEditionIds={newEditionIds}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "messages") {
    const { data: guardian } = await admin
      .from("guardians")
      .select("user_id")
      .eq("organization_id", org.id)
      .eq("family_id", familyId)
      .not("user_id", "is", null)
      .limit(1)
      .maybeSingle();

    const previewUserId =
      guardian?.user_id != null ? String(guardian.user_id) : PREVIEW_NO_USER_ID;

    const initialInbox = await loadParentMessagesPreviewInbox(
      admin,
      org.id,
      familyId,
      org.name,
      previewUserId,
      { programId: null },
    );

    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentMessagesPage
          organizationId={org.id}
          organizationSlug={slug}
          schoolName={org.name}
          branding={org.branding}
          familyId={familyId}
          guardianId={initialInbox.guardianId}
          previewMode
          initialInbox={initialInbox}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "calendar") {
    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentCalendarPageShell
          organizationId={org.id}
          organizationSlug={slug}
          branding={org.branding}
          previewMode
        >
          <Suspense fallback={null}>
            <ParentCalendarPreviewEventsLoader organizationId={org.id} />
          </Suspense>
        </ParentCalendarPageShell>
      </SchoolParentPageShell>
    );
  }

  if (feature === "attendance") {
    const familyChildren = await listFamilyChildrenForHomeByFamilyId(
      supabase,
      org.id,
      familyId,
    );
    const eligibleChildren = await loadParentAttendanceEligibleChildren(
      admin,
      org.id,
      features,
      familyChildren,
    );
    const studentIds = eligibleChildren
      .map((child) => child.studentId)
      .filter((studentId): studentId is string => Boolean(studentId));
    const initialHistoryByStudentId = await loadParentAttendancePreviewHistory(
      admin,
      org.id,
      studentIds,
    );

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentAttendancePage
          organizationId={org.id}
          eligibleChildren={eligibleChildren}
          previewMode
          initialHistoryByStudentId={initialHistoryByStudentId}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "photos") {
    const familyChildren = await listFamilyChildrenForHomeByFamilyId(
      admin,
      org.id,
      familyId,
    );
    const eligibleChildren = filterPhotoPermissionChildren(familyChildren);
    const studentIds = eligibleChildren
      .map((child) => child.studentId)
      .filter((studentId): studentId is string => Boolean(studentId));
    const consentRows = await loadStudentPhotoMediaConsents(
      admin,
      org.id,
      studentIds,
    );
    const initialFeed = await listGalleryPhotosPage(admin, org.id);
    return (
      <SchoolParentPageShell title="Photos">
        <ParentPhotosPage
          organizationId={org.id}
          slug={slug}
          eligibleChildren={eligibleChildren}
          initialConsentsByStudentId={buildInitialConsentsMap(consentRows)}
          previewMode
          previewFamilyId={familyId}
          initialFeed={initialFeed}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "friday_branch") {
    if (!isFridayBranchParentPortalAvailable(features, org.fridayBranchSettings)) {
      const theme = buildParentThemeTokens(org.branding);
      return (
        <SchoolParentPageShell title={pageName}>
          <ParentFridayBranchPausedState theme={theme} />
        </SchoolParentPageShell>
      );
    }

    const familyChildren = await listFamilyChildrenForHomeByFamilyId(
      supabase,
      org.id,
      familyId,
    );
    const studentOptions = familyChildren
      .filter((child) => child.studentId)
      .map((child) => ({
        id: child.studentId!,
        name: child.studentName,
      }));
    const initialBundle = await loadParentFridayBranchPageBundle(
      admin,
      org.id,
      familyId,
      studentOptions,
    );
    const initialClassId =
      typeof resolvedSearchParams.class === "string"
        ? resolvedSearchParams.class
        : undefined;

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentFridayBranchPage
          organizationId={org.id}
          slug={slug}
          initialBundle={initialBundle}
          previewBasePath={previewBasePath}
          readOnly
          previewFamilyId={familyId}
          initialClassId={initialClassId}
          childrenPath={familyPreviewParentPath(slug, familyId, "children")}
        />
      </SchoolParentPageShell>
    );
  }

  return (
    <SchoolParentPageShell title={pageName}>
      <SchoolParentComingSoon
        branding={org.branding}
        schoolSlug={slug}
        schoolName={org.name}
        organizationId={org.id}
        featureKey={feature}
        featureLabel={pageName}
        userProfile={userProfile}
      />
    </SchoolParentPageShell>
  );
}
