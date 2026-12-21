import type { SupabaseClient } from "@supabase/supabase-js";
import { logOutboundEmailSettledFailures } from "@/lib/admissions/notification-logging";
import { PAYMENT_METHOD_LABELS } from "@/lib/admissions/payment-records";
import {
  formatInstantDateTimeInTimezone,
  getOrganizationTimezone,
} from "@/lib/admissions/admissions-availability";
import {
  buildEmailNotificationContext,
  buildTuitionAutopayConfirmationHtml,
  sendTuitionAutopayConfirmationEmail,
  sendTuitionPaymentReceiptEmail,
  type TuitionPaymentReceiptInvoiceDetail,
  type TuitionPaymentReceiptLineItem,
} from "@/lib/emails";
import {
  getPaymentById,
  type PaymentRecord,
} from "@/lib/stripe/application-payments";
import { getRuntimeSiteUrl } from "@/lib/site";
import { getChargeById } from "./charges";
import { getStudentNamesByChargeIds, resolvePayerContact } from "./receipt-people";
import { buildTuitionReceiptPdfAttachment } from "./receipt-pdf/tuition-receipt-pdf";
import {
  INVOICE_KIND_LABELS,
  isCustomInvoice,
  isTuitionPrepaymentInvoice,
} from "./invoice-kind";
import type { SettleTuitionPaymentResult } from "./payment-settlement";
import type { TuitionCharge } from "./types";

function buildBillingUrl(orgSlug: string): string {
  return `${getRuntimeSiteUrl()}/school/${orgSlug}/parent/billing`;
}

function paymentMethodLabel(
  payment: PaymentRecord,
  manual = false,
): string {
  if (manual) return "Manual payment";
  if (!payment.paymentMethodType) return "—";
  return PAYMENT_METHOD_LABELS[payment.paymentMethodType];
}

function lumpSumBreakdownFromSettleResult(
  settleResult?: SettleTuitionPaymentResult,
) {
  if (!settleResult || settleResult.surplusCents <= 0) return undefined;

  return {
    installmentCents: settleResult.appliedCents,
    futureCents: settleResult.surplusCents,
    redistributed: settleResult.redistributed,
  };
}

export function invoiceReceiptDetail(
  charge: TuitionCharge,
): TuitionPaymentReceiptInvoiceDetail | null {
  if (!isCustomInvoice(charge)) return null;
  const kind = charge.metadata.invoiceKind ?? "incidental";
  return {
    kindLabel: INVOICE_KIND_LABELS[kind],
    description: charge.metadata.description ?? null,
    appliedToTuition: isTuitionPrepaymentInvoice(charge),
  };
}

async function loadOrganization(
  admin: SupabaseClient,
  organizationId: string,
): Promise<{ name: string; slug: string } | null> {
  const { data: org, error: orgError } = await admin
    .from("organizations")
    .select("name, slug")
    .eq("id", organizationId)
    .maybeSingle();

  if (orgError) throw orgError;
  if (!org?.slug) return null;

  return {
    name: String(org.name),
    slug: String(org.slug),
  };
}

