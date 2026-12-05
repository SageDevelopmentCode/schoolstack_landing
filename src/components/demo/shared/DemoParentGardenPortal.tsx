"use client";

import { useCallback, useMemo, useState, type MouseEvent } from "react";
import SchoolParentBaseline from "@/components/school-parent/SchoolParentBaseline";
import ParentBillingPageShell from "@/components/school-parent/billing/ParentBillingPageShell";
import ParentHomePage from "@/components/school-parent/ParentHomePage";
import { GardenOverlayHostProvider } from "@/components/school-parent/garden/overlay-host";
import { applyParentDemoRuntime } from "@/components/demo/shared/parent-demo-runtime";
import type { DemoParentChildId } from "@/components/demo/shared/demo-parent-types";
import type { SchoolParentDemoConfig } from "@/data/school-demos/demo-dashboard-types";
import {
  buildDemoParentBillingInitialData,
  buildDemoParentBillingPageMeta,
  buildDemoParentChildren,
  buildDemoParentEvents,
  buildDemoWalkthroughBillingData,
  buildDemoWalkthroughBillingMeta,
  buildDemoWalkthroughChildren,
  buildDemoWalkthroughParentProfile,
  DEMO_PARENT_FAMILY_ID,
} from "@/data/school-demos/demo-parent-portal-fixtures";
import { buildDemoRequiredEnrollmentChecklist } from "@/data/school-demos/demo-admin-admissions-fixtures";
import {
  buildDemoParentBulletinPosts,
  buildDemoParentMyBulletinPosts,
  buildDemoTeacherCommunityBulletinPost,
} from "@/data/school-demos/demo-communication-fixtures";
import type {
  DemoWalkthroughFamily,
  DemoWalkthroughTuition,
} from "@/data/school-demos/walkthrough-story";
import {
  buildDemoParentBranding,
  DEMO_PARENT_FEATURES,
  DEMO_PARENT_USER_PROFILE,
  DEMO_PORTAL_ORG_ID,
  DEMO_PORTAL_SLUG,
  resolveDemoParentSchoolName,
} from "@/data/school-demos/demo-portal-shared";
import { buildParentQuickActions } from "@/lib/organization-settings/parent-home";
import {
  isParentBillingPath,
  isParentHomePath,
} from "@/lib/organization-settings/parent-routes";

export type DemoParentGardenPortalTab = "home" | "billing";

/** Virtual parent portal base path; the embedded header never touches the real URL. */
const DEMO_PARENT_BASE_PATH = `/school/${DEMO_PORTAL_SLUG}/parent`;
const DEMO_TAB_PATHS: Record<DemoParentGardenPortalTab, string> = {
  home: `${DEMO_PARENT_BASE_PATH}/portal`,
  billing: `${DEMO_PARENT_BASE_PATH}/billing`,
};

/**
 * Only the nav items the demo has (Home, Billing) take clicks; the logo link,
 * other tabs, More, the bell and the account menu stay inert, so the embed
 * never leaves the walkthrough or fetches.
 */
const DEMO_HEADER_CLICK_GATE =
  "[&_header]:pointer-events-none [&_header_[data-nav-key=portal]]:pointer-events-auto [&_header_[data-nav-key=billing]]:pointer-events-auto";

const DEMO_MESSAGES_UNREAD = 2;
const DEMO_ACTIVITY_UNREAD = 3;

function tabForPath(pathname: string): DemoParentGardenPortalTab | null {
  if (isParentBillingPath(pathname)) return "billing";
  if (isParentHomePath(pathname)) return "home";
  return null;
}

/**
 * Walkthrough parent steps (Home, "Parent pays tuition"): the REAL Garden
 * parent portal frame (`SchoolParentBaseline` header + nav, previewMode,
 * embedded virtual pathname) around the real Garden pages, fed by demo
 * fixtures. Mirrors `ProgramParentPortalPreviewFrame`. Nav links switch the
 * body only for tabs the demo has (Home, Billing); others are ignored. Page
 * bodies scroll and take taps (child tabs, details), but links inside them never
 * navigate, and the pages make no requests in preview mode. With `family` and `tuition` it is the walkthrough family's
 * portal: their one child, the school's tuition, and their name in the header.
 */
