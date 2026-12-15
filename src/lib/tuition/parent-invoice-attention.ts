import type { SupabaseClient } from "@supabase/supabase-js";
import { rowToCharge } from "./row-mappers";
import { formatChargeMoney } from "./charge-status-display";
import { formatBillingDueDate } from "./due-date-display";
import { invoiceBadgeLabel, listOpenInvoices } from "./invoice-kind";
import type { TuitionCharge } from "./types";

/** An unpaid custom invoice, as a Home "Start here" to-do. */
export type ParentInvoiceAttentionItem = {
  chargeId: string;
  title: string;
  /** "Invoice · $250.00 · due Dec 21" */
  subtitle: string;
  overdue: boolean;
  href: string;
};

export function parentBillingChargeHref(
  slug: string,
  chargeId: string,
  previewBasePath?: string,
): string {
  const base = previewBasePath ? `${previewBasePath}/parent/billing` : `/school/${slug}/parent/billing`;
  return `${base}?charge=${encodeURIComponent(chargeId)}`;
}

export function buildParentInvoiceAttentionItems(
  charges: TuitionCharge[],
  slug: string,
  previewBasePath?: string,
): ParentInvoiceAttentionItem[] {
  return listOpenInvoices(charges).map((charge) => ({
    chargeId: charge.id,
    title: `Pay ${charge.label}`,
    subtitle: [
      invoiceBadgeLabel(charge.metadata.invoiceKind),
      formatChargeMoney(charge, charge.amountCents - charge.paidCents),
      charge.status === "overdue"
        ? `overdue since ${formatBillingDueDate(charge.dueDate)}`
        : `due ${formatBillingDueDate(charge.dueDate)}`,
    ].join(" · "),
    overdue: charge.status === "overdue",
    href: parentBillingChargeHref(slug, charge.id, previewBasePath),
  }));
}

/**
 * Open invoices for the Home to-dos. With the parent's own client, row security
 * already hides invoices addressed to the other payer in a split family.
 */
export async function loadParentInvoiceAttentionItems(
  supabase: SupabaseClient,
  input: { familyId: string; slug: string; previewBasePath?: string },
): Promise<ParentInvoiceAttentionItem[]> {
  const { data, error } = await supabase
    .from("tuition_charges")
    .select("*")
    .eq("family_id", input.familyId)
    .eq("charge_type", "invoice")
    .in("status", ["scheduled", "sent", "overdue"])
    .order("due_date", { ascending: true })
    .limit(20);
  if (error) throw error;
  return buildParentInvoiceAttentionItems(
    (data ?? []).map(rowToCharge),
    input.slug,
    input.previewBasePath,
  );
}
