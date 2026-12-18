import { buildTuitionReadinessStatus } from "@/lib/tuition/tuition-readiness";
import type { TuitionDashboardData } from "@/lib/tuition/load-tuition-dashboard-data";
import type { FamilyBillingSummary, RatePlanWithDetails } from "@/lib/tuition/types";
import type { TuitionSetupStatus } from "@/lib/tuition/setup-status";
import type { DemoAssignmentCharge } from "./demo-tuition-preview";
import { DEMO_PORTAL_ORG_ID } from "./demo-portal-shared";

/*
 * Micah's Mission's tuition, for the tour's "Your tuition at a glance" step (the real Garden
 * Tuition page in preview mode): their published $5,000 Fall and $5,000 Spring semesters for
 * the Private Microschool and Hybrid Homeschool (Summer, $2,000, is its own term). Seen in
 * mid-December: Fall is paid, Spring is due January 4. The Carters' Spring is part-sponsored
 * through Sponsor a Student, as in the sponsored-tuition concept steps just before this one
 * (Josiah Carter, $3,000 of Spring 2027). Families are fictional.
 */

const CREATED_AT = "2026-06-01T12:00:00.000Z";
const RATE_PLAN_ID = "micahs-rate-plan-2026";
const SEMESTER_CENTS = 500000;
const INSTALLMENTS = 2;
const YEAR_CENTS = SEMESTER_CENTS * INSTALLMENTS;
/** What a sponsor covers of the sponsored family's Spring semester (Fall was paid in full). */
const SPONSOR_CENTS = 300000;
const PLAN_LABEL = "By the semester";
const RATE_LABEL = "2026–27 Tuition";
const FALL_DUE = "2026-08-04";
const SPRING_DUE = "2027-01-04";
const NEXT_DUE = { date: SPRING_DUE, amountCents: SEMESTER_CENTS, label: "Spring semester" };

const PROGRAMS = {
  microschool: "Private Microschool",
  hybrid: "Hybrid Homeschool",
} as const;