export async function sendTuitionPaymentReceiptNotifications(
  admin: SupabaseClient,
  paymentId: string,
  options?: {
    settleResult?: SettleTuitionPaymentResult;
    manual?: boolean;
  },
): Promise<void> {
  try {
    const payment = await getPaymentById(admin, paymentId);
    if (
      !payment ||
      payment.status !== "succeeded" ||
      payment.paymentType !== "tuition"
    ) {
      return;
    }

    const org = await loadOrganization(admin, payment.organizationId);
    if (!org) {
      console.warn("Tuition receipt: organization not found", paymentId);
      return;
    }

    const contact = await resolvePayerContact(admin, {
      familyId: payment.familyId,
      payerUserId: payment.payerUserId,
    });

    if (!contact) {
      console.warn("Tuition receipt: no payer contact", paymentId);
      return;
    }

    const studentNameByChargeId = payment.tuitionChargeId
      ? await getStudentNamesByChargeIds(admin, [payment.tuitionChargeId])
      : new Map<string, string>();

    const studentName = payment.tuitionChargeId
      ? studentNameByChargeId.get(payment.tuitionChargeId)
      : undefined;

    const paidCharge = payment.tuitionChargeId
      ? await getChargeById(admin, payment.tuitionChargeId)
      : null;
    const invoice = paidCharge ? invoiceReceiptDetail(paidCharge) : null;

    const chargedAmountCents =
      payment.chargedAmountCents ?? payment.amountCents;
    const paidAt = payment.paidAt ?? new Date().toISOString();
    const organizationTimeZone = await getOrganizationTimezone(
      admin,
      payment.organizationId,
    );
    const pdfAttachment = await buildTuitionReceiptPdfAttachment(admin, {
      organizationId: payment.organizationId,
      familyId: payment.familyId,
      paymentIds: [paymentId],
    });

    const receiptResults = await Promise.allSettled(
      contact.emails.map((email) =>
        sendTuitionPaymentReceiptEmail({
          email,
          name: contact.name,
          schoolName: org.name,
          billingUrl: buildBillingUrl(org.slug),
          paidAt,
          organizationTimeZone,
          paymentMethodLabel: paymentMethodLabel(payment, options?.manual),
          amountCents: payment.amountCents,
          chargedAmountCents,
          processingFeeCents: payment.processingFeeCents,
          studentName,
          chargeLabel: payment.label ?? "Tuition",
          lumpSumBreakdown: lumpSumBreakdownFromSettleResult(options?.settleResult),
          invoice,
          pdfAttachment,
          notificationContext: buildEmailNotificationContext({
            organizationId: payment.organizationId,
            organizationSlug: org.slug,
            surface: "web",
            entityType: "payment",
            entityId: paymentId,
          }),
        }),
      ),
    );
    await logOutboundEmailSettledFailures(
      admin,
      {
        organizationId: payment.organizationId,
        operation: "tuition_payment_receipt_email",
        entityType: "payment",
        entityId: paymentId,
      },
      receiptResults,
    );
  } catch (error) {
    console.error("Tuition payment receipt notification failed:", paymentId, error);
  }
}

export async function sendCombinedTuitionPaymentReceiptNotifications(
  admin: SupabaseClient,
  input: {
    checkoutSessionId: string;
    paymentIds: string[];
  },
): Promise<void> {
  try {
    const payments = (
      await Promise.all(input.paymentIds.map((id) => getPaymentById(admin, id)))
    ).filter(
      (payment): payment is PaymentRecord =>
        payment != null &&
        payment.status === "succeeded" &&
        payment.paymentType === "tuition",
    );

    if (payments.length === 0) return;

    const firstPayment = payments[0];
    const org = await loadOrganization(admin, firstPayment.organizationId);
    if (!org) {
      console.warn(
        "Combined tuition receipt: organization not found",
        input.checkoutSessionId,
      );
      return;
    }

    const contact = await resolvePayerContact(admin, {
      familyId: firstPayment.familyId,
      payerUserId: firstPayment.payerUserId,
    });

    if (!contact) {
      console.warn(
        "Combined tuition receipt: no payer contact",
        input.checkoutSessionId,
      );
      return;
    }

    const chargeIds = payments
      .map((payment) => payment.tuitionChargeId)
      .filter((id): id is string => Boolean(id));

    const studentNameByChargeId = await getStudentNamesByChargeIds(
      admin,
      chargeIds,
    );

    const combinedLineItems: TuitionPaymentReceiptLineItem[] = payments.map(
      (payment) => ({
        studentName: payment.tuitionChargeId
          ? (studentNameByChargeId.get(payment.tuitionChargeId) ?? "Student")
          : "Student",
        chargeLabel: payment.label ?? "Tuition",
        amountCents: payment.amountCents,
      }),
    );

    const amountCents = payments.reduce(
      (sum, payment) => sum + payment.amountCents,
      0,
    );
    const chargedAmountCents = payments.reduce(
      (sum, payment) =>
        sum + (payment.chargedAmountCents ?? payment.amountCents),
      0,
    );
    const processingFeeCents = payments.reduce(
      (sum, payment) => sum + (payment.processingFeeCents ?? 0),
      0,
    );

    const paidAt =
      payments
        .map((payment) => payment.paidAt)
        .filter((value): value is string => Boolean(value))
        .sort()
        .at(-1) ?? new Date().toISOString();

    const paymentMethodType = firstPayment.paymentMethodType;
    const organizationTimeZone = await getOrganizationTimezone(
      admin,
      firstPayment.organizationId,
    );
    const pdfAttachment = await buildTuitionReceiptPdfAttachment(admin, {
      organizationId: firstPayment.organizationId,
      familyId: firstPayment.familyId,
      paymentIds: payments.map((payment) => payment.id),
    });

    await Promise.all(
      contact.emails.map((email) =>
        sendTuitionPaymentReceiptEmail({
          email,
          name: contact.name,
          schoolName: org.name,
          billingUrl: buildBillingUrl(org.slug),
          paidAt,
          organizationTimeZone,
          paymentMethodLabel: paymentMethodType
            ? PAYMENT_METHOD_LABELS[paymentMethodType]
            : "—",
          amountCents,
          chargedAmountCents,
          processingFeeCents: processingFeeCents > 0 ? processingFeeCents : null,
          combinedLineItems,
          pdfAttachment,
          notificationContext: buildEmailNotificationContext({
            organizationId: firstPayment.organizationId,
            organizationSlug: org.slug,
            surface: "web",
            entityType: "payment",
            entityId: input.checkoutSessionId,
          }),
        }),
      ),
    );
  } catch (error) {
    console.error(
      "Combined tuition payment receipt notification failed:",
      input.checkoutSessionId,
      error,
    );
  }
}

