"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FamilyGuardianRecord } from "@/lib/admissions/family-guardians";
import type { Program } from "@/lib/admissions/programs";
import type { AdminParentForm } from "@/lib/school-admin/forms-documents/types";
import type { TeacherFormSignatureRow } from "@/lib/school-teacher/forms-documents/types";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import type { TuitionKpiBreakdown, TuitionKpiBreakdownKind } from "@/lib/tuition/kpi-breakdown";
import type { OutstandingPeriod, SchoolYearBounds } from "@/lib/tuition/outstanding-period";
import type { AdminTuitionPaymentRecord } from "@/lib/tuition/payments";
import type { TuitionAdjustPreviewSnapshot } from "@/lib/tuition/tuition-adjust-preview";
import type {
  AdjustmentType,
  FamilyBillingSplitSummary,
  RatePlanWithDetails,
  TuitionCharge,
  TuitionEnrollmentAssignment,
  UnassignedEnrollmentSummary,
} from "@/lib/tuition/types";

/*
 * Demo data for the admin Tuition page in marketing walkthroughs
 * (DemoAdminGardenTuition). When provided, nothing touches the network:
 * - views that load their own data (assignment, adjustments, billing split,
 *   KPI breakdowns, payments, forms, late-fee settings, programs) read it here;
 * - family-card actions (edit, adjust, unassign, assign, split, waive, record
 *   payment, refund) change the demo's own state, so the page updates;
 * - deeper setup saves (rate plans, payment options, sync) show a toast that
 *   nothing was saved, through `demoOnlySave`.
 * Absent (every real admin page), the components take their normal paths.
 */
export type TuitionPreviewAdjustmentInput = {
  assignmentId: string;
  adjustmentType: AdjustmentType;
  valuePercent: number | null;
  valueCents: number | null;
  reason: string;
  /** Each future installment after the adjustment. */
  adjustedInstallmentCents: number;
};

export type TuitionPreviewAssignmentInput = {
  assignmentId: string;
  ratePlanId: string;
  rateTierId: string | null;
  paymentPlanId: string;
  billingStart: string | null;
};

export type TuitionPreviewData = {
  ratePlans: RatePlanWithDetails[];
  programs: Program[];
  /** Assignment row + the enrollment's program, for the Edit dialog. */
  getAssignment: (assignmentId: string) => { assignment: TuitionEnrollmentAssignment; programId: string } | null;
  adjustSnapshot: (assignmentId: string) => TuitionAdjustPreviewSnapshot;
  billingSplit: (familyId: string) => { guardians: FamilyGuardianRecord[]; splits: FamilyBillingSplitSummary[] };
  chargesForFamily: (familyId: string) => TuitionCharge[];
  paymentsForFamily: (familyId: string) => PaymentRecord[];
  payments: AdminTuitionPaymentRecord[];
  kpiBreakdown: (
    kind: TuitionKpiBreakdownKind,
    options: { outstandingPeriod?: OutstandingPeriod; schoolYearBounds?: SchoolYearBounds },
  ) => TuitionKpiBreakdown;
  forms: { forms: AdminParentForm[]; responsesByFormId: Record<string, TeacherFormSignatureRow[]> };

  saveAssignment: (input: TuitionPreviewAssignmentInput) => void;
  saveAdjustment: (input: TuitionPreviewAdjustmentInput) => void;
  unassign: (assignmentId: string) => void;
  assign: (enrollment: UnassignedEnrollmentSummary, ratePlanId: string) => void;
  saveBillingSplit: (familyId: string, splits: FamilyBillingSplitSummary[] | null) => void;
  waiveCharge: (chargeId: string) => void;
  markChargeSent: (chargeId: string) => void;
  recordPayment: (chargeId: string, amountCents: number) => void;
  refundPayment: (paymentId: string) => void;
  /** Adjustment reasons edited in "Manage reasons". */
  setReasonOptions: (reasons: string[]) => void;
  /** Toast for a save the demo doesn't keep (setup, catalog, sync). */
  demoOnlySave: (label: string) => void;
};

const TuitionPreviewDataContext = createContext<TuitionPreviewData | null>(null);

export function TuitionPreviewDataProvider({
  value,
  children,
}: {
  value: TuitionPreviewData;
  children: ReactNode;
}) {
  return <TuitionPreviewDataContext.Provider value={value}>{children}</TuitionPreviewDataContext.Provider>;
}

export function useTuitionPreviewData(): TuitionPreviewData | null {
  return useContext(TuitionPreviewDataContext);
}
