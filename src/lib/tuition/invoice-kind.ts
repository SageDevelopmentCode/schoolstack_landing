import type { InvoiceKind, TuitionCharge } from "./types";

/** Safe for client components: no server imports. */

export const INVOICE_KIND_LABELS: Record<InvoiceKind, string> = {
  incidental: "Incidental charge",
  tuition_prepayment: "Tuition prepayment",
};

/** Short badge for invoices in Billing, payment history and receipts. */
export function invoiceBadgeLabel(kind: InvoiceKind | null | undefined): string {
  return kind === "tuition_prepayment" ? "Tuition prepayment" : "Invoice";
}

const OPEN_INVOICE_STATUSES = new Set(["scheduled", "sent", "overdue"]);

/**
 * Custom invoices a family still owes, overdue first, then by due date. Takes
 * charges the parent can already see (after the billing-split payer filter).
 */
export function listOpenInvoices<
  T extends Pick<TuitionCharge, "chargeType" | "status" | "dueDate" | "amountCents" | "paidCents">,
>(charges: T[]): T[] {
  return charges
    .filter(
      (charge) =>
        charge.chargeType === "invoice" &&
        OPEN_INVOICE_STATUSES.has(charge.status) &&
        charge.amountCents - charge.paidCents > 0,
    )
    .sort(
      (a, b) =>
        Number(b.status === "overdue") - Number(a.status === "overdue") ||
        a.dueDate.localeCompare(b.dueDate),
    );
}

export function isInvoiceKind(value: unknown): value is InvoiceKind {
  return value === "incidental" || value === "tuition_prepayment";
}

export function isCustomInvoice(
  charge: Pick<TuitionCharge, "chargeType">,
): boolean {
  return charge.chargeType === "invoice";
}

export function isTuitionPrepaymentInvoice(
  charge: Pick<TuitionCharge, "chargeType" | "metadata">,
): boolean {
  return (
    charge.chargeType === "invoice" &&
    charge.metadata.invoiceKind === "tuition_prepayment"
  );
}

export type InvoiceStatusChip = {
  label: string;
  tone: "success" | "warning" | "alert" | "info" | "neutral";
};

/** Admin status for a custom invoice ("Canceled" rather than the tuition "Waived"). */
export function invoiceStatusChip(
  charge: Pick<TuitionCharge, "status" | "paidCents" | "amountCents">,
): InvoiceStatusChip {
  switch (charge.status) {
    case "paid":
      return { label: "Paid", tone: "success" };
    case "waived":
    case "void":
      return { label: "Canceled", tone: "neutral" };
    case "overdue":
      return { label: "Overdue", tone: "alert" };
    default:
      if (charge.paidCents > 0 && charge.paidCents < charge.amountCents) {
        return { label: "Partly paid", tone: "warning" };
      }
      return charge.status === "sent"
        ? { label: "Sent", tone: "info" }
        : { label: "Not sent", tone: "neutral" };
  }
}
