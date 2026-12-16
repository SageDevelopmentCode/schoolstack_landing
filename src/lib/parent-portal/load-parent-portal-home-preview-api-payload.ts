import type { SupabaseClient } from "@supabase/supabase-js";
import { bulletinSubmissionsEnabledInFeatures } from "@/lib/school-bulletin/bulletin-audience";
import { messageFromCause } from "@/lib/api/error-serialization";
import { reportOperationalError } from "@/lib/operational-errors";
import {
  EMPTY_PARENT_NEW_FOR_YOU,
  loadUnreadNewsletterEditionIds,
  type ParentNewForYou,
} from "@/lib/parent-portal/parent-new-for-you";
import { loadParentNewForYouSafely } from "@/lib/parent-portal/load-parent-portal-home-api-payload";
import { getFamilyPreviewGuardianUserId } from "@/lib/admissions/family-preview-access";
import {
  familyHasEnrolledAccessInProgram,
  loadProgramParentPortalContext,
} from "@/lib/admissions/program-parent-portal-access";
import { getFamilyPreviewProfile } from "@/lib/admissions/family-preview-access";
import { buildParentQuickActions } from "@/lib/organization-settings/parent-home";
import { resolveMainParentOrganizationFeatures } from "@/lib/organization-settings/resolve-program-parent-features";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import { loadParentHomePreviewContentData } from "@/lib/parent-portal/load-parent-home-content-data";
import {
  resolveParentPortalHomeBulletinLimit,
  type ParentPortalHomeApiPayload,
} from "@/lib/parent-portal/load-parent-portal-home-api-payload";
import { fetchParentFeatureAnnouncements } from "@/lib/parent-portal/parent-feature-announcements";
import { buildParentDocumentationGuides } from "@/lib/parent-portal/parent-documentation";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import {
  mainPortalAudienceScope,
  programPortalAudienceScope,
} from "@/lib/school-events/event-audience";
import { listUpcomingEventsForOrg } from "@/lib/school-events/events";
import { isSchoolGalleryEnabled } from "@/lib/school-gallery/gallery-enabled";
import { isParentFeatureEnabled } from "@/lib/organization-settings/parent-routes";
import { createAdminClient } from "@/utils/supabase/admin";

type PreviewOrg = {
  id: string;
  name: string;
  branding: OrganizationBranding;
  features: OrganizationFeatures;
  fridayBranchSettings: {
    parent_portal_paused: boolean;
  };
};

function featuresPayload(features: OrganizationFeatures): ParentPortalHomeApiPayload["features"] {
  return {
    parent: (features.parent ?? {}) as Record<string, boolean>,
    parent_home: (features.parent_home ?? {}) as Record<string, boolean>,
  };
}

/**
 * Staff preview of a family: "New for you" as the previewed guardian sees it (their own read
 * marks). Read-only: preview never records reads. Empty when the guardian has no login.
 */
export async function loadPreviewGuardianNewForYou(input: {
  admin: SupabaseClient;
  organizationId: string;
  familyId: string;
  previewGuardianId?: string | null;
  bulletinPosts: Parameters<typeof loadParentNewForYouSafely>[0]["bulletinPosts"];
  newslettersEnabled: boolean;
}): Promise<ParentNewForYou> {
  try {
    const userId = await getFamilyPreviewGuardianUserId(
      input.admin,
      input.organizationId,
      input.familyId,
      input.previewGuardianId,
    );
    if (!userId) return EMPTY_PARENT_NEW_FOR_YOU;
    return await loadParentNewForYouSafely({
      admin: input.admin,
      userId,
      organizationId: input.organizationId,
      bulletinPosts: input.bulletinPosts,
      newslettersEnabled: input.newslettersEnabled,
    });
  } catch (error) {
    await reportOperationalError({
      supabase: input.admin,
      surface: "parent_portal",
      organizationId: input.organizationId,
      operation: "parent_home.preview_guardian_new_for_you",
      error:
        messageFromCause(error) ??
        "Failed to load preview guardian New for you.",
      entityType: "family",
      entityId: input.familyId,
      actor: { type: "system" },
      cause: error,
    }).catch(() => undefined);
    return EMPTY_PARENT_NEW_FOR_YOU;
  }
}

