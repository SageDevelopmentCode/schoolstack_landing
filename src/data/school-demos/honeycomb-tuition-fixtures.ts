import { buildTuitionReadinessStatus } from "@/lib/tuition/tuition-readiness";
import type { TuitionDashboardData } from "@/lib/tuition/load-tuition-dashboard-data";
import type { FamilyBillingSummary, RatePlanWithDetails } from "@/lib/tuition/types";
import type { TuitionSetupStatus } from "@/lib/tuition/setup-status";
import { DEMO_PORTAL_ORG_ID } from "./demo-portal-shared";

/*
 * Honeycomb Cottage School's tuition, for the tour's "Your tuition at a glance" step (the real
 * Garden Tuition page in preview mode): $320 a child on the 1st, nine payments September to May,
 * plus the $125 registration & t-shirt fee and the $225 supply & materials fee. Families match
 * the local app seed (scripts/seed-honeycomb-showcase-local.ts) and the walkthrough story. Seen
 * in mid-December: September–December are paid except one family's December payment.
 */

const CREATED_AT = "2026-06-01T12:00:00.000Z";
const RATE_PLAN_ID = "honeycomb-rate-plan-2026";
const MONTHLY_CENTS = 32000;
const INSTALLMENTS = 9;
const YEAR_CENTS = MONTHLY_CENTS * INSTALLMENTS;
const SIBLING_MONTHLY_CENTS = 29000;
const PLAN_LABEL = "9 monthly payments";
const RATE_LABEL = "2026–27 Tuition";
const NEXT_DUE = { date: "2027-01-01", amountCents: MONTHLY_CENTS, label: "January tuition" };

const CLASSES = {
  snapdragon: "Snapdragon · Early Childhood",
  lupine: "Lupine · 1st–3rd",
  sunflower: "Sunflower · 4th–7th",
} as const;