export default function DemoParentGardenPortal({
  config,
  initialTab = "billing",
  billingChildIds,
  family = null,
  tuition = null,
}: {
  config: SchoolParentDemoConfig;
  initialTab?: DemoParentGardenPortalTab;
  billingChildIds?: readonly DemoParentChildId[];
  family?: DemoWalkthroughFamily | null;
  tuition?: DemoWalkthroughTuition | null;
}) {
  applyParentDemoRuntime(config);
  const branding = useMemo(() => buildDemoParentBranding(), []);
  const schoolName = resolveDemoParentSchoolName();
  const [pathname, setPathname] = useState(DEMO_TAB_PATHS[initialTab]);
  const activeTab = tabForPath(pathname) ?? initialTab;

  const onNavigate = useCallback((href: string) => {
    if (tabForPath(href)) setPathname(href);
  }, []);
  // Links in the page body (and its portaled drawers) stay put; buttons still work.
  const guardBodyLinks = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a[href]")) event.preventDefault();
  }, []);
  const embeddedPreview = useMemo(
    () => ({ pathname, onNavigate }),
    [onNavigate, pathname],
  );

  const billingKey = billingChildIds?.join(",") ?? "all";
  const billingData = useMemo(
    () =>
      family && tuition
        ? buildDemoWalkthroughBillingData({ family, tuition, organizationId: DEMO_PORTAL_ORG_ID })
        : buildDemoParentBillingInitialData({
            organizationId: DEMO_PORTAL_ORG_ID,
            childIds: billingChildIds,
          }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the ids' contents, not the array identity
    [billingKey, family, tuition],
  );
  const billingMeta = useMemo(
    () =>
      family && tuition
        ? buildDemoWalkthroughBillingMeta(billingData)
        : buildDemoParentBillingPageMeta(
            billingChildIds ? { childIds: billingChildIds } : undefined,
          ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the ids' contents, not the array identity
    [billingKey, billingData, family, tuition],
  );

  const userProfile = useMemo(
    () => (family ? buildDemoWalkthroughParentProfile(family) : DEMO_PARENT_USER_PROFILE),
    [family],
  );
  const familyChildren = useMemo(
    () =>
      family
        ? buildDemoWalkthroughChildren(
            family,
            buildDemoRequiredEnrollmentChecklist("emma").items.length,
          )
        : buildDemoParentChildren(),
    [family],
  );
  const upcomingEvents = useMemo(() => buildDemoParentEvents(DEMO_PORTAL_ORG_ID), []);
  const quickActions = useMemo(
    () => buildParentQuickActions(DEMO_PORTAL_SLUG, DEMO_PARENT_FEATURES, "#"),
    [],
  );
  const bulletinPosts = useMemo(
    () => [buildDemoTeacherCommunityBulletinPost(), ...buildDemoParentBulletinPosts()],
    [],
  );
  const myBulletinPosts = useMemo(() => buildDemoParentMyBulletinPosts(), []);
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);

  return (
    <div className={`relative flex h-full min-h-0 flex-col overflow-hidden ${DEMO_HEADER_CLICK_GATE}`}>
      <SchoolParentBaseline
        slug={DEMO_PORTAL_SLUG}
        organizationId={DEMO_PORTAL_ORG_ID}
        schoolName={schoolName}
        branding={branding}
        features={DEMO_PARENT_FEATURES}
        userProfile={userProfile}
        parentNavBasePath={DEMO_PARENT_BASE_PATH}
        previewMode
        previewParentBasePath={DEMO_PARENT_BASE_PATH}
        initialMessagesUnreadCount={DEMO_MESSAGES_UNREAD}
        initialActivityUnreadCount={DEMO_ACTIVITY_UNREAD}
        embeddedPreview={embeddedPreview}
      >
        <GardenOverlayHostProvider container={portalHost}>
          <div className="flex min-h-0 flex-1 select-none flex-col" onClickCapture={guardBodyLinks}>
            {activeTab === "billing" ? (
              <ParentBillingPageShell
                organizationId={DEMO_PORTAL_ORG_ID}
                familyId={DEMO_PARENT_FAMILY_ID}
                branding={branding}
                slug={DEMO_PORTAL_SLUG}
                previewMode
                initialPreviewData={billingData}
                initialPreviewMeta={billingMeta}
              />
            ) : (
              <ParentHomePage
                branding={branding}
                schoolSlug={DEMO_PORTAL_SLUG}
                organizationId={DEMO_PORTAL_ORG_ID}
                familyId={DEMO_PARENT_FAMILY_ID}
                userProfile={userProfile}
                familyChildren={familyChildren}
                quickActions={quickActions}
                upcomingEvents={upcomingEvents}
                onboardingItems={[]}
                previewMode
                previewBasePath="#"
                schoolName={schoolName}
                features={DEMO_PARENT_FEATURES}
                parentNavBasePath="#"
                bulletinEnabled
                bulletinPosts={bulletinPosts}
                bulletinSubmissionsEnabled
                bulletinInitialMine={myBulletinPosts}
              />
            )}
          </div>
        </GardenOverlayHostProvider>
      </SchoolParentBaseline>
      {/* Garden dialogs (bulletin post, composer) portal here so they stay inside the demo frame. */}
      <div
        ref={setPortalHost}
        onClickCapture={guardBodyLinks}
        className="pointer-events-none absolute inset-0 z-[130] select-none [&>*]:pointer-events-auto"
      />
    </div>
  );
}
