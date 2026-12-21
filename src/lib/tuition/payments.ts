import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import {
  settleTuitionPayment,
  type SettleTuitionPaymentResult,
} from "./payment-settlement";
import {
  ACTIVITY_ACTIONS,
  logTuitionActivity,
  summarizePaymentAction,
  type TuitionActivityOptions,
} from "./tuition-activity";
import { isInvoiceKind } from "./invoice-kind";
import type { InvoiceKind } from "./types";

export type ParentTuitionPaymentRecord = PaymentRecord & {
  studentFirstName: string | null;
  enrollmentId: string | null;
};

export type AdminTuitionPaymentRecord = ParentTuitionPaymentRecord & {
  familyName: string;
};

export type ParentLastPaymentDaySummary = {
  paidAt: string;
  amountCents: number;
  studentFirstNames: string[];
};

export type StudentPaymentContext = {
  firstName: string;
  enrollmentId: string;
};

export async function createTuitionPaymentRecord(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    familyId: string;
    tuitionChargeId: string;
    amountCents: number;
    label: string;
    payerUserId?: string;
    currency?: string;
    stripeCheckoutSessionId?: string;
    chargedAmountCents?: number;
    processingFeeCents?: number;
    paymentMethodType?: "card" | "us_bank_account";
  },
): Promise<PaymentRecord> {
  const { data, error } = await supabase
    .from("application_payments")
    .insert({
      organization_id: input.organizationId,
      application_id: null,
      family_id: input.familyId,
      tuition_charge_id: input.tuitionChargeId,
      payment_type: "tuition",
      label: input.label,
      amount_cents: input.amountCents,
      charged_amount_cents: input.chargedAmountCents ?? null,
      processing_fee_cents: input.processingFeeCents ?? null,
      payment_method_type: input.paymentMethodType ?? null,
      payer_user_id: input.payerUserId ?? null,
      currency: input.currency ?? "USD",
      status: "pending",
      stripe_checkout_session_id: input.stripeCheckoutSessionId ?? null,
    })
    .select("*")
    .single();

  if (error) throw error;

  return {
    id: String(data.id),
    organizationId: String(data.organization_id),
    applicationId: null,
    familyId: input.familyId,
    tuitionChargeId: input.tuitionChargeId,
    paymentType: "tuition",
    enrollmentChecklistItemId: null,
    label: typeof data.label === "string" ? data.label : null,
    payerUserId:
      typeof data.payer_user_id === "string" ? data.payer_user_id : null,
    stripeCheckoutSessionId:
      typeof data.stripe_checkout_session_id === "string"
        ? data.stripe_checkout_session_id
        : null,
    stripePaymentIntentId: null,
    amountCents: Number(data.amount_cents),
    amountAppliedCents:
      typeof data.amount_applied_cents === "number"
        ? data.amount_applied_cents
        : null,
    chargedAmountCents:
      typeof data.charged_amount_cents === "number"
        ? data.charged_amount_cents
        : null,
    processingFeeCents:
      typeof data.processing_fee_cents === "number"
        ? data.processing_fee_cents
        : null,
    paymentMethodType:
      data.payment_method_type === "card" ||
      data.payment_method_type === "us_bank_account"
        ? data.payment_method_type
        : null,
    currency: String(data.currency ?? "USD"),
    status: "pending",
    stripeProviderStatus: null,
    paidAt: null,
    createdAt: String(data.created_at),
  };
}

export async function listTuitionPaymentsForFamily(
  supabase: SupabaseClient,
  familyId: string,
): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const payments = mapTuitionPaymentRows(data ?? [], familyId);
  const chargeLabelById = await fetchChargeLabelsById(
    supabase,
    tuitionChargeIdsFromPayments(payments),
  );

  return applyChargeLabelsToTuitionPayments(payments, chargeLabelById);
}

/** Parent portal payment history — succeeded payments only. */
export async function listParentTuitionPaymentHistory(
  supabase: SupabaseClient,
  familyId: string,
): Promise<ParentTuitionPaymentRecord[]> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return enrichParentTuitionPayments(
    supabase,
    mapTuitionPaymentRows(data ?? [], familyId),
  );
}

/**
 * The succeeded tuition payments one receipt covers: the given ids plus every other payment from
 * the same combined Stripe checkout, all scoped to one family (another family's id is ignored).
 */
