import type { SupabaseClient } from "@supabase/supabase-js";
import {
  listBillingSplits,
  payerLabelSuffix,
  splitAmountCents,
} from "./billing-splits";
import { computeAdjustedAmountCents } from "./pricing";
import {
  assignmentNeedsPaymentPlanSelection,
  computeInstallmentAmountCents,
  ensureAssignmentBillingStart,
  isEnrollmentEnrolled,
  resolveAssignmentTier,
} from "./assignments";
import {
  redistributeOpenInstallments,
  redistributedCreditCents,
} from "./payment-settlement";
import { rowToAdjustment, rowToAssignment, rowToCharge } from "./row-mappers";
import {
  buildInstallmentSchedule,
  formatBillingStartDate,
  isDueDateBeforeBillingStart,
  normalizeBillingStartForSchedule,
  tuitionLabelForDueDate,
} from "./billing-start";
import type {
  TuitionAdjustment,
  TuitionBillingSplit,
  TuitionCharge,
  TuitionFeeComponent,
  TuitionPaymentPlan,
} from "./types";

/**
 * Open charges that regeneration leaves alone: late fees (cleaned up through their
 * source charge) and custom invoices (written by hand, never part of a schedule).
 */
const PRESERVED_ON_REGENERATE_FILTER = "(late_fee,invoice)";

const FAMILY_GUARDIAN_KEY = "family";

/**
 * What the family already covered on the open rows a regeneration voids, per payer:
 * prepayment and overpayment credit taken off them, plus partial payments made on
 * them. Paid and waived rows keep their amounts, so what they used is not counted.
 */
async function loadCarriedCreditByGuardian(
  supabase: SupabaseClient,
  assignmentId: string,
): Promise<Map<string, number>> {
  const { data, error } = await supabase
    .from("tuition_charges")
    .select("guardian_id, metadata, paid_cents")
    .eq("assignment_id", assignmentId)
    .in("status", ["scheduled", "sent", "overdue"])
    .not("charge_type", "in", PRESERVED_ON_REGENERATE_FILTER);

  if (error) throw error;

  const totals = new Map<string, number>();
  for (const row of data ?? []) {
    const key =
      typeof row.guardian_id === "string" ? row.guardian_id : FAMILY_GUARDIAN_KEY;
    const paidCents = Math.max(0, Number(row.paid_cents ?? 0) || 0);
    totals.set(
      key,
      (totals.get(key) ?? 0) + redistributedCreditCents(row.metadata) + paidCents,
    );
  }
  for (const [key, cents] of totals) {
    if (cents <= 0) totals.delete(key);
  }
  return totals;
}

export type ChargeDraft = {
  label: string;
  baseAmountCents: number;
  amountCents: number;
  dueDate: string;
  chargeType: TuitionCharge["chargeType"];
  installmentNumber: number | null;
  guardianId?: string | null;
};

export type GuardianNameMap = Map<string, string>;

export function chargeDraftLockKey(draft: {
  chargeType: TuitionCharge["chargeType"];
  installmentNumber: number | null;
  label: string;
  guardianId?: string | null;
  dueDate?: string | null;
}): string {
  const guardianKey = draft.guardianId ?? "family";
  if (draft.chargeType === "tuition" && draft.dueDate) {
    return `${draft.chargeType}:${draft.dueDate}:${guardianKey}`;
  }
  return `${draft.chargeType}:${draft.installmentNumber ?? draft.label}:${guardianKey}`;
}

