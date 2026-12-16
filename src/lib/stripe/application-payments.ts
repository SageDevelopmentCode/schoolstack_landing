import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvoiceKind } from "@/lib/tuition/types";

/** `canceled`: the payer abandoned Checkout (session expired or replaced by a newer checkout). */
export type PaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "refunded"
  | "canceled";

export type PaymentType = "application_fee" | "enrollment_checklist" | "tuition";

export type PaymentMethodType = "card" | "us_bank_account";

export type PaymentRecord = {
  id: string;
  organizationId: string;
  applicationId: string | null;
  familyId: string | null;
  tuitionChargeId: string | null;
  paymentType: PaymentType;
  enrollmentChecklistItemId: string | null;
  label: string | null;
  payerUserId: string | null;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  amountCents: number;
  amountAppliedCents: number | null;
  chargedAmountCents: number | null;
  processingFeeCents: number | null;
  paymentMethodType: PaymentMethodType | null;
  currency: string;
  status: PaymentStatus;
  stripeProviderStatus: string | null;
  paidAt: string | null;
  createdAt: string;
  /** Set when the tuition payment paid a custom invoice (shown as an Invoice badge). */
  invoiceKind?: InvoiceKind | null;
  /** Set when the charge this payment paid has since been voided (it can't be refunded here). */
  chargeVoided?: boolean;
};

/** @deprecated Use PaymentRecord */
export type ApplicationPaymentStatus = PaymentStatus;

/** @deprecated Use PaymentRecord */
export type ApplicationPayment = PaymentRecord;

export type ListPaymentRecordsFilters = {
  organizationId?: string;
  applicationId?: string;
  paymentType?: PaymentType;
  status?: PaymentStatus;
  limit?: number;
};

export type ListPaymentRecordsPaginatedFilters = {
  organizationId: string;
  paymentType?: PaymentType;
  status?: PaymentStatus;
  limit?: number;
  offset?: number;
};

export type ListPaymentRecordsPaginatedResult = {
  records: PaymentRecord[];
  totalCount: number;
  limit: number;
  offset: number;
  hasMore: boolean;
};

function rowToPayment(row: Record<string, unknown>): PaymentRecord {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    applicationId:
      typeof row.application_id === "string" ? row.application_id : null,
    familyId: typeof row.family_id === "string" ? row.family_id : null,
    tuitionChargeId:
      typeof row.tuition_charge_id === "string" ? row.tuition_charge_id : null,
    paymentType: (row.payment_type as PaymentType) ?? "application_fee",
    enrollmentChecklistItemId:
      typeof row.enrollment_checklist_item_id === "string"
        ? row.enrollment_checklist_item_id
        : null,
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
    status: row.status as PaymentStatus,
    stripeProviderStatus:
      typeof row.stripe_provider_status === "string"
        ? row.stripe_provider_status
        : null,
    paidAt: typeof row.paid_at === "string" ? row.paid_at : null,
    createdAt: typeof row.created_at === "string" ? row.created_at : "",
  };
}

export async function updateStripeProviderStatus(
  supabase: SupabaseClient,
  paymentId: string,
  stripeProviderStatus: string,
): Promise<void> {
  const { error } = await supabase
    .from("application_payments")
    .update({ stripe_provider_status: stripeProviderStatus })
    .eq("id", paymentId);

  if (error) throw error;
}

