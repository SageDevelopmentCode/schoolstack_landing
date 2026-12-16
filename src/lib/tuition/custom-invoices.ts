import type { SupabaseClient } from "@supabase/supabase-js";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { listBillingSplits } from "./billing-splits";
import { formatBillingDueDate } from "./due-date-display";
import { rowToCharge } from "./row-mappers";
import { sendTuitionInvoice } from "./send-invoice";
import {
  ACTIVITY_ACTIONS,
  logTuitionActivity,
  type TuitionActivityOptions,
} from "./tuition-activity";
import { INVOICE_KIND_LABELS, isInvoiceKind } from "./invoice-kind";
import type { InvoiceKind, TuitionCharge } from "./types";

export {
  INVOICE_KIND_LABELS,
  isCustomInvoice,
  isInvoiceKind,
  isTuitionPrepaymentInvoice,
} from "./invoice-kind";

export const INVOICE_TITLE_MAX_LENGTH = 120;
export const INVOICE_DESCRIPTION_MAX_LENGTH = 1000;
/** Stripe's card minimum is $0.50. */
export const INVOICE_MIN_AMOUNT_CENTS = 50;
export const INVOICE_MAX_AMOUNT_CENTS = 10_000_000;

export type CustomInvoiceInput = {
  familyId: string;
  assignmentId: string;
  guardianId: string | null;
  kind: InvoiceKind;
  title: string;
  description: string;
  amountCents: number;
  dueDate: string;
  sendNow: boolean;
};

export class CustomInvoiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "invalid_invoice") {
    super(message);
    this.name = "CustomInvoiceError";
    this.status = status;
    this.code = code;
  }
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Parses and checks a request body. Throws CustomInvoiceError with a message an admin can act on. */
export function parseCustomInvoiceInput(body: unknown): CustomInvoiceInput {
  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};

  const familyId = typeof record.familyId === "string" ? record.familyId : "";
  const assignmentId =
    typeof record.assignmentId === "string" ? record.assignmentId : "";
  if (!familyId || !assignmentId) {
    throw new CustomInvoiceError("Choose which child this invoice is for.", 400, "missing_child");
  }

  const guardianId =
    typeof record.guardianId === "string" && record.guardianId
      ? record.guardianId
      : null;

  if (!isInvoiceKind(record.kind)) {
    throw new CustomInvoiceError("Choose what this invoice is for.", 400, "invalid_kind");
  }

  const title = typeof record.title === "string" ? record.title.trim() : "";
  if (!title) {
    throw new CustomInvoiceError("Give the invoice a title.", 400, "missing_title");
  }
  if (title.length > INVOICE_TITLE_MAX_LENGTH) {
    throw new CustomInvoiceError(
      `Keep the title under ${INVOICE_TITLE_MAX_LENGTH} characters.`,
      400,
      "title_too_long",
    );
  }

  const description =
    typeof record.description === "string" ? record.description.trim() : "";
  if (description.length > INVOICE_DESCRIPTION_MAX_LENGTH) {
    throw new CustomInvoiceError(
      `Keep the description under ${INVOICE_DESCRIPTION_MAX_LENGTH} characters.`,
      400,
      "description_too_long",
    );
  }

  const amountCents =
    typeof record.amountCents === "number" ? record.amountCents : Number.NaN;
  if (!Number.isInteger(amountCents) || amountCents < INVOICE_MIN_AMOUNT_CENTS) {
    throw new CustomInvoiceError(
      `Enter an amount of at least ${formatFeeAmount(INVOICE_MIN_AMOUNT_CENTS)}.`,
      400,
      "invalid_amount",
    );
  }
  if (amountCents > INVOICE_MAX_AMOUNT_CENTS) {
    throw new CustomInvoiceError("That amount is too large.", 400, "invalid_amount");
  }

  const dueDate = typeof record.dueDate === "string" ? record.dueDate : "";
  if (!isValidDateOnly(dueDate)) {
    throw new CustomInvoiceError("Choose a due date.", 400, "invalid_due_date");
  }

  return {
    familyId,
    assignmentId,
    guardianId,
    kind: record.kind,
    title,
    description,
    amountCents,
    dueDate,
    sendNow: record.sendNow === true,
  };
}

export type CreateCustomInvoiceResult = {
  charge: TuitionCharge;
  emailed: boolean;
  /**
   * The charge was already saved under this request key (a retry after a lost
   * response): it's returned as it is, not created, logged or sent again.
   */
  reused?: boolean;
};

/** Postgres unique_violation. */
const UNIQUE_VIOLATION = "23505";

/**
 * An invoice saved earlier under the same request key is handed back only if
 * the retry asks for the same invoice. If the admin went Back and changed the
 * amount, payer or details, reusing it would report the new invoice while the
 * family still owes the old one, so this throws instead.
 */
