import type { FamilyGuardianRecord } from "@/lib/admissions/family-guardians";
import type { Program } from "@/lib/admissions/programs";
import type { AdminParentForm } from "@/lib/school-admin/forms-documents/types";
import type { TeacherFormSignatureRow } from "@/lib/school-teacher/forms-documents/types";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import { formatBillingSplitSummary } from "@/lib/tuition/billing-splits";
import {
  buildTuitionKpiBreakdown,
  type TuitionKpiBreakdown,
  type TuitionKpiBreakdownKind,
} from "@/lib/tuition/kpi-breakdown";
import type { OutstandingPeriod, SchoolYearBounds } from "@/lib/tuition/outstanding-period";
import type { AdminTuitionPaymentRecord } from "@/lib/tuition/payments";
import { computeAdjustedAmountCents } from "@/lib/tuition/pricing";
import type { TuitionAdjustPreviewSnapshot } from "@/lib/tuition/tuition-adjust-preview";
import type {
  FamilyAssignmentSummary,
  FamilyBillingSplitSummary,
  FamilyBillingSummary,
  RatePlanWithDetails,
  TuitionAdjustment,
  TuitionCharge,
  TuitionEnrollmentAssignment,
  TuitionPaymentPlan,
  TuitionRateTier,
  UnassignedEnrollmentSummary,
} from "@/lib/tuition/types";
import type {
  TuitionPreviewAdjustmentInput,
  TuitionPreviewAssignmentInput,
} from "@/components/school-admin/tuition/tuition-preview-data";
import { DEMO_PORTAL_ORG_ID } from "./demo-portal-shared";

/*
 * In-memory tuition for the walkthrough's admin Tuition page. Built from the
 * family fixtures (`buildDemoTuitionFamilies`, `buildHoneycombTuitionFamilies`):
 * each assignment gets its installment charges and the payments that match the
 * family's paid-to-date, so the family tabs, KPI breakdowns and payment history
 * all agree. A school can pass its own charges (semester dates, a Spring-only
 * sponsorship, a partial Fall payment) instead of that monthly schedule.
 * Actions return a new state; only families they touch are re-summarised, so
 * untouched cards keep the fixture's exact numbers.
 */

const STAMP = "2026-06-01T12:00:00.000Z";
const CO_PARENTS = ["Daniel", "James", "Michael", "Ben", "Chris", "Matt", "Sam", "Alex", "Jordan", "Ryan"];

/** One charge on an assignment, used when a school does not bill every month. */
export type DemoAssignmentCharge = {
  dueDate: string;
  label: string;
  amountCents: number;
  paidCents: number;
  /** Catalog amount before a semester-only reduction. Defaults to the assignment's base installment. */
  baseAmountCents?: number;
};

export type DemoTuitionAssignment = {
  summary: FamilyAssignmentSummary;
  familyId: string;
  programId: string;
  rateTierId: string;
  paymentPlanId: string;
  billingStart: string;
  baseInstallmentCents: number;
  installmentCents: number;
  adjustments: TuitionAdjustment[];
  /** Explicit due dates and labels. When set, charges use these instead of monthly spacing. */
  semesterSchedule?: Array<{ dueDate: string; label: string }>;
  active: boolean;
};

export type DemoTuitionState = {
  ratePlans: RatePlanWithDetails[];
  families: FamilyBillingSummary[];
  assignments: Record<string, DemoTuitionAssignment>;
  charges: TuitionCharge[];
  payments: PaymentRecord[];
  guardians: Record<string, FamilyGuardianRecord[]>;
  splits: Record<string, FamilyBillingSplitSummary[]>;
  reasonOptions: string[];
};

