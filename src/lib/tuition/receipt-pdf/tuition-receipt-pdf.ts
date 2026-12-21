import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatInstantInTimezone,
  getOrganizationTimezone,
} from "@/lib/admissions/admissions-availability";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { reportOperationalError } from "@/lib/operational-errors";
import type { EmailAttachment } from "@/lib/zoho-smtp";
import { invoiceBadgeLabel } from "../invoice-kind";
import { listFamilyTuitionReceiptPayments, type ParentTuitionPaymentRecord } from "../payments";
import { getStudentNamesByChargeIds, resolvePayerContact } from "../receipt-people";
import { buildTuitionPaymentReceiptDetail } from "../tuition-payment-receipt-detail";
import type {
  TuitionReceiptPdfInput,
  TuitionReceiptPdfLogo,
} from "./render-tuition-receipt-pdf";

/**
 * PDF receipt for one tuition / invoice payment (or one combined checkout), shared by the parent
 * download route (web + mobile) and the receipt emails' attachment.
 */

export type TuitionReceiptPdf = { bytes: Buffer; fileName: string };

type ReceiptOrganization = {
  name: string;
  slug: string;
  timeZone: string;
  logo: TuitionReceiptPdfLogo | null;
};

type ReceiptPayer = { name: string; email: string | null };

const IN_FLIGHT_ACH_PROVIDER_STATUSES = new Set(["requires_action", "processing"]);

