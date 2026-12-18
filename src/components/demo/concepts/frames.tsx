"use client";

import { useCallback, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import DemoAdminGardenShell from "@/components/demo/shared/DemoAdminGardenShell";
import { ADMIN_DEMO_COPY } from "@/components/demo/shared/admin-demo-runtime";
import { applyParentDemoRuntime, PARENT_DEMO_COPY } from "@/components/demo/shared/parent-demo-runtime";
import { applyTeacherDemoRuntime } from "@/components/demo/shared/teacher-demo-runtime";
import SchoolParentBaseline from "@/components/school-parent/SchoolParentBaseline";
import { ParentThemeProvider, useParentTheme } from "@/components/school-parent/ParentThemeContext";
import GardenToaster from "@/components/school-parent/garden/GardenToaster";
import { GardenOverlayHostProvider } from "@/components/school-parent/garden/overlay-host";
import SchoolTeacherHeader from "@/components/school-teacher/SchoolTeacherHeader";
import {
  schoolAdminDemoConfigs,
  schoolParentDemoConfigs,
  schoolTeacherDemoConfigs,
} from "@/data/school-demos/dashboard-registry";
import {
  buildDemoParentBranding,
  buildDemoTeacherBranding,
  DEMO_PARENT_FEATURES,
  DEMO_PORTAL_ORG_ID,
  DEMO_PORTAL_SLUG,
  DEMO_TEACHER_FEATURES,
  DEMO_TEACHER_USER_PROFILE,
  resolveDemoParentSchoolName,
  resolveDemoSchoolName,
} from "@/data/school-demos/demo-portal-shared";
import type { FamilyUserProfile } from "@/lib/admissions/parent-portal-access";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { OrganizationBranding, OrganizationFeatures } from "@/lib/organization-settings/types";

/*
 * The real Garden portal chrome for concept mockups: the admin frame (sidebar), the parent
 * portal header and the staff header, all in the school's branding, in preview mode with no
 * network. Concept bodies render inside; their drawers and dialogs portal to an in-canvas host.
 */

export type ConceptFrameContext = {
  theme: ParentThemeTokens;
  branding: OrganizationBranding;
  schoolName: string;
  /** "Micah's Mission": for sentences ("Covered by a Micah's Mission sponsor"). */
  shortName: string;
};

/** The admin frame with the sidebar on `feature` (and `subtab`). */
export function ConceptAdminFrame({
  demoSlug,
  feature,
  subtab,
  testId,
  children,
}: {
  demoSlug: string;
  feature: string;
  subtab?: string;
  testId: string;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const config = schoolAdminDemoConfigs[demoSlug];
  const previewPathname = useMemo(() => schoolAdminPath(DEMO_PORTAL_SLUG, feature, subtab), [feature, subtab]);
  if (!config) return null;
  return (
    <DemoAdminGardenShell config={config} previewPathname={previewPathname} data-testid={testId}>
      {({ theme, branding, schoolName, portalHost }) => (
        <GardenOverlayHostProvider container={portalHost}>
          {children({ theme, branding, schoolName, shortName: ADMIN_DEMO_COPY.schoolShortName ?? schoolName })}
        </GardenOverlayHostProvider>
      )}
    </DemoAdminGardenShell>
  );
}

/** The parent portal frame: real Garden header with `tab` active; the header itself is decorative. */
export function ConceptParentFrame({
  demoSlug,
  tab,
  userProfile,
  testId,
  children,
}: {
  demoSlug: string;
  tab: "portal" | "billing";
  userProfile: FamilyUserProfile;
  testId: string;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const config = schoolParentDemoConfigs[demoSlug];
  if (config) applyParentDemoRuntime(config);
  const branding = useMemo(() => buildDemoParentBranding(), []);
  const schoolName = resolveDemoParentSchoolName();
  const basePath = `/school/${DEMO_PORTAL_SLUG}/parent`;
  const embeddedPreview = useMemo(
    () => ({ pathname: `${basePath}/${tab}`, onNavigate: () => {} }),
    [basePath, tab],
  );
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);
  const guardLinks = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a[href]")) event.preventDefault();
  }, []);
  if (!config) return null;

  return (
    <div
      className="relative flex h-full min-h-0 flex-col overflow-hidden [&_header]:pointer-events-none"
      data-testid={testId}
    >
      <SchoolParentBaseline
        slug={DEMO_PORTAL_SLUG}
        organizationId={DEMO_PORTAL_ORG_ID}
        schoolName={schoolName}
        branding={branding}
        features={DEMO_PARENT_FEATURES}
        userProfile={userProfile}
        parentNavBasePath={basePath}
        previewMode
        previewParentBasePath={basePath}
        initialMessagesUnreadCount={1}
        initialActivityUnreadCount={2}
        embeddedPreview={embeddedPreview}
      >
        <GardenOverlayHostProvider container={portalHost}>
          <ParentThemeProvider branding={branding}>
            <ParentBody onClickCapture={guardLinks} schoolName={schoolName} branding={branding}>
              {children}
            </ParentBody>
          </ParentThemeProvider>
        </GardenOverlayHostProvider>
      </SchoolParentBaseline>
      <div
        ref={setPortalHost}
        onClickCapture={guardLinks}
        className="pointer-events-none absolute inset-0 z-[130] [&>*]:pointer-events-auto"
      />
    </div>
  );
}