export async function createPaymentRecord(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    applicationId: string;
    amountCents: number;
    paymentType?: PaymentType;
    label?: string;
    enrollmentChecklistItemId?: string;
    payerUserId?: string;
    currency?: string;
    stripeCheckoutSessionId?: string;
    chargedAmountCents?: number;
    processingFeeCents?: number;
    paymentMethodType?: PaymentMethodType;
  },
): Promise<PaymentRecord> {
  const { data, error } = await supabase
    .from("application_payments")
    .insert({
      organization_id: input.organizationId,
      application_id: input.applicationId,
      amount_cents: input.amountCents,
      charged_amount_cents: input.chargedAmountCents ?? input.amountCents,
      processing_fee_cents: input.processingFeeCents ?? 0,
      payment_method_type: input.paymentMethodType ?? null,
      currency: input.currency ?? "USD",
      status: "pending",
      payment_type: input.paymentType ?? "application_fee",
      label: input.label ?? null,
      enrollment_checklist_item_id: input.enrollmentChecklistItemId ?? null,
      payer_user_id: input.payerUserId ?? null,
      stripe_checkout_session_id: input.stripeCheckoutSessionId ?? null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return rowToPayment(data as Record<string, unknown>);
}

export async function createApplicationPayment(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    applicationId: string;
    amountCents: number;
    currency?: string;
    stripeCheckoutSessionId?: string;
    label?: string;
    payerUserId?: string;
    chargedAmountCents?: number;
    processingFeeCents?: number;
    paymentMethodType?: PaymentMethodType;
  },
): Promise<PaymentRecord> {
  return createPaymentRecord(supabase, {
    ...input,
    paymentType: "application_fee",
    label: input.label ?? "Application fee",
  });
}

export async function getPaymentById(
  supabase: SupabaseClient,
  paymentId: string,
): Promise<PaymentRecord | null> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return rowToPayment(data as Record<string, unknown>);
}

export async function getApplicationPaymentByCheckoutSession(
  supabase: SupabaseClient,
  checkoutSessionId: string,
): Promise<PaymentRecord | null> {
  const payments = await listPaymentsByCheckoutSession(supabase, checkoutSessionId);
  return payments[0] ?? null;
}

export async function listPaymentsByCheckoutSession(
  supabase: SupabaseClient,
  checkoutSessionId: string,
): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("stripe_checkout_session_id", checkoutSessionId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => rowToPayment(row as Record<string, unknown>));
}

