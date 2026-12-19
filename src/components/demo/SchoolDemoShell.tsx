"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import GardenRoot from "@/components/garden/GardenRoot";
import { demoStoryShellStyle } from "@/components/demo/shared/demo-story-theme";
import { resolveWalkthroughStepIndex } from "@/lib/demo-walkthrough";
import DemoPreviewFrame, { demoPreviewRole } from "@/components/demo/DemoPreviewFrame";
import DemoStepGuide from "@/components/demo/DemoStepGuide";
import DemoWalkthroughMobileBar from "@/components/demo/DemoWalkthroughMobileBar";
import DemoWalkthroughPanel from "@/components/demo/DemoWalkthroughPanel";
import { useSnapshotLink } from "@/components/demo/useSnapshotLink";
import { useViewBeacon } from "@/lib/outreach/view-beacon";
import { sendOutreachEvent } from "@/lib/outreach/outreach-event";
import { isOutreachVisitId } from "@/lib/outreach/outreach-event-input";
import { buildSchoolConceptWalkthroughTheme } from "@/lib/marketing/school-concept-walkthrough-theme";
import ScaledWebsiteDemoPreview from "@/components/demo/ScaledWebsiteDemoPreview";
import { prefetchSchoolWebsiteDemo } from "@/components/demo/shared/lazySchoolWebsiteDemo";
import type { DemoWalkthroughStep } from "@/data/school-demos/walkthrough-placeholder";
import type { DemoTuitionOverride } from "@/data/school-demos/tuition-override";
import type { SchoolWebsiteDemoConfig } from "@/data/school-demos/types";
import type {
  DemoWalkthroughLetter,
  DemoWalkthroughStory,
} from "@/data/school-demos/walkthrough-story";
import { getStepGuide } from "@/data/school-demos/walkthroughs/step-guides";

const DEMO_VISIT_KEY = (slug: string) => `mk-demo-visit:${slug}`;

