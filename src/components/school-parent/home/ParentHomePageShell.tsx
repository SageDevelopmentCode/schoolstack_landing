"use client";

import { useCallback, useMemo, useState } from "react";
import type { FamilyUserProfile } from "@/lib/admissions/parent-portal-access";
import type { ParentHomeContentData } from "@/lib/parent-portal/load-parent-home-content-data";
import type { ParentHomeHydration } from "./parent-home-page-context";
import type { ParentPortalHomeMeta } from "@/lib/parent-portal/parent-portal-home-meta";
import type { ParentQuickAction } from "@/lib/organization-settings/parent-home";
import type {
  OrganizationBranding,
  OrganizationFeatures,
} from "@/lib/organization-settings/types";
import type { ParentSignupAttentionItem } from "@/lib/classroom-signups/types";
import type { OrganizationEvent } from "@/lib/school-events/types";
import type { BulletinPost, MyBulletinSubmission } from "@/lib/school-bulletin/types";
import type { ResolvedParentFeatureAnnouncement } from "@/lib/parent-portal/parent-feature-announcements";
import ParentHomePage from "@/components/school-parent/ParentHomePage";
import type { ParentNewForYou } from "@/lib/parent-portal/parent-new-for-you";
import { ParentHomePageContext } from "./parent-home-page-context";

type ParentHomePageShellProps = {
  branding: OrganizationBranding;
  schoolSlug: string;
  organizationId: string;
  familyId?: string;
  userProfile: FamilyUserProfile;
  quickActions: ParentQuickAction[];
  upcomingEvents: OrganizationEvent[];
  homeMeta?: ParentPortalHomeMeta | null;
  initialSignupAttentionItems?: ParentSignupAttentionItem[];
  previewMode?: boolean;
  previewBasePath?: string;
  programPortalLabel?: string;
  programId?: string;
  schoolName?: string;
  coopModeEnabled?: boolean;
  bulletinEnabled?: boolean;
  bulletinPosts?: BulletinPost[];
  /** Demos and family preview: the family's own bulletin posts ("Your posts"). */
  bulletinInitialMine?: MyBulletinSubmission[];
  features?: OrganizationFeatures;
  programSlug?: string;
  parentNavBasePath?: string;
  featureAnnouncements?: ResolvedParentFeatureAnnouncement[];
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
  /** Live portal only. Scopes "New for you" read marks to this parent. */
  userId?: string;
  children?: React.ReactNode;
};

export default function ParentHomePageShell({
  branding,
  schoolSlug,
  organizationId,
  familyId,
  userProfile,
  quickActions,
  upcomingEvents,
  homeMeta = null,
  initialSignupAttentionItems = [],
  previewMode = false,
  previewBasePath,
  programPortalLabel,
  programId,
  schoolName,
  coopModeEnabled = false,
  bulletinEnabled = false,
  bulletinPosts = [],
  bulletinInitialMine,
  features,
  programSlug,
  parentNavBasePath,
  featureAnnouncements = [],
  fridayBranchSettings,
  userId,
  children,
}: ParentHomePageShellProps) {
  const [homeContent, setHomeContent] = useState<ParentHomeContentData | null>(null);
  const [contentHydrated, setContentHydrated] = useState(!familyId);
  const [streamedBulletinPosts, setStreamedBulletinPosts] = useState<
    BulletinPost[] | null
  >(null);
  const [streamedFeatureAnnouncements, setStreamedFeatureAnnouncements] =
    useState<ResolvedParentFeatureAnnouncement[] | null>(null);
  const [newForYou, setNewForYou] = useState<ParentNewForYou | null>(null);

  const hydrateHomeContent = useCallback((data: ParentHomeHydration) => {
    if (data.contentData) {
      setHomeContent(data.contentData);
      setContentHydrated(true);
    }
    if (data.bulletinPosts !== undefined) {
      setStreamedBulletinPosts(data.bulletinPosts);
    }
    if (data.featureAnnouncements !== undefined) {
      setStreamedFeatureAnnouncements(data.featureAnnouncements);
    }
    if (data.newForYou !== undefined) {
      setNewForYou(data.newForYou);
    }
  }, []);

  const contextValue = useMemo(() => ({ hydrateHomeContent }), [hydrateHomeContent]);

  return (
    <ParentHomePageContext.Provider value={contextValue}>
      <ParentHomePage
        branding={branding}
        schoolSlug={schoolSlug}
        organizationId={organizationId}
        familyId={familyId}
        userProfile={userProfile}
        quickActions={quickActions}
        upcomingEvents={upcomingEvents}
        homeMeta={homeMeta}
        familyChildren={homeContent?.familyChildren ?? []}
        onboardingItems={homeContent?.onboardingItems ?? []}
        enrollmentAmendmentBannerItems={homeContent?.enrollmentAmendmentBannerItems ?? []}
        enrollmentIncompleteBannerItems={homeContent?.enrollmentIncompleteBannerItems ?? []}
        formAttentionItems={homeContent?.formAttentionItems ?? []}
        invoiceAttentionItems={homeContent?.invoiceAttentionItems ?? []}
        formSnapshot={homeContent?.formSnapshot ?? null}
        contentDeferred={!contentHydrated}
        deferSignupAttentionLoad={!previewMode}
        classroomSignupAttentionItems={initialSignupAttentionItems}
        previewMode={previewMode}
        previewBasePath={previewBasePath}
        programPortalLabel={programPortalLabel}
        programId={programId}
        schoolName={schoolName}
        coopModeEnabled={coopModeEnabled}
        coopFamilies={homeContent?.coopFamilies ?? []}
        fridayBranchHome={homeContent?.fridayBranchHome ?? null}
        bulletinEnabled={bulletinEnabled}
        bulletinPosts={streamedBulletinPosts ?? bulletinPosts}
        bulletinInitialMine={bulletinInitialMine}
        features={features}
        programSlug={programSlug}
        parentNavBasePath={parentNavBasePath}
        featureAnnouncements={
          streamedFeatureAnnouncements ?? featureAnnouncements
        }
        fridayBranchSettings={fridayBranchSettings}
        newForYou={newForYou ?? undefined}
        userId={userId}
      />
      {children}
    </ParentHomePageContext.Provider>
  );
}
