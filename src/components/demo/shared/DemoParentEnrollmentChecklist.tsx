"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import ApplyPortalPageShell from "@/components/admissions/ApplyPortalPageShell";
import EnrollmentChecklistExperience from "@/components/admissions/EnrollmentChecklistExperience";
import {
  EnrollmentChecklistDemoPaymentProvider,
  type EnrollmentChecklistDemoPayment,
} from "@/components/admissions/enrollment-checklist-demo-payment";
import { applyParentDemoRuntime } from "@/components/demo/shared/parent-demo-runtime";
import type { SchoolParentDemoConfig } from "@/data/school-demos/demo-dashboard-types";
import {
  buildDemoEnrollmentChecklistInstances,
  buildDemoEnrollmentChecklistTickFrames,
  buildDemoRequiredEnrollmentChecklist,
  DEMO_ENROLLMENT_CHECKLIST_ID,
  DEMO_WALKTHROUGH_CHECKLIST_NAME,
  type DemoEnrollmentChecklistChildId,
  type DemoEnrollmentChecklistAcknowledgment,
  type DemoEnrollmentChecklistFee,
} from "@/data/school-demos/demo-admin-admissions-fixtures";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { quoteProcessingFee } from "@/lib/stripe/processing-fee";
import { buildDemoWalkthroughParentProfile } from "@/data/school-demos/demo-parent-portal-fixtures";
import type { DemoWalkthroughFamily } from "@/data/school-demos/walkthrough-story";
import {
  buildDemoParentBranding,
  DEMO_PARENT_USER_PROFILE,
  DEMO_PORTAL_ORG_ID,
  DEMO_PORTAL_SLUG,
  resolveDemoParentSchoolName,
} from "@/data/school-demos/demo-portal-shared";

const FIRST_TICK_DELAY_MS = 1100;
const TICK_INTERVAL_MS = 1500;
/** Interactive payment: how long the fee shows before the script presses Pay. */
const AUTO_PAY_DELAY_MS = 1400;

/** Schools whose registration fee isn't the generic $150. */
const REGISTRATION_FEES: Record<string, DemoEnrollmentChecklistFee> = {
  "honeycomb-cottage-school": {
    title: "Pay Registration & T-shirt Fee",
    label: "Registration & t-shirt fee",
    amountCents: 12500,
  },
  // Their site publishes no registration fee: the generic amount, to confirm with the school.
  "micahs-mission-school": {
    title: "Pay Registration Fee",
    label: "Registration fee",
    amountCents: 15000,
  },
};

/** Schools with their own acknowledgment in the "Assumption of Risk" slot. */
const ACKNOWLEDGMENTS: Record<string, DemoEnrollmentChecklistAcknowledgment> = {
  // Mississippi: hybrid learners register with the school attendance officer (their About Us page).
  "micahs-mission-school": {
    title: "Mississippi Homeschool Registration",
    body: "Hybrid Homeschool families: I have filed (or will file before school starts) a Certificate of Enrollment with our county's school attendance officer. Private Microschool families can skip this.",
  },
};

/**
 * Walkthrough step "Parents complete enrollment": the REAL apply-portal
 * enrollment checklist (`ApplyPortalPageShell` + its navbar +
 * `EnrollmentChecklistExperience mode="preview"`), fed by demo fixtures.
 * It skips `PublicEnrollmentChecklistClient` (router, Supabase, polling), so
 * there is no network and no auth. A timer ticks the child's items off one at
 * a time through the `instances` prop; under reduced motion it shows the
 * child's fixture state without ticking. It lists only the required items, so the
 * "Item N of M" header and the progress strip count the same list. With `family` it is the
 * walkthrough family's checklist (the lead the admin just enrolled in step 4).
 *
 * With `interactivePayment`, the script stops on the registration fee: the visitor clicks Pay,
 * picks card or bank in the real payment-method popup, and the checklist finishes once they
 * confirm (no checkout, nothing charged).
 */