/* ------------------------------------------------------------------ */
/* Dates + labels                                                      */
/* ------------------------------------------------------------------ */

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00.000Z`);
const todayIso = () => isoDay(new Date());

function addMonths(iso: string, months: number): string {
  const date = utc(iso);
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDay(date);
}

/** First billing day on or after `iso`. */
function firstBillingDate(iso: string, billingDay: number): string {
  const date = utc(iso);
  const candidate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), billingDay, 12));
  if (candidate < date) candidate.setUTCMonth(candidate.getUTCMonth() + 1);
  return isoDay(candidate);
}

function monthsInclusive(fromIso: string, toIso: string): number {
  const from = utc(fromIso);
  const to = utc(toIso);
  return (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()) + 1;
}

const shortDate = (iso: string) =>
  utc(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const monthName = (iso: string) => utc(iso).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });

function dollars(cents: number): string {
  const value = cents / 100;
  return `$${Number.isInteger(value) ? value.toLocaleString("en-US") : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/* ------------------------------------------------------------------ */
/* Rate plan lookups                                                   */
/* ------------------------------------------------------------------ */

function planFor(state: Pick<DemoTuitionState, "ratePlans">, ratePlanId: string): RatePlanWithDetails {
  return state.ratePlans.find((plan) => plan.id === ratePlanId) ?? state.ratePlans[0];
}

function tierFor(plan: RatePlanWithDetails, tierId?: string | null, label?: string | null): TuitionRateTier | undefined {
  return (
    plan.tiers.find((tier) => tier.id === tierId) ??
    plan.tiers.find((tier) => label != null && tier.label === label) ??
    plan.tiers.find((tier) => tier.isDefault) ??
    plan.tiers[0]
  );
}

function paymentPlanFor(plan: RatePlanWithDetails, id?: string | null, label?: string | null): TuitionPaymentPlan | undefined {
  return (
    plan.paymentPlans.find((p) => p.id === id) ??
    plan.paymentPlans.find((p) => label != null && p.name === label) ??
    plan.paymentPlans.find((p) => p.isDefault) ??
    plan.paymentPlans[0]
  );
}

function baseInstallment(plan: RatePlanWithDetails, tier?: TuitionRateTier, paymentPlan?: TuitionPaymentPlan): number {
  const annual = tier?.amountCents ?? plan.amountCents;
  const count = Math.max(1, paymentPlan?.installmentCount ?? 1);
  return Math.round(annual / count);
}

/** Due dates for an assignment: from its billing start, at most the plan's count, ending by the catalog's end. */
function dueDates(plan: RatePlanWithDetails, paymentPlan: TuitionPaymentPlan | undefined, billingStart: string): string[] {
  const first = firstBillingDate(billingStart, paymentPlan?.billingDayOfMonth ?? 1);
  const count = paymentPlan?.installmentCount ?? 1;
  const cap = plan.effectiveEnd ? Math.max(1, monthsInclusive(first, plan.effectiveEnd)) : count;
  return Array.from({ length: Math.min(count, cap) }, (_, index) => addMonths(first, index));
}

/* ------------------------------------------------------------------ */
/* Charges                                                             */
/* ------------------------------------------------------------------ */

function chargeId(assignmentId: string, due: string) {
  return `${assignmentId}-${due.slice(0, 7)}`;
}

function unpaidStatus(due: string, overdueAllowed: boolean): TuitionCharge["status"] {
  if (due >= todayIso()) return "scheduled";
  return overdueAllowed ? "overdue" : "sent";
}

function paidTimestamp(due: string): string {
  return `${[due, todayIso()].sort()[0]}T15:00:00.000Z`;
}

/** The installment an explicit schedule is still charging: the first open row, else the last row. */
function openChargeAmount(charges: DemoAssignmentCharge[], fallback: number): number {
  const open = charges.find((charge) => charge.paidCents < charge.amountCents);
  return (open ?? charges[charges.length - 1])?.amountCents ?? fallback;
}

type ChargeDraft = {
  label?: string;
  amountCents?: number;
  baseAmountCents?: number;
  paidCents?: number;
};

function makeCharge(
  assignment: DemoTuitionAssignment,
  due: string,
  index: number,
  overdueAllowed: boolean,
  draft?: ChargeDraft,
): TuitionCharge {
  const amountCents = draft?.amountCents ?? assignment.installmentCents;
  const paidCents = Math.min(Math.max(0, draft?.paidCents ?? 0), amountCents);
  const fullyPaid = amountCents > 0 && paidCents >= amountCents;
  return {
    id: chargeId(assignment.summary.assignmentId, due),
    organizationId: DEMO_PORTAL_ORG_ID,
    assignmentId: assignment.summary.assignmentId,
    familyId: assignment.familyId,
    guardianId: null,
    label: draft?.label ?? `${monthName(due)} tuition`,
    baseAmountCents: draft?.baseAmountCents ?? assignment.baseInstallmentCents,
    amountCents,
    paidCents,
    currency: "usd",
    dueDate: due,
    status: fullyPaid ? "paid" : unpaidStatus(due, overdueAllowed),
    chargeType: "tuition",
    installmentNumber: index + 1,
    metadata: { periodYear: utc(due).getUTCFullYear(), periodMonth: utc(due).getUTCMonth() + 1 },
    sentAt: due < todayIso() ? `${addMonths(due, 0)}T15:00:00.000Z` : null,
    paidAt: fullyPaid ? paidTimestamp(due) : null,
    createdAt: STAMP,
    updatedAt: STAMP,
  };
}

function paymentFor(charge: TuitionCharge, autopay: boolean, amountCents: number, paidAt: string): PaymentRecord {
  return {
    id: `payment-${charge.id}-${paidAt.slice(0, 10)}`,
    organizationId: DEMO_PORTAL_ORG_ID,
    applicationId: null,
    familyId: charge.familyId,
    tuitionChargeId: charge.id,
    paymentType: "tuition",
    enrollmentChecklistItemId: null,
    label: charge.label,
    payerUserId: null,
    stripeCheckoutSessionId: null,
    stripePaymentIntentId: autopay ? `pi_demo_${charge.id.replace(/[^a-z0-9]/gi, "").slice(-14)}` : null,
    amountCents,
    amountAppliedCents: amountCents,
    chargedAmountCents: amountCents,
    processingFeeCents: null,
    paymentMethodType: autopay ? "us_bank_account" : "card",
    currency: "usd",
    status: "succeeded",
    stripeProviderStatus: null,
    paidAt,
    createdAt: paidAt,
  };
}

function scheduleSlots(
  state: DemoTuitionState,
  assignment: DemoTuitionAssignment,
): Array<{ due: string; index: number; label?: string }> {
  if (assignment.semesterSchedule) {
    return assignment.semesterSchedule.map((row, index) => ({ due: row.dueDate, index, label: row.label }));
  }
  const plan = planFor(state, assignment.summary.ratePlanId);
  const paymentPlan = paymentPlanFor(plan, assignment.paymentPlanId);
  return dueDates(plan, paymentPlan, assignment.billingStart).map((due, index) => ({ due, index }));
}

/** Rebuild an assignment's unpaid charges from its current schedule; paid ones stay. */
function rescheduleCharges(state: DemoTuitionState, assignmentId: string): TuitionCharge[] {
  const assignment = state.assignments[assignmentId];
  const keep = state.charges.filter(
    (charge) => charge.assignmentId !== assignmentId || charge.paidCents > 0 || charge.status === "waived",
  );
  if (!assignment?.active) return keep;
  const family = state.families.find((row) => row.familyId === assignment.familyId);
  const taken = new Set(keep.filter((c) => c.assignmentId === assignmentId).map((c) => c.dueDate.slice(0, 7)));
  const fresh = scheduleSlots(state, assignment)
    .filter(({ due }) => !taken.has(due.slice(0, 7)))
    .map(({ due, index, label }) =>
      makeCharge(assignment, due, index, Boolean(family?.hasOverdueTuition), label ? { label } : undefined),
    );
  return [...keep, ...fresh];
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

function coParent(guardian: string, familyName: string, index: number): string {
  const surname = guardian.split(" ").slice(1).join(" ") || familyName.replace(/ Family$/, "");
  return `${CO_PARENTS[index % CO_PARENTS.length]} ${surname}`;
}

function guardianRecords(family: FamilyBillingSummary, index: number): FamilyGuardianRecord[] {
  const names = family.guardianAutopay.map((row) => ({ id: row.guardianId, name: row.name }));
  if (names.length === 0) names.push({ id: `${family.familyId}-guardian-1`, name: family.familyName.replace(/ Family$/, " parent") });
  if (names.length < 2) names.push({ id: `${family.familyId}-guardian-2`, name: coParent(names[0].name, family.familyName, index) });
  return names.map((row, i) => {
    const [firstName, ...rest] = row.name.split(" ");
    return {
      id: row.id,
      firstName,
      lastName: rest.join(" "),
      email: i === 0 ? family.primaryEmail : null,
      userId: `${row.id}-user`,
      relationship: "Parent",
      isLinked: true,
      hasEverSignedIn: true,
    };
  });
}

export function createDemoTuitionState(
  families: FamilyBillingSummary[],
  ratePlans: RatePlanWithDetails[],
  options: {
    /** Exact installment for an assignment (e.g. a sibling rate); default: the catalog price scaled by the family's discount. */
    installmentCents?: (assignmentId: string) => number | undefined;
    /**
     * Explicit charges for an assignment. When this returns a list, those rows
     * replace the monthly schedule and the paid-to-date sweep for that assignment.
     */
    chargesForAssignment?: (assignmentId: string) => DemoAssignmentCharge[] | undefined;
    reasonOptions?: string[];
  } = {},
): DemoTuitionState {
  const state: DemoTuitionState = {
    ratePlans,
    families,
    assignments: {},
    charges: [],
    payments: [],
    guardians: {},
    splits: {},
    reasonOptions: options.reasonOptions ?? ["Sibling discount", "Financial aid", "Staff/faculty", "Custom arrangement"],
  };

  families.forEach((family, familyIndex) => {
    state.guardians[family.familyId] = guardianRecords(family, familyIndex);
    state.splits[family.familyId] = family.billingSplits;
    const ratio =
      family.catalogTuition && family.catalogTuition.baseCents > 0
        ? family.catalogTuition.adjustedCents / family.catalogTuition.baseCents
        : 1;
    const explicitByAssignment = new Map<string, DemoAssignmentCharge[]>();

    for (const summary of family.assignments) {
      const plan = planFor(state, summary.ratePlanId);
      const tier = tierFor(plan, null, summary.tierLabel);
      const paymentPlan = paymentPlanFor(plan, null, summary.paymentPlanLabel);
      const base = baseInstallment(plan, tier, paymentPlan);
      const explicit = options.chargesForAssignment?.(summary.assignmentId);
      const installment =
        explicit != null
          ? openChargeAmount(explicit, base)
          : (options.installmentCents?.(summary.assignmentId) ?? Math.round(base * ratio));
      if (explicit) explicitByAssignment.set(summary.assignmentId, explicit);
      const enrolled = summary.enrolledAt?.slice(0, 10) ?? plan.effectiveStart ?? todayIso();
      const start = [plan.effectiveStart ?? enrolled, enrolled].sort().at(-1) ?? enrolled;
      const adjustments: TuitionAdjustment[] =
        installment !== base
          ? [
              {
                id: `${summary.assignmentId}-adjustment-1`,
                organizationId: DEMO_PORTAL_ORG_ID,
                assignmentId: summary.assignmentId,
                scope: "installment",
                adjustmentType: installment < base ? "fixed_discount" : "custom_amount",
                valuePercent: null,
                valueCents: installment < base ? base - installment : installment,
                reason: summary.adjustmentSummaryLabel ?? "Custom arrangement",
                source: "manual",
                ruleId: null,
                priority: 0,
                createdByUserId: null,
                effectiveStart: null,
                effectiveEnd: null,
                status: "active",
                createdAt: STAMP,
                updatedAt: STAMP,
              },
            ]
          : [];
      state.assignments[summary.assignmentId] = {
        summary,
        familyId: family.familyId,
        programId: plan.programId ?? "",
        rateTierId: tier?.id ?? "",
        paymentPlanId: paymentPlan?.id ?? "",
        billingStart: start,
        baseInstallmentCents: base,
        installmentCents: installment,
        adjustments,
        semesterSchedule: explicit?.map((row) => ({ dueDate: row.dueDate, label: row.label })),
        active: true,
      };
    }

    // Explicit charges keep their own amounts and payments. Monthly ones are paid in date order up to paid-to-date.
    const explicitCharges: TuitionCharge[] = [];
    const monthlyCharges: TuitionCharge[] = [];
    for (const summary of family.assignments) {
      const assignment = state.assignments[summary.assignmentId];
      const specs = explicitByAssignment.get(summary.assignmentId);
      if (specs) {
        for (const [index, spec] of specs.entries()) {
          const charge = makeCharge(assignment, spec.dueDate, index, family.hasOverdueTuition, {
            label: spec.label,
            amountCents: spec.amountCents,
            baseAmountCents: spec.baseAmountCents,
            paidCents: spec.paidCents,
          });
          explicitCharges.push(charge);
          if (charge.paidCents > 0) {
            state.payments.push(
              paymentFor(charge, family.autopayEnabled, charge.paidCents, charge.paidAt ?? paidTimestamp(charge.dueDate)),
            );
          }
        }
        continue;
      }
      const plan = planFor(state, summary.ratePlanId);
      const paymentPlan = paymentPlanFor(plan, assignment.paymentPlanId);
      monthlyCharges.push(
        ...dueDates(plan, paymentPlan, assignment.billingStart).map((due, index) =>
          makeCharge(assignment, due, index, family.hasOverdueTuition),
        ),
      );
    }
    monthlyCharges.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
    let budget =
      family.paidYtdCents - explicitCharges.reduce((sum, charge) => sum + charge.paidCents, 0);
    for (const charge of monthlyCharges) {
      if (budget < charge.amountCents) break;
      budget -= charge.amountCents;
      const paidAt = paidTimestamp(charge.dueDate);
      charge.paidCents = charge.amountCents;
      charge.status = "paid";
      charge.paidAt = paidAt;
      state.payments.push(paymentFor(charge, family.autopayEnabled, charge.amountCents, paidAt));
    }
    state.charges.push(...explicitCharges, ...monthlyCharges);
  });

  return state;
}

/* ------------------------------------------------------------------ */
/* Summaries                                                           */
/* ------------------------------------------------------------------ */

function rateLabels(state: DemoTuitionState, assignment: DemoTuitionAssignment): Partial<FamilyAssignmentSummary> {
  const plan = planFor(state, assignment.summary.ratePlanId);
  const tier = tierFor(plan, assignment.rateTierId);
  const paymentPlan = paymentPlanFor(plan, assignment.paymentPlanId);
  const semesterDates = assignment.semesterSchedule?.map((row) => row.dueDate) ?? [];
  const semester = semesterDates.length > 0;
  const dates = semester ? semesterDates : dueDates(plan, paymentPlan, assignment.billingStart);
  const many = dates.length > 1;
  const periodLabel = !dates.length
    ? assignment.summary.rateCatalogPeriodLabel
    : many
      ? `${shortDate(dates[0])} – ${shortDate(dates[dates.length - 1])}`
      : `Due ${shortDate(dates[0])}`;
  return {
    ratePlanName: plan.name,
    tierLabel: tier?.label ?? null,
    paymentPlanLabel: paymentPlan?.name ?? "",
    pendingPaymentPlanSelection: false,
    rateCatalogDetailLabel: !semester && many ? `${dollars(assignment.installmentCents)}/mo` : dollars(assignment.installmentCents),
    rateCatalogPeriodLabel: periodLabel,
  };
}

/** Re-derive a family's card numbers from its demo charges (only for families an action touched). */
function summarizeFamily(state: DemoTuitionState, family: FamilyBillingSummary): FamilyBillingSummary {
  const today = todayIso();
  const own = Object.values(state.assignments).filter((a) => a.familyId === family.familyId);
  const active = own.filter((a) => a.active);
  const charges = state.charges.filter((c) => c.familyId === family.familyId && c.chargeType === "tuition");
  const live = charges.filter((c) => c.status !== "waived" && c.status !== "void");
  const owed = (c: TuitionCharge) => Math.max(0, c.amountCents - c.paidCents);
  const balance = live.filter((c) => c.status === "overdue").reduce((sum, c) => sum + owed(c), 0);
  const upcoming = live.filter((c) => c.status !== "paid" && c.dueDate >= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const nextDate = upcoming[0]?.dueDate;
  const unassigned: UnassignedEnrollmentSummary[] = own
    .filter((a) => !a.active)
    .map((a) => ({
      enrollmentId: a.summary.enrollmentId,
      studentName: a.summary.studentName ?? "Student",
      programId: a.programId,
      programName: a.summary.programName ?? "",
      status: "enrolled",
    }));
  const splits = state.splits[family.familyId] ?? [];
  const tierCents = (a: DemoTuitionAssignment) => tierFor(planFor(state, a.summary.ratePlanId), a.rateTierId)?.amountCents ?? 0;

  return {
    ...family,
    balanceDueCents: balance,
    paidYtdCents: live.reduce((sum, c) => sum + c.paidCents, 0),
    nextDue: nextDate
      ? {
          date: nextDate,
          amountCents: upcoming.filter((c) => c.dueDate === nextDate).reduce((sum, c) => sum + owed(c), 0),
          label: `${monthName(nextDate)} tuition`,
        }
      : null,
    status: balance > 0 ? "overdue" : "current",
    hasOverdueTuition: balance > 0,
    assignmentIds: active.map((a) => a.summary.assignmentId),
    assignments: active.map((a) => a.summary),
    unassignedEnrollments: unassigned,
    readiness: unassigned.length > 0 ? "needs_assignment" : active.length > 0 ? "ready" : family.readiness,
    billingSplits: splits,
    hasBillingSplit: splits.length > 0,
    billingSplitSummary:
      splits.length > 0
        ? formatBillingSplitSummary(
            splits.map((row, index) => ({
              id: `${family.familyId}-split-${index}`,
              organizationId: DEMO_PORTAL_ORG_ID,
              familyId: family.familyId,
              guardianId: row.guardianId,
              shareBps: row.shareBps,
              createdAt: STAMP,
              updatedAt: STAMP,
              guardianName: row.guardianName,
            })),
          )
        : null,
    catalogTuition:
      active.length > 0
        ? {
            baseCents: active.reduce((sum, a) => sum + tierCents(a), 0),
            adjustedCents: live.filter((c) => active.some((a) => a.summary.assignmentId === c.assignmentId)).reduce((sum, c) => sum + c.amountCents, 0),
          }
        : null,
  };
}

function touch(state: DemoTuitionState, familyId: string, next: Partial<DemoTuitionState>): DemoTuitionState {
  const merged = { ...state, ...next };
  return {
    ...merged,
    families: merged.families.map((family) => (family.familyId === familyId ? summarizeFamily(merged, family) : family)),
  };
}

function withAssignment(state: DemoTuitionState, assignmentId: string, patch: Partial<DemoTuitionAssignment>): DemoTuitionState {
  const current = state.assignments[assignmentId];
  return { ...state, assignments: { ...state.assignments, [assignmentId]: { ...current, ...patch } } };
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function adjustmentWording(input: Pick<TuitionPreviewAdjustmentInput, "adjustmentType" | "valuePercent" | "valueCents">): string {
  switch (input.adjustmentType) {
    case "percent_discount":
      return `${input.valuePercent ?? 0}% off`;
    case "fixed_discount":
      return `${dollars(input.valueCents ?? 0)} off`;
    case "custom_amount":
      return `${dollars(input.valueCents ?? 0)} a payment`;
    default:
      return "Waived";
  }
}

export function saveAssignment(state: DemoTuitionState, input: TuitionPreviewAssignmentInput): DemoTuitionState {
  const current = state.assignments[input.assignmentId];
  if (!current) return state;
  const plan = planFor(state, input.ratePlanId);
  const tier = tierFor(plan, input.rateTierId);
  const paymentPlan = paymentPlanFor(plan, input.paymentPlanId);
  const base = baseInstallment(plan, tier, paymentPlan);
  const installment = current.adjustments.length > 0 ? computeAdjustedAmountCents(base, current.adjustments) : base;
  let next = withAssignment(state, input.assignmentId, {
    summary: { ...current.summary, ratePlanId: plan.id },
    programId: plan.programId ?? "",
    rateTierId: tier?.id ?? "",
    paymentPlanId: paymentPlan?.id ?? "",
    billingStart: input.billingStart || current.billingStart,
    baseInstallmentCents: base,
    installmentCents: installment,
  });
  const updated = next.assignments[input.assignmentId];
  next = withAssignment(next, input.assignmentId, { summary: { ...updated.summary, ...rateLabels(next, updated) } });
  // A changed amount or schedule regenerates future unpaid charges.
  return touch(next, current.familyId, { charges: rescheduleCharges(next, input.assignmentId) });
}

export function saveAdjustment(state: DemoTuitionState, input: TuitionPreviewAdjustmentInput): DemoTuitionState {
  const current = state.assignments[input.assignmentId];
  if (!current) return state;
  const adjustment: TuitionAdjustment = {
    id: `${input.assignmentId}-adjustment-${current.adjustments.length + 1}`,
    organizationId: DEMO_PORTAL_ORG_ID,
    assignmentId: input.assignmentId,
    scope: "installment",
    adjustmentType: input.adjustmentType,
    valuePercent: input.valuePercent,
    valueCents: input.valueCents,
    reason: input.reason,
    source: "manual",
    ruleId: null,
    priority: current.adjustments.length,
    createdByUserId: null,
    effectiveStart: null,
    effectiveEnd: null,
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const adjustments = [...current.adjustments, adjustment];
  const count = Math.max(current.summary.activeAdjustmentCount, current.adjustments.length) + 1;
  let next = withAssignment(state, input.assignmentId, {
    adjustments,
    installmentCents: input.adjustedInstallmentCents,
  });
  const updated = next.assignments[input.assignmentId];
  next = withAssignment(next, input.assignmentId, {
    summary: {
      ...updated.summary,
      ...rateLabels(next, updated),
      activeAdjustmentCount: count,
      adjustmentSummaryLabel: count > 1 ? `${count} adjustments` : input.reason,
      adjustmentSummaryFull: `${input.reason}: ${adjustmentWording(input)}, ${dollars(input.adjustedInstallmentCents)} a payment`,
    },
  });
  return touch(next, current.familyId, { charges: rescheduleCharges(next, input.assignmentId) });
}

export function unassign(state: DemoTuitionState, assignmentId: string): DemoTuitionState {
  const current = state.assignments[assignmentId];
  if (!current) return state;
  const next = withAssignment(state, assignmentId, { active: false });
  return touch(next, current.familyId, { charges: rescheduleCharges(next, assignmentId) });
}

export function assign(state: DemoTuitionState, enrollment: UnassignedEnrollmentSummary, ratePlanId: string): DemoTuitionState {
  const current = Object.values(state.assignments).find((a) => a.summary.enrollmentId === enrollment.enrollmentId);
  if (!current) return state;
  const plan = planFor(state, ratePlanId);
  const tier = tierFor(plan);
  const paymentPlan = paymentPlanFor(plan);
  const base = baseInstallment(plan, tier, paymentPlan);
  const start = [plan.effectiveStart ?? todayIso(), todayIso()].sort().at(-1) ?? todayIso();
  let next = withAssignment(state, current.summary.assignmentId, {
    active: true,
    summary: {
      ...current.summary,
      ratePlanId: plan.id,
      activeAdjustmentCount: 0,
      adjustmentSummaryLabel: null,
      adjustmentSummaryFull: null,
    },
    programId: plan.programId ?? "",
    rateTierId: tier?.id ?? "",
    paymentPlanId: paymentPlan?.id ?? "",
    billingStart: start,
    baseInstallmentCents: base,
    installmentCents: base,
    adjustments: [],
  });
  const updated = next.assignments[current.summary.assignmentId];
  next = withAssignment(next, current.summary.assignmentId, { summary: { ...updated.summary, ...rateLabels(next, updated) } });
  return touch(next, current.familyId, { charges: rescheduleCharges(next, current.summary.assignmentId) });
}

export function saveBillingSplit(
  state: DemoTuitionState,
  familyId: string,
  splits: FamilyBillingSplitSummary[] | null,
): DemoTuitionState {
  return touch(state, familyId, { splits: { ...state.splits, [familyId]: splits ?? [] } });
}

function updateCharge(state: DemoTuitionState, id: string, patch: (charge: TuitionCharge) => Partial<TuitionCharge>) {
  const charge = state.charges.find((c) => c.id === id);
  if (!charge) return state;
  return touch(state, charge.familyId, {
    charges: state.charges.map((c) => (c.id === id ? { ...c, ...patch(c), updatedAt: new Date().toISOString() } : c)),
  });
}

export function waiveCharge(state: DemoTuitionState, id: string): DemoTuitionState {
  return updateCharge(state, id, () => ({ status: "waived" }));
}

export function markChargeSent(state: DemoTuitionState, id: string): DemoTuitionState {
  return updateCharge(state, id, (charge) => ({
    sentAt: new Date().toISOString(),
    status: charge.status === "scheduled" ? "sent" : charge.status,
  }));
}

export function recordPayment(state: DemoTuitionState, id: string, amountCents: number): DemoTuitionState {
  const charge = state.charges.find((c) => c.id === id);
  if (!charge) return state;
  const paidAt = new Date().toISOString();
  const paidCents = Math.min(charge.amountCents, charge.paidCents + amountCents);
  const payment = { ...paymentFor(charge, false, amountCents, paidAt), paymentMethodType: null, stripePaymentIntentId: null };
  const next = { ...state, payments: [...state.payments, payment] };
  return updateCharge(next, id, () => ({
    paidCents,
    status: paidCents >= charge.amountCents ? "paid" : charge.status,
    paidAt: paidCents >= charge.amountCents ? paidAt : charge.paidAt,
  }));
}

export function refundPayment(state: DemoTuitionState, paymentId: string): DemoTuitionState {
  const payment = state.payments.find((p) => p.id === paymentId);
  if (!payment || payment.status === "refunded") return state;
  const payments = state.payments.map((p) => (p.id === paymentId ? { ...p, status: "refunded" as const } : p));
  const family = state.families.find((row) => row.familyId === payment.familyId);
  const next = { ...state, payments };
  if (!payment.tuitionChargeId) return next;
  return updateCharge(next, payment.tuitionChargeId, (charge) => {
    const paidCents = Math.max(0, charge.paidCents - payment.amountCents);
    return {
      paidCents,
      paidAt: paidCents > 0 ? charge.paidAt : null,
      status: paidCents >= charge.amountCents ? "paid" : unpaidStatus(charge.dueDate, Boolean(family?.hasOverdueTuition) || charge.dueDate < todayIso()),
    };
  });
}

export function setReasonOptions(state: DemoTuitionState, reasons: string[]): DemoTuitionState {
  return { ...state, reasonOptions: reasons };
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function getAssignment(
  state: DemoTuitionState,
  assignmentId: string,
): { assignment: TuitionEnrollmentAssignment; programId: string } | null {
  const current = state.assignments[assignmentId];
  if (!current) return null;
  const plan = planFor(state, current.summary.ratePlanId);
  return {
    programId: current.programId,
    assignment: {
      id: assignmentId,
      organizationId: DEMO_PORTAL_ORG_ID,
      enrollmentId: current.summary.enrollmentId,
      familyId: current.familyId,
      ratePlanId: plan.id,
      rateTierId: current.rateTierId || null,
      paymentPlanId: current.paymentPlanId,
      assignmentSource: "default",
      assignedByUserId: null,
      effectiveStart: current.billingStart,
      effectiveEnd: plan.effectiveEnd,
      status: current.active ? "active" : "ended",
      metadata: { pendingPaymentPlanSelection: current.summary.pendingPaymentPlanSelection },
      createdAt: STAMP,
      updatedAt: STAMP,
    },
  };
}

export function adjustSnapshot(state: DemoTuitionState, assignmentId: string): TuitionAdjustPreviewSnapshot {
  const current = state.assignments[assignmentId];
  return {
    baseAmountCents: current?.baseInstallmentCents ?? 0,
    pendingSchedule: current?.summary.pendingPaymentPlanSelection ?? false,
    reasonOptions: state.reasonOptions,
    existing: current?.adjustments ?? [],
    charges: state.charges.filter((c) => c.assignmentId === assignmentId),
  };
}

export function billingSplit(state: DemoTuitionState, familyId: string) {
  return { guardians: state.guardians[familyId] ?? [], splits: state.splits[familyId] ?? [] };
}

export function chargesForFamily(state: DemoTuitionState, familyId: string): TuitionCharge[] {
  return state.charges.filter((c) => c.familyId === familyId).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function paymentsForFamily(state: DemoTuitionState, familyId: string): PaymentRecord[] {
  return state.payments
    .filter((p) => p.familyId === familyId)
    .sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""));
}

export function adminPayments(state: DemoTuitionState): AdminTuitionPaymentRecord[] {
  return state.payments
    .filter((payment) => payment.status === "succeeded")
    .map((payment) => {
      const charge = state.charges.find((c) => c.id === payment.tuitionChargeId);
      const assignment = charge ? state.assignments[charge.assignmentId] : undefined;
      const family = state.families.find((row) => row.familyId === payment.familyId);
      return {
        ...payment,
        studentFirstName: assignment?.summary.studentName?.split(" ")[0] ?? null,
        enrollmentId: assignment?.summary.enrollmentId ?? null,
        familyName: family?.familyName ?? "Family",
      };
    })
    .sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""));
}

export function kpiBreakdown(
  state: DemoTuitionState,
  kind: TuitionKpiBreakdownKind,
  options: { outstandingPeriod?: OutstandingPeriod; schoolYearBounds?: SchoolYearBounds },
): TuitionKpiBreakdown {
  const studentNameByAssignmentId = new Map(
    Object.values(state.assignments).map((a) => [a.summary.assignmentId, a.summary.studentName] as const),
  );
  return buildTuitionKpiBreakdown({
    kind,
    charges: state.charges
      .filter((c) => c.status !== "void")
      .map((c) => ({
        id: c.id,
        family_id: c.familyId,
        assignment_id: c.assignmentId,
        label: c.label,
        amount_cents: c.amountCents,
        paid_cents: c.paidCents,
        status: c.status,
        due_date: c.dueDate,
        paid_at: c.paidAt,
      })),
    familyNamesById: new Map(state.families.map((f) => [f.familyId, f.familyName])),
    studentNameByAssignmentId,
    childrenByFamilyId: new Map(state.families.map((f) => [f.familyId, f.children])),
    outstandingPeriod: kind === "outstanding" ? options.outstandingPeriod : undefined,
    schoolYearBounds: kind === "outstanding" ? options.schoolYearBounds : undefined,
  });
}

export function kpisFor(state: DemoTuitionState) {
  const families = state.families;
  return {
    collectedYtdCents: families.reduce((sum, f) => sum + f.paidYtdCents, 0),
    outstandingCents: families.reduce((sum, f) => sum + f.balanceDueCents, 0),
    familiesAtRisk: families.filter((f) => f.status === "overdue").length,
    activeAssignments: families.reduce((sum, f) => sum + f.assignments.length, 0),
    unassignedEnrollmentCount: families.reduce((sum, f) => sum + f.unassignedEnrollments.length, 0),
  };
}

/* ------------------------------------------------------------------ */
/* Static extras: programs + the tuition agreement                     */
/* ------------------------------------------------------------------ */

export function demoPrograms(ratePlans: RatePlanWithDetails[]): Program[] {
  const seen = new Map<string, Program>();
  for (const plan of ratePlans) {
    if (!plan.programId || seen.has(plan.programId)) continue;
    seen.set(plan.programId, {
      id: plan.programId,
      organization_id: DEMO_PORTAL_ORG_ID,
      name: plan.programName ?? plan.name,
      description: null,
      portal_slug: plan.programId,
      parent_portal_settings: {} as Program["parent_portal_settings"],
      type: "school_year",
      status: "open",
      start_date: plan.effectiveStart,
      end_date: plan.effectiveEnd,
      capacity: null,
      created_at: STAMP,
      updated_at: STAMP,
    });
  }
  return [...seen.values()];
}

export function demoTuitionForms(
  families: FamilyBillingSummary[],
  ratePlans: RatePlanWithDetails[],
): { forms: AdminParentForm[]; responsesByFormId: Record<string, TeacherFormSignatureRow[]> } {
  const enrolled = families.filter((f) => f.assignments.length > 0);
  if (enrolled.length === 0) return { forms: [], responsesByFormId: {} };
  const formId = "demo-tuition-agreement";
  const pendingId = enrolled[enrolled.length - 1].familyId;
  const rows: TeacherFormSignatureRow[] = enrolled.map((family) => {
    const signedAt = family.assignments[0]?.enrolledAt ?? STAMP;
    const pending = family.familyId === pendingId;
    return {
      id: `${formId}-${family.familyId}`,
      formId,
      familyName: family.familyName,
      studentNames: family.children,
      status: pending ? "pending" : "signed",
      signedAt: pending ? null : signedAt,
    };
  });
  const form: AdminParentForm = {
    id: formId,
    title: `${ratePlans[0]?.name ?? "Tuition"} agreement`,
    description: "Tuition, the payment schedule and the fees, signed during enrollment.",
    formType: "builder",
    formCategory: "tuition",
    status: "active",
    audienceType: "families",
    classroomIds: [],
    classroomNames: [],
    familyIds: enrolled.map((f) => f.familyId),
    familyNames: enrolled.map((f) => f.familyName),
    dueDate: null,
    requireSignature: true,
    fields: [
      { id: "agree-schedule", type: "checkbox", label: "I understand the tuition and payment schedule.", required: true },
      { id: "agree-fees", type: "checkbox", label: "I understand the registration and materials fees.", required: true },
      { id: "signature", type: "signature", label: "Parent signature", required: true },
    ],
    totalFamilies: enrolled.length,
    signedFamilies: rows.filter((row) => row.status === "signed").length,
    createdAt: STAMP,
    updatedAt: STAMP,
    createdByName: "School office",
    createdByStaffMemberId: "demo-staff-office",
  };
  return { forms: [form], responsesByFormId: { [formId]: rows } };
}