export function expandDraftsForBillingSplits(
  drafts: ChargeDraft[],
  splits: TuitionBillingSplit[],
  guardianNames: GuardianNameMap,
): ChargeDraft[] {
  if (splits.length === 0) return drafts;

  const splitInputs = splits.map((split) => ({
    guardianId: split.guardianId,
    shareBps: split.shareBps,
  }));

  return drafts.flatMap((draft) => {
    const allocations = splitAmountCents(draft.amountCents, splitInputs);
    const baseAllocations = splitAmountCents(draft.baseAmountCents, splitInputs);

    return allocations.map((allocation, index) => {
      const firstName =
        guardianNames.get(allocation.guardianId)?.split(/\s+/)[0] ?? "";
      return {
        ...draft,
        label: `${draft.label}${payerLabelSuffix(firstName)}`,
        amountCents: allocation.amountCents,
        baseAmountCents: baseAllocations[index]?.amountCents ?? allocation.amountCents,
        guardianId: allocation.guardianId,
      };
    });
  });
}

export function buildInstallmentDueDates(
  paymentPlan: TuitionPaymentPlan,
  startDate: Date,
): string[] {
  const billingStart = formatBillingStartDate(startDate);
  return buildInstallmentSchedule(paymentPlan, billingStart).map(
    (installment) => installment.dueDate,
  );
}

export function buildChargeDrafts(input: {
  paymentPlan: TuitionPaymentPlan;
  feeComponents: TuitionFeeComponent[];
  adjustments: TuitionAdjustment[];
  startDate?: Date;
  installmentAmountCents?: number;
}): ChargeDraft[] {
  const { paymentPlan, feeComponents, adjustments } = input;
  const startDate = input.startDate ?? new Date();
  const dueDates = buildInstallmentDueDates(paymentPlan, startDate);
  const drafts: ChargeDraft[] = [];
  const perInstallmentCents =
    input.installmentAmountCents ?? paymentPlan.installmentAmountCents;

  const activeAdjustments = adjustments.filter((a) => a.status === "active");

  for (const fee of feeComponents) {
    if (fee.timing !== "enrollment") continue;
    const baseAmountCents = fee.amountCents;
    const amountCents = computeAdjustedAmountCents(
      baseAmountCents,
      activeAdjustments.filter((a) => a.scope === "fee_component"),
    );
    drafts.push({
      label: fee.label,
      baseAmountCents,
      amountCents,
      dueDate: dueDates[0] ?? startDate.toISOString().slice(0, 10),
      chargeType: "fee",
      installmentNumber: null,
    });
  }

  dueDates.forEach((dueDate, index) => {
    const baseAmountCents = perInstallmentCents;
    const amountCents = computeAdjustedAmountCents(
      baseAmountCents,
      activeAdjustments,
    );
    drafts.push({
      label: tuitionLabelForDueDate(dueDate),
      baseAmountCents,
      amountCents,
      dueDate,
      chargeType: "tuition",
      installmentNumber: index + 1,
    });
  });

  return drafts;
}

export type PaidChargeRemapRow = {
  id: string;
  dueDate: string;
  installmentNumber: number | null;
  guardianId: string | null;
  status: string;
};

export type PaidChargeRemapUpdate = {
  id: string;
  dueDate: string;
  installmentNumber: number;
  label: string;
};

function paidChargeGuardianKey(guardianId: string | null): string {
  return guardianId ?? "family";
}

function paidChargeSlotKey(guardianKey: string, dueDate: string): string {
  return `${guardianKey}:${dueDate}`;
}