/** Stable short receipt number: the same for every payment of a combined checkout. */
export function tuitionReceiptNumber(paymentIds: string[]): string {
  const first = [...paymentIds].sort()[0] ?? "";
  return `R-${first.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function isoDateInTimezone(iso: string, timeZone: string): string {
  const date = new Date(iso);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function tuitionReceiptPdfFileName(schoolSlug: string, paidAtIso: string, timeZone: string): string {
  const slug = schoolSlug.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 60) || "school";
  return `receipt-${slug}-${isoDateInTimezone(paidAtIso, timeZone)}.pdf`;
}

function earliestPaidAt(payments: ParentTuitionPaymentRecord[]): string {
  return (
    payments
      .map((payment) => payment.paidAt)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? payments[0]!.createdAt
  );
}

/** Pure: payments + school + payer → what the PDF draws. Null when nothing succeeded. */
export function buildTuitionReceiptPdfInput(input: {
  payments: ParentTuitionPaymentRecord[];
  studentNameByChargeId: Map<string, string>;
  organization: ReceiptOrganization;
  payer: ReceiptPayer;
  now?: Date;
}): { pdf: TuitionReceiptPdfInput; fileName: string } | null {
  const succeeded = input.payments.filter((payment) => payment.status === "succeeded");
  const detail = buildTuitionPaymentReceiptDetail(succeeded, {
    organizationTimeZone: input.organization.timeZone,
  });
  if (!detail) return null;

  const lineItems = succeeded.map((payment) => ({
    studentName:
      (payment.tuitionChargeId
        ? input.studentNameByChargeId.get(payment.tuitionChargeId)
        : null) ??
      payment.studentFirstName ??
      "Student",
    chargeLabel: payment.label ?? "Tuition",
    amountCents: payment.amountCents,
    tagLabel: payment.invoiceKind ? invoiceBadgeLabel(payment.invoiceKind) : null,
  }));

  const notes: string[] = [];
  if (detail.lumpSumBreakdown) {
    notes.push(
      `Payment breakdown: ${formatFeeAmount(detail.lumpSumBreakdown.installmentCents)} applied to this installment and ${formatFeeAmount(detail.lumpSumBreakdown.futureCents)} to future installments.`,
    );
  }
  if (
    succeeded.some(
      (payment) =>
        payment.paymentMethodType === "us_bank_account" &&
        payment.stripeProviderStatus != null &&
        IN_FLIGHT_ACH_PROVIDER_STATUSES.has(payment.stripeProviderStatus),
    )
  ) {
    notes.push("Bank payments can take a few business days to finish clearing.");
  }

  const paidAt = earliestPaidAt(succeeded);
  const now = input.now ?? new Date();

  return {
    pdf: {
      schoolName: input.organization.name,
      logo: input.organization.logo,
      receiptNumber: tuitionReceiptNumber(succeeded.map((payment) => payment.id)),
      paidAtLabel: detail.paidAtLabel,
      payerName: input.payer.name,
      payerEmail: input.payer.email,
      lineItems,
      schoolAmountCents: detail.schoolAmountCents,
      processingFeeCents: detail.processingFeeCents,
      totalPaidCents: detail.totalPaidCents,
      paymentMethodLabel: detail.paymentMethodLabel,
      notes,
      issuedAtLabel: formatInstantInTimezone(now.toISOString(), input.organization.timeZone),
    },
    fileName: tuitionReceiptPdfFileName(input.organization.slug, paidAt, input.organization.timeZone),
  };
}

async function loadReceiptOrganization(
  admin: SupabaseClient,
  organizationId: string,
): Promise<ReceiptOrganization | null> {
  const [{ data: org, error }, { data: settings }, timeZone] = await Promise.all([
    admin.from("organizations").select("name, slug").eq("id", organizationId).maybeSingle(),
    admin
      .from("organization_settings_public")
      .select("branding")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    getOrganizationTimezone(admin, organizationId),
  ]);
  if (error) throw error;
  if (!org?.slug) return null;

  const branding = settings?.branding as { logo?: { src?: unknown } } | null | undefined;
  const logoSrc = typeof branding?.logo?.src === "string" ? branding.logo.src : null;
  // Only a logo the school saved itself (loadSchoolLogo also skips the Rooted Meadows default).
  const { loadSchoolLogo } = await import("@/lib/og/school-link-preview");
  const logo = logoSrc ? await loadSchoolLogo(logoSrc, String(org.slug)) : null;

  return { name: String(org.name), slug: String(org.slug), timeZone, logo };
}

/**
 * Loads everything one receipt needs with the service-role client. `familyId` scopes the read: a
 * payment id from another family yields null (the caller answers 404).
 */
export async function buildTuitionReceiptPdf(
  admin: SupabaseClient,
  input: { familyId: string; paymentIds: string[] },
): Promise<TuitionReceiptPdf | null> {
  const payments = await listFamilyTuitionReceiptPayments(admin, input.familyId, input.paymentIds);
  if (payments.length === 0) return null;

  const first = payments[0]!;
  const chargeIds = payments
    .map((payment) => payment.tuitionChargeId)
    .filter((id): id is string => Boolean(id));

  const [organization, studentNameByChargeId, contact] = await Promise.all([
    loadReceiptOrganization(admin, first.organizationId),
    getStudentNamesByChargeIds(admin, chargeIds),
    resolvePayerContact(admin, { familyId: input.familyId, payerUserId: first.payerUserId }),
  ]);
  if (!organization) return null;

  const built = buildTuitionReceiptPdfInput({
    payments,
    studentNameByChargeId,
    organization,
    payer: { name: contact?.name ?? "Family", email: contact?.payerEmail ?? null },
  });
  if (!built) return null;

  const { renderTuitionReceiptPdf } = await import("./render-tuition-receipt-pdf");
  return { bytes: await renderTuitionReceiptPdf(built.pdf), fileName: built.fileName };
}

/**
 * The receipt as an email attachment, or null if it could not be built. Never throws: a PDF
 * problem must not stop the receipt email itself.
 */
export async function buildTuitionReceiptPdfAttachment(
  admin: SupabaseClient,
  input: { organizationId: string; familyId: string | null; paymentIds: string[] },
): Promise<EmailAttachment | null> {
  if (!input.familyId) return null;
  try {
    const pdf = await buildTuitionReceiptPdf(admin, {
      familyId: input.familyId,
      paymentIds: input.paymentIds,
    });
    if (!pdf) return null;
    return { filename: pdf.fileName, content: pdf.bytes, contentType: "application/pdf" };
  } catch (error) {
    await reportOperationalError({
      supabase: admin,
      surface: "system",
      operation: "tuition.receipt_pdf.attachment",
      error: "Tuition receipt PDF could not be built.",
      organizationId: input.organizationId,
      entityType: "payment",
      entityId: input.paymentIds[0] ?? null,
      actor: { type: "system" },
      cause: error,
      metadata: { familyId: input.familyId, paymentIds: input.paymentIds },
    }).catch(() => undefined);
    return null;
  }
}
