"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import DemoAdminGardenShell from "@/components/demo/shared/DemoAdminGardenShell";
import TuitionDashboard from "@/components/school-admin/tuition/TuitionDashboard";
import {
  TuitionPreviewDataProvider,
  type TuitionPreviewData,
} from "@/components/school-admin/tuition/tuition-preview-data";
import { GardenOverlayHostProvider } from "@/components/school-parent/garden/overlay-host";
import { schoolAdminDemoConfigs } from "@/data/school-demos/dashboard-registry";
import {
  buildDemoTuitionDashboardData,
  buildDemoTuitionFamilies,
  buildDemoTuitionSetupStatus,
} from "@/data/school-demos/demo-admin-tuition-fixtures";
import { DEMO_PORTAL_ORG_ID, DEMO_PORTAL_SLUG } from "@/data/school-demos/demo-portal-shared";
import * as demoTuition from "@/data/school-demos/demo-tuition-preview";
import {
  buildHoneycombTuitionDashboardData,
  buildHoneycombTuitionFamilies,
  buildHoneycombTuitionSetupStatus,
  honeycombInstallmentCents,
} from "@/data/school-demos/honeycomb-tuition-fixtures";
import {
  buildMicahsTuitionDashboardData,
  buildMicahsTuitionFamilies,
  buildMicahsTuitionSetupStatus,
  micahsSemesterCharges,
} from "@/data/school-demos/micahs-mission-tuition-fixtures";
import { adminToast } from "@/lib/school-admin/admin-toast";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { buildTuitionReadinessStatus } from "@/lib/tuition/tuition-readiness";
import type { TuitionDashboardData } from "@/lib/tuition/load-tuition-dashboard-data";
import type { TuitionSetupStatus } from "@/lib/tuition/setup-status";
import type { FamilyBillingSummary } from "@/lib/tuition/types";

type TuitionFixtures = {
  dashboard: () => TuitionDashboardData;
  families: () => FamilyBillingSummary[];
  setup: () => TuitionSetupStatus;
  installmentCents?: (assignmentId: string) => number | undefined;
  chargesForAssignment?: (assignmentId: string) => demoTuition.DemoAssignmentCharge[] | undefined;
};

/** Schools with their own tuition numbers; everyone else gets the generic fixtures. */
const TUITION_FIXTURES: Record<string, TuitionFixtures> = {
  "honeycomb-cottage-school": {
    dashboard: buildHoneycombTuitionDashboardData,
    families: buildHoneycombTuitionFamilies,
    setup: buildHoneycombTuitionSetupStatus,
    installmentCents: honeycombInstallmentCents,
  },
  "micahs-mission-school": {
    dashboard: buildMicahsTuitionDashboardData,
    families: buildMicahsTuitionFamilies,
    setup: buildMicahsTuitionSetupStatus,
    chargesForAssignment: micahsSemesterCharges,
  },
};

const GENERIC_FIXTURES: TuitionFixtures = {
  dashboard: buildDemoTuitionDashboardData,
  families: buildDemoTuitionFamilies,
  setup: buildDemoTuitionSetupStatus,
};

const DEMO_ONLY_NOTE = "This is a demo, so nothing was saved.";

/**
 * Walkthrough "tuition at a glance": the REAL Garden admin frame (current sidebar, My School →
 * Tuition active) and the real Tuition page in `previewMode`, fed by fixtures (no network).
 * Family-card actions (edit, adjust, unassign, split, waive, record payment, refund) change the
 * demo's own tuition state through `TuitionPreviewDataProvider`; dialogs stay in the canvas.
 */
export default function DemoAdminGardenTuition({ demoSlug }: { demoSlug: string }) {
  const config = schoolAdminDemoConfigs[demoSlug];
  const previewPathname = useMemo(() => schoolAdminPath(DEMO_PORTAL_SLUG, "my_school", "tuition"), []);
  const fixtures = TUITION_FIXTURES[demoSlug] ?? GENERIC_FIXTURES;

  if (!config) return null;

  return (
    <DemoAdminGardenShell
      config={config}
      previewPathname={previewPathname}
      data-testid="demo-admin-garden-tuition"
    >
      {({ branding, portalHost }) => (
        <GardenOverlayHostProvider container={portalHost}>
          <DemoTuitionState key={demoSlug} fixtures={fixtures}>
            {({ dashboard, families, setup }) => (
              <TuitionDashboard
                organizationId={DEMO_PORTAL_ORG_ID}
                branding={branding}
                slug={DEMO_PORTAL_SLUG}
                setupStatus={setup}
                initialDashboardData={dashboard}
                initialFamilies={families}
                previewMode
              />
            )}
          </DemoTuitionState>
        </GardenOverlayHostProvider>
      )}
    </DemoAdminGardenShell>
  );
}