function ratePlans(): RatePlanWithDetails[] {
  return [
    {
      id: RATE_PLAN_ID,
      organizationId: DEMO_PORTAL_ORG_ID,
      programId: "micahs-program-all",
      name: RATE_LABEL,
      billingBasis: "annual",
      amountCents: YEAR_CENTS,
      currency: "usd",
      effectiveStart: "2026-08-10",
      effectiveEnd: "2027-05-21",
      status: "active",
      metadata: {},
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      programName: "Private Microschool & Hybrid Homeschool",
      tiers: [
        {
          id: "micahs-tier-standard",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "standard",
          label: "Fall & Spring semesters",
          amountCents: YEAR_CENTS,
          sortOrder: 0,
          isDefault: true,
          metadata: {},
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
      paymentPlans: [
        {
          id: "micahs-plan-semester",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          name: PLAN_LABEL,
          installmentCount: INSTALLMENTS,
          installmentAmountCents: SEMESTER_CENTS,
          billingDayOfMonth: 4,
          isDefault: true,
          createdAt: CREATED_AT,
          updatedAt: CREATED_AT,
        },
      ],
      feeComponents: [
        {
          id: "micahs-fee-registration",
          organizationId: DEMO_PORTAL_ORG_ID,
          ratePlanId: RATE_PLAN_ID,
          code: "registration_fee",
          label: "Registration fee",
          amountCents: 15000,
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

type Child = { name: string; program: string };

type FamilySpec = {
  key: string;
  surname: string;
  guardian: string;
  children: Child[];
  autopay?: boolean;
  /** A sponsor pays part of Spring (matches concept A's Josiah Carter). */
  sponsored?: boolean;
  /** Still owes part of Fall. */
  owesCents?: number;
  /** Enrolled for Spring; nothing paid yet. */
  startsInSpring?: boolean;
};

const FAMILIES: FamilySpec[] = [
  {
    key: "lewis",
    surname: "Lewis",
    guardian: "Keisha Lewis",
    children: [{ name: "Jordan Lewis", program: PROGRAMS.hybrid }],
  },
  {
    key: "hollis",
    surname: "Hollis",
    guardian: "Dana Hollis",
    children: [{ name: "Caleb Hollis", program: PROGRAMS.microschool }],
  },
  {
    key: "carter",
    surname: "Carter",
    guardian: "Danielle Carter",
    children: [{ name: "Josiah Carter", program: PROGRAMS.microschool }],
    autopay: false,
    sponsored: true,
  },
  {
    key: "whitfield",
    surname: "Whitfield",
    guardian: "Marcus Whitfield",
    children: [{ name: "Eli Whitfield", program: PROGRAMS.microschool }],
    autopay: false,
    owesCents: 150000,
  },
  {
    key: "bradley",
    surname: "Bradley",
    guardian: "Tasha Bradley",
    children: [{ name: "Jaylen Bradley", program: PROGRAMS.microschool }],
  },
  {
    key: "brooks",
    surname: "Brooks",
    guardian: "Tanya Brooks",
    children: [{ name: "Marcus Brooks", program: PROGRAMS.microschool }],
    startsInSpring: true,
  },
];

/** What the family itself pays for Spring (the next payment), per child. */
const familySemesterCents = (spec: FamilySpec) => (spec.sponsored ? SEMESTER_CENTS - SPONSOR_CENTS : SEMESTER_CENTS);

function familySummary(spec: FamilySpec): FamilyBillingSummary {
  const autopay = spec.autopay ?? true;
  const perChild = familySemesterCents(spec);
  const paidYtdCents = spec.startsInSpring ? 0 : SEMESTER_CENTS * spec.children.length - (spec.owesCents ?? 0);
  const balanceDueCents = spec.owesCents ?? 0;
  const email = `${spec.guardian.split(" ")[0].toLowerCase()}@${spec.surname.toLowerCase()}.family`;
  const id = (prefix: string, child?: Child) =>
    `micahs-${prefix}-${child ? child.name.split(" ")[0].toLowerCase() : spec.key}`;
  const overdue = balanceDueCents > 0;

  return {
    familyId: `family-${spec.key}`,
    familyName: `${spec.surname} Family`,
    primaryEmail: email,
    children: spec.children.map((child) => child.name),
    programs: [...new Set(spec.children.map((child) => child.program))],
    balanceDueCents,
    paidYtdCents,
    nextDue: overdue
      ? { date: FALL_DUE, amountCents: balanceDueCents, label: "Fall semester (balance)" }
      : { ...NEXT_DUE, amountCents: perChild * spec.children.length },
    autopayEnabled: autopay,
    autopayStatus: autopay ? "on" : "off",
    guardianAutopay: [
      { guardianId: id("guardian"), name: spec.guardian, autopayEnabled: autopay, hasPaymentMethod: true },
    ],
    hasPaymentMethod: true,
    lastAutopayFailedAt: null,
    status: overdue ? "overdue" : "current",
    hasOpenLateFee: false,
    openLateFeeCents: 0,
    hasOverdueTuition: overdue,
    assignmentIds: spec.children.map((child) => id("assignment", child)),
    assignments: spec.children.map((child) => ({
      assignmentId: id("assignment", child),
      enrollmentId: id("enrollment", child),
      studentName: child.name,
      enrollmentStatus: "enrolled",
      enrolledAt: spec.startsInSpring ? "2026-12-16T12:00:00.000Z" : "2026-07-20T12:00:00.000Z",
      ratePlanId: RATE_PLAN_ID,
      ratePlanName: RATE_LABEL,
      programName: child.program,
      rateCatalogDetailLabel: "$5,000/semester",
      rateCatalogPeriodLabel: spec.startsInSpring ? "Spring 2027" : "Fall 2026 – Spring 2027",
      tierLabel: "Fall & Spring semesters",
      paymentPlanLabel: PLAN_LABEL,
      pendingPaymentPlanSelection: false,
      activeAdjustmentCount: spec.sponsored || spec.startsInSpring ? 1 : 0,
      adjustmentSummaryLabel: spec.sponsored ? "Sponsored" : spec.startsInSpring ? "Spring start" : null,
      adjustmentSummaryFull: spec.sponsored
        ? "Sponsor a Student covers $3,000 of Spring 2027"
        : spec.startsInSpring
          ? "Starts in Spring: one semester payment"
          : null,
    })),
    enrollments: spec.children.map((child) => ({
      enrollmentId: id("enrollment", child),
      studentName: child.name,
      programName: child.program,
      status: "enrolled",
    })),
    unassignedEnrollments: [],
    readiness: "ready",
    billingSplitSummary: null,
    billingSplits: [],
    hasBillingSplit: false,
    hasPendingEnrollment: false,
    catalogTuition: {
      baseCents: YEAR_CENTS * spec.children.length,
      adjustedCents: spec.startsInSpring
        ? SEMESTER_CENTS
        : (YEAR_CENTS - (spec.sponsored ? SPONSOR_CENTS : 0)) * spec.children.length,
    },
    tuitionListVisibility: "active",
    hasWithdrawnApplication: false,
    tuitionAgreementStatus: "none",
  };
}

/**
 * Fall and Spring charges for one child. A sponsor reduces only Spring, and a
 * family that still owes part of Fall keeps that partial payment on the Fall row.
 */
export function micahsSemesterCharges(assignmentId: string): DemoAssignmentCharge[] | undefined {
  for (const spec of FAMILIES) {
    for (const child of spec.children) {
      if (`micahs-assignment-${child.name.split(" ")[0].toLowerCase()}` !== assignmentId) continue;
      const charges: DemoAssignmentCharge[] = [];
      if (!spec.startsInSpring) {
        charges.push({
          dueDate: FALL_DUE,
          label: "Fall semester",
          baseAmountCents: SEMESTER_CENTS,
          amountCents: SEMESTER_CENTS,
          paidCents: Math.max(0, SEMESTER_CENTS - (spec.owesCents ?? 0)),
        });
      }
      charges.push({
        dueDate: SPRING_DUE,
        label: "Spring semester",
        baseAmountCents: SEMESTER_CENTS,
        amountCents: familySemesterCents(spec),
        paidCents: 0,
      });
      return charges;
    }
  }
  return undefined;
}

export function buildMicahsTuitionFamilies(): FamilyBillingSummary[] {
  return FAMILIES.map(familySummary);
}

export function buildMicahsTuitionDashboardData(): TuitionDashboardData {
  const families = buildMicahsTuitionFamilies();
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

export function buildMicahsTuitionSetupStatus(): TuitionSetupStatus {
  return {
    hasActiveRatePlan: true,
    activeRatePlanCount: 1,
    hasPrograms: true,
    familiesWithBillingCount: FAMILIES.length,
    hasDraftRatePlan: false,
    draftRatePlanId: null,
  };
}
