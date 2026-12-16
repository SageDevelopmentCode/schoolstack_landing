import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveApplicantContact } from "@/lib/admissions/application-notifications";
import {
  logNotificationFailure,
  logOutboundEmailSettledFailures,
} from "@/lib/admissions/notification-logging";
import { getOrganizationTimezone } from "@/lib/admissions/admissions-availability";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_TYPE_LABELS,
} from "@/lib/admissions/payment-records";
import {
  buildEmailNotificationContext,
  sendAchBankVerificationAdminNotification,
  sendPaymentReceivedAdminNotification,
  sendTuitionPaymentFailedAdminNotification,
  type PaymentReceivedAdminLineItem,
} from "@/lib/emails";
import { resolvePaymentNotificationEmails } from "@/lib/notifications/org-notification-settings";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import {
  getPaymentById,
  type PaymentRecord,
} from "@/lib/stripe/application-payments";
import { getRuntimeSiteUrl } from "@/lib/site";
import { notifyInvoicePaymentReceived } from "@/lib/discord";
import { getChargeById } from "@/lib/tuition/charges";
import { invoiceBadgeLabel, isCustomInvoice } from "@/lib/tuition/invoice-kind";
import type { TuitionCharge } from "@/lib/tuition/types";

/**
 * Admin email fields for a custom-invoice payment: the type reads "Invoice" or
 * "Tuition prepayment" (not "Tuition") and the button opens Tuition → Invoices.
 * Null for any other payment.
 */
export function invoiceAdminNotificationFields(
  charge: Pick<TuitionCharge, "chargeType" | "metadata"> | null,
  orgSlug: string,
  siteUrl: string = getRuntimeSiteUrl(),
): { paymentTypeLabel: string; paymentsAdminUrl: string; ctaLabel: string } | null {
  if (!charge || !isCustomInvoice(charge)) return null;
  return {
    paymentTypeLabel: invoiceBadgeLabel(charge.metadata.invoiceKind),
    paymentsAdminUrl: `${siteUrl}${schoolAdminPath(orgSlug, "my_school", "tuition")}?tab=invoices`,
    ctaLabel: "View invoices",
  };
}

export async function getStudentNameForCharge(
  admin: SupabaseClient,
  chargeId: string | null | undefined,
): Promise<string | null> {
  if (!chargeId) return null;

  const { data: charge, error: chargeError } = await admin
    .from("tuition_charges")
    .select("assignment_id")
    .eq("id", chargeId)
    .maybeSingle();

  if (chargeError) throw chargeError;
  if (!charge?.assignment_id) return null;

  const { data: assignment, error: assignmentError } = await admin
    .from("tuition_enrollment_assignments")
    .select("enrollment_id")
    .eq("id", charge.assignment_id)
    .maybeSingle();

  if (assignmentError) throw assignmentError;
  if (!assignment?.enrollment_id) return null;

  const { data: enrollment, error: enrollmentError } = await admin
    .from("enrollments")
    .select("student_id")
    .eq("id", assignment.enrollment_id)
    .maybeSingle();

  if (enrollmentError) throw enrollmentError;
  if (!enrollment?.student_id) return null;

  const { data: student, error: studentError } = await admin
    .from("students")
    .select("first_name, last_name")
    .eq("id", enrollment.student_id)
    .maybeSingle();

  if (studentError) throw studentError;
  if (!student) return null;

  const firstName =
    typeof student.first_name === "string" ? student.first_name.trim() : "";
  const lastName =
    typeof student.last_name === "string" ? student.last_name.trim() : "";
  const fullName = [firstName, lastName].filter(Boolean).join(" ");
  return fullName || "Student";
}

async function resolvePayerLabel(
  admin: SupabaseClient,
  payment: PaymentRecord,
): Promise<string> {
  if (payment.familyId) {
    const { data: family, error } = await admin
      .from("families")
      .select("name")
      .eq("id", payment.familyId)
      .maybeSingle();

    if (error) throw error;
    if (family?.name) return String(family.name);
  }

  if (payment.applicationId) {
    const { data: application, error } = await admin
      .from("applications")
      .select("family_id, created_by_user_id, primary_guardian_id")
      .eq("id", payment.applicationId)
      .maybeSingle();

    if (error) throw error;
    if (application) {
      const contact = await resolveApplicantContact(admin, application);
      if (contact?.displayName) return contact.displayName;
    }
  }

  return "Family";
}