export async function listFamilyTuitionReceiptPayments(
  supabase: SupabaseClient,
  familyId: string,
  paymentIds: string[],
): Promise<ParentTuitionPaymentRecord[]> {
  const ids = [...new Set(paymentIds.filter(Boolean))];
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .in("id", ids);

  if (error) throw error;

  const rows = [...(data ?? [])];
  const sessionIds = [
    ...new Set(
      rows
        .map((row) => row.stripe_checkout_session_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];

  if (sessionIds.length > 0) {
    const { data: siblings, error: siblingsError } = await supabase
      .from("application_payments")
      .select("*")
      .eq("family_id", familyId)
      .eq("payment_type", "tuition")
      .eq("status", "succeeded")
      .in("stripe_checkout_session_id", sessionIds);

    if (siblingsError) throw siblingsError;

    const seen = new Set(rows.map((row) => String(row.id)));
    for (const row of siblings ?? []) {
      if (!seen.has(String(row.id))) {
        seen.add(String(row.id));
        rows.push(row);
      }
    }
  }

  rows.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));

  return enrichParentTuitionPayments(supabase, mapTuitionPaymentRows(rows, familyId));
}

const IN_FLIGHT_ACH_PROVIDER_STATUSES = ["requires_action", "processing"];

export async function listPendingTuitionPaymentsForFamily(
  supabase: SupabaseClient,
  familyId: string,
): Promise<PaymentRecord[]> {
  const { data: pendingRows, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "pending")
    .or(
      "stripe_checkout_session_id.not.is.null,stripe_payment_intent_id.not.is.null",
    )
    .order("created_at", { ascending: false });

  if (error) throw error;

  const { data: achInFlightRows, error: achError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .eq("payment_method_type", "us_bank_account")
    .in("stripe_provider_status", IN_FLIGHT_ACH_PROVIDER_STATUSES)
    .order("created_at", { ascending: false });

  if (achError) throw achError;

  const mergedRows = [...(pendingRows ?? []), ...(achInFlightRows ?? [])];
  const seenIds = new Set<string>();
  const uniqueRows = mergedRows.filter((row) => {
    const id = String(row.id);
    if (seenIds.has(id)) return false;
    seenIds.add(id);
    return true;
  });

  const payments = mapTuitionPaymentRows(uniqueRows, familyId);
  const chargeIds = [
    ...new Set(
      payments
        .map((payment) => payment.tuitionChargeId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (chargeIds.length === 0) {
    return payments;
  }

  const { data: charges, error: chargeError } = await supabase
    .from("tuition_charges")
    .select("id, status")
    .in("id", chargeIds);

  if (chargeError) throw chargeError;

  const paidChargeIds = new Set(
    (charges ?? [])
      .filter((row) => row.status === "paid")
      .map((row) => String(row.id)),
  );

  return payments.filter(
    (payment) =>
      !payment.tuitionChargeId || !paidChargeIds.has(payment.tuitionChargeId),
  );
}

export async function listParentTuitionPaymentHistoryPaginated(
  supabase: SupabaseClient,
  familyId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<{ payments: ParentTuitionPaymentRecord[]; totalCount: number }> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
  const offset = Math.max(options.offset ?? 0, 0);

  const { count, error: countError } = await supabase
    .from("application_payments")
    .select("*", { count: "exact", head: true })
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded");

  if (countError) throw countError;

  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("family_id", familyId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return {
    payments: await enrichParentTuitionPayments(
      supabase,
      mapTuitionPaymentRows(data ?? [], familyId),
    ),
    totalCount: count ?? 0,
  };
}

export async function listOrganizationTuitionPaymentsPaginated(
  supabase: SupabaseClient,
  organizationId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<{ payments: AdminTuitionPaymentRecord[]; totalCount: number }> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
  const offset = Math.max(options.offset ?? 0, 0);

  const { count, error: countError } = await supabase
    .from("application_payments")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded");

  if (countError) throw countError;

  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  const payments = mapTuitionPaymentRows(data ?? [], "");
  const chargeIds = tuitionChargeIdsFromPayments(payments);
  const [studentContextByChargeId, chargeLabelById, familyNameById] =
    await Promise.all([
      fetchStudentContextByChargeId(supabase, chargeIds),
      fetchChargeLabelsById(supabase, chargeIds),
      fetchFamilyNamesById(
        supabase,
        payments
          .map((payment) => payment.familyId)
          .filter((id): id is string => Boolean(id)),
      ),
    ]);

  return {
    payments: applyChargeLabelsToTuitionPayments(payments, chargeLabelById).map(
      (payment) => {
        const context = payment.tuitionChargeId
          ? studentContextByChargeId.get(payment.tuitionChargeId)
          : undefined;
        return {
          ...payment,
          studentFirstName: context?.firstName ?? null,
          enrollmentId: context?.enrollmentId ?? null,
          familyName: payment.familyId
            ? (familyNameById.get(payment.familyId) ?? "Family")
            : "Family",
        };
      },
    ),
    totalCount: count ?? 0,
  };
}

function tuitionChargeIdsFromPayments(payments: PaymentRecord[]): string[] {
  return payments
    .map((payment) => payment.tuitionChargeId)
    .filter((id): id is string => Boolean(id));
}

/** A charge's current label, its invoice kind when it's a custom invoice, and whether it's voided. */
export type ChargeLabelInfo = {
  label: string;
  invoiceKind: InvoiceKind | null;
  voided?: boolean;
};

export function applyChargeLabelsToTuitionPayments<T extends PaymentRecord>(
  payments: T[],
  chargeLabelById: Map<string, string | ChargeLabelInfo>,
): T[] {
  return payments.map((payment) => {
    if (!payment.tuitionChargeId) return payment;
    const entry = chargeLabelById.get(payment.tuitionChargeId);
    if (!entry) return payment;
    if (typeof entry === "string") return { ...payment, label: entry };
    return {
      ...payment,
      label: entry.label,
      invoiceKind: entry.invoiceKind,
      ...(entry.voided ? { chargeVoided: true } : {}),
    };
  });
}

/** Invoice kind of a charge row: null for tuition, late fees and the like. */
export function invoiceKindFromChargeRow(row: {
  charge_type?: unknown;
  metadata?: unknown;
}): InvoiceKind | null {
  if (row.charge_type !== "invoice") return null;
  const kind =
    row.metadata && typeof row.metadata === "object"
      ? (row.metadata as Record<string, unknown>).invoiceKind
      : null;
  return isInvoiceKind(kind) ? kind : "incidental";
}

async function fetchChargeLabelsById(
  supabase: SupabaseClient,
  chargeIds: string[],
): Promise<Map<string, ChargeLabelInfo>> {
  const uniqueChargeIds = [...new Set(chargeIds)];
  if (uniqueChargeIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("tuition_charges")
    .select("id, label, charge_type, metadata, status")
    .in("id", uniqueChargeIds);

  if (error) throw error;

  return new Map(
    (data ?? []).map((charge) => [
      String(charge.id),
      {
        label: String(charge.label),
        invoiceKind: invoiceKindFromChargeRow(charge),
        voided: charge.status === "void",
      },
    ]),
  );
}

async function enrichParentTuitionPayments(
  supabase: SupabaseClient,
  payments: PaymentRecord[],
): Promise<ParentTuitionPaymentRecord[]> {
  const chargeIds = tuitionChargeIdsFromPayments(payments);
  const [studentContextByChargeId, chargeLabelById] = await Promise.all([
    fetchStudentContextByChargeId(supabase, chargeIds),
    fetchChargeLabelsById(supabase, chargeIds),
  ]);

  return applyChargeLabelsToTuitionPayments(payments, chargeLabelById).map(
    (payment) => {
      const context = payment.tuitionChargeId
        ? studentContextByChargeId.get(payment.tuitionChargeId)
        : undefined;
      return {
        ...payment,
        studentFirstName: context?.firstName ?? null,
        enrollmentId: context?.enrollmentId ?? null,
      };
    },
  );
}

async function fetchFamilyNamesById(
  supabase: SupabaseClient,
  familyIds: string[],
): Promise<Map<string, string>> {
  const uniqueFamilyIds = [...new Set(familyIds)];
  if (uniqueFamilyIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("families")
    .select("id, name")
    .in("id", uniqueFamilyIds);

  if (error) throw error;

  return new Map(
    (data ?? []).map((family) => [
      String(family.id),
      typeof family.name === "string" ? family.name : "Family",
    ]),
  );
}

async function fetchStudentContextByChargeId(
  supabase: SupabaseClient,
  chargeIds: string[],
): Promise<Map<string, StudentPaymentContext>> {
  const uniqueChargeIds = [...new Set(chargeIds)];
  if (uniqueChargeIds.length === 0) return new Map();

  const { data: charges, error: chargesError } = await supabase
    .from("tuition_charges")
    .select("id, assignment_id")
    .in("id", uniqueChargeIds);

  if (chargesError) throw chargesError;

  const assignmentIds = [
    ...new Set(
      (charges ?? [])
        .map((charge) =>
          charge.assignment_id ? String(charge.assignment_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (assignmentIds.length === 0) return new Map();

  const { data: assignments, error: assignmentsError } = await supabase
    .from("tuition_enrollment_assignments")
    .select("id, enrollment_id")
    .in("id", assignmentIds);

  if (assignmentsError) throw assignmentsError;

  const enrollmentIds = [
    ...new Set(
      (assignments ?? [])
        .map((assignment) =>
          assignment.enrollment_id ? String(assignment.enrollment_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (enrollmentIds.length === 0) return new Map();

  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select("id, student_id")
    .in("id", enrollmentIds);

  if (enrollmentsError) throw enrollmentsError;

  const studentIds = [
    ...new Set(
      (enrollments ?? [])
        .map((enrollment) =>
          enrollment.student_id ? String(enrollment.student_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (studentIds.length === 0) return new Map();

  const { data: students, error: studentsError } = await supabase
    .from("students")
    .select("id, first_name")
    .in("id", studentIds);

  if (studentsError) throw studentsError;

  const studentFirstNameById = new Map(
    (students ?? []).map((student) => [
      String(student.id),
      typeof student.first_name === "string" ? student.first_name : "Student",
    ]),
  );
  const enrollmentStudentId = new Map(
    (enrollments ?? []).map((enrollment) => [
      String(enrollment.id),
      enrollment.student_id ? String(enrollment.student_id) : null,
    ]),
  );
  const assignmentEnrollmentId = new Map(
    (assignments ?? []).map((assignment) => [
      String(assignment.id),
      assignment.enrollment_id ? String(assignment.enrollment_id) : null,
    ]),
  );
  const chargeAssignmentId = new Map(
    (charges ?? []).map((charge) => [
      String(charge.id),
      charge.assignment_id ? String(charge.assignment_id) : null,
    ]),
  );

  const result = new Map<string, StudentPaymentContext>();
  for (const chargeId of uniqueChargeIds) {
    const assignmentId = chargeAssignmentId.get(chargeId);
    if (!assignmentId) continue;
    const enrollmentId = assignmentEnrollmentId.get(assignmentId);
    if (!enrollmentId) continue;
    const studentId = enrollmentStudentId.get(enrollmentId);
    if (!studentId) continue;
    const firstName = studentFirstNameById.get(studentId);
    if (firstName) {
      result.set(chargeId, { firstName, enrollmentId });
    }
  }

  return result;
}

export function mapParentTuitionPaymentRows(
  rows: Record<string, unknown>[],
  familyId: string,
  studentContextByChargeId: Map<string, StudentPaymentContext> = new Map(),
  chargeLabelById: Map<string, string | ChargeLabelInfo> = new Map(),
): ParentTuitionPaymentRecord[] {
  return applyChargeLabelsToTuitionPayments(
    mapTuitionPaymentRows(rows, familyId),
    chargeLabelById,
  ).map((payment) => {
    const context = payment.tuitionChargeId
      ? studentContextByChargeId.get(payment.tuitionChargeId)
      : undefined;
    return {
      ...payment,
      studentFirstName: context?.firstName ?? null,
      enrollmentId: context?.enrollmentId ?? null,
    };
  });
}

export function resolveMostRecentTuitionPayment(
  payments: ParentTuitionPaymentRecord[],
): ParentTuitionPaymentRecord | null {
  const succeeded = payments.filter(
    (payment) => payment.status === "succeeded" && payment.paidAt,
  );

  if (succeeded.length === 0) return null;

  return [...succeeded].sort((a, b) =>
    (b.paidAt ?? "").localeCompare(a.paidAt ?? ""),
  )[0]!;
}

export function resolveLastPaymentDaySummary(
  payments: ParentTuitionPaymentRecord[],
): ParentLastPaymentDaySummary | null {
  const mostRecentPayment = resolveMostRecentTuitionPayment(payments);
  if (!mostRecentPayment?.paidAt) return null;

  const lastPaymentDay = mostRecentPayment.paidAt.slice(0, 10);
  const sameDayPayments = payments.filter(
    (payment) =>
      payment.status === "succeeded" &&
      payment.paidAt?.slice(0, 10) === lastPaymentDay,
  );

  const amountCents = sameDayPayments.reduce(
    (sum, payment) => sum + payment.amountCents,
    0,
  );
  const studentFirstNames = [
    ...new Set(
      sameDayPayments
        .map((payment) => payment.studentFirstName)
        .filter((name): name is string => Boolean(name)),
    ),
  ];

  return {
    paidAt: mostRecentPayment.paidAt,
    amountCents,
    studentFirstNames,
  };
}

function mapTuitionPaymentRows(
  rows: Record<string, unknown>[],
  familyId: string,
): PaymentRecord[] {
  return rows.map((row) => ({
    id: String(row.id),
    organizationId: String(row.organization_id),
    applicationId: null,
    familyId:
      typeof row.family_id === "string" ? row.family_id : familyId,
    tuitionChargeId:
      typeof row.tuition_charge_id === "string" ? row.tuition_charge_id : null,
    paymentType: "tuition" as const,
    enrollmentChecklistItemId: null,
    label: typeof row.label === "string" ? row.label : null,
    payerUserId:
      typeof row.payer_user_id === "string" ? row.payer_user_id : null,
    stripeCheckoutSessionId:
      typeof row.stripe_checkout_session_id === "string"
        ? row.stripe_checkout_session_id
        : null,
    stripePaymentIntentId:
      typeof row.stripe_payment_intent_id === "string"
        ? row.stripe_payment_intent_id
        : null,
    amountCents: Number(row.amount_cents),
    amountAppliedCents:
      typeof row.amount_applied_cents === "number"
        ? row.amount_applied_cents
        : null,
    chargedAmountCents:
      typeof row.charged_amount_cents === "number"
        ? row.charged_amount_cents
        : null,
    processingFeeCents:
      typeof row.processing_fee_cents === "number"
        ? row.processing_fee_cents
        : null,
    paymentMethodType:
      row.payment_method_type === "card" ||
      row.payment_method_type === "us_bank_account"
        ? row.payment_method_type
        : null,
    currency: String(row.currency ?? "USD"),
    status: row.status as PaymentRecord["status"],
    stripeProviderStatus:
      typeof row.stripe_provider_status === "string"
        ? row.stripe_provider_status
        : null,
    paidAt: typeof row.paid_at === "string" ? row.paid_at : null,
    createdAt: String(row.created_at),
  }));
}

export async function recordManualTuitionPayment(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    familyId: string;
    tuitionChargeId: string;
    amountCents: number;
    label: string;
    payerUserId?: string;
    method?: string;
    familyName?: string;
  },
  options?: TuitionActivityOptions,
): Promise<{ paymentId: string; settleResult: SettleTuitionPaymentResult }> {
  const { data: payment, error: paymentError } = await supabase
    .from("application_payments")
    .insert({
      organization_id: input.organizationId,
      family_id: input.familyId,
      tuition_charge_id: input.tuitionChargeId,
      payment_type: "tuition",
      label: input.label,
      amount_cents: input.amountCents,
      amount_applied_cents: input.amountCents,
      payer_user_id: input.payerUserId ?? null,
      status: "succeeded",
      paid_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (paymentError) throw paymentError;

  const settleResult = await settleTuitionPayment(supabase, {
    chargeId: input.tuitionChargeId,
    amountCents: input.amountCents,
    payerUserId: input.payerUserId ?? null,
    paymentId: String(payment.id),
  });

  if (!options?.skip) {
    const changeSummary = summarizePaymentAction({
      kind: "manual",
      amountCents: input.amountCents,
      chargeLabel: input.label,
      familyName: input.familyName,
      method: input.method,
    });
    void logTuitionActivity(supabase, {
      organizationId: input.organizationId,
      action: ACTIVITY_ACTIONS.TUITION_PAYMENT_MANUAL,
      entityType: "tuition_charge",
      entityId: input.tuitionChargeId,
      summary: `Recorded manual payment for “${input.label}”`,
      changeSummary,
      logWhenEmpty: true,
      metadata: {
        familyId: input.familyId,
        paymentId: String(payment.id),
        familyName: input.familyName ?? null,
      },
      context: options?.context,
    });
  }

  return {
    paymentId: String(payment.id),
    settleResult,
  };
}
