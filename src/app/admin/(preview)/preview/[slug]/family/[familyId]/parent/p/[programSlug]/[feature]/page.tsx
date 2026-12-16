import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import SchoolParentComingSoon from "@/components/school-parent/SchoolParentComingSoon";
import SchoolParentPageShell from "@/components/school-parent/SchoolParentPageShell";
import ParentCalendarPageShell from "@/components/school-parent/calendar/ParentCalendarPageShell";
import ParentCalendarPreviewEventsLoader from "@/components/school-parent/calendar/ParentCalendarPreviewEventsLoader";
import ParentHomePageShell from "@/components/school-parent/home/ParentHomePageShell";
import { fetchParentFeatureAnnouncements } from "@/lib/parent-portal/parent-feature-announcements";
import ParentHomePreviewContentLoader from "@/components/school-parent/home/ParentHomePreviewContentLoader";
import ParentMessagesPage from "@/components/school-parent/ParentMessagesPage";
import ParentAttendancePage from "@/components/school-parent/attendance/ParentAttendancePage";
import ParentChildrenPage from "@/components/school-parent/ParentChildrenPage";
import ParentCurriculumPage from "@/components/school-parent/curriculum/ParentCurriculumPage";
import ParentSupplyListPage from "@/components/school-parent/supply-list/ParentSupplyListPage";
import {
  familyPreviewBasePath,
  familyPreviewParentBasePath,
  familyPreviewProgramParentPath,
  getFamilyPreviewGuardianUserId,
  listFamilyChildrenForHomeByFamilyId,
} from "@/lib/admissions/family-preview-access";
import { loadProgramParentPortalContext } from "@/lib/admissions/program-parent-portal-access";
import { getFamilyPreviewProfile } from "@/lib/admissions/family-preview-server-cache";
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
import { listUpcomingEventsForOrg } from "@/lib/school-events/events";
import {
  mainPortalAudienceScope,
  programPortalAudienceScope,
} from "@/lib/school-events/event-audience";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { loadFamilyPreviewBulletinSubmissions } from "@/lib/school-bulletin/load-family-preview-bulletin-submissions";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import { filterFamilyChildrenForProgramPortal } from "@/components/school-parent/children/parent-children-utils";
import { loadStudentHealthProfilesForStudents } from "@/lib/student-health/load-student-health-profile";
import { loadParentStudentDocumentsByStudentId } from "@/lib/student-documents/queries";
import { listProgramCoopCurriculumDiscussionMessages } from "@/lib/admissions/program-coop-curriculum-discussion";
import { listProgramCoopCurriculum, signProgramCoopCurriculumUrls } from "@/lib/admissions/program-coop-curriculum-storage";
import { buildProgramCoopFamilyNameMap } from "@/lib/admissions/program-coop-family-assignments";
import { listProgramCoopSupplyList } from "@/lib/admissions/program-coop-supply-list-storage";
import { listProgramCoopTeachingSchedule } from "@/lib/admissions/program-coop-teaching-schedule-storage";
import ParentFridayBranchPage from "@/components/school-parent/friday-branch/ParentFridayBranchPage";
import ParentFridayBranchPausedState from "@/components/school-parent/friday-branch/ParentFridayBranchPausedState";
import { isFridayBranchParentPortalAvailable } from "@/lib/school-admin/friday-branch/friday-branch-org-settings";
import { buildParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import ParentTeachingSchedulePage from "@/components/school-parent/teaching-schedule/ParentTeachingSchedulePage";
import ParentNewslettersPage from "@/components/school-parent/newsletters/ParentNewslettersPage";
import { loadParentAttendanceEligibleChildren } from "@/lib/parent-portal/attendance/load-parent-attendance-page-data";
import { loadParentAttendancePreviewHistory } from "@/lib/parent-portal/attendance/load-parent-attendance-preview-data";
import { loadParentFridayBranchPageBundle } from "@/lib/parent-portal/friday-branch/load-parent-friday-branch";
import { loadPreviewGuardianUnreadNewsletterEditionIds } from "@/lib/parent-portal/load-parent-portal-home-preview-api-payload";
import {
  loadParentNewsletterDetailBundle,
  loadParentNewslettersListBundle,
} from "@/lib/parent-portal/newsletters/load-parent-newsletters";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; familyId: string; programSlug: string; feature: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, familyId, programSlug, feature } = await params;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);
  const previewParentBasePath = familyPreviewParentBasePath(slug, familyId);
  const programContext = org
    ? await loadProgramParentPortalContext({
        supabase,
        organizationId: org.id,
        schoolSlug: slug,
        programSlug,
        orgFeatures: org.features,
        previewParentBasePath,
      })
    : null;

  if (
    !org ||
    !programContext ||
    !isParentFeatureEnabled(programContext.effectiveFeatures, feature)
  ) {
    return { title: "Preview Not Found" };
  }

  const pageName = getParentPageLabel(
    feature,
    programContext.effectiveFeatures.feature_nav?.parent,
  );

  return {
    title: `${pageName} · ${org.name} Parent Preview`,
  };
}