export function remapPaidChargesForBillingStart(input: {
  billingStart: string;
  schedule: Array<{ dueDate: string; installmentNumber: number; label: string }>;
  charges: PaidChargeRemapRow[];
  guardianNames: GuardianNameMap;
}): PaidChargeRemapUpdate[] {
  const scheduleByDueDate = new Map(
    input.schedule.map((installment) => [installment.dueDate, installment]),
  );

  const paidTuition = input.charges
    .filter(
      (charge) =>
        charge.status === "paid" || charge.status === "waived",
    )
    .sort((left, right) => {
      const dueCompare = left.dueDate.localeCompare(right.dueDate);
      if (dueCompare !== 0) return dueCompare;
      return (left.installmentNumber ?? 0) - (right.installmentNumber ?? 0);
    });

  const usedSlots = new Set<string>();
  const updates: PaidChargeRemapUpdate[] = [];

  for (const charge of paidTuition) {
    const guardianKey = paidChargeGuardianKey(charge.guardianId);
    const firstName = charge.guardianId
      ? input.guardianNames.get(charge.guardianId)?.split(/\s+/)[0] ?? ""
      : "";
    const suffix = payerLabelSuffix(firstName);

    const matching = scheduleByDueDate.get(charge.dueDate);
    let target: { dueDate: string; installmentNumber: number; label: string } | null =
      null;

    if (
      matching &&
      !isDueDateBeforeBillingStart(charge.dueDate, input.billingStart) &&
      !usedSlots.has(paidChargeSlotKey(guardianKey, matching.dueDate))
    ) {
      target = matching;
    } else {
      for (const installment of input.schedule) {
        const slotKey = paidChargeSlotKey(guardianKey, installment.dueDate);
        if (!usedSlots.has(slotKey)) {
          target = installment;
          break;
        }
      }
    }

    if (!target) continue;

    usedSlots.add(paidChargeSlotKey(guardianKey, target.dueDate));
    updates.push({
      id: charge.id,
      dueDate: target.dueDate,
      installmentNumber: target.installmentNumber,
      label: `${target.label}${suffix}`,
    });
  }

  return updates;
}

export async function reconcileChargesForBillingStart(
  supabase: SupabaseClient,
  input: {
    assignmentId: string;
    billingStart: string;
    paymentPlan: TuitionPaymentPlan;
    billingSplits: TuitionBillingSplit[];
    guardianNames: GuardianNameMap;
  },
): Promise<void> {
  const billingDay = input.paymentPlan.billingDayOfMonth ?? 1;
  const billingStart = normalizeBillingStartForSchedule(
    input.billingStart,
    billingDay,
  );
  const schedule = buildInstallmentSchedule(input.paymentPlan, billingStart);
  if (schedule.length === 0) return;

  const { data: charges, error } = await supabase
    .from("tuition_charges")
    .select(
      "id, status, due_date, charge_type, installment_number, label, guardian_id, paid_cents",
    )
    .eq("assignment_id", input.assignmentId)
    .neq("status", "void");

  if (error) throw error;

  const openStatuses = new Set(["scheduled", "sent", "overdue"]);
  const beforeBillingStart = (charges ?? []).filter(
    (charge) =>
      isDueDateBeforeBillingStart(String(charge.due_date), billingStart),
  );

  const openBeforeStart = beforeBillingStart.filter(
    (charge) =>
      openStatuses.has(String(charge.status)) &&
      (String(charge.charge_type) === "tuition" ||
        String(charge.charge_type) === "fee"),
  );
  if (openBeforeStart.length > 0) {
    const { error: voidError } = await supabase
      .from("tuition_charges")
      .update({ status: "void" })
      .in(
        "id",
        openBeforeStart.map((charge) => String(charge.id)),
      );
    if (voidError) throw voidError;
  }

  const paidTuitionRows: PaidChargeRemapRow[] = (charges ?? [])
    .filter((charge) => String(charge.charge_type) === "tuition")
    .filter(
      (charge) =>
        String(charge.status) === "paid" || String(charge.status) === "waived",
    )
    .map((charge) => ({
      id: String(charge.id),
      dueDate: String(charge.due_date),
      installmentNumber:
        typeof charge.installment_number === "number"
          ? charge.installment_number
          : null,
      guardianId:
        typeof charge.guardian_id === "string" ? charge.guardian_id : null,
      status: String(charge.status),
    }));

  const remapUpdates = remapPaidChargesForBillingStart({
    billingStart,
    schedule,
    charges: paidTuitionRows,
    guardianNames: input.guardianNames,
  });

  for (const update of remapUpdates) {
    const existing = paidTuitionRows.find((row) => row.id === update.id);
    if (
      existing &&
      existing.dueDate === update.dueDate &&
      existing.installmentNumber === update.installmentNumber
    ) {
      continue;
    }

    const { error: updateError } = await supabase
      .from("tuition_charges")
      .update({
        due_date: update.dueDate,
        label: update.label,
        installment_number: update.installmentNumber,
      })
      .eq("id", update.id);

    if (updateError) throw updateError;
  }
}