export async function getPaymentByChecklistItem(
  supabase: SupabaseClient,
  checklistItemId: string,
  options?: { status?: PaymentStatus },
): Promise<PaymentRecord | null> {
  let query = supabase
    .from("application_payments")
    .select("*")
    .eq("enrollment_checklist_item_id", checklistItemId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (options?.status) {
    query = query.eq("status", options.status);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToPayment(data as Record<string, unknown>);
}

export async function listPaymentRecordsPaginated(
  supabase: SupabaseClient,
  filters: ListPaymentRecordsPaginatedFilters,
): Promise<ListPaymentRecordsPaginatedResult> {
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100);
  const offset = Math.max(filters.offset ?? 0, 0);

  let query = supabase
    .from("application_payments")
    .select("*", { count: "exact" })
    .eq("organization_id", filters.organizationId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.paymentType) {
    query = query.eq("payment_type", filters.paymentType);
  }
  if (filters.status) {
    query = query.eq("status", filters.status);
  } else {
    // Abandoned checkouts never moved money; keep them out of the ledger.
    query = query.neq("status", "canceled");
  }

  const { data, error, count } = await query;
  if (error) throw error;

  const records = (data ?? []).map((row) =>
    rowToPayment(row as Record<string, unknown>),
  );
  const totalCount = count ?? records.length;

  return {
    records,
    totalCount,
    limit,
    offset,
    hasMore: offset + records.length < totalCount,
  };
}

export async function listPaymentRecords(
  supabase: SupabaseClient,
  filters: ListPaymentRecordsFilters = {},
): Promise<PaymentRecord[]> {
  let query = supabase
    .from("application_payments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(filters.limit ?? 500);

  if (filters.organizationId) {
    query = query.eq("organization_id", filters.organizationId);
  }
  if (filters.applicationId) {
    query = query.eq("application_id", filters.applicationId);
  }
  if (filters.paymentType) {
    query = query.eq("payment_type", filters.paymentType);
  }
  if (filters.status) {
    query = query.eq("status", filters.status);
  } else {
    query = query.neq("status", "canceled");
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) =>
    rowToPayment(row as Record<string, unknown>),
  );
}

export type MarkPaymentSucceededResult = {
  payment: PaymentRecord | null;
  /** True only when this call atomically moved status from pending to succeeded. */
  transitioned: boolean;
};

export async function markPaymentSucceeded(
  supabase: SupabaseClient,
  paymentId: string,
  input: {
    stripePaymentIntentId?: string;
    stripeCheckoutSessionId?: string;
  } = {},
): Promise<MarkPaymentSucceededResult> {
  const { data: existing, error: existingError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (existingError) throw existingError;
  if (!existing) {
    return { payment: null, transitioned: false };
  }

  if (existing.status === "succeeded") {
    return {
      payment: rowToPayment(existing as Record<string, unknown>),
      transitioned: false,
    };
  }

  const updatePayload: Record<string, unknown> = {
    status: "succeeded",
    paid_at: new Date().toISOString(),
  };

  if (input.stripePaymentIntentId) {
    updatePayload.stripe_payment_intent_id = input.stripePaymentIntentId;
  }
  if (input.stripeCheckoutSessionId) {
    updatePayload.stripe_checkout_session_id = input.stripeCheckoutSessionId;
  }

  const { data, error } = await supabase
    .from("application_payments")
    .update(updatePayload)
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (data) {
    return {
      payment: rowToPayment(data as Record<string, unknown>),
      transitioned: true,
    };
  }

  const { data: current, error: currentError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (currentError) throw currentError;
  return {
    payment: current ? rowToPayment(current as Record<string, unknown>) : null,
    transitioned: false,
  };
}

/** @deprecated Use markPaymentSucceeded */
export const markApplicationPaymentSucceeded = markPaymentSucceeded;

export async function markPaymentFailed(
  supabase: SupabaseClient,
  paymentId: string,
  input: {
    stripePaymentIntentId?: string;
    stripeCheckoutSessionId?: string;
  } = {},
): Promise<PaymentRecord | null> {
  const { data: existing, error: existingError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (existingError) throw existingError;
  if (!existing) return null;

  if (existing.status === "failed" || existing.status === "succeeded") {
    return rowToPayment(existing as Record<string, unknown>);
  }

  const updatePayload: Record<string, unknown> = {
    status: "failed",
  };

  if (input.stripePaymentIntentId) {
    updatePayload.stripe_payment_intent_id = input.stripePaymentIntentId;
  }
  if (input.stripeCheckoutSessionId) {
    updatePayload.stripe_checkout_session_id = input.stripeCheckoutSessionId;
  }

  const { data, error } = await supabase
    .from("application_payments")
    .update(updatePayload)
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (data) {
    return rowToPayment(data as Record<string, unknown>);
  }

  const { data: current, error: currentError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (currentError) throw currentError;
  return current ? rowToPayment(current as Record<string, unknown>) : null;
}

/**
 * Close a pending row whose Checkout session was abandoned (expired or replaced
 * by a newer checkout). Only `pending` rows move; anything else is returned as is.
 */
export async function markPaymentCanceled(
  supabase: SupabaseClient,
  paymentId: string,
): Promise<PaymentRecord | null> {
  const { data, error } = await supabase
    .from("application_payments")
    .update({ status: "canceled" })
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (data) {
    return rowToPayment(data as Record<string, unknown>);
  }

  return getPaymentById(supabase, paymentId);
}

export type RevertSucceededPaymentToFailedResult = {
  payment: PaymentRecord | null;
  /** True when this call moved the row from succeeded → failed. */
  transitioned: boolean;
};

/** After optimistic ACH record, move succeeded → failed when Stripe settlement fails. */
export async function revertSucceededPaymentToFailed(
  supabase: SupabaseClient,
  paymentId: string,
  input: {
    stripePaymentIntentId?: string;
    stripeCheckoutSessionId?: string;
  } = {},
): Promise<RevertSucceededPaymentToFailedResult> {
  const updatePayload: Record<string, unknown> = {
    status: "failed",
    stripe_provider_status: "failed",
    amount_applied_cents: 0,
    paid_at: null,
  };

  if (input.stripePaymentIntentId) {
    updatePayload.stripe_payment_intent_id = input.stripePaymentIntentId;
  }
  if (input.stripeCheckoutSessionId) {
    updatePayload.stripe_checkout_session_id = input.stripeCheckoutSessionId;
  }

  const { data, error } = await supabase
    .from("application_payments")
    .update(updatePayload)
    .eq("id", paymentId)
    .eq("status", "succeeded")
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (data) {
    return {
      payment: rowToPayment(data as Record<string, unknown>),
      transitioned: true,
    };
  }

  const { data: current, error: currentError } = await supabase
    .from("application_payments")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (currentError) throw currentError;
  return {
    payment: current ? rowToPayment(current as Record<string, unknown>) : null,
    transitioned: false,
  };
}

type CheckoutMetadataPaymentFields = {
  paymentMethodType: PaymentMethodType | null;
  chargedAmountCents: number | null;
  processingFeeCents: number | null;
};

export function parseCheckoutMetadataPaymentPatch(
  metadata: Record<string, string | undefined> | null | undefined,
  existing?: CheckoutMetadataPaymentFields,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const paymentMethod = metadata?.payment_method;

  if (
    !existing?.paymentMethodType &&
    (paymentMethod === "card" || paymentMethod === "us_bank_account")
  ) {
    patch.payment_method_type = paymentMethod;
  }

  const grossAmountCents = metadata?.gross_amount_cents;
  if (
    existing?.chargedAmountCents == null &&
    typeof grossAmountCents === "string" &&
    grossAmountCents
  ) {
    patch.charged_amount_cents = Number(grossAmountCents);
  }

  const processingFeeCents = metadata?.processing_fee_cents;
  if (
    existing?.processingFeeCents == null &&
    typeof processingFeeCents === "string" &&
    processingFeeCents
  ) {
    patch.processing_fee_cents = Number(processingFeeCents);
  }

  return patch;
}

export async function updatePaymentCheckoutDetails(
  supabase: SupabaseClient,
  paymentId: string,
  input: {
    chargedAmountCents?: number;
    processingFeeCents?: number;
    paymentMethodType?: PaymentMethodType;
  },
): Promise<void> {
  const patch: Record<string, unknown> = {};

  if (input.paymentMethodType) {
    patch.payment_method_type = input.paymentMethodType;
  }
  if (typeof input.chargedAmountCents === "number") {
    patch.charged_amount_cents = input.chargedAmountCents;
  }
  if (typeof input.processingFeeCents === "number") {
    patch.processing_fee_cents = input.processingFeeCents;
  }

  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("application_payments")
    .update(patch)
    .eq("id", paymentId);

  if (error) throw error;
}

export async function syncPaymentCheckoutDetailsFromMetadata(
  supabase: SupabaseClient,
  paymentId: string,
  metadata: Record<string, string | undefined> | null | undefined,
  existing?: CheckoutMetadataPaymentFields,
): Promise<void> {
  const patch = parseCheckoutMetadataPaymentPatch(metadata, existing);
  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("application_payments")
    .update(patch)
    .eq("id", paymentId);

  if (error) throw error;
}

export async function attachCheckoutSessionToPayment(
  supabase: SupabaseClient,
  paymentId: string,
  checkoutSessionId: string,
): Promise<void> {
  await attachCheckoutSessionToPayments(supabase, [paymentId], checkoutSessionId);
}

export async function attachStripeCheckoutToPayment(
  supabase: SupabaseClient,
  paymentId: string,
  input: {
    stripeCheckoutSessionId?: string;
    stripePaymentIntentId?: string;
  },
): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (input.stripeCheckoutSessionId) {
    patch.stripe_checkout_session_id = input.stripeCheckoutSessionId;
  }
  if (input.stripePaymentIntentId) {
    patch.stripe_payment_intent_id = input.stripePaymentIntentId;
  }
  if (Object.keys(patch).length === 0) return;

  const { error } = await supabase
    .from("application_payments")
    .update(patch)
    .eq("id", paymentId);

  if (error) throw error;
}

export async function listPendingPaymentsForChecklistItem(
  supabase: SupabaseClient,
  checklistItemId: string,
): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("enrollment_checklist_item_id", checklistItemId)
    .eq("payment_type", "enrollment_checklist")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) =>
    rowToPayment(row as Record<string, unknown>),
  );
}

export async function listPendingPaymentsForTuitionCharge(
  supabase: SupabaseClient,
  tuitionChargeId: string,
): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("tuition_charge_id", tuitionChargeId)
    .eq("payment_type", "tuition")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) =>
    rowToPayment(row as Record<string, unknown>),
  );
}