async function buildAdminNotificationPayload(
  admin: SupabaseClient,
  payment: PaymentRecord,
  org: { name: string; slug: string },
  options?: {
    lineItems?: PaymentReceivedAdminLineItem[];
    charge?: TuitionCharge | null;
  },
) {
  const invoiceFields = options?.lineItems?.length
    ? null
    : invoiceAdminNotificationFields(options?.charge ?? null, String(org.slug));

  const paymentMethodLabel = payment.paymentMethodType
    ? PAYMENT_METHOD_LABELS[payment.paymentMethodType]
    : payment.paymentType === "tuition" && !payment.paymentMethodType
      ? "Manual"
      : "—";

  const studentName =
    options?.lineItems?.length === 1
      ? (options.lineItems[0]?.studentName ?? null)
      : await getStudentNameForCharge(admin, payment.tuitionChargeId);

  return {
    schoolName: String(org.name),
    paymentTypeLabel: PAYMENT_TYPE_LABELS[payment.paymentType],
    payerLabel: await resolvePayerLabel(admin, payment),
    amountCents: payment.amountCents,
    chargedAmountCents: payment.chargedAmountCents ?? payment.amountCents,
    processingFeeCents: payment.processingFeeCents,
    paymentMethodLabel,
    paidAt: payment.paidAt ?? new Date().toISOString(),
    studentName,
    chargeLabel: payment.label ?? null,
    lineItems: options?.lineItems,
    paymentsAdminUrl: `${getRuntimeSiteUrl()}${schoolAdminPath(String(org.slug), "admissions", "payments")}`,
    ...(invoiceFields ?? {}),
  };
}

export async function sendPaymentReceivedAdminNotifications(
  admin: SupabaseClient,
  paymentId: string,
): Promise<void> {
  try {
    const payment = await getPaymentById(admin, paymentId);
    if (!payment || payment.status !== "succeeded") {
      return;
    }

    const notifyEmails = await resolvePaymentNotificationEmails(
      admin,
      payment.organizationId,
    );
    if (notifyEmails.length === 0) {
      return;
    }

    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", payment.organizationId)
      .maybeSingle();

    if (orgError) throw orgError;
    if (!org?.slug) {
      console.warn(
        "Payment received admin notification: organization not found",
        paymentId,
      );
      return;
    }

    const organizationTimeZone = await getOrganizationTimezone(
      admin,
      payment.organizationId,
    );
    const charge = payment.tuitionChargeId
      ? await getChargeById(admin, payment.tuitionChargeId)
      : null;
    const payload = await buildAdminNotificationPayload(admin, payment, org, { charge });
    const adminEmailContext = buildEmailNotificationContext({
      organizationId: payment.organizationId,
      organizationSlug: String(org.slug),
      surface: "web",
      entityType: "payment",
      entityId: paymentId,
    });

    const adminResults = await Promise.allSettled(
      notifyEmails.map((email) =>
        sendPaymentReceivedAdminNotification({
          email,
          ...payload,
          organizationTimeZone,
          notificationContext: adminEmailContext,
        }),
      ),
    );
    await logOutboundEmailSettledFailures(
      admin,
      {
        organizationId: payment.organizationId,
        operation: "payment_received_admin_notification_email",
        entityType: "payment",
        entityId: paymentId,
      },
      adminResults,
    );
  } catch (error) {
    console.error("Payment received admin notifications failed:", paymentId, error);
  }
}

/**
 * Posts "💳 Invoice paid" to the payments Discord channel when a family pays a
 * custom invoice. No-op for any other charge. Never throws: a Discord outage must
 * not fail the payment webhook.
 */