/** One id per tab, kept across refresh, so that tab's steps stay on one row. */
function demoVisitId(slug: string): string {
  try {
    const key = DEMO_VISIT_KEY(slug);
    const existing = sessionStorage.getItem(key);
    if (isOutreachVisitId(existing)) return existing;
    const id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * Step 1 is always the school website, so only that preview ships with the page.
 * The rest load when their step opens (and are warmed once the browser is idle).
 */
const PREVIEW_LOADERS = {
  admin: () => import("@/components/demo/ScaledAdminDemoPreview"),
  teacher: () => import("@/components/demo/ScaledTeacherDemoPreview"),
  parent: () => import("@/components/demo/ScaledParentDemoPreview"),
  contact: () => import("@/components/demo/DemoContactPanel"),
  mobile: () => import("@/components/demo/ScaledMobileAppPreview"),
  application: () => import("@/components/demo/ScaledApplicationDemoPreview"),
  observation: () => import("@/components/demo/ScaledObservationDemoPreview"),
  concept: () => import("@/components/demo/ScaledConceptDemoPreview"),
  recap: () => import("@/components/demo/DemoRecapPanel"),
} as const;

/** The pill under a phone step's screenshots, by whose app it is. */
const PHONE_APP_LABELS = {
  parent: "The family app",
  teacher: "The teacher app",
  admin: "The admin app",
} as const;

function PreviewLoading({ variant }: { variant: keyof typeof PREVIEW_LOADERS }) {
  return (
    <DemoPreviewFrame variant={variant}>
      <div className="h-full animate-pulse bg-[var(--sf-cream)]" aria-hidden="true" />
    </DemoPreviewFrame>
  );
}

const ScaledAdminDemoPreview = dynamic(PREVIEW_LOADERS.admin, {
  loading: () => <PreviewLoading variant="admin" />,
});
const ScaledTeacherDemoPreview = dynamic(PREVIEW_LOADERS.teacher, {
  loading: () => <PreviewLoading variant="teacher" />,
});
const ScaledParentDemoPreview = dynamic(PREVIEW_LOADERS.parent, {
  loading: () => <PreviewLoading variant="parent" />,
});
const DemoContactPanel = dynamic(PREVIEW_LOADERS.contact, {
  loading: () => <PreviewLoading variant="contact" />,
});
const ScaledMobileAppPreview = dynamic(PREVIEW_LOADERS.mobile, {
  loading: () => <PreviewLoading variant="mobile" />,
});
const ScaledApplicationDemoPreview = dynamic(PREVIEW_LOADERS.application, {
  loading: () => <PreviewLoading variant="application" />,
});
const ScaledObservationDemoPreview = dynamic(PREVIEW_LOADERS.observation, {
  loading: () => <PreviewLoading variant="observation" />,
});
const ScaledConceptDemoPreview = dynamic(PREVIEW_LOADERS.concept, {
  loading: () => <PreviewLoading variant="concept" />,
});
const DemoRecapPanel = dynamic(PREVIEW_LOADERS.recap, {
  loading: () => <PreviewLoading variant="recap" />,
});

/** Start the website chunk as soon as this module runs, not after the preview mounts. */
const prefetchedWebsiteSlugs = new Set<string>();
function prefetchWebsiteOnce(slug: string) {
  if (typeof window === "undefined" || prefetchedWebsiteSlugs.has(slug)) return;
  prefetchedWebsiteSlugs.add(slug);
  void prefetchSchoolWebsiteDemo(slug).catch(() => prefetchedWebsiteSlugs.delete(slug));
}

/**
 * Warm the small preview wrappers so step clicks don't wait on them. Wait for the
 * page's load event plus a pause first: the school website (step 1) and its images
 * come first, and the browser goes "idle" early while it waits on that chunk.
 */
function warmPreviewWrappers() {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idle: number | undefined;
  const run = () => {
    if (cancelled) return;
    for (const load of Object.values(PREVIEW_LOADERS)) void load().catch(() => {});
  };
  const schedule = () => {
    timer = setTimeout(() => {
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(run, { timeout: 4000 });
      } else {
        run();
      }
    }, 2000);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", schedule);
    if (timer !== undefined) clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
  };
}

interface Props {
  config: SchoolWebsiteDemoConfig;
  schoolName: string;
  steps: DemoWalkthroughStep[];
  /** One family and the school's tuition, so every step agrees. */
  story?: DemoWalkthroughStory | null;
  /** Server action: who the handwritten letter went to (only asked for `?via=letter`). */
  loadLetterGreeting?: (slug: string) => Promise<DemoWalkthroughLetter | null>;
  /** "tour": a shared product tour, with no booking or snapshot links (see DemoRoute.mode). */
  mode?: "tour";
}

/**
 * Reads `?step=` and jumps there. It sits in its own Suspense boundary so the
 * rest of the walkthrough is in the server HTML (useSearchParams would
 * otherwise turn the whole shell into a client-only render).
 */
function StepParamSync({
  steps,
  onStep,
}: {
  steps: DemoWalkthroughStep[];
  onStep: (index: number) => void;
}) {
  const searchParams = useSearchParams();
  const stepParam = searchParams.get("step");
  useEffect(() => {
    const resolved = resolveWalkthroughStepIndex(steps, stepParam);
    if (resolved !== null) onStep(resolved);
  }, [stepParam, steps, onStep]);
  return null;
}

const noSubscribe = () => () => {};

/** `snapshot` or `letter` when their snapshot linked them here; read after mount (static page). */
function useOpenedVia(): "snapshot" | "letter" | undefined {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      const via = new URLSearchParams(window.location.search).get("via");
      return via === "snapshot" || via === "letter" ? via : undefined;
    },
    () => undefined,
  );
}

export default function SchoolDemoShell(props: Props) {
  return (
    <GardenRoot>
      <SchoolDemoShellInner {...props} />
    </GardenRoot>
  );
}