export async function regenerateFutureCharges(
  supabase: SupabaseClient,
  assignmentId: string,
): Promise<TuitionCharge[]> {
  const { data: assignment, error: assignmentError } = await supabase
    .from("tuition_enrollment_assignments")
    .select(
      "id, organization_id, family_id, enrollment_id, payment_plan_id, rate_plan_id, rate_tier_id, effective_start, metadata",
    )
    .eq("id", assignmentId)
    .maybeSingle();

  if (assignmentError) throw assignmentError;
  if (!assignment) throw new Error("Assignment not found");

  let parsedAssignment = rowToAssignment(assignment);
  if (assignmentNeedsPaymentPlanSelection(parsedAssignment)) {
    return [];
  }

  const enrolled = await isEnrollmentEnrolled(
    supabase,
    String(assignment.enrollment_id),
  );
  if (!enrolled) {
    return [];
  }

  parsedAssignment = await ensureAssignmentBillingStart(supabase, parsedAssignment);

  const tier = await resolveAssignmentTier(supabase, parsedAssignment);

  const { data: paymentPlan, error: planError } = await supabase
    .from("tuition_payment_plans")
    .select("*")
    .eq("id", assignment.payment_plan_id)
    .maybeSingle();

  if (planError) throw planError;
  if (!paymentPlan) throw new Error("Payment plan not found");

  const { data: feeComponents, error: feeError } = await supabase
    .from("tuition_fee_components")
    .select("*")
    .eq("rate_plan_id", assignment.rate_plan_id);

  if (feeError) throw feeError;

  const { data: adjustments, error: adjError } = await supabase
    .from("tuition_adjustments")
    .select("*")
    .eq("assignment_id", assignmentId)
    .eq("status", "active");

  if (adjError) throw adjError;

  const paymentPlanRow = paymentPlan;
  const billingDay =
    typeof paymentPlanRow.billing_day_of_month === "number"
      ? paymentPlanRow.billing_day_of_month
      : 1;
  const rawBillingStart = parsedAssignment.effectiveStart
    ? parsedAssignment.effectiveStart
    : formatBillingStartDate(new Date());
  const billingStart = normalizeBillingStartForSchedule(rawBillingStart, billingDay);
  const startDate = new Date(`${billingStart}T00:00:00Z`);

  const installmentCount = Number(paymentPlanRow.installment_count);
  const installmentAmountCents = tier
    ? computeInstallmentAmountCents(tier.amountCents, installmentCount)
    : Number(paymentPlanRow.installment_amount_cents);

  const baseDrafts = buildChargeDrafts({
    paymentPlan: {
      id: String(paymentPlan.id),
      organizationId: String(paymentPlan.organization_id),
      ratePlanId: String(paymentPlan.rate_plan_id),
      name: String(paymentPlan.name),
      installmentCount,
      installmentAmountCents: Number(paymentPlan.installment_amount_cents),
      billingDayOfMonth:
        typeof paymentPlan.billing_day_of_month === "number"
          ? paymentPlan.billing_day_of_month
          : null,
      isDefault: Boolean(paymentPlan.is_default),
      createdAt: String(paymentPlan.created_at),
      updatedAt: String(paymentPlan.updated_at),
    },
    feeComponents: (feeComponents ?? []).map((row) => ({
      id: String(row.id),
      organizationId: String(row.organization_id),
      ratePlanId: String(row.rate_plan_id),
      code: String(row.code),
      label: String(row.label),
      amountCents: Number(row.amount_cents),
      currency: String(row.currency ?? "USD"),
      timing: row.timing as TuitionFeeComponent["timing"],
      required: Boolean(row.required),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    })),
    adjustments: (adjustments ?? []).map(rowToAdjustment),
    startDate,
    installmentAmountCents,
  });

  const billingSplits = await listBillingSplits(
    supabase,
    String(assignment.family_id),
  );

  const guardianNames: GuardianNameMap = new Map();
  if (billingSplits.length > 0) {
    const guardianIds = billingSplits.map((split) => split.guardianId);
    const { data: guardians, error: guardiansError } = await supabase
      .from("guardians")
      .select("id, first_name, last_name")
      .in("id", guardianIds);

    if (guardiansError) throw guardiansError;
    for (const guardian of guardians ?? []) {
      const name = [guardian.first_name, guardian.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
      guardianNames.set(String(guardian.id), name || "Guardian");
    }
  }

  const drafts = expandDraftsForBillingSplits(
    baseDrafts,
    billingSplits,
    guardianNames,
  );

  // Every open schedule row is about to be voided (here or in the billing-start
  // reconcile). Keep what prepayments, overpayments and partial payments covered
  // on them, so the new rows are lowered by the same amount instead of billing it again.
  const carriedCreditByGuardian = await loadCarriedCreditByGuardian(
    supabase,
    assignmentId,
  );

  await reconcileChargesForBillingStart(supabase, {
    assignmentId,
    billingStart,
    paymentPlan: {
      id: String(paymentPlan.id),
      organizationId: String(paymentPlan.organization_id),
      ratePlanId: String(paymentPlan.rate_plan_id),
      name: String(paymentPlan.name),
      installmentCount,
      installmentAmountCents: Number(paymentPlan.installment_amount_cents),
      billingDayOfMonth:
        typeof paymentPlan.billing_day_of_month === "number"
          ? paymentPlan.billing_day_of_month
          : null,
      isDefault: Boolean(paymentPlan.is_default),
      createdAt: String(paymentPlan.created_at),
      updatedAt: String(paymentPlan.updated_at),
    },
    billingSplits,
    guardianNames,
  });

  const { data: existingCharges, error: existingError } = await supabase
    .from("tuition_charges")
    .select(
      "id, status, installment_number, charge_type, label, guardian_id, due_date",
    )
    .eq("assignment_id", assignmentId);

  if (existingError) throw existingError;

  const lockedStatuses = new Set(["paid", "waived"]);
  const locked = (existingCharges ?? []).filter((c) =>
    lockedStatuses.has(String(c.status)),
  );
  const lockedKeys = new Set(
    locked.map((c) =>
      chargeDraftLockKey({
        chargeType: String(c.charge_type) as TuitionCharge["chargeType"],
        installmentNumber:
          typeof c.installment_number === "number" ? c.installment_number : null,
        label: String(c.label),
        guardianId:
          typeof c.guardian_id === "string" ? c.guardian_id : null,
        dueDate: String(c.due_date),
      }),
    ),
  );

  const { data: chargesToVoid, error: chargesToVoidError } = await supabase
    .from("tuition_charges")
    .select("id")
    .eq("assignment_id", assignmentId)
    .in("status", ["scheduled", "sent", "overdue"])
    .not("charge_type", "in", PRESERVED_ON_REGENERATE_FILTER);

  if (chargesToVoidError) throw chargesToVoidError;

  const voidedTuitionIds = (chargesToVoid ?? []).map((charge) => String(charge.id));

  const { error: voidError } = await supabase
    .from("tuition_charges")
    .update({ status: "void" })
    .eq("assignment_id", assignmentId)
    .in("status", ["scheduled", "sent", "overdue"])
    .not("charge_type", "in", PRESERVED_ON_REGENERATE_FILTER);

  if (voidError) throw voidError;

  if (voidedTuitionIds.length > 0) {
    const voidedTuitionIdSet = new Set(voidedTuitionIds);
    const { data: openLateFees, error: openLateFeesError } = await supabase
      .from("tuition_charges")
      .select("id, metadata")
      .eq("assignment_id", assignmentId)
      .eq("charge_type", "late_fee")
      .in("status", ["scheduled", "sent", "overdue"]);

    if (openLateFeesError) throw openLateFeesError;

    const orphanLateFeeIds = (openLateFees ?? [])
      .filter((charge) => {
        const metadata = charge.metadata;
        if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
          return false;
        }
        const sourceChargeId = (metadata as Record<string, unknown>).sourceChargeId;
        return (
          typeof sourceChargeId === "string" && voidedTuitionIdSet.has(sourceChargeId)
        );
      })
      .map((charge) => String(charge.id));

    if (orphanLateFeeIds.length > 0) {
      const { error: voidLateFeeError } = await supabase
        .from("tuition_charges")
        .update({ status: "void" })
        .in("id", orphanLateFeeIds);

      if (voidLateFeeError) throw voidLateFeeError;
    }
  }

  const toInsert = drafts.filter((draft) => !lockedKeys.has(chargeDraftLockKey(draft)));

  if (toInsert.length > 0) {
    const { error: insertError } = await supabase
      .from("tuition_charges")
      .insert(
        toInsert.map((draft) => ({
          organization_id: assignment.organization_id,
          assignment_id: assignmentId,
          family_id: assignment.family_id,
          guardian_id: draft.guardianId ?? null,
          label: draft.label,
          base_amount_cents: draft.baseAmountCents,
          amount_cents: draft.amountCents,
          paid_cents: 0,
          due_date: draft.dueDate,
          status: "scheduled",
          charge_type: draft.chargeType,
          installment_number: draft.installmentNumber,
        })),
      )
      .select("*");

    if (insertError) throw insertError;
  }

  for (const [guardianKey, carriedCents] of carriedCreditByGuardian) {
    const guardianId = guardianKey === FAMILY_GUARDIAN_KEY ? null : guardianKey;
    // Spreads it over the new open rows (recording it on them again), or stores
    // it as account credit when nothing is left open.
    await redistributeOpenInstallments(supabase, {
      assignmentId,
      guardianId,
      surplusCents: carriedCents,
      organizationId: String(assignment.organization_id),
      familyId: String(assignment.family_id),
      anyGuardianWhenNull: guardianId === null,
    });
  }

  const { data: allCharges, error: allError } = await supabase
    .from("tuition_charges")
    .select("*")
    .eq("assignment_id", assignmentId)
    .not("status", "eq", "void")
    .order("due_date", { ascending: true });

  if (allError) throw allError;
  return (allCharges ?? []).map(rowToCharge);
}