export async function notifyInvoicePaymentDiscord(
  admin: SupabaseClient,
  payment: PaymentRecord,
  charge: TuitionCharge | null,
  deps: { logFailure?: typeof logNotificationFailure } = {},
): Promise<void> {
  if (!charge || !isCustomInvoice(charge) || payment.status !== "succeeded") return;
  const logFailure = deps.logFailure ?? logNotificationFailure;
  try {
    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", payment.organizationId)
      .maybeSingle();
    if (orgError) throw orgError;

    await notifyInvoicePaymentReceived({
      schoolName: org?.name ? String(org.name) : "School",
      schoolSlug: org?.slug ? String(org.slug) : undefined,
      payerLabel: await resolvePayerLabel(admin, payment),
      studentName: await getStudentNameForCharge(admin, charge.id),
      invoiceLabel: charge.label,
      kindLabel: invoiceBadgeLabel(charge.metadata.invoiceKind),
      amountCents: payment.amountCents,
      chargedAmountCents: payment.chargedAmountCents ?? payment.amountCents,
      paymentMethodType: payment.paymentMethodType,
      paymentId: payment.id,
      chargeId: charge.id,
      paidAt: payment.paidAt,
    });
  } catch (error) {
    await logFailure(admin, {
      organizationId: payment.organizationId,
      operation: "invoice_payment_discord",
      error,
      entityType: "payment",
      entityId: payment.id,
      metadata: { chargeId: charge.id },
    }).catch(() => undefined);
  }
}

export async function sendTuitionPaymentFailedAdminNotifications(
  admin: SupabaseClient,
  input: {
    payment: PaymentRecord;
    settlementFailure: boolean;
    chargeReopened?: boolean;
    familyEmailSent: boolean;
  },
): Promise<void> {
  try {
    const { payment } = input;
    if (payment.paymentType !== "tuition") return;

    const notifyEmails = await resolvePaymentNotificationEmails(
      admin,
      payment.organizationId,
    );
    if (notifyEmails.length === 0) return;

    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", payment.organizationId)
      .maybeSingle();

    if (orgError) throw orgError;
    if (!org?.slug) return;

    const studentName = await getStudentNameForCharge(admin, payment.tuitionChargeId);
    const payerLabel = await resolvePayerLabel(admin, payment);
    const financesAdminUrl = `${getRuntimeSiteUrl()}${schoolAdminPath(String(org.slug), "finances", "transactions")}`;
    const adminEmailContext = buildEmailNotificationContext({
      organizationId: payment.organizationId,
      organizationSlug: String(org.slug),
      surface: "web",
      entityType: "payment",
      entityId: payment.id,
    });

    const adminResults = await Promise.allSettled(
      notifyEmails.map((email) =>
        sendTuitionPaymentFailedAdminNotification({
          email,
          schoolName: String(org.name),
          payerLabel,
          studentName,
          chargeLabel: payment.label ?? "Tuition",
          amountCents: payment.amountCents,
          settlementFailure: input.settlementFailure,
          chargeReopened: input.chargeReopened,
          familyEmailSent: input.familyEmailSent,
          financesAdminUrl,
          notificationContext: adminEmailContext,
        }),
      ),
    );
    await logOutboundEmailSettledFailures(
      admin,
      {
        organizationId: payment.organizationId,
        operation: "tuition_payment_failed_admin_notification_email",
        entityType: "payment",
        entityId: payment.id,
      },
      adminResults.map((result) =>
        result.status === "fulfilled"
          ? { status: "fulfilled" as const, value: { ok: result.value.success } }
          : result,
      ),
    );
  } catch (error) {
    console.error(
      "Tuition payment failed admin notifications error:",
      input.payment.id,
      error,
    );
  }
}

