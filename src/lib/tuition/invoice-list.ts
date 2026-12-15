import type { ChargeStatus, TuitionCharge } from "./types";

/*
 * Pure helpers and types for the admin Invoices tab. Safe for client
 * components (no server imports); invoice-admin.ts re-exports them.
 */

export const INVOICE_BATCH_MAX_RECIPIENTS = 200;

export type InvoiceStatusFilter = "all" | "open" | "overdue" | "paid" | "canceled";

const OPEN_STATUSES: ChargeStatus[] = ["scheduled", "sent", "overdue"];

export function invoiceStatusesForFilter(filter: InvoiceStatusFilter): ChargeStatus[] {
  switch (filter) {
    case "open":
      return OPEN_STATUSES;
    case "overdue":
      return ["overdue"];
    case "paid":
      return ["paid"];
    case "canceled":
      return ["waived"];
    default:
      return [...OPEN_STATUSES, "paid", "waived"];
  }
}

export function parseInvoiceStatusFilter(value: string | null | undefined): InvoiceStatusFilter {
  return value === "open" || value === "overdue" || value === "paid" || value === "canceled"
    ? value
    : "all";
}

export type AdminInvoiceRecord = TuitionCharge & {
  familyName: string;
  studentName: string | null;
  payerName: string | null;
};

export type InvoiceListSummary = {
  openCount: number;
  openCents: number;
  overdueCount: number;
  paidCount: number;
  paidCents: number;
  totalCount: number;
};

type SummaryCharge = Pick<TuitionCharge, "status" | "amountCents" | "paidCents">;

/** Counts for the stat tiles: open (still owed), overdue, and paid. */
export function summarizeInvoices(charges: SummaryCharge[]): InvoiceListSummary {
  const summary: InvoiceListSummary = {
    openCount: 0,
    openCents: 0,
    overdueCount: 0,
    paidCount: 0,
    paidCents: 0,
    totalCount: 0,
  };
  for (const charge of charges) {
    if (charge.status === "void") continue;
    summary.totalCount += 1;
    if (OPEN_STATUSES.includes(charge.status)) {
      summary.openCount += 1;
      summary.openCents += Math.max(charge.amountCents - charge.paidCents, 0);
      if (charge.status === "overdue") summary.overdueCount += 1;
    } else if (charge.status === "paid") {
      summary.paidCount += 1;
      summary.paidCents += charge.paidCents || charge.amountCents;
    }
  }
  return summary;
}

export type InvoiceRecipientChild = {
  assignmentId: string;
  studentName: string;
  programName: string | null;
};

export type InvoiceRecipientFamily = {
  familyId: string;
  familyName: string;
  children: InvoiceRecipientChild[];
  /** Guardians on the billing split; empty when the family gets one combined bill. */
  payers: Array<{ guardianId: string; guardianName: string }>;
};

/** Groups active assignments by family, families and children sorted by name. */
export function groupInvoiceRecipients(
  rows: Array<{
    familyId: string;
    familyName: string;
    assignmentId: string;
    studentName: string;
    programName: string | null;
  }>,
  payersByFamily: Map<string, Array<{ guardianId: string; guardianName: string }>>,
): InvoiceRecipientFamily[] {
  const byFamily = new Map<string, InvoiceRecipientFamily>();
  for (const row of rows) {
    let family = byFamily.get(row.familyId);
    if (!family) {
      family = {
        familyId: row.familyId,
        familyName: row.familyName,
        children: [],
        payers: payersByFamily.get(row.familyId) ?? [],
      };
      byFamily.set(row.familyId, family);
    }
    family.children.push({
      assignmentId: row.assignmentId,
      studentName: row.studentName,
      programName: row.programName,
    });
  }
  const families = [...byFamily.values()];
  for (const family of families) {
    family.children.sort((a, b) => a.studentName.localeCompare(b.studentName));
  }
  return families.sort((a, b) => a.familyName.localeCompare(b.familyName));
}


/** An invoice that was created but not emailed, and why. */
export type InvoiceNotEmailed = {
  chargeId: string;
  studentName: string | null;
  error: string;
};

export type InvoiceBatchFailure = {
  assignmentId: string;
  familyId: string;
  studentName: string | null;
  error: string;
};