export function assertReusableInvoice(
  saved: TuitionCharge,
  input: Pick<CustomInvoiceInput, "guardianId" | "kind" | "title" | "description" | "amountCents" | "dueDate">,
): void {
  const same =
    saved.label === input.title &&
    saved.baseAmountCents === input.amountCents &&
    saved.dueDate === input.dueDate &&
    (saved.guardianId ?? null) === (input.guardianId ?? null) &&
    (saved.metadata.invoiceKind ?? null) === input.kind &&
    (saved.metadata.description ?? "").trim() === input.description.trim();
  if (same) return;
  throw new CustomInvoiceError(
    `An invoice for this child was already saved as “${saved.label}” for ${formatFeeAmount(saved.baseAmountCents)}, due ${formatBillingDueDate(saved.dueDate)}. It's in Billing: change it there instead of billing again.`,
    409,
    "invoice_request_changed",
  );
}

export async function createCustomInvoice(
  supabase: SupabaseClient,
  input: CustomInvoiceInput & {
    organizationId: string;
    createdByUserId: string | null;
    /** Same key on a retry → the child's existing invoice comes back instead of a second one. */
    requestKey?: string | null;
  },
  options?: TuitionActivityOptions,
): Promise<CreateCustomInvoiceResult> {
  const { data: assignment, error: assignmentError } = await supabase
    .from("tuition_enrollment_assignments")
    .select("id, organization_id, family_id, status")
    .eq("id", input.assignmentId)
    .maybeSingle();

  if (assignmentError) throw assignmentError;
  if (
    !assignment ||
    String(assignment.organization_id) !== input.organizationId ||
    String(assignment.family_id) !== input.familyId
  ) {
    throw new CustomInvoiceError("That child is not billed by this family.", 404, "not_found");
  }
  if (String(assignment.status) !== "active") {
    throw new CustomInvoiceError(
      "That child no longer has active tuition billing.",
      400,
      "assignment_inactive",
    );
  }

  const splits = await listBillingSplits(supabase, input.familyId);
  if (input.guardianId) {
    if (!splits.some((split) => split.guardianId === input.guardianId)) {
      throw new CustomInvoiceError(
        "That payer is not on this family's billing split.",
        400,
        "invalid_payer",
      );
    }
  } else if (splits.length > 0 && input.kind === "tuition_prepayment") {
    // Split installments each belong to one payer, so a prepayment must say whose to lower.
    throw new CustomInvoiceError(
      "This family splits tuition. Choose which payer is prepaying.",
      400,
      "missing_payer",
    );
  }

  const metadata: Record<string, unknown> = {
    invoiceKind: input.kind,
    createdByUserId: input.createdByUserId ?? undefined,
  };
  if (input.description) metadata.description = input.description;

  const { data: inserted, error: insertError } = await supabase
    .from("tuition_charges")
    .insert({
      organization_id: input.organizationId,
      assignment_id: input.assignmentId,
      family_id: input.familyId,
      guardian_id: input.guardianId,
      label: input.title,
      base_amount_cents: input.amountCents,
      amount_cents: input.amountCents,
      paid_cents: 0,
      due_date: input.dueDate,
      status: "scheduled",
      charge_type: "invoice",
      installment_number: null,
      metadata,
      ...(input.requestKey ? { request_key: input.requestKey } : {}),
    })
    .select("*")
    .single();

  if (insertError) {
    // A retry raced the first attempt for this child: hand back what it saved.
    if (input.requestKey && (insertError as { code?: string }).code === UNIQUE_VIOLATION) {
      const { data: existing, error: existingError } = await supabase
        .from("tuition_charges")
        .select("*")
        .eq("assignment_id", input.assignmentId)
        .eq("request_key", input.requestKey)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing) {
        const charge = rowToCharge(existing);
        assertReusableInvoice(charge, input);
        return { charge, emailed: false, reused: true };
      }
    }
    throw insertError;
  }
  let charge = rowToCharge(inserted);

  if (!options?.skip) {
    void logTuitionActivity(supabase, {
      organizationId: input.organizationId,
      action: ACTIVITY_ACTIONS.TUITION_CHARGE_INVOICE_CREATED,
      entityType: "tuition_charge",
      entityId: charge.id,
      summary: `Created invoice “${charge.label}” (${formatFeeAmount(charge.amountCents)})`,
      changeSummary: {
        changedFields: ["invoice"],
        changes: [
          `${INVOICE_KIND_LABELS[input.kind]}: “${charge.label}” for ${formatFeeAmount(charge.amountCents)}, due ${charge.dueDate}`,
        ],
      },
      metadata: {
        familyId: input.familyId,
        invoiceKind: input.kind,
      },
      context: options?.context,
    });
  }

  let emailed = false;
  if (input.sendNow) {
    const sent = await sendTuitionInvoice(supabase, charge.id, options);
    charge = sent.charge;
    emailed = sent.emailed;
  }

  return { charge, emailed };
}