export type RatePlanChargeRegenerationResult = {
  processed: number;
  skipped: number;
};

export async function regenerateFutureChargesForRatePlan(
  supabase: SupabaseClient,
  ratePlanId: string,
): Promise<RatePlanChargeRegenerationResult> {
  const { data: assignments, error } = await supabase
    .from("tuition_enrollment_assignments")
    .select("id, metadata, status")
    .eq("rate_plan_id", ratePlanId)
    .eq("status", "active");

  if (error) throw error;

  let processed = 0;
  let skipped = 0;

  for (const row of assignments ?? []) {
    const assignment = rowToAssignment(row);
    if (assignmentNeedsPaymentPlanSelection(assignment)) {
      skipped += 1;
      continue;
    }

    await regenerateFutureCharges(supabase, String(row.id));
    processed += 1;
  }

  return { processed, skipped };
}

export async function markOverdueCharges(
  supabase: SupabaseClient,
  organizationId: string,
  graceDays = 5,
): Promise<number> {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - graceDays);
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("tuition_charges")
    .update({ status: "overdue" })
    .eq("organization_id", organizationId)
    .in("status", ["scheduled", "sent"])
    .lt("due_date", cutoffStr)
    .select("id");

  if (error) throw error;
  return data?.length ?? 0;
}