export default async function FamilyPreviewProgramParentFeaturePage({
  params,
  searchParams,
}: PageProps) {
  const { slug, familyId, programSlug, feature } = await params;
  const resolvedSearchParams = await searchParams;
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(slug);

  if (!org) {
    notFound();
  }

  const previewBasePath = familyPreviewBasePath(slug, familyId);
  const previewParentBasePath = familyPreviewParentBasePath(slug, familyId);
  const programContext = await loadProgramParentPortalContext({
    supabase,
    organizationId: org.id,
    schoolSlug: slug,
    programSlug,
    orgFeatures: org.features,
    previewParentBasePath,
  });

  if (
    !programContext ||
    !isParentFeatureEnabled(programContext.effectiveFeatures, feature)
  ) {
    notFound();
  }

  const features = programContext.effectiveFeatures;
  const portalNav = mergePortalFeatureNav("parent", features.feature_nav?.parent);
  const children = getEnabledFeatureNavChildren("parent", feature, portalNav);

  if (children.length > 0) {
    redirect(
      familyPreviewProgramParentPath(
        slug,
        familyId,
        programSlug,
        feature,
        children[0].key,
      ),
    );
  }

  const pageName = getParentPageLabel(feature, features.feature_nav?.parent);
  const userProfile = await getFamilyPreviewProfile(supabase, org.id, familyId);
  const admin = createAdminClient();

  if (feature === "portal") {
    const bulletinEnabled = Boolean(org.features.admin?.bulletin);
    const [upcomingEvents, homeMeta, bulletinPosts, bulletinInitialMine, featureAnnouncements] =
      await Promise.all([
      listUpcomingEventsForOrg(
        admin,
        org.id,
        3,
        programPortalAudienceScope(programContext.programId),
      ),
      fetchParentPortalHomeMetaFromRpc(supabase, org.id, familyId),
      loadHomeBulletinPosts({
        supabase: admin,
        signedUrlClient: admin,
        organizationId: org.id,
        bulletinEnabled,
        viewer: "parent",
        programId: programContext.programId,
        limit: programContext.coopMode ? 3 : 25,
      }),
      loadFamilyPreviewBulletinSubmissions({
        admin,
        organizationId: org.id,
        familyId,
      }),
      fetchParentFeatureAnnouncements(admin, org.id, {
        slug,
        features,
        coopModeEnabled: programContext.coopMode,
        bulletinEnabled,
        programSlug,
        parentNavBasePath: programContext.parentNavBasePath,
        previewBasePath,
      }),
    ]);
    const quickActions = buildParentQuickActions(
      slug,
      features,
      programContext.parentNavBasePath,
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
          previewMode
          previewBasePath={previewBasePath}
          programPortalLabel={programContext.displayLabel}
          programId={programContext.programId}
          schoolName={org.name}
          coopModeEnabled={programContext.coopMode}
          bulletinEnabled={bulletinEnabled}
          bulletinPosts={bulletinPosts}
          bulletinInitialMine={bulletinInitialMine}
          features={features}
          programSlug={programSlug}
          parentNavBasePath={programContext.parentNavBasePath}
          featureAnnouncements={featureAnnouncements}
        >
          <Suspense fallback={null}>
            <ParentHomePreviewContentLoader
              organizationId={org.id}
              familyId={familyId}
              slug={slug}
              features={features}
              previewBasePath={programContext.parentNavBasePath}
              programId={programContext.programId}
              coopModeEnabled={programContext.coopMode}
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
      { programId: programContext.programId },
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
          programId={programContext.programId}
          previewMode
          initialInbox={initialInbox}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "calendar") {
    const calendarAudienceScope = programPortalAudienceScope(
      programContext.programId,
    );
    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentCalendarPageShell
          organizationId={org.id}
          organizationSlug={slug}
          branding={org.branding}
          previewMode
          programId={programContext.programId}
        >
          <Suspense fallback={null}>
            <ParentCalendarPreviewEventsLoader
              organizationId={org.id}
              audienceScope={calendarAudienceScope}
            />
          </Suspense>
        </ParentCalendarPageShell>
      </SchoolParentPageShell>
    );
  }

  if (feature === "attendance") {
    const allFamilyChildren = await listFamilyChildrenForHomeByFamilyId(
      admin,
      org.id,
      familyId,
    );
    const familyChildren = filterFamilyChildrenForProgramPortal(
      allFamilyChildren,
      programContext.programId,
    );
    const eligibleChildren = await loadParentAttendanceEligibleChildren(
      admin,
      org.id,
      programContext.effectiveFeatures,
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

  if (feature === "children") {
    const allFamilyChildren = await listFamilyChildrenForHomeByFamilyId(
      admin,
      org.id,
      familyId,
    );
    const familyChildren = filterFamilyChildrenForProgramPortal(
      allFamilyChildren,
      programContext.programId,
    );

    const studentIds = familyChildren
      .map((child) => child.studentId)
      .filter((studentId): studentId is string => Boolean(studentId));

    const viewerUserId = await getFamilyPreviewGuardianUserId(supabase, org.id, familyId);
    const [initialHealthProfiles, initialDocumentsByStudentId] =
      studentIds.length > 0
        ? await Promise.all([
            loadStudentHealthProfilesForStudents(admin, org.id, studentIds),
            loadParentStudentDocumentsByStudentId(admin, {
              organizationId: org.id,
              familyId,
              studentIds,
              viewerUserId,
            }),
          ])
        : [{}, {}];

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentChildrenPage
          branding={org.branding}
          schoolName={org.name}
          schoolSlug={slug}
          organizationId={org.id}
          familyChildren={familyChildren}
          userProfile={userProfile}
          initialHealthProfiles={initialHealthProfiles}
          initialDocumentsByStudentId={initialDocumentsByStudentId}
          previewBasePath={previewBasePath}
          previewMode
          programPortalLabel={programContext.displayLabel}
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "curriculum") {
    if (!programContext.coopMode) {
      notFound();
    }

    const { data: previewGuardian } = await admin
      .from("guardians")
      .select("id")
      .eq("organization_id", org.id)
      .eq("family_id", familyId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const curricula = await listProgramCoopCurriculum(admin, programContext.programId);
    // Preview can't call parent-only APIs with the admin session: sign the
    // PDFs and load every thread (General + one per guide, at most 6) here.
    const threadIds: Array<string | null> = [null, ...curricula.map((record) => record.id)];
    const [signedUrls, threadMessages] = await Promise.all([
      signProgramCoopCurriculumUrls(admin, curricula),
      Promise.all(
        threadIds.map((curriculumId) =>
          listProgramCoopCurriculumDiscussionMessages(admin, {
            organizationId: org.id,
            programId: programContext.programId,
            curriculumId,
          }),
        ),
      ),
    ]);
    const initialThreadMessages = Object.fromEntries(
      threadIds.map((curriculumId, index) => [curriculumId ?? "general", threadMessages[index] ?? []]),
    );

    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentCurriculumPage
          organizationId={org.id}
          programId={programContext.programId}
          curricula={curricula}
          signedUrls={signedUrls}
          initialThreadMessages={initialThreadMessages}
          currentGuardianId={previewGuardian?.id ? String(previewGuardian.id) : null}
          previewMode
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "supply_list") {
    if (!programContext.coopMode) {
      notFound();
    }

    const [{ items, colorLegend }, familyNameMap] = await Promise.all([
      listProgramCoopSupplyList(admin, programContext.programId),
      buildProgramCoopFamilyNameMap(admin, org.id, programContext.programId),
    ]);
    const currentFamilyLabel = familyNameMap.get(familyId) ?? "Family";

    return (
      <SchoolParentPageShell title={pageName} layout="default">
        <ParentSupplyListPage
          organizationId={org.id}
          programId={programContext.programId}
          initialItems={items}
          initialLegend={colorLegend}
          currentFamilyId={familyId}
          currentFamilyLabel={currentFamilyLabel}
          familyNameMap={Object.fromEntries(familyNameMap)}
          previewMode
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "teaching_schedule") {
    if (!programContext.coopMode) {
      notFound();
    }

    const [weeks, familyNameMap] = await Promise.all([
      listProgramCoopTeachingSchedule(admin, programContext.programId),
      buildProgramCoopFamilyNameMap(admin, org.id, programContext.programId),
    ]);
    const currentFamilyLabel = familyNameMap.get(familyId) ?? "Family";

    return (
      <SchoolParentPageShell title={pageName} layout="default">
        <ParentTeachingSchedulePage
          organizationId={org.id}
          programId={programContext.programId}
          initialWeeks={weeks}
          currentFamilyId={familyId}
          currentFamilyLabel={currentFamilyLabel}
          familyNameMap={Object.fromEntries(familyNameMap)}
          previewMode
        />
      </SchoolParentPageShell>
    );
  }

  if (feature === "friday_branch") {
    if (
      !isFridayBranchParentPortalAvailable(
        programContext.effectiveFeatures,
        org.fridayBranchSettings,
      )
    ) {
      const theme = buildParentThemeTokens(org.branding);
      return (
        <SchoolParentPageShell title={pageName}>
          <ParentFridayBranchPausedState theme={theme} />
        </SchoolParentPageShell>
      );
    }

    const allFamilyChildren = await listFamilyChildrenForHomeByFamilyId(
      admin,
      org.id,
      familyId,
    );
    const familyChildren = filterFamilyChildrenForProgramPortal(
      allFamilyChildren,
      programContext.programId,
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
          childrenPath={familyPreviewProgramParentPath(
            slug,
            familyId,
            programSlug,
            "children",
          )}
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
          parentBasePath={familyPreviewProgramParentPath(
            slug,
            familyId,
            programSlug,
            "newsletters",
          )}
          initialList={initialList}
          detailBundle={detailBundle}
          branding={org.branding}
          previewMode
          newEditionIds={newEditionIds}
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