function ParentBody({
  onClickCapture,
  schoolName,
  branding,
  children,
}: {
  onClickCapture: (event: MouseEvent<HTMLDivElement>) => void;
  schoolName: string;
  branding: OrganizationBranding;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const { theme } = useParentTheme();
  return (
    <div className="flex min-h-0 flex-1 flex-col" onClickCapture={onClickCapture}>
      {children({ theme, branding, schoolName, shortName: PARENT_DEMO_COPY.schoolShortName ?? schoolName })}
    </div>
  );
}

/** The staff portal frame: the real Garden staff header with `page` active (decorative). */
export function ConceptTeacherFrame({
  demoSlug,
  page,
  testId,
  children,
}: {
  demoSlug: string;
  page: string;
  testId: string;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const config = schoolTeacherDemoConfigs[demoSlug];
  if (config) applyTeacherDemoRuntime(config);
  const branding = useMemo(
    () => buildDemoTeacherBranding(config?.accent, config?.accentHover),
    [config],
  );
  const schoolName = config?.logo.alt || resolveDemoSchoolName();
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);
  const features = useMemo<OrganizationFeatures>(
    () => ({
      ...DEMO_TEACHER_FEATURES,
      admin: { ...DEMO_TEACHER_FEATURES.admin, photos: false },
      teacher: {
        ...DEMO_TEACHER_FEATURES.teacher,
        classroom_signups: false,
        committees: false,
        feed: false,
        payroll: false,
      },
    }),
    [],
  );
  if (!config) return null;
  const previewBase = "/demo-teacher";

  return (
    <ParentThemeProvider branding={branding}>
      <div
        className="relative flex h-full min-h-0 flex-col bg-[var(--sf-cream,#f7f1e7)]"
        data-testid={testId}
      >
        <div className="pointer-events-none">
          <SchoolTeacherHeader
            slug={DEMO_PORTAL_SLUG}
            organizationId={DEMO_PORTAL_ORG_ID}
            schoolName={schoolName}
            branding={branding}
            features={features}
            userProfile={DEMO_TEACHER_USER_PROFILE}
            previewMode
            previewBasePath={previewBase}
            activityUnreadCount={1}
            initialMessagesUnreadCount={2}
            embeddedPreview={{ pathname: `${previewBase}/${page}`, onNavigate: () => {} }}
          />
        </div>
        <GardenOverlayHostProvider container={portalHost}>
          <TeacherBody schoolName={schoolName} branding={branding}>
            {children}
          </TeacherBody>
        </GardenOverlayHostProvider>
        <div
          ref={setPortalHost}
          className="pointer-events-none absolute inset-0 z-[130] [&>*]:pointer-events-auto"
        />
        <TeacherToasts />
      </div>
    </ParentThemeProvider>
  );
}

/**
 * A "phone stage" for staff concepts that live in the teacher app: no web chrome, just the
 * school's teacher theme, a toaster and an overlay host. The concept draws its own phone.
 */
export function ConceptPhoneStage({
  demoSlug,
  testId,
  children,
}: {
  demoSlug: string;
  testId: string;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const config = schoolTeacherDemoConfigs[demoSlug];
  if (config) applyTeacherDemoRuntime(config);
  const branding = useMemo(
    () => buildDemoTeacherBranding(config?.accent, config?.accentHover),
    [config],
  );
  const schoolName = config?.logo.alt || resolveDemoSchoolName();
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);
  if (!config) return null;
  return (
    <ParentThemeProvider branding={branding}>
      <div className="relative flex h-full min-h-0 flex-col bg-[var(--sf-cream,#f7f1e7)]" data-testid={testId}>
        <GardenOverlayHostProvider container={portalHost}>
          <StageBody schoolName={schoolName} branding={branding}>
            {children}
          </StageBody>
        </GardenOverlayHostProvider>
        <div
          ref={setPortalHost}
          className="pointer-events-none absolute inset-0 z-[130] [&>*]:pointer-events-auto"
        />
        <TeacherToasts />
      </div>
    </ParentThemeProvider>
  );
}

function StageBody({
  schoolName,
  branding,
  children,
}: {
  schoolName: string;
  branding: OrganizationBranding;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const { theme } = useParentTheme();
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-clip">
      {children({ theme, branding, schoolName, shortName: schoolName })}
    </main>
  );
}

function TeacherBody({
  schoolName,
  branding,
  children,
}: {
  schoolName: string;
  branding: OrganizationBranding;
  children: (ctx: ConceptFrameContext) => ReactNode;
}) {
  const { theme } = useParentTheme();
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      {children({ theme, branding, schoolName, shortName: schoolName })}
    </main>
  );
}

function TeacherToasts() {
  const { theme } = useParentTheme();
  return <GardenToaster theme={theme} />;
}
