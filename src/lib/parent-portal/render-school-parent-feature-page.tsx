import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import SchoolParentComingSoon from "@/components/school-parent/SchoolParentComingSoon";
import SchoolParentPageShell from "@/components/school-parent/SchoolParentPageShell";
import ParentBillingDataLoader from "@/components/school-parent/billing/ParentBillingDataLoader";
import ParentBillingMetaLoader from "@/components/school-parent/billing/ParentBillingMetaLoader";
import ParentBillingPageShell from "@/components/school-parent/billing/ParentBillingPageShell";
import ParentCalendarEventsLoader from "@/components/school-parent/calendar/ParentCalendarEventsLoader";
import ParentCalendarPageShell from "@/components/school-parent/calendar/ParentCalendarPageShell";
import ParentCommitteesPageShell from "@/components/school-parent/committees/ParentCommitteesPageShell";
import ParentHomeContentLoader from "@/components/school-parent/home/ParentHomeContentLoader";
import ParentHomePageShell from "@/components/school-parent/home/ParentHomePageShell";
import ParentAttendancePage from "@/components/school-parent/attendance/ParentAttendancePage";
import ParentChildrenPage from "@/components/school-parent/ParentChildrenPage";
import ParentCurriculumPage from "@/components/school-parent/curriculum/ParentCurriculumPage";
import ParentSupplyListPage from "@/components/school-parent/supply-list/ParentSupplyListPage";
import ParentTeachingSchedulePage from "@/components/school-parent/teaching-schedule/ParentTeachingSchedulePage";
import ParentMessagesInboxLoader from "@/components/school-parent/messages/ParentMessagesInboxLoader";
import ParentMessagesPageShell from "@/components/school-parent/messages/ParentMessagesPageShell";
import { getRequestUserFromClaims } from "@/lib/auth/session";
import ParentClassroomSignupsPage from "@/components/classroom-signups/parent/ParentClassroomSignupsPage";
import ParentFormsDocumentsPage from "@/components/school-parent/forms-documents/ParentFormsDocumentsPage";
import ParentNewslettersPage from "@/components/school-parent/newsletters/ParentNewslettersPage";
import ParentFridayBranchPausedState from "@/components/school-parent/friday-branch/ParentFridayBranchPausedState";
import ParentFridayBranchPage from "@/components/school-parent/friday-branch/ParentFridayBranchPage";
import { loadParentCommitteesInitialData } from "@/lib/committees/load-parent-committees-data";
import { loadParentClassroomSignupsPageBundle } from "@/lib/classroom-signups/load-parent-signups";
import { loadParentFridayBranchPageBundle } from "@/lib/parent-portal/friday-branch/load-parent-friday-branch";
import { isFridayBranchParentPortalAvailable } from "@/lib/school-admin/friday-branch/friday-branch-org-settings";
import { buildParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { loadParentFormsDocumentsPageBundle } from "@/lib/school-parent/forms-documents/load-parent-forms";
import { buildParentQuickActions } from "@/lib/organization-settings/parent-home";
import { getParentPageLabel } from "@/lib/organization-settings/parent-nav";
import {
  isParentFeatureEnabled,
  schoolParentPath,
  schoolProgramParentPath,
} from "@/lib/organization-settings/parent-routes";
import {
  getEnabledFeatureNavChildren,
  mergePortalFeatureNav,
} from "@/lib/organization-settings/feature-nav";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { fetchOrganizationWithSettings } from "@/lib/organization-settings/fetch";
import { resolveMainParentOrganizationFeatures } from "@/lib/organization-settings/resolve-program-parent-features";
import { fetchParentPortalHomeMetaFromRpc } from "@/lib/parent-portal/parent-portal-home-meta";
import {
  getParentPortalPrimaryFamilyId,
  getParentPortalUserProfile,
  requireParentPortalAccess,
} from "@/lib/parent-portal/parent-portal-server-cache";
import { listUpcomingEventsForOrg } from "@/lib/school-events/events";
import {
  mainPortalMessageAudienceScope,
  programPortalMessageAudienceScope,
} from "@/lib/messages/message-audience";
import {
  mainPortalAudienceScope,
  programPortalAudienceScope,
} from "@/lib/school-events/event-audience";
import { createClient } from "@/utils/supabase/server";
import { filterFamilyChildrenForProgramPortal } from "@/components/school-parent/children/parent-children-utils";
import { listFamilyChildrenForHome } from "@/lib/admissions/parent-portal-access";
import { loadParentAttendanceEligibleChildren } from "@/lib/parent-portal/attendance/load-parent-attendance-page-data";
import {
  loadParentNewsletterDetailBundle,
  loadParentNewslettersListBundle,
} from "@/lib/parent-portal/newsletters/load-parent-newsletters";
import {
  loadUnreadNewsletterEditionIds,
  markParentContentRead,
} from "@/lib/parent-portal/parent-new-for-you";
import { loadStudentHealthProfilesForStudents } from "@/lib/student-health/load-student-health-profile";
import { listProgramCoopCurriculumDiscussionMessages } from "@/lib/admissions/program-coop-curriculum-discussion";
import {
  listProgramCoopCurriculum,
  signProgramCoopCurriculumUrls,
} from "@/lib/admissions/program-coop-curriculum-storage";
import {
  buildProgramCoopFamilyNameMap,
  resolveEnrolledFamilyForProgram,
} from "@/lib/admissions/program-coop-family-assignments";
import { listProgramCoopSupplyList } from "@/lib/admissions/program-coop-supply-list-storage";
import { listProgramCoopTeachingSchedule } from "@/lib/admissions/program-coop-teaching-schedule-storage";
import { messageFromCause } from "@/lib/api/error-serialization";
import { getGuardianIdForUser } from "@/lib/messages/messages";
import { reportOperationalError } from "@/lib/operational-errors";
import { createAdminClient } from "@/utils/supabase/admin";
import ParentPhotosPage from "@/components/school-parent/photos/ParentPhotosPage";
import { isSchoolGalleryEnabled } from "@/lib/school-gallery/gallery-enabled";
import { isSchoolGalleryFeatureKey } from "@/lib/school-gallery/gallery-nav";
import { filterPhotoPermissionChildren } from "@/lib/parent-portal/photos/filter-photo-permission-children";
import {
  buildInitialConsentsMap,
  loadStudentPhotoMediaConsents,
} from "@/lib/students/load-student-photo-media-consents";

export type SchoolParentFeaturePageContext = {
  slug: string;
  feature: string;
  searchParams: Record<string, string | string[] | undefined>;
  programSlug?: string;
  parentNavBasePath?: string;
};

function featurePath(
  slug: string,
  feature: string,
  subtab?: string,
  programSlug?: string,
): string {
  if (programSlug) {
    return schoolProgramParentPath(slug, programSlug, feature, subtab);
  }
  return schoolParentPath(slug, feature, subtab);
}

export async function generateSchoolParentFeatureMetadata(
  context: Pick<SchoolParentFeaturePageContext, "slug" | "feature" | "programSlug">,
): Promise<Metadata> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(context.slug);

  if (!org) {
    return { title: "School Not Found" };
  }

  let features: OrganizationFeatures = resolveMainParentOrganizationFeatures(
    org.features,
  );
  if (context.programSlug) {
    const { loadProgramParentPortalContext } = await import(
      "@/lib/admissions/program-parent-portal-access"
    );
    const programContext = await loadProgramParentPortalContext({
      supabase,
      organizationId: org.id,
      schoolSlug: context.slug,
      programSlug: context.programSlug,
      orgFeatures: org.features,
    });
    if (!programContext) {
      return { title: "School Not Found" };
    }
    features = programContext.effectiveFeatures;
  }

  if (isSchoolGalleryFeatureKey(context.feature)) {
    if (!isSchoolGalleryEnabled(org.features)) {
      return { title: "School Not Found" };
    }
    return {
      title: `Photos · ${org.name} Parent Portal`,
    };
  }

  if (!isParentFeatureEnabled(features, context.feature)) {
    return { title: "School Not Found" };
  }

  const pageName = getParentPageLabel(
    context.feature,
    features.feature_nav?.parent,
  );

  return {
    title: `${pageName} · ${org.name} Parent Portal`,
  };
}