function ratePlans(): RatePlanWithDetails[] {
  return [
    {
      id: RATE_PLAN_ID,
      organizationId: DEMO_PORTAL_ORG_ID,
      programId: "honeycomb-program-all",
      name: RATE_LABEL,
      billingBasis: "annual",
      amountCents: YEAR_CENTS,
      currency: "usd",
      effectiveStart: "2026-09-01",
      effectiveEnd: "2027-05-31",
      status: "active",
      metadata: {},
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      programName: "All classes",
      tiers: [
        {
          id: "honeycomb-tier-standard",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "standard",
          label: "Standard tuition",
          amountCents: YEAR_CENTS,
          sortOrder: 0,
          isDefault: true,
          metadata: {},
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
        {
          id: "honeycomb-tier-sibling",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "sibling",
          label: "Sibling rate",
          amountCents: SIBLING_MONTHLY_CENTS * INSTALLMENTS,
          sortOrder: 1,
          isDefault: false,
          metadata: {},
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
      paymentPlans: [
        {
          id: "honeycomb-plan-monthly",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          name: PLAN_LABEL,
          installmentCount: INSTALLMENTS,
          installmentAmountCents: MONTHLY_CENTS,
          billingDayOfMonth: 1,
          isDefault: true,
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
      feeComponents: [
        {
          id: "honeycomb-fee-registration",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "registration_fee",
          label: "Registration & t-shirt fee",
          amountCents: 12500,
          currency: "usd",
          timing: "enrollment",
          required: true,
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
        {
          id: "honeycomb-fee-materials",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "materials_fee",
          label: "Supply & materials fee",
          amountCents: 22500,
          currency: "usd",
          timing: "enrollment",
          required: true,
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
    },
  ];
}

type Child = {
  name: string;
  className: string;
  /** Sibling rate for a second child. */
  sibling?: boolean;
};

type FamilySpec = {
  key: string;
  surname: string;
  guardian: string;
  children: Child[];
  /** Installments paid so far per child (Sep–Dec = 4). */
  paidInstallments?: number;
  autopay?: boolean;
  /** December is unpaid. */
  overdue?: boolean;
  /** Enrolled for January; no payments yet. */
  startsInJanuary?: boolean;
};

const FAMILIES: FamilySpec[] = [
  {
    key: "mitchell",
    surname: "Mitchell",
    guardian: "Sarah Mitchell",
    children: [{ name: "Emma Mitchell", className: CLASSES.lupine }],
  },
  {
    key: "kimball",
    surname: "Kimball",
    guardian: "Anna Kimball",
    children: [
      { name: "Rose Kimball", className: CLASSES.sunflower },
      { name: "Wren Kimball", className: CLASSES.snapdragon, sibling: true },
    ],
  },
  {
    key: "garcia",
    surname: "Garcia",
    guardian: "Luis Garcia",
    children: [{ name: "Mateo Garcia", className: CLASSES.sunflower }],
  },
  {
    key: "foster",
    surname: "Foster",
    guardian: "Rachel Foster",
    children: [{ name: "Noah Foster", className: CLASSES.snapdragon }],
    paidInstallments: 3,
    autopay: false,
    overdue: true,
  },
  {
    key: "chen",
    surname: "Chen",
    guardian: "Lily Chen",
    children: [{ name: "Owen Chen", className: CLASSES.lupine }],
  },
  {
    key: "beaumont",
    surname: "Beaumont",
    guardian: "Claire Beaumont",
    children: [{ name: "Lily Beaumont", className: CLASSES.snapdragon }],
    autopay: false,
  },
  {
    key: "walsh",
    surname: "Walsh",
    guardian: "Megan Walsh",
    children: [{ name: "Ethan Walsh", className: CLASSES.lupine }],
    startsInJanuary: true,
  },
];

const childMonthly = (child: Child) => (child.sibling ? SIBLING_MONTHLY_CENTS : MONTHLY_CENTS);

function familySummary(spec: FamilySpec): FamilyBillingSummary {
  const paidInstallments = spec.startsInJanuary ? 0 : spec.paidInstallments ?? 4;
  const autopay = spec.autopay ?? true;
  const paidYtdCents = spec.children.reduce((sum, child) => sum + childMonthly(child) * paidInstallments, 0);
  const balanceDueCents = spec.overdue ? MONTHLY_CENTS : 0;
  const email = `${spec.guardian.split(" ")[0].toLowerCase()}@${spec.surname.toLowerCase()}.family`;
  const id = (prefix: string, child?: Child) =>
    `honeycomb-${prefix}-${child ? child.name.split(" ")[0].toLowerCase() : spec.key}`;
  const baseCents = YEAR_CENTS * spec.children.length;
  const adjustedCents = spec.children.reduce((sum, child) => sum + childMonthly(child) * INSTALLMENTS, 0);

  return {
    familyId: `family-${spec.key}`,
    familyName: `${spec.surname} Family`,
    primaryEmail: email,
    children: spec.children.map((child) => child.name),
    programs: [...new Set(spec.children.map((child) => child.className))],
    balanceDueCents,
    paidYtdCents,
    nextDue: spec.overdue
      ? { date: "2026-12-01", amountCents: MONTHLY_CENTS, label: "December tuition" }
      : { ...NEXT_DUE, amountCents: spec.children.reduce((sum, child) => sum + childMonthly(child), 0) },
    autopayEnabled: autopay,
    autopayStatus: autopay ? "on" : "off",
    guardianAutopay: [
      { guardianId: id("guardian"), name: spec.guardian, autopayEnabled: autopay, hasPaymentMethod: true },
    ],
    hasPaymentMethod: true,
    lastAutopayFailedAt: null,
    status: spec.overdue ? "overdue" : "current",
    hasOpenLateFee: false,
    openLateFeeCents: 0,
    hasOverdueTuition: Boolean(spec.overdue),
    assignmentIds: spec.children.map((child) => id("assignment", child)),
    assignments: spec.children.map((child) => ({
      assignmentId: id("assignment", child),
      enrollmentId: id("enrollment", child),
      studentName: child.name,
      enrollmentStatus: "enrolled",
      enrolledAt: spec.startsInJanuary ? "2026-12-08T12:00:00.000Z" : "2026-08-20T12:00:00.000Z",
      ratePlanId: RATE_PLAN_ID,
      ratePlanName: RATE_LABEL,
      programName: child.className,
      rateCatalogDetailLabel: "$320/mo",
      rateCatalogPeriodLabel: spec.startsInJanuary ? "Jan 1 – May 1, 2027" : "Sep 1, 2026 – May 1, 2027",
      tierLabel: "Standard tuition",
      paymentPlanLabel: PLAN_LABEL,
      pendingPaymentPlanSelection: false,
      activeAdjustmentCount: child.sibling || spec.startsInJanuary ? 1 : 0,
      adjustmentSummaryLabel: child.sibling ? "Sibling rate" : spec.startsInJanuary ? "Mid-year start" : null,
      adjustmentSummaryFull: child.sibling
        ? "Second child: $290 a month"
        : spec.startsInJanuary
          ? "Starts in January: five payments, January to May"
          : null,
    })),
    enrollments: spec.children.map((child) => ({
      enrollmentId: id("enrollment", child),
      studentName: child.name,
      programName: child.className,
      status: "enrolled",
    })),
    unassignedEnrollments: [],
    readiness: "ready",
    billingSplitSummary: null,
    billingSplits: [],
    hasBillingSplit: false,
    hasPendingEnrollment: false,
    catalogTuition: {
      baseCents,
      adjustedCents: spec.startsInJanuary ? MONTHLY_CENTS * 5 : adjustedCents,
    },
    tuitionListVisibility: "active",
    hasWithdrawnApplication: false,
    tuitionAgreementStatus: "none",
  };
}

/** Each child's monthly payment (the sibling rate for a second child), for the demo's charges. */
export function honeycombInstallmentCents(assignmentId: string): number | undefined {
  for (const spec of FAMILIES) {
    for (const child of spec.children) {
      if (`honeycomb-assignment-${child.name.split(" ")[0].toLowerCase()}` === assignmentId) return childMonthly(child);
    }
  }
  return undefined;
}

export function buildHoneycombTuitionFamilies(): FamilyBillingSummary[] {
  return FAMILIES.map(familySummary);
}

export function buildHoneycombTuitionDashboardData(): TuitionDashboardData {
  const families = buildHoneycombTuitionFamilies();
  return {
    ratePlans: ratePlans(),
    pageMeta: {
      kpis: {
        collectedYtdCents: families.reduce((sum, family) => sum + family.paidYtdCents, 0),
        outstandingCents: families.reduce((sum, family) => sum + family.balanceDueCents, 0),
        familiesAtRisk: families.filter((family) => family.status === "overdue").length,
        activeAssignments: families.reduce((sum, family) => sum + family.assignments.length, 0),
      },
      readiness: buildTuitionReadinessStatus({
        hasActiveRatePlan: true,
        enrolledCount: families.reduce((sum, family) => sum + family.children.length, 0),
        unassignedEnrollmentCount: 0,
        pendingPaymentPlanCount: 0,
        assignmentsWithoutChargesCount: 0,
      }),
    },
  };
}

export function buildHoneycombTuitionSetupStatus(): TuitionSetupStatus {
  return {
    hasActiveRatePlan: true,
    activeRatePlanCount: 1,
    hasPrograms: true,
    familiesWithBillingCount: FAMILIES.length,
    hasDraftRatePlan: false,
    draftRatePlanId: null,
  };
}
