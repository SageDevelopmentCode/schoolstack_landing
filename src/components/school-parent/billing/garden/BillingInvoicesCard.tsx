"use client";

import { Loader2, Receipt } from "lucide-react";
import { GCard, GChip, GIcon, gBtnOutlineSm } from "@/components/school-parent/garden/ui";
import {
  formatParentChargeAmountLabel,
  formatParentChargeDueLine,
} from "@/lib/tuition/charge-status-display";
import { invoiceBadgeLabel } from "@/lib/tuition/invoice-kind";
import { pendingCheckoutPaymentHint } from "@/lib/tuition/stripe-provider-status-display";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import type { TuitionCharge } from "@/lib/tuition/types";

/*
 * "From your school": the custom invoices a family still owes (a field trip, a
 * tuition prepayment), above the tuition schedule so they aren't lost among
 * monthly installments. Each one is paid on its own.
 */

type BillingInvoicesCardProps = {
  invoices: TuitionCharge[];
  /** First name per assignment, so a family with several children knows who it's for. */
  childNameByAssignmentId: Map<string, string>;
  showChildNames: boolean;
  payingChargeId: string | null;
  highlightedChargeId: string | null;
  pendingPaymentByChargeId: Map<string, PaymentRecord>;
  readOnly: boolean;
  onPay: (chargeId: string) => void;
  index?: number;
};

export default function BillingInvoicesCard({
  invoices,
  childNameByAssignmentId,
  showChildNames,
  payingChargeId,
  highlightedChargeId,
  pendingPaymentByChargeId,
  readOnly,
  onPay,
  index = 1,
}: BillingInvoicesCardProps) {
  if (invoices.length === 0) return null;
  const one = invoices.length === 1;

  return (
    <GCard
      index={index}
      kicker="From your school"
      title={one ? "An invoice to pay" : `${invoices.length} invoices to pay`}
      data-testid="parent-billing-invoices-card"
    >
      <p className="m-0 -mt-2 mb-4 text-[13px] font-semibold text-[var(--sf-soft)]">
        {one ? "It's" : "These are"} separate from your tuition schedule. Pay{" "}
        {one ? "it" : "each one"} for the exact amount.
      </p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {invoices.map((invoice) => {
          const pending = pendingPaymentByChargeId.get(invoice.id) ?? null;
          const paying = payingChargeId === invoice.id;
          const childName = showChildNames
            ? childNameByAssignmentId.get(invoice.assignmentId) ?? null
            : null;
          const highlighted = highlightedChargeId === invoice.id;
          const overdue = invoice.status === "overdue";
          return (
            <li
              key={invoice.id}
              data-charge-id={invoice.id}
              data-testid="parent-billing-invoice-row"
              className={`flex flex-col gap-3 rounded-[16px] border-[1.5px] px-4 py-3.5 transition-[box-shadow,border-color,background-color] duration-300 sm:flex-row sm:items-center ${
                highlighted
                  ? "border-[var(--sf-clay)] bg-[var(--sf-accent-wash)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--sf-clay)_18%,transparent)]"
                  : "border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <GIcon size="sm" className="mt-0.5">
                  <Receipt aria-hidden />
                </GIcon>
                <div className="min-w-0">
                  <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">
                    <span className="min-w-0 break-words">{invoice.label}</span>
                    <GChip tone="info">{invoiceBadgeLabel(invoice.metadata.invoiceKind)}</GChip>
                    {overdue ? <GChip tone="alert">Overdue</GChip> : null}
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] font-semibold text-[var(--sf-soft)]">
                    {[childName ? `For ${childName}` : null, formatParentChargeDueLine(invoice)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {invoice.metadata.description ? (
                    <p className="m-0 mt-1 whitespace-pre-line text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/75">
                      {invoice.metadata.description}
                    </p>
                  ) : null}
                  {pending ? (
                    <p className="m-0 mt-1 text-xs font-semibold text-[#24507a]">
                      {pendingCheckoutPaymentHint(pending) ??
                        "Bank payment processing — usually 3–5 business days"}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <p className="m-0 text-[17px] font-extrabold tabular-nums text-[var(--sf-ink)]">
                  {formatParentChargeAmountLabel(invoice).text}
                </p>
                {pending ? (
                  <GChip tone="info">Processing</GChip>
                ) : (
                  <button
                    type="button"
                    className={gBtnOutlineSm}
                    disabled={readOnly || paying}
                    aria-busy={paying || undefined}
                    aria-label={`Pay ${invoice.label}`}
                    data-testid="parent-billing-invoice-pay"
                    onClick={() => {
                      if (!readOnly) onPay(invoice.id);
                    }}
                  >
                    {paying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                    {readOnly ? "Pay (preview)" : "Pay"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </GCard>
  );
}