/**
 * Staff preview of a family's Newsletters page: unread edition ids as the previewed guardian
 * sees them (their own read marks). Read-only: preview never records reads. Empty when the
 * guardian has no login, or when the lookup fails.
 */
export async function loadPreviewGuardianUnreadNewsletterEditionIds(input: {
  admin: SupabaseClient;
  organizationId: string;
  familyId: string;
  editions: Parameters<typeof loadUnreadNewsletterEditionIds>[1]["editions"];
  previewGuardianId?: string | null;
}): Promise<string[]> {
  try {
    const userId = await getFamilyPreviewGuardianUserId(
      input.admin,
      input.organizationId,
      input.familyId,
      input.previewGuardianId,
    );
    if (!userId) return [];
    return await loadUnreadNewsletterEditionIds(input.admin, {
      userId,
      organizationId: input.organizationId,
      editions: input.editions,
    });
  } catch (error) {
    await reportOperationalError({
      supabase: input.admin,
      surface: "parent_portal",
      organizationId: input.organizationId,
      operation: "parent_newsletter_preview_unread_ids",
      error:
        messageFromCause(error) ??
        "Failed to load preview guardian unread newsletter ids.",
      entityType: "family",
      entityId: input.familyId,
      actor: { type: "system" },
      cause: error,
    }).catch(() => undefined);
    return [];
  }
}