export async function sendAchBankVerificationAdminNotifications(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    payments: PaymentRecord[];
    payerLabel: string;
    familyEmailSent: boolean;
  },
): Promise<void> {
  try {
    const payments = input.payments.filter(Boolean);
    if (payments.length === 0) return;

    const notifyEmails = await resolvePaymentNotificationEmails(
      admin,
      input.organizationId,
    );
    if (notifyEmails.length === 0) return;

    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", input.organizationId)
      .maybeSingle();

    if (orgError) throw orgError;
    if (!org?.slug) return;

    const firstPayment = payments[0]!;
    const lineItems: PaymentReceivedAdminLineItem[] = [];
    for (const payment of payments) {
      lineItems.push({
        label: payment.label ?? PAYMENT_TYPE_LABELS[payment.paymentType],
        amountCents: payment.amountCents,
        studentName: await getStudentNameForCharge(admin, payment.tuitionChargeId),
      });
    }

    const financesAdminUrl = `${getRuntimeSiteUrl()}${schoolAdminPath(String(org.slug), "finances", "transactions")}`;
    const adminEmailContext = buildEmailNotificationContext({
      organizationId: input.organizationId,
      organizationSlug: String(org.slug),
      surface: "web",
      entityType: "payment",
      entityId: firstPayment.id,
    });

    const results = await Promise.allSettled(
      notifyEmails.map((email) =>
        sendAchBankVerificationAdminNotification({
          email,
          schoolName: String(org.name),
          paymentTypeLabel: PAYMENT_TYPE_LABELS[firstPayment.paymentType],
          payerLabel: input.payerLabel,
          familyEmailSent: input.familyEmailSent,
          lineItems,
          financesAdminUrl,
          notificationContext: adminEmailContext,
        }),
      ),
    );

    const failures = results.filter(
      (result) =>
        result.status === "rejected" ||
        (result.status === "fulfilled" && !result.value.success),
    );
    if (failures.length > 0) {
      const { logNotificationFailure } = await import(
        "@/lib/admissions/notification-logging"
      );
      await logNotificationFailure(admin, {
        organizationId: input.organizationId,
        operation: "ach_bank_verification_admin_email",
        error: `${failures.length} admin email(s) failed`,
        entityType: "payment",
        entityId: firstPayment.id,
      });
    }
  } catch (error) {
    console.error(
      "ACH bank verification admin notifications failed:",
      input.payments.map((p) => p.id).join(","),
      error,
    );
  }
}

export async function sendCombinedPaymentReceivedAdminNotifications(
  admin: SupabaseClient,
  input: {
    paymentIds: string[];
  },
): Promise<void> {
  try {
    const payments = (
      await Promise.all(input.paymentIds.map((id) => getPaymentById(admin, id)))
    ).filter(
      (payment): payment is PaymentRecord =>
        payment != null && payment.status === "succeeded",
    );

    if (payments.length === 0) return;

    const firstPayment = payments[0];
    const notifyEmails = await resolvePaymentNotificationEmails(
      admin,
      firstPayment.organizationId,
    );
    if (notifyEmails.length === 0) {
      return;
    }

    const { data: org, error: orgError } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", firstPayment.organizationId)
      .maybeSingle();

    if (orgError) throw orgError;
    if (!org?.slug) {
      console.warn(
        "Combined payment received admin notification: organization not found",
        input.paymentIds.join(","),
      );
      return;
    }

    const lineItems: PaymentReceivedAdminLineItem[] = [];
    for (const payment of payments) {
      lineItems.push({
        label: payment.label ?? "Tuition",
        amountCents: payment.amountCents,
        studentName: await getStudentNameForCharge(admin, payment.tuitionChargeId),
      });
    }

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

    const organizationTimeZone = await getOrganizationTimezone(
      admin,
      firstPayment.organizationId,
    );
    const payload = await buildAdminNotificationPayload(admin, firstPayment, org, {
      lineItems,
    });
    const adminEmailContext = buildEmailNotificationContext({
      organizationId: firstPayment.organizationId,
      organizationSlug: String(org.slug),
      surface: "web",
      entityType: "payment",
      entityId: input.paymentIds[0] ?? firstPayment.id,
    });

    await Promise.allSettled(
      notifyEmails.map((email) =>
        sendPaymentReceivedAdminNotification({
          email,
          ...payload,
          amountCents,
          chargedAmountCents,
          processingFeeCents,
          studentName: null,
          chargeLabel: null,
          organizationTimeZone,
          notificationContext: adminEmailContext,
        }),
      ),
    );
  } catch (error) {
    console.error(
      "Combined payment received admin notifications failed:",
      input.paymentIds.join(","),
      error,
    );
  }
}