export default function DemoParentEnrollmentChecklist({
  config,
  childId = "emma",
  family = null,
  demoSlug,
  interactivePayment = false,
}: {
  config: SchoolParentDemoConfig;
  childId?: DemoEnrollmentChecklistChildId;
  family?: DemoWalkthroughFamily | null;
  /** Picks the school's own registration fee, when it has one. */
  demoSlug?: string;
  interactivePayment?: boolean;
}) {
  applyParentDemoRuntime(config);
  const reduce = useReducedMotion() === true;
  const branding = useMemo(() => buildDemoParentBranding(), []);
  const schoolName = resolveDemoParentSchoolName();
  const profile = useMemo(
    () => (family ? buildDemoWalkthroughParentProfile(family) : DEMO_PARENT_USER_PROFILE),
    [family],
  );
  const fee = demoSlug ? REGISTRATION_FEES[demoSlug] : undefined;
  const acknowledgment = demoSlug ? ACKNOWLEDGMENTS[demoSlug] : undefined;
  const { items, completions } = useMemo(
    () => buildDemoRequiredEnrollmentChecklist(childId, schoolName, fee, acknowledgment),
    [childId, schoolName, fee, acknowledgment],
  );
  const frames = useMemo(
    () => buildDemoEnrollmentChecklistTickFrames(childId, items, { target: completions }),
    [childId, completions, items],
  );
  const [frameIndex, setFrameIndex] = useState(0);
  const [paid, setPaid] = useState(false);

  const feeIndex = items.findIndex((item) => item.type === "payment");
  /** Interactive: the last frame before the fee ticks, where the script waits for Pay. */
  const pauseAt = useMemo(() => {
    if (!interactivePayment || feeIndex < 0) return -1;
    return frames.findIndex((frame, index) => !frame[feeIndex] && frames[index + 1]?.[feeIndex] === true);
  }, [feeIndex, frames, interactivePayment]);
  const waitingForPay = pauseAt >= 0 && !paid;

  useEffect(() => {
    if (reduce || frames.length <= 1) return undefined;
    const stopAt = waitingForPay ? pauseAt : frames.length - 1;
    let timer = window.setTimeout(function tick() {
      setFrameIndex((index) => {
        const next = Math.min(index + 1, stopAt);
        if (next < stopAt) {
          timer = window.setTimeout(tick, TICK_INTERVAL_MS);
        }
        return Math.max(next, index);
      });
    }, paid ? 400 : FIRST_TICK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [frames, paid, pauseAt, reduce, waitingForPay]);

  const checklistId = `${DEMO_ENROLLMENT_CHECKLIST_ID}-${childId}`;
  const instances = useMemo(() => {
    // Reduced motion: the child's fixture state, or everything done once paid.
    const state = reduce ? (paid ? frames[frames.length - 1] : completions) : frames[frameIndex];
    return buildDemoEnrollmentChecklistInstances(items, state, checklistId);
  }, [checklistId, completions, frameIndex, frames, items, paid, reduce]);

  // The script presses Pay once; after that the viewer drives the popup.
  const autoOpenedRef = useRef(false);
  const payment = useMemo<EnrollmentChecklistDemoPayment>(
    () => ({
      autoOpenAfterMs: reduce ? undefined : AUTO_PAY_DELAY_MS,
      claimAutoOpen: () => {
        if (autoOpenedRef.current) return false;
        autoOpenedRef.current = true;
        return true;
      },
      onPaid: (_itemId, method) => {
        const feeItem = items[feeIndex];
        const quote = quoteProcessingFee(feeItem?.payment?.amountCents ?? 0, method);
        toast.success(`Paid ${formatFeeAmount(quote.grossAmountCents)}`, {
          description: method === "card" ? "By card. Your receipt is on its way." : "From your bank. Your receipt is on its way.",
        });
        setPaid(true);
      },
    }),
    [feeIndex, items, reduce],
  );

  /** The item about to tick is the open one; at the end, the last item ticked. */
  const activeItemId = useMemo(() => {
    if (reduce) return waitingForPay ? items[feeIndex]?.id : undefined;
    const current = frames[frameIndex];
    const next = frames[frameIndex + 1];
    if (next) {
      const changing = next.findIndex((done, index) => done && !current[index]);
      return items[changing]?.id;
    }
    const previous = frames[frameIndex - 1];
    if (!previous) return undefined;
    const changed = current.findIndex((done, index) => done && !previous[index]);
    return items[changed]?.id;
  }, [feeIndex, frameIndex, frames, items, reduce, waitingForPay]);

  const checklist = (
    <EnrollmentChecklistExperience
      branding={branding}
      schoolName={schoolName}
      title={DEMO_WALKTHROUGH_CHECKLIST_NAME}
      items={items}
      instances={instances}
      mode="preview"
      organizationId={DEMO_PORTAL_ORG_ID}
      checklistId={checklistId}
      initialItemId={activeItemId}
      backLink={{ href: "#", label: "Back to applications" }}
    />
  );

  return (
    <div className="pointer-events-none flex h-full min-h-0 select-none flex-col overflow-hidden [&_[data-apply-portal]]:!min-h-0 [&_[data-apply-portal]]:h-full [&_[data-demo-payment-panel]]:pointer-events-auto">
      <ApplyPortalPageShell
        branding={branding}
        schoolName={schoolName}
        schoolSlug={DEMO_PORTAL_SLUG}
        organizationId={DEMO_PORTAL_ORG_ID}
        userEmail={profile.email}
        userDisplayName={profile.displayName}
        profilePhotoUrl={profile.profilePhotoUrl}
        previewMode
        previewHomeHref="#"
        fullBleed
        fillHeight
        toasterAppearance="garden"
        helpFabClassName="max-sm:hidden"
      >
        {interactivePayment ? (
          <EnrollmentChecklistDemoPaymentProvider value={payment}>{checklist}</EnrollmentChecklistDemoPaymentProvider>
        ) : (
          checklist
        )}
      </ApplyPortalPageShell>
    </div>
  );
}
