/** Safe for client components: no server imports. */

/**
 * Why a tuition payment can't be refunded from MudKitchen, or null when it can.
 *
 * Refunding reopens the charge but can't undo installments a payment already
 * lowered, so paying the reopened charge again would lower tuition twice:
 * - "prepayment": a tuition prepayment invoice comes off the child's installments.
 * - "surplus": an overpayment was spread onto later installments or kept as credit.
 * - "voided": the charge was voided after it was paid (a schedule regeneration
 *   carries what was paid onto the new installments), so reopening it bills it twice.
 */
export type TuitionRefundBlockReason = "prepayment" | "surplus" | "voided";

export function tuitionRefundBlockReason(payment: {
  amountCents: number;
  /** Null on older payments: treated as fully applied, like the ACH revert. */
  amountAppliedCents: number | null | undefined;
  isPrepayment: boolean;
  chargeVoided?: boolean;
}): TuitionRefundBlockReason | null {
  if (payment.isPrepayment) return "prepayment";
  const appliedCents = payment.amountAppliedCents ?? payment.amountCents;
  if (payment.amountCents - appliedCents > 0) return "surplus";
  if (payment.chargeVoided) return "voided";
  return null;
}

export const TUITION_REFUND_BLOCKED_MESSAGES: Record<TuitionRefundBlockReason, string> = {
  prepayment:
    "This prepayment already lowered the child's installments, so it can't be refunded here. Adjust those installments first, then refund it in Stripe.",
  surplus:
    "Part of this payment was applied to later installments, so it can't be refunded here. Adjust those installments first, then refund it in Stripe.",
  voided:
    "This charge was voided after it was paid (usually because the tuition schedule changed), and what was paid moved to the new installments. Adjust those installments first, then refund it in Stripe.",
};