export type AutopayConfirmationFamilyResult = {
  familyId: string;
  paymentIds: string[];
  recipients: string[];
  sent: string[];
  failed: string[];
};

export type AutopayConfirmationResult = {
  families: AutopayConfirmationFamilyResult[];
  skippedPaymentIds: Array<{ paymentId: string; reason: string }>;
};

export type AutopayConfirmationDeps = {
  loadPayment?: typeof getPaymentById;
  loadOrganization?: typeof loadOrganization;
  loadOrganizationTimezone?: typeof getOrganizationTimezone;
  resolveContact?: typeof resolvePayerContact;
  loadStudentNames?: typeof getStudentNamesByChargeIds;
  loadChargeDueDates?: typeof getChargeDueDates;
  sendEmail?: typeof sendTuitionAutopayConfirmationEmail;
  buildPdfAttachment?: typeof buildTuitionReceiptPdfAttachment;
};

async function getChargeDueDates(
  admin: SupabaseClient,
  chargeIds: string[],
): Promise<string[]> {
  if (chargeIds.length === 0) return [];
  const { data, error } = await admin
    .from("tuition_charges")
    .select("due_date")
    .in("id", chargeIds);
  if (error) throw error;
  return (data ?? [])
    .map((row) => (typeof row.due_date === "string" ? row.due_date : null))
    .filter((value): value is string => Boolean(value));
}

function monthLabelFromDueDates(dueDates: string[]): string {
  const earliest = [...dueDates].sort()[0];
  if (!earliest) return "this month";
  return new Date(`${earliest}T12:00:00Z`).toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
}

function autopayPaymentMethodLabel(payment: PaymentRecord): string {
  if (payment.paymentMethodType === "us_bank_account") return "Bank account (ACH)";
  if (payment.paymentMethodType === "card") return "Card";
  return "—";
}