function DemoTuitionState({
  fixtures,
  children,
}: {
  fixtures: TuitionFixtures;
  children: (data: {
    dashboard: TuitionDashboardData;
    families: FamilyBillingSummary[];
    setup: TuitionSetupStatus;
  }) => ReactNode;
}) {
  const initial = useMemo(() => {
    const dashboard = fixtures.dashboard();
    return {
      dashboard,
      setup: fixtures.setup(),
      state: demoTuition.createDemoTuitionState(fixtures.families(), dashboard.ratePlans, {
        installmentCents: fixtures.installmentCents,
        chargesForAssignment: fixtures.chargesForAssignment,
      }),
    };
  }, [fixtures]);
  const [state, setState] = useState(initial.state);

  const update = useCallback(
    (fn: (current: demoTuition.DemoTuitionState) => demoTuition.DemoTuitionState) => setState(fn),
    [],
  );

  const programs = useMemo(() => demoTuition.demoPrograms(state.ratePlans), [state.ratePlans]);
  const forms = useMemo(
    () => demoTuition.demoTuitionForms(initial.state.families, initial.state.ratePlans),
    [initial.state],
  );

  const preview = useMemo<TuitionPreviewData>(
    () => ({
      ratePlans: state.ratePlans,
      programs,
      forms,
      payments: demoTuition.adminPayments(state),
      getAssignment: (id) => demoTuition.getAssignment(state, id),
      adjustSnapshot: (id) => demoTuition.adjustSnapshot(state, id),
      billingSplit: (familyId) => demoTuition.billingSplit(state, familyId),
      chargesForFamily: (familyId) => demoTuition.chargesForFamily(state, familyId),
      paymentsForFamily: (familyId) => demoTuition.paymentsForFamily(state, familyId),
      kpiBreakdown: (kind, options) => demoTuition.kpiBreakdown(state, kind, options),
      saveAssignment: (input) => update((s) => demoTuition.saveAssignment(s, input)),
      saveAdjustment: (input) => update((s) => demoTuition.saveAdjustment(s, input)),
      unassign: (id) => update((s) => demoTuition.unassign(s, id)),
      assign: (enrollment, ratePlanId) => update((s) => demoTuition.assign(s, enrollment, ratePlanId)),
      saveBillingSplit: (familyId, splits) => update((s) => demoTuition.saveBillingSplit(s, familyId, splits)),
      waiveCharge: (id) => update((s) => demoTuition.waiveCharge(s, id)),
      markChargeSent: (id) => update((s) => demoTuition.markChargeSent(s, id)),
      recordPayment: (id, cents) => update((s) => demoTuition.recordPayment(s, id, cents)),
      refundPayment: (id) => update((s) => demoTuition.refundPayment(s, id)),
      setReasonOptions: (reasons) => update((s) => demoTuition.setReasonOptions(s, reasons)),
      demoOnlySave: (label) => adminToast.success(label, { description: DEMO_ONLY_NOTE }),
    }),
    [forms, programs, state, update],
  );

  /*
   * KPIs move with the families an action touched: the fixture's tiles plus the change since
   * the start, so an untouched page shows exactly the fixture's numbers.
   */
  const dashboard = useMemo<TuitionDashboardData>(() => {
    if (state.families === initial.state.families) return initial.dashboard;
    const before = demoTuition.kpisFor(initial.state);
    const now = demoTuition.kpisFor(state);
    const base = initial.dashboard.pageMeta;
    const readiness = base.readiness;
    return {
      ...initial.dashboard,
      pageMeta: {
        ...base,
        kpis: {
          collectedYtdCents: base.kpis.collectedYtdCents + now.collectedYtdCents - before.collectedYtdCents,
          outstandingCents: base.kpis.outstandingCents + now.outstandingCents - before.outstandingCents,
          familiesAtRisk: base.kpis.familiesAtRisk + now.familiesAtRisk - before.familiesAtRisk,
          activeAssignments: base.kpis.activeAssignments + now.activeAssignments - before.activeAssignments,
        },
        readiness: readiness
          ? buildTuitionReadinessStatus({
              hasActiveRatePlan: true,
              enrolledCount: readiness.enrolledCount,
              unassignedEnrollmentCount: Math.max(
                0,
                readiness.unassignedEnrollmentCount + now.unassignedEnrollmentCount - before.unassignedEnrollmentCount,
              ),
              pendingPaymentPlanCount: readiness.pendingPaymentPlanCount,
              assignmentsWithoutChargesCount: readiness.assignmentsWithoutChargesCount,
            })
          : readiness,
      },
    };
  }, [initial, state]);

  return (
    <TuitionPreviewDataProvider value={preview}>
      {children({ dashboard, families: state.families, setup: initial.setup })}
    </TuitionPreviewDataProvider>
  );
}