const IN_FLIGHT_ACH_PROVIDER_STATUSES = ["requires_action", "processing"];

export function isInFlightTuitionPayment(payment: PaymentRecord): boolean {
  if (payment.paymentType !== "tuition") return false;

  if (payment.status === "pending" && payment.stripePaymentIntentId) {
    return true;
  }

  if (
    payment.status === "succeeded" &&
    payment.paymentMethodType === "us_bank_account" &&
    payment.stripeProviderStatus &&
    IN_FLIGHT_ACH_PROVIDER_STATUSES.includes(payment.stripeProviderStatus)
  ) {
    return true;
  }

  return false;
}

export async function listInFlightTuitionPaymentsForCharge(
  supabase: SupabaseClient,
  tuitionChargeId: string,
): Promise<PaymentRecord[]> {
  const pending = await listPendingPaymentsForTuitionCharge(
    supabase,
    tuitionChargeId,
  );
  const fromPending = pending.filter((payment) =>
    isInFlightTuitionPayment(payment),
  );

  const { data, error } = await supabase
    .from("application_payments")
    .select("*")
    .eq("tuition_charge_id", tuitionChargeId)
    .eq("payment_type", "tuition")
    .eq("status", "succeeded")
    .eq("payment_method_type", "us_bank_account")
    .in("stripe_provider_status", IN_FLIGHT_ACH_PROVIDER_STATUSES)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const fromSucceeded = (data ?? []).map((row) =>
    rowToPayment(row as Record<string, unknown>),
  );

  const seen = new Set<string>();
  const merged: PaymentRecord[] = [];
  for (const payment of [...fromPending, ...fromSucceeded]) {
    if (seen.has(payment.id)) continue;
    seen.add(payment.id);
    merged.push(payment);
  }

  return merged;
}