export async function sendAutopayConfirmationNotifications(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    paymentIds: string[];
    showDisregardNote?: boolean;
  },
  deps: AutopayConfirmationDeps = {},
): Promise<AutopayConfirmationResult> {
  const loadPayment = deps.loadPayment ?? getPaymentById;
  const loadOrg = deps.loadOrganization ?? loadOrganization;
  const loadTimezone = deps.loadOrganizationTimezone ?? getOrganizationTimezone;
  const resolveContact = deps.resolveContact ?? resolvePayerContact;
  const loadStudentNames = deps.loadStudentNames ?? getStudentNamesByChargeIds;
  const loadDueDates = deps.loadChargeDueDates ?? getChargeDueDates;
  const sendEmail = deps.sendEmail ?? sendTuitionAutopayConfirmationEmail;
  const buildPdf = deps.buildPdfAttachment ?? buildTuitionReceiptPdfAttachment;

  const org = await loadOrg(admin, input.organizationId);
  if (!org) throw new Error("Organization not found.");

  const organizationTimeZone = await loadTimezone(admin, input.organizationId);

  const skippedPaymentIds: AutopayConfirmationResult["skippedPaymentIds"] = [];
  const paymentsByFamily = new Map<string, PaymentRecord[]>();

  for (const paymentId of [...new Set(input.paymentIds)]) {
    const payment = await loadPayment(admin, paymentId);
    let reason: string | null = null;
    if (!payment) reason = "not_found";
    else if (payment.organizationId !== input.organizationId) reason = "other_organization";
    else if (payment.paymentType !== "tuition") reason = "not_tuition";
    else if (payment.status !== "succeeded") reason = `status_${payment.status}`;
    else if (!payment.familyId) reason = "no_family";

    if (reason || !payment?.familyId) {
      skippedPaymentIds.push({ paymentId, reason: reason ?? "no_family" });
      continue;
    }

    const familyPayments = paymentsByFamily.get(payment.familyId) ?? [];
    familyPayments.push(payment);
    paymentsByFamily.set(payment.familyId, familyPayments);
  }

  const families: AutopayConfirmationFamilyResult[] = [];

  for (const [familyId, payments] of paymentsByFamily) {
    const paymentIds = payments.map((payment) => payment.id);
    const contact = await resolveContact(admin, {
      familyId,
      payerUserId: payments[0]?.payerUserId ?? null,
    });

    if (!contact) {
      families.push({ familyId, paymentIds, recipients: [], sent: [], failed: [] });
      continue;
    }

    const chargeIds = payments
      .map((payment) => payment.tuitionChargeId)
      .filter((id): id is string => Boolean(id));
    const [studentNameByChargeId, dueDates] = await Promise.all([
      loadStudentNames(admin, chargeIds),
      loadDueDates(admin, chargeIds),
    ]);
    const periodLabel = monthLabelFromDueDates(dueDates);

    const lineItems: TuitionPaymentReceiptLineItem[] = payments.map((payment) => ({
      studentName: payment.tuitionChargeId
        ? (studentNameByChargeId.get(payment.tuitionChargeId) ?? "Student")
        : "Student",
      chargeLabel: payment.label ?? "Tuition",
      amountCents: payment.amountCents,
    }));
    const amountCents = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
    const chargedAmountCents = payments.reduce(
      (sum, payment) => sum + (payment.chargedAmountCents ?? payment.amountCents),
      0,
    );
    const processingFeeCents = payments.reduce(
      (sum, payment) => sum + (payment.processingFeeCents ?? 0),
      0,
    );
    const paidAt =
      payments
        .map((payment) => payment.paidAt)
        .filter((value): value is string => Boolean(value))
        .sort()
        .at(-1) ?? new Date().toISOString();

    const htmlInput = {
      name: contact.name,
      schoolName: org.name,
      billingUrl: buildBillingUrl(org.slug),
      periodLabel,
      paidAtLabel: formatInstantDateTimeInTimezone(paidAt, organizationTimeZone),
      paymentMethodLabel: autopayPaymentMethodLabel(payments[0]!),
      lineItems,
      amountCents,
      chargedAmountCents,
      processingFeeCents: processingFeeCents > 0 ? processingFeeCents : null,
      showDisregardNote: input.showDisregardNote ?? true,
    };
    const html = buildTuitionAutopayConfirmationHtml(htmlInput);
    const pdfAttachment = await buildPdf(admin, {
      organizationId: input.organizationId,
      familyId,
      paymentIds,
    });
    const htmlWithPdf = pdfAttachment
      ? buildTuitionAutopayConfirmationHtml({ ...htmlInput, pdfAttached: true })
      : undefined;

    const sent: string[] = [];
    const failed: string[] = [];
    for (const to of contact.emails) {
      const result = await sendEmail({
        to,
        schoolName: org.name,
        periodLabel,
        html,
        htmlWithPdf,
        pdfAttachment,
        notificationContext: buildEmailNotificationContext({
          organizationId: input.organizationId,
          organizationSlug: org.slug,
          surface: "system",
          entityType: "family",
          entityId: familyId,
        }),
      });
      (result.ok ? sent : failed).push(to);
    }

    families.push({ familyId, paymentIds, recipients: contact.emails, sent, failed });
  }

  return { families, skippedPaymentIds };
}