function SchoolDemoShellInner({
  config,
  schoolName,
  steps,
  story = null,
  loadLetterGreeting,
  mode,
}: Props) {
  const isTour = mode === "tour";
  // A tour is the real product shown as their school, so it isn't called a concept.
  const walkthroughKicker = isTour ? "A MudKitchen tour" : undefined;
  prefetchWebsiteOnce(config.slug);
  const [activeStep, setActiveStep] = useState(0);
  const [demoTuitionOverride, setDemoTuitionOverride] =
    useState<DemoTuitionOverride | null>(null);
  const [scrollRequest, setScrollRequest] = useState<{
    target: "top" | "form";
    nonce: number;
  } | null>(null);

  const activePreview = steps[activeStep]?.preview ?? "website";
  // Concepts take the label and tint of the view they're drawn in.
  const activeRole = demoPreviewRole(activePreview, steps[activeStep]?.conceptRole);
  const stepGuide = getStepGuide(steps[activeStep], {
    navCta: config.hero.navCta,
    submitLabel: config.form.submitLabel,
  });
  // Set once they've opened their snapshot on this device. `from=demo` stops the
  // snapshot sending a second Discord alert for the same visit.
  const snapshotPath = useSnapshotLink(config.slug);
  const snapshotHref = snapshotPath && !isTour ? `${snapshotPath}?from=demo` : null;
  // Tells Julius (Discord) the school opened its demo, and where from (`?via=` from the snapshot).
  const openedVia = useOpenedVia();
  useViewBeacon({
    endpoint: "/api/demo/view",
    storageKey: `demo-viewed:${config.slug}`,
    body: { slug: config.slug, via: openedVia },
  });
  // From the letter: the booking step greets the founder and fills in their name.
  const [letter, setLetter] = useState<DemoWalkthroughLetter | null>(null);
  useEffect(() => {
    if (openedVia !== "letter" || !loadLetterGreeting) return;
    let cancelled = false;
    loadLetterGreeting(config.slug)
      .then((greeting) => {
        if (!cancelled) setLetter(greeting);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [config.slug, loadLetterGreeting, openedVia]);

  const handleStepSelect = useCallback(
    (index: number) => {
      setActiveStep(index);
      const step = steps[index];
      if ((step?.preview ?? "website") !== "website") return;

      const target = step?.scrollTarget ?? (index === 0 ? "top" : "form");
      setScrollRequest({ target, nonce: Date.now() });
    },
    [steps],
  );

  // A way to book from any step, not only the last one.
  const bookStepIndex = isTour
    ? -1
    : steps.findIndex(
        (step) => step.preview === "contact" && (step.contactPanelVariant ?? "schedule") === "schedule",
      );
  const handleBook = useCallback(() => {
    if (bookStepIndex < 0) return;
    sendOutreachEvent({ slug: config.slug, kind: "book_opened", via: "demo" });
    handleStepSelect(bookStepIndex);
  }, [bookStepIndex, config.slug, handleStepSelect]);
  const onBook = bookStepIndex >= 0 ? handleBook : undefined;
  const bookActive = activeStep === bookStepIndex;

  // How far this tab got: saved when the tab is hidden or closed. The visit id keeps this
  // walkthrough on its own row; a further step moves that row on.
  const furthestStep = useRef(0);
  const sentStep = useRef(0);
  const visit = useRef<{ slug: string; id: string } | null>(null);
  useEffect(() => {
    furthestStep.current = Math.max(furthestStep.current, activeStep + 1);
  }, [activeStep]);
  useEffect(() => {
    if (visit.current?.slug !== config.slug) {
      visit.current = { slug: config.slug, id: demoVisitId(config.slug) };
    }
    const visitId = visit.current.id;
    const report = (e: Event) => {
      if (e.type === "visibilitychange" && document.visibilityState !== "hidden") return;
      if (furthestStep.current <= sentStep.current) return;
      sentStep.current = furthestStep.current;
      sendOutreachEvent({
        slug: config.slug,
        kind: "demo_step_reached",
        step: furthestStep.current,
        stepCount: steps.length,
        visitId,
      });
    };
    document.addEventListener("visibilitychange", report);
    window.addEventListener("pagehide", report);
    return () => {
      document.removeEventListener("visibilitychange", report);
      window.removeEventListener("pagehide", report);
    };
  }, [config.slug, steps.length]);

  const handleDiscoveryCallClick = useCallback(() => {
    setActiveStep(1);
    setScrollRequest({ target: "form", nonce: Date.now() });
  }, []);

  const handlePayApplicationFeeClick = useCallback(() => {
    handleStepSelect(activeStep + 1);
  }, [activeStep, handleStepSelect]);

  useEffect(() => warmPreviewWrappers(), []);

  const walkthroughTheme = useMemo(
    () => buildSchoolConceptWalkthroughTheme(config.theme),
    [config.theme],
  );

  const storyStyle = demoStoryShellStyle(walkthroughTheme);
  // Walkthrough chrome takes Garden type/colour from .sf-garden; the previews
  // keep the story theme's font and ink (DemoPreviewFrame inherits them).
  const shellStyle = {
    ...storyStyle,
    backgroundColor: undefined,
    color: undefined,
    fontFamily: undefined,
  };
  const previewStyle = {
    color: storyStyle.color,
    fontFamily: storyStyle.fontFamily,
  };

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden bg-[var(--sf-cream)] lg:flex-row"
      style={shellStyle}
    >
      <Suspense fallback={null}>
        <StepParamSync steps={steps} onStep={handleStepSelect} />
      </Suspense>
      <DemoWalkthroughMobileBar
        schoolName={schoolName}
        schoolLogo={config.logo}
        steps={steps}
        activeStep={activeStep}
        onStepSelect={handleStepSelect}
        snapshotHref={snapshotHref}
        preview={activePreview === "concept" ? (steps[activeStep]?.conceptRole ?? "admin") : activePreview}
        onBook={onBook}
        bookActive={bookActive}
        kicker={walkthroughKicker}
        tip={
          stepGuide?.tryThis ? (
            <DemoStepGuide
              key={`guide-bar-${steps[activeStep].id}`}
              placement="bar"
              guide={stepGuide}
              stepLabel={`Step ${activeStep + 1} of ${steps.length} · ${activeRole.label}`}
              title={steps[activeStep].title}
            />
          ) : null
        }
      />
      <DemoWalkthroughPanel
        schoolName={schoolName}
        schoolLogo={config.logo}
        steps={steps}
        activeStep={activeStep}
        onStepSelect={handleStepSelect}
        snapshotHref={snapshotHref}
        onBook={onBook}
        bookActive={bookActive}
        kicker={walkthroughKicker}
      />
      <div className="relative h-full min-h-0 min-w-0 flex-1" style={previewStyle}>
        {activePreview === "admin" ? (
          <ScaledAdminDemoPreview
            key={steps[activeStep].id}
            demoSlug={config.slug}
            initialAdmissionsTab={steps[activeStep].initialAdmissionsTab ?? "submissions"}
            initialSelectedLeadId={steps[activeStep].initialSelectedLeadId}
            initialSelectedLeadStatus={steps[activeStep].initialSelectedLeadStatus}
            initialSelectedLeadApplicationSectionIndex={
              steps[activeStep].initialSelectedLeadApplicationSectionIndex
            }
            initialSelectedFlowId={steps[activeStep].initialSelectedFlowId}
            animateNewSubmission={steps[activeStep].animateNewSubmission}
            autoSendEnrollmentLink={steps[activeStep].autoSendEnrollmentLink}
            autoSendEnrollmentLinkDelayMs={steps[activeStep].autoSendEnrollmentLinkDelayMs}
            openInitialLeadDetail={steps[activeStep].openInitialLeadDetail}
            hideLeadDetailEnrollmentAction={steps[activeStep].hideLeadDetailEnrollmentAction}
            highlightSendEnrollmentLeadId={
              steps[activeStep].highlightSendEnrollmentLeadId
            }
            initialAdminPage={steps[activeStep].initialAdminPage}
            initialMySchoolTab={steps[activeStep].initialMySchoolTab}
            initialSelectedTuitionFamilyId={
              steps[activeStep].initialSelectedTuitionFamilyId
            }
            openInitialTuitionAdjustModal={
              steps[activeStep].openInitialTuitionAdjustModal
            }
            openInitialTuitionAdjustModalDelayMs={
              steps[activeStep].openInitialTuitionAdjustModalDelayMs
            }
            initialCommitteeId={steps[activeStep].initialCommitteeId}
            initialCommitteeAdminView={steps[activeStep].initialCommitteeAdminView}
            initialCommitteeSection={steps[activeStep].initialCommitteeSection}
            openCreateCommitteeModal={steps[activeStep].openCreateCommitteeModal}
            openCreateCommitteeModalDelayMs={
              steps[activeStep].openCreateCommitteeModalDelayMs
            }
            highlightCreateWorkspace={steps[activeStep].highlightCreateWorkspace}
            openSendAugustSignupModal={steps[activeStep].openSendAugustSignupModal}
            openSendAugustSignupModalDelayMs={
              steps[activeStep].openSendAugustSignupModalDelayMs
            }
            openArchiveCommitteeModal={steps[activeStep].openArchiveCommitteeModal}
            tuitionOverride={demoTuitionOverride}
            onTuitionOverrideApplied={setDemoTuitionOverride}
          />
        ) : activePreview === "teacher" ? (
          <ScaledTeacherDemoPreview
            key={steps[activeStep].id}
            demoSlug={config.slug}
            initialTeacherTab={steps[activeStep].initialTeacherTab ?? "attendance"}
            initialSelectedTeacherStudentId={
              steps[activeStep].initialSelectedTeacherStudentId
            }
            openInitialTeacherStudentDetailDelayMs={
              steps[activeStep].openInitialTeacherStudentDetailDelayMs
            }
          />
        ) : activePreview === "parent" ? (
          <ScaledParentDemoPreview
            key={steps[activeStep].id}
            demoSlug={config.slug}
            initialParentTab={steps[activeStep].initialParentTab ?? "enrollment"}
            parentEnrollmentVariant={steps[activeStep].parentEnrollmentVariant}
            interactivePayment={steps[activeStep].interactivePayment}
            billingChildIds={steps[activeStep].billingChildIds}
            initialCommitteeId={steps[activeStep].initialCommitteeId}
            initialCommitteeSection={steps[activeStep].initialCommitteeSection}
            tuitionOverride={demoTuitionOverride}
            family={story?.family}
            tuition={story?.tuition}
          />
        ) : activePreview === "contact" ? (
          <DemoContactPanel
            schoolSlug={config.slug}
            schoolName={schoolName}
            logo={config.logo}
            variant={steps[activeStep].contactPanelVariant ?? "schedule"}
            letter={letter}
          />
        ) : activePreview === "recap" ? (
          <DemoRecapPanel key={steps[activeStep].id} demoSlug={config.slug} />
        ) : activePreview === "mobile" ? (
          <ScaledMobileAppPreview key={steps[activeStep].id} />
        ) : activePreview === "phone" ? (
          <ScaledMobileAppPreview
            key={steps[activeStep].id}
            variant="phone"
            screens={steps[activeStep].phoneScreens}
            label={PHONE_APP_LABELS[steps[activeStep].phoneApp ?? "parent"]}
            showStoreBadges={steps[activeStep].phoneStoreBadges ?? false}
          />
        ) : activePreview === "application" ? (
          <ScaledApplicationDemoPreview
            demoSlug={config.slug}
            onPayApplicationFee={handlePayApplicationFeeClick}
          />
        ) : activePreview === "observation" ? (
          <ScaledObservationDemoPreview demoSlug={config.slug} />
        ) : activePreview === "concept" ? (
          <ScaledConceptDemoPreview
            key={steps[activeStep].id}
            demoSlug={config.slug}
            concept={steps[activeStep].concept}
            conceptRole={steps[activeStep].conceptRole ?? "admin"}
            schoolShortName={config.shortName}
          />
        ) : (
          <ScaledWebsiteDemoPreview
            demoSlug={config.slug}
            scrollRequest={scrollRequest}
            onDiscoveryCallClick={handleDiscoveryCallClick}
          />
        )}
        {/* Only steps with something to try get the lightbulb. */}
        {stepGuide?.tryThis ? (
          <DemoStepGuide
            key={`guide-${steps[activeStep].id}`}
            guide={stepGuide}
            stepLabel={`Step ${activeStep + 1} of ${steps.length} · ${activeRole.label}`}
            title={steps[activeStep].title}
          />
        ) : null}
      </div>
    </div>
  );
}