export async function attachCheckoutSessionToPayments(
  supabase: SupabaseClient,
  paymentIds: string[],
  checkoutSessionId: string,
): Promise<void> {
  if (paymentIds.length === 0) return;

  const { error } = await supabase
    .from("application_payments")
    .update({ stripe_checkout_session_id: checkoutSessionId })
    .in("id", paymentIds);

  if (error) throw error;
}

export async function recordAdminBypassEnrollmentPayment(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    applicationId: string;
    enrollmentChecklistItemId: string;
    amountCents: number;
    label: string;
    actorUserId?: string;
    paidAt?: string;
    currency?: string;
  },
): Promise<PaymentRecord | null> {
  const existing = await getPaymentByChecklistItem(
    supabase,
    input.enrollmentChecklistItemId,
    { status: "succeeded" },
  );
  if (existing) return existing;

  if (input.amountCents <= 0) return null;

  const paidAt = input.paidAt ?? new Date().toISOString();

  const { data, error } = await supabase
    .from("application_payments")
    .insert({
      organization_id: input.organizationId,
      application_id: input.applicationId,
      amount_cents: input.amountCents,
      charged_amount_cents: input.amountCents,
      processing_fee_cents: 0,
      payment_method_type: null,
      currency: input.currency ?? "USD",
      status: "succeeded",
      payment_type: "enrollment_checklist",
      label: input.label,
      enrollment_checklist_item_id: input.enrollmentChecklistItemId,
      payer_user_id: input.actorUserId ?? null,
      paid_at: paidAt,
      created_at: paidAt,
    })
    .select("*")
    .single();

  if (error) throw error;
  return rowToPayment(data as Record<string, unknown>);
}