export async function loadParentPortalHomePreviewApiPayload(input: {
  supabase: SupabaseClient;
  org: PreviewOrg;
  slug: string;
  organizationId: string;
  familyId: string;
  previewParentBasePath: string;
  programSlug?: string;
  previewGuardianId?: string | null;
}): Promise<ParentPortalHomeApiPayload> {
  const { supabase, org, slug, organizationId, familyId, previewParentBasePath } =
    input;
  const programSlug = input.programSlug?.trim() || undefined;
  const previewGuardianId = input.previewGuardianId ?? null;
  const bulletinEnabled = Boolean(org.features.admin?.bulletin);
  const schoolGalleryEnabled = isSchoolGalleryEnabled(org.features);
  const parentNewslettersEnabled = isParentFeatureEnabled(org.features, "newsletters");
  const admin = createAdminClient();

  const userProfile = await getFamilyPreviewProfile(
    supabase,
    organizationId,
    familyId,
    previewGuardianId,
  );

  if (!programSlug) {
    const features = resolveMainParentOrganizationFeatures(org.features);
    const homeContent = await loadParentHomePreviewContentData({
      organizationId,
      familyId,
      slug,
      features,
      previewBasePath: previewParentBasePath,
      fridayBranchSettings: org.fridayBranchSettings,
      supabase,
      previewGuardianId,
    });

    const [upcomingEvents, bulletinPosts, featureAnnouncements] = await Promise.all([
      listUpcomingEventsForOrg(supabase, organizationId, 3, mainPortalAudienceScope()),
      loadHomeBulletinPosts({
        supabase,
        signedUrlClient: admin,
        organizationId,
        bulletinEnabled,
        viewer: "parent",
        limit: resolveParentPortalHomeBulletinLimit(false),
      }),
      fetchParentFeatureAnnouncements(admin, organizationId, {
        slug,
        features,
        coopModeEnabled: false,
        bulletinEnabled,
      }),
    ]);

    const documentationGuides = buildParentDocumentationGuides({
      slug,
      features,
      coopModeEnabled: false,
      bulletinEnabled,
    });

    const newForYou = await loadPreviewGuardianNewForYou({
      admin,
      organizationId,
      familyId,
      previewGuardianId,
      bulletinPosts,
      newslettersEnabled: parentNewslettersEnabled,
    });

    return {
      newForYou,
      branding: org.branding,
      schoolSlug: slug,
      schoolName: org.name,
      organizationId,
      features: featuresPayload(features),
      userProfile,
      familyChildren: homeContent.familyChildren,
      quickActions: buildParentQuickActions(slug, features, previewParentBasePath),
      onboardingItems: homeContent.onboardingItems,
      upcomingEvents,
      enrollmentAmendmentBannerItems: homeContent.enrollmentAmendmentBannerItems,
      enrollmentIncompleteBannerItems: homeContent.enrollmentIncompleteBannerItems,
      formAttentionItems: homeContent.formAttentionItems,
      invoiceAttentionItems: homeContent.invoiceAttentionItems,
      formSnapshot: homeContent.formSnapshot,
      bulletinEnabled,
      schoolGalleryEnabled,
      parentNewslettersEnabled,
      bulletinPosts,
      bulletinSubmissions: {
        enabled: bulletinSubmissionsEnabledInFeatures(org.features, "family"),
      },
      fridayBranchHome: homeContent.fridayBranchHome ?? null,
      fridayBranchParentPortalPaused: org.fridayBranchSettings.parent_portal_paused,
      featureAnnouncements,
      documentationGuides,
    };
  }

  const programContext = await loadProgramParentPortalContext({
    supabase,
    organizationId,
    schoolSlug: slug,
    programSlug,
    orgFeatures: org.features,
    previewParentBasePath,
  });

  if (!programContext) {
    throw new Error("program_not_found");
  }

  const hasProgramAccess = await familyHasEnrolledAccessInProgram(
    supabase,
    organizationId,
    familyId,
    programContext.programId,
  );
  if (!hasProgramAccess) {
    throw new Error("forbidden_program");
  }

  const features = programContext.effectiveFeatures;
  const coopModeEnabled = programContext.coopMode;
  const programId = programContext.programId;

  const homeContent = await loadParentHomePreviewContentData({
    organizationId,
    familyId,
    slug,
    features,
    previewBasePath: previewParentBasePath,
    programId,
    coopModeEnabled,
    fridayBranchSettings: org.fridayBranchSettings,
    supabase,
    previewGuardianId,
  });

  const [upcomingEvents, bulletinPosts, featureAnnouncements] = await Promise.all([
    listUpcomingEventsForOrg(
      supabase,
      organizationId,
      3,
      programPortalAudienceScope(programId),
    ),
    loadHomeBulletinPosts({
      supabase,
      signedUrlClient: admin,
      organizationId,
      bulletinEnabled,
      viewer: "parent",
      programId,
      limit: resolveParentPortalHomeBulletinLimit(coopModeEnabled),
    }),
    fetchParentFeatureAnnouncements(admin, organizationId, {
      slug,
      features,
      coopModeEnabled,
      bulletinEnabled,
      programSlug,
      parentNavBasePath: programContext.parentNavBasePath,
    }),
  ]);

  const documentationGuides = buildParentDocumentationGuides({
    slug,
    features,
    coopModeEnabled,
    bulletinEnabled,
    programSlug,
    parentNavBasePath: programContext.parentNavBasePath,
    previewBasePath: previewParentBasePath.replace(/\/parent$/, ""),
  });

  const newForYou = await loadPreviewGuardianNewForYou({
    admin,
    organizationId,
    familyId,
    previewGuardianId,
    bulletinPosts,
    newslettersEnabled: isParentFeatureEnabled(features, "newsletters"),
  });

  return {
    newForYou,
    branding: org.branding,
    schoolSlug: slug,
    schoolName: org.name,
    organizationId,
    features: featuresPayload(features),
    userProfile,
    familyChildren: homeContent.familyChildren,
    quickActions: buildParentQuickActions(
      slug,
      features,
      programContext.parentNavBasePath,
    ),
    onboardingItems: homeContent.onboardingItems,
    upcomingEvents,
    enrollmentAmendmentBannerItems: homeContent.enrollmentAmendmentBannerItems,
    enrollmentIncompleteBannerItems: homeContent.enrollmentIncompleteBannerItems,
    formAttentionItems: homeContent.formAttentionItems,
    invoiceAttentionItems: homeContent.invoiceAttentionItems,
    formSnapshot: homeContent.formSnapshot,
    bulletinEnabled,
    schoolGalleryEnabled,
    parentNewslettersEnabled: isParentFeatureEnabled(features, "newsletters"),
    bulletinPosts,
    bulletinSubmissions: {
      enabled: bulletinSubmissionsEnabledInFeatures(org.features, "family"),
    },
    fridayBranchHome: homeContent.fridayBranchHome ?? null,
    fridayBranchParentPortalPaused: org.fridayBranchSettings.parent_portal_paused,
    programId,
    programSlug,
    programPortalLabel: programContext.displayLabel,
    coopModeEnabled,
    parentNavBasePath: programContext.parentNavBasePath,
    coopFamilies: homeContent.coopFamilies,
    featureAnnouncements,
    documentationGuides,
  };
}