export async function renderSchoolParentFeaturePage(
  context: SchoolParentFeaturePageContext,
) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const org = await fetchOrganizationWithSettings(context.slug);

  if (!org) {
    notFound();
  }

  let features: OrganizationFeatures = resolveMainParentOrganizationFeatures(
    org.features,
  );
  let parentNavBasePath = context.parentNavBasePath;
  let programId: string | undefined;
  let programPortalLabel: string | undefined;
  let coopModeEnabled = false;

  if (context.programSlug) {
    const { loadProgramParentPortalContext } = await import(
      "@/lib/admissions/program-parent-portal-access"
    );
    const programContext = await loadProgramParentPortalContext({
      supabase,
      organizationId: org.id,
      schoolSlug: context.slug,
      programSlug: context.programSlug,
      orgFeatures: org.features,
    });
    if (!programContext) {
      notFound();
    }
    features = programContext.effectiveFeatures;
    parentNavBasePath = programContext.parentNavBasePath;
    programId = programContext.programId;
    programPortalLabel = programContext.displayLabel;
    coopModeEnabled = programContext.coopMode;
  }

  // Layouts are not guaranteed to run on every navigation; check access here
  // before any loader (several use the admin client) runs.
  await requireParentPortalAccess({
    organizationId: org.id,
    programId,
    schoolSlug: context.slug,
  });

  const user = await getRequestUserFromClaims();
  if (!user) {
    notFound();
  }

  if (isSchoolGalleryFeatureKey(context.feature)) {
    if (!isSchoolGalleryEnabled(org.features)) {
      notFound();
    }

    const allFamilyChildren = await listFamilyChildrenForHome(
      supabase,
      org.id,
      user.id,
    );
    const familyChildren = programId
      ? filterFamilyChildrenForProgramPortal(allFamilyChildren, programId)
      : allFamilyChildren;
    const eligibleChildren = filterPhotoPermissionChildren(familyChildren);
    const studentIds = eligibleChildren
      .map((child) => child.studentId)
      .filter((studentId): studentId is string => Boolean(studentId));
    const admin = createAdminClient();
    const consentRows = await loadStudentPhotoMediaConsents(
      admin,
      org.id,
      studentIds,
    );

    return (
      <SchoolParentPageShell title="Photos">
        <ParentPhotosPage
          organizationId={org.id}
          slug={context.slug}
          programId={programId}
          eligibleChildren={eligibleChildren}
          initialConsentsByStudentId={buildInitialConsentsMap(consentRows)}
        />
      </SchoolParentPageShell>
    );
  }

  if (!isParentFeatureEnabled(features, context.feature)) {
    notFound();
  }

  const portalNav = mergePortalFeatureNav(
    "parent",
    features.feature_nav?.parent,
  );
  const children = getEnabledFeatureNavChildren(
    "parent",
    context.feature,
    portalNav,
  );

  if (children.length > 0) {
    redirect(
      featurePath(
        context.slug,
        context.feature,
        children[0].key,
        context.programSlug,
      ),
    );
  }

  const pageName = getParentPageLabel(
    context.feature,
    features.feature_nav?.parent,
  );

  const userProfile = await getParentPortalUserProfile(org.id);
  const familyId = await getParentPortalPrimaryFamilyId(org.id);

  if (context.feature === "portal") {
    const upcomingAudienceScope = programId
      ? programPortalAudienceScope(programId)
      : mainPortalAudienceScope();
    const bulletinEnabled = Boolean(org.features.admin?.bulletin);
    const [upcomingEvents, homeMeta] = await Promise.all([
      listUpcomingEventsForOrg(supabase, org.id, 3, upcomingAudienceScope),
      familyId
        ? fetchParentPortalHomeMetaFromRpc(supabase, org.id, familyId)
        : Promise.resolve(null),
    ]);
    const quickActions = buildParentQuickActions(
      context.slug,
      features,
      parentNavBasePath,
    );

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentHomePageShell
          branding={org.branding}
          schoolSlug={context.slug}
          organizationId={org.id}
          familyId={familyId ?? undefined}
          userProfile={userProfile}
          quickActions={quickActions}
          upcomingEvents={upcomingEvents}
          homeMeta={homeMeta}
          programPortalLabel={programPortalLabel}
          programId={programId}
          schoolName={org.name}
          coopModeEnabled={context.feature === "portal" ? coopModeEnabled : false}
          bulletinEnabled={bulletinEnabled}
          features={features}
          programSlug={context.programSlug}
          parentNavBasePath={parentNavBasePath}
          fridayBranchSettings={org.fridayBranchSettings}
          userId={user.id}
        >
          <Suspense fallback={null}>
            <ParentHomeContentLoader
              organizationId={org.id}
              familyId={familyId ?? undefined}
              slug={context.slug}
              features={features}
              programId={programId}
              coopModeEnabled={coopModeEnabled}
              fridayBranchSettings={org.fridayBranchSettings}
              bulletinEnabled={bulletinEnabled}
              programSlug={context.programSlug}
              parentNavBasePath={parentNavBasePath}
              userId={user.id}
            />
          </Suspense>
        </ParentHomePageShell>
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "billing") {
    if (!familyId) {
      return (
        <SchoolParentPageShell title={pageName}>
          <SchoolParentComingSoon
            branding={org.branding}
            schoolSlug={context.slug}
            schoolName={org.name}
            organizationId={org.id}
            featureKey={context.feature}
            featureLabel={pageName}
            userProfile={userProfile}
          />
        </SchoolParentPageShell>
      );
    }

    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentBillingPageShell
          organizationId={org.id}
          familyId={familyId}
          branding={org.branding}
          slug={context.slug}
        >
          <Suspense fallback={null}>
            <ParentBillingMetaLoader
              organizationId={org.id}
              familyId={familyId}
            />
          </Suspense>
          <Suspense fallback={null}>
            <ParentBillingDataLoader
              organizationId={org.id}
              familyId={familyId}
              slug={context.slug}
            />
          </Suspense>
        </ParentBillingPageShell>
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "committees") {
    const guardianName = userProfile.displayName || user.email || "Parent";
    const selectedCommitteeId =
      typeof context.searchParams.committee === "string"
        ? context.searchParams.committee
        : null;
    const initialData = await loadParentCommitteesInitialData({
      organizationId: org.id,
      userId: user.id,
      selectedCommitteeId,
    });
    const committeeWorkspaceOpen = Boolean(selectedCommitteeId);

    return (
      <SchoolParentPageShell
        title={pageName}
        layout={committeeWorkspaceOpen ? "embedded" : "default"}
      >
        <ParentCommitteesPageShell
          organizationId={org.id}
          schoolSlug={context.slug}
          schoolName={org.name}
          branding={org.branding}
          guardianName={guardianName}
          initialData={initialData}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "classroom_signups") {
    if (!familyId) {
      return (
        <SchoolParentPageShell title={pageName}>
          <SchoolParentComingSoon
            branding={org.branding}
            schoolSlug={context.slug}
            schoolName={org.name}
            organizationId={org.id}
            featureKey={context.feature}
            featureLabel={pageName}
            userProfile={userProfile}
          />
        </SchoolParentPageShell>
      );
    }

    const admin = createAdminClient();
    const familyChildren = await listFamilyChildrenForHome(
      supabase,
      org.id,
      user.id,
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
      typeof context.searchParams.signup === "string"
        ? context.searchParams.signup
        : undefined;

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentClassroomSignupsPage
          organizationId={org.id}
          slug={context.slug}
          initialBundle={initialBundle}
          initialSignupId={initialSignupId}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "newsletters") {
    const admin = createAdminClient();
    const initialList = await loadParentNewslettersListBundle(admin, org.id);
    const editionParam =
      typeof context.searchParams.edition === "string"
        ? context.searchParams.edition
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

    // Opening an edition clears it from the Home "New for you" strip; the rest get a "New" tag.
    if (editionParam && detailBundle) {
      await markParentContentRead(admin, {
        userId: user.id,
        organizationId: org.id,
        contentType: "newsletter_edition",
        contentId: detailBundle.edition.id,
      }).catch(async (error: unknown) => {
        await reportOperationalError({
          supabase: admin,
          surface: "parent_portal",
          organizationId: org.id,
          organizationName: org.name,
          organizationSlug: context.slug,
          operation: "parent_newsletter_mark_read",
          error:
            messageFromCause(error) ??
            "Failed to mark newsletter edition as read.",
          entityType: "newsletter_edition",
          entityId: detailBundle.edition.id,
          actor: { type: "parent", userId: user.id },
          cause: error,
        }).catch(() => undefined);
      });
    }
    const newEditionIds = await loadUnreadNewsletterEditionIds(admin, {
      userId: user.id,
      organizationId: org.id,
      editions: initialList.editions,
    }).catch(async (error: unknown) => {
      await reportOperationalError({
        supabase: admin,
        surface: "parent_portal",
        organizationId: org.id,
        organizationName: org.name,
        organizationSlug: context.slug,
        operation: "parent_newsletter_unread_ids",
        error:
          messageFromCause(error) ??
          "Failed to load unread newsletter editions.",
        actor: { type: "parent", userId: user.id },
        cause: error,
      }).catch(() => undefined);
      return [] as string[];
    });

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentNewslettersPage
          organizationId={org.id}
          slug={context.slug}
          parentBasePath={
            context.parentNavBasePath
              ? `${context.parentNavBasePath}/newsletters`
              : undefined
          }
          initialList={initialList}
          detailBundle={detailBundle}
          branding={org.branding}
          newEditionIds={newEditionIds}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "forms_documents") {
    if (!familyId) {
      return (
        <SchoolParentPageShell title={pageName}>
          <SchoolParentComingSoon
            branding={org.branding}
            schoolSlug={context.slug}
            schoolName={org.name}
            organizationId={org.id}
            featureKey={context.feature}
            featureLabel={pageName}
            userProfile={userProfile}
          />
        </SchoolParentPageShell>
      );
    }

    const admin = createAdminClient();
    const initialBundle = await loadParentFormsDocumentsPageBundle(
      admin,
      org.id,
      familyId,
    );
    const initialFormId =
      typeof context.searchParams.form === "string"
        ? context.searchParams.form
        : undefined;

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentFormsDocumentsPage
          organizationId={org.id}
          slug={context.slug}
          initialBundle={initialBundle}
          initialFormId={initialFormId}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "messages") {
    const messagesAudienceScope = programId
      ? programPortalMessageAudienceScope(programId)
      : mainPortalMessageAudienceScope();
    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentMessagesPageShell
          organizationId={org.id}
          organizationSlug={context.slug}
          schoolName={org.name}
          branding={org.branding}
          familyId={familyId ?? undefined}
          programId={programId}
        >
          <Suspense fallback={null}>
            <ParentMessagesInboxLoader
              organizationId={org.id}
              schoolName={org.name}
              programId={programId}
              audienceScope={messagesAudienceScope}
            />
          </Suspense>
        </ParentMessagesPageShell>
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "calendar") {
    const calendarAudienceScope = programId
      ? programPortalAudienceScope(programId)
      : mainPortalAudienceScope();
    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentCalendarPageShell
          organizationId={org.id}
          organizationSlug={context.slug}
          branding={org.branding}
          programId={programId}
        >
          <Suspense fallback={null}>
            <ParentCalendarEventsLoader
              organizationId={org.id}
              audienceScope={calendarAudienceScope}
            />
          </Suspense>
        </ParentCalendarPageShell>
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "attendance") {
    const admin = createAdminClient();
    const allFamilyChildren = await listFamilyChildrenForHome(
      supabase,
      org.id,
      user.id,
    );
    const familyChildren = programId
      ? filterFamilyChildrenForProgramPortal(allFamilyChildren, programId)
      : allFamilyChildren;
    const eligibleChildren = await loadParentAttendanceEligibleChildren(
      admin,
      org.id,
      features,
      familyChildren,
    );

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentAttendancePage
          organizationId={org.id}
          eligibleChildren={eligibleChildren}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "children") {
    const allFamilyChildren = await listFamilyChildrenForHome(
      supabase,
      org.id,
      user.id,
    );
    const familyChildren = programId
      ? filterFamilyChildrenForProgramPortal(allFamilyChildren, programId)
      : allFamilyChildren;

    const studentIds = familyChildren
      .map((child) => child.studentId)
      .filter((studentId): studentId is string => Boolean(studentId));

    const initialHealthProfiles =
      studentIds.length > 0
        ? await loadStudentHealthProfilesForStudents(supabase, org.id, studentIds)
        : {};

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentChildrenPage
          branding={org.branding}
          schoolName={org.name}
          schoolSlug={context.slug}
          organizationId={org.id}
          familyChildren={familyChildren}
          userProfile={userProfile}
          initialHealthProfiles={initialHealthProfiles}
          programPortalLabel={programPortalLabel}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "curriculum") {
    if (!programId || !coopModeEnabled) {
      notFound();
    }

    const admin = createAdminClient();
    const currentGuardianId = familyId
      ? await getGuardianIdForUser(admin, user.id, org.id, familyId)
      : null;

    const [curricula, discussionMessages] = await Promise.all([
      listProgramCoopCurriculum(supabase, programId),
      listProgramCoopCurriculumDiscussionMessages(admin, {
        organizationId: org.id,
        programId,
        curriculumId: null,
      }),
    ]);

    // Signed with the parent's own client, so Storage RLS still applies.
    const signedUrls = await signProgramCoopCurriculumUrls(supabase, curricula);

    return (
      <SchoolParentPageShell title={pageName} layout="embedded">
        <ParentCurriculumPage
          organizationId={org.id}
          programId={programId}
          curricula={curricula}
          signedUrls={signedUrls}
          initialThreadMessages={{ general: discussionMessages }}
          currentGuardianId={currentGuardianId}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "supply_list") {
    if (!programId || !coopModeEnabled) {
      notFound();
    }

    // Resolve the parent's own enrollment first (throws if they aren't in
    // this co-op), then read the other families' names with the admin client:
    // guardians can only read their own enrollments under RLS, so the parent
    // client would label every other family "Unknown family".
    const [{ items, colorLegend }, enrolledFamily] = await Promise.all([
      listProgramCoopSupplyList(supabase, programId),
      resolveEnrolledFamilyForProgram(supabase, user.id, org.id, programId),
    ]);
    const familyNameMap = await buildProgramCoopFamilyNameMap(
      createAdminClient(),
      org.id,
      programId,
    );

    return (
      <SchoolParentPageShell title={pageName} layout="default">
        <ParentSupplyListPage
          organizationId={org.id}
          programId={programId}
          initialItems={items}
          initialLegend={colorLegend}
          currentFamilyId={enrolledFamily.familyId}
          currentFamilyLabel={enrolledFamily.familyName}
          familyNameMap={Object.fromEntries(familyNameMap)}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "friday_branch") {
    if (!isFridayBranchParentPortalAvailable(features, org.fridayBranchSettings)) {
      const theme = buildParentThemeTokens(org.branding);
      return (
        <SchoolParentPageShell title={pageName}>
          <ParentFridayBranchPausedState theme={theme} />
        </SchoolParentPageShell>
      );
    }

    if (!familyId) {
      return (
        <SchoolParentPageShell title={pageName}>
          <SchoolParentComingSoon
            branding={org.branding}
            schoolSlug={context.slug}
            schoolName={org.name}
            organizationId={org.id}
            featureKey={context.feature}
            featureLabel={pageName}
            userProfile={userProfile}
          />
        </SchoolParentPageShell>
      );
    }

    const allFamilyChildren = await listFamilyChildrenForHome(
      supabase,
      org.id,
      user.id,
    );
    const familyChildren = programId
      ? filterFamilyChildrenForProgramPortal(allFamilyChildren, programId)
      : allFamilyChildren;
    const studentOptions = familyChildren
      .filter((child) => child.studentId)
      .map((child) => ({
        id: child.studentId!,
        name: child.studentName,
      }));

    const admin = createAdminClient();
    const initialBundle = await loadParentFridayBranchPageBundle(
      admin,
      org.id,
      familyId,
      studentOptions,
    );
    const initialClassId =
      typeof context.searchParams.class === "string"
        ? context.searchParams.class
        : undefined;
    const childrenPath = context.programSlug
      ? schoolProgramParentPath(context.slug, context.programSlug, "children")
      : schoolParentPath(context.slug, "children");

    return (
      <SchoolParentPageShell title={pageName}>
        <ParentFridayBranchPage
          organizationId={org.id}
          slug={context.slug}
          initialBundle={initialBundle}
          initialClassId={initialClassId}
          childrenPath={childrenPath}
        />
      </SchoolParentPageShell>
    );
  }

  if (context.feature === "teaching_schedule") {
    if (!programId || !coopModeEnabled) {
      notFound();
    }

    // Same as the supply list: own enrollment first, then names via admin.
    const [weeks, enrolledFamily] = await Promise.all([
      listProgramCoopTeachingSchedule(supabase, programId),
      resolveEnrolledFamilyForProgram(supabase, user.id, org.id, programId),
    ]);
    const familyNameMap = await buildProgramCoopFamilyNameMap(
      createAdminClient(),
      org.id,
      programId,
    );

    return (
      <SchoolParentPageShell title={pageName} layout="default">
        <ParentTeachingSchedulePage
          organizationId={org.id}
          programId={programId}
          initialWeeks={weeks}
          currentFamilyId={enrolledFamily.familyId}
          currentFamilyLabel={enrolledFamily.familyName}
          familyNameMap={Object.fromEntries(familyNameMap)}
        />
      </SchoolParentPageShell>
    );
  }

  return (
    <SchoolParentPageShell title={pageName}>
      <SchoolParentComingSoon
        branding={org.branding}
        schoolSlug={context.slug}
        schoolName={org.name}
        organizationId={org.id}
        featureKey={context.feature}
        featureLabel={pageName}
        userProfile={userProfile}
      />
    </SchoolParentPageShell>
  );
}
