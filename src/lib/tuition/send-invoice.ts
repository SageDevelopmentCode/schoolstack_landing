import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildEmailNotificationContext,
  buildTuitionInvoiceHtml,
  sendTuitionInvoiceEmail,
} from "@/lib/emails";
import { getRuntimeSiteUrl } from "@/lib/site";
import { messageFromCause } from "@/lib/api/error-serialization";
import { reportOperationalError } from "@/lib/operational-errors";
import { loadFamilyNotificationEmails } from "@/lib/notifications/family-notification-emails";
import { getChargeById, markChargeSent } from "./charges";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { formatCents } from "./pricing";
import { getStudentNameForCharge } from "./tuition-charge-student";
import {
  ACTIVITY_ACTIONS,
  logTuitionActivity,
  summarizePaymentAction,
  type TuitionActivityOptions,
} from "./tuition-activity";
import type { TuitionCharge } from "./types";

/**
 * Parent billing link for an invoice email. Uses the public site even in local
 * dev, because the outbound-email guard refuses any email with a localhost link.
 */
export function buildTuitionBillingDeepLink(
  orgSlug: string,
  chargeId: string,
  siteUrl = getRuntimeSiteUrl(),
): string {
  return `${siteUrl}/school/${orgSlug}/parent/billing?charge=${chargeId}`;
}

export type SendTuitionInvoiceResult = {
  charge: TuitionCharge;
  emailed: boolean;
  /** Why no email went out, in words an admin can act on. Null when one did. */
  emailError: string | null;
};

export const INVOICE_EMAIL_NO_ADDRESS =
  "This family has no email address on file.";
export const INVOICE_EMAIL_FAILED = "The email service didn't accept the invoice.";

/**
 * Sends one invoice email per address and keeps going past a failure, so one bad
 * address can't hide the others. Returns the first reason when none went out.
 */
export async function deliverInvoiceEmails(
  emails: string[],
  send: (email: string) => Promise<{ ok: boolean }>,
): Promise<{ emailed: boolean; emailError: string | null }> {
  if (emails.length === 0) {
    return { emailed: false, emailError: INVOICE_EMAIL_NO_ADDRESS };
  }

  let emailed = false;
  let firstError: string | null = null;
  for (const email of emails) {
    try {
      const result = await send(email);
      if (result.ok) emailed = true;
      else firstError ??= INVOICE_EMAIL_FAILED;
    } catch (error) {
      firstError ??= messageFromCause(error) ?? INVOICE_EMAIL_FAILED;
    }
  }

  return { emailed, emailError: emailed ? null : firstError };
}

export async function sendTuitionInvoice(
  supabase: SupabaseClient,
  chargeId: string,
  options?: TuitionActivityOptions,
): Promise<SendTuitionInvoiceResult> {
  const charge = await getChargeById(supabase, chargeId);
  if (!charge) {
    throw new Error("Charge not found.");
  }

  if (charge.status === "paid" || charge.status === "void" || charge.status === "waived") {
    throw new Error("This charge cannot be sent as an invoice.");
  }

  const updated = await markChargeSent(supabase, charge.id);

  const [{ data: family, error: familyError }, { data: org, error: orgError }] =
    await Promise.all([
      supabase
        .from("families")
        .select("name")
        .eq("id", charge.familyId)
        .maybeSingle(),
      supabase
        .from("organizations")
        .select("name, slug")
        .eq("id", charge.organizationId)
        .maybeSingle(),
    ]);

  if (familyError) throw familyError;
  if (orgError) throw orgError;

  const emails = await loadFamilyNotificationEmails(supabase, charge.familyId);
  const orgSlug = String(org?.slug ?? "");
  const schoolName = String(org?.name ?? "Your school");
  let delivery: { emailed: boolean; emailError: string | null } = {
    emailed: false,
    emailError: INVOICE_EMAIL_NO_ADDRESS,
  };

  if (emails.length > 0 && orgSlug) {
    const billingUrl = buildTuitionBillingDeepLink(orgSlug, charge.id);
    const customInvoice = charge.chargeType === "invoice";
    const html = buildTuitionInvoiceHtml({
      familyName: String(family?.name ?? "Family"),
      schoolName,
      chargeLabel: charge.label,
      // Custom invoices can carry cents ($12.50 for a field trip); tuition rounds to dollars.
      amountDue: customInvoice
        ? formatFeeAmount(charge.amountCents - charge.paidCents)
        : formatCents(charge.amountCents),
      dueDate: charge.dueDate,
      billingUrl,
      customInvoice,
      description: customInvoice ? (charge.metadata.description ?? null) : null,
      studentName: customInvoice
        ? await getStudentNameForCharge(supabase, charge.id)
        : null,
    });

    delivery = await deliverInvoiceEmails(emails, (email) =>
      sendTuitionInvoiceEmail({
        to: email,
        schoolName,
        html,
        notificationContext: buildEmailNotificationContext({
          organizationId: charge.organizationId,
          organizationSlug: orgSlug,
          surface: "web",
          entityType: "tuition_charge",
          entityId: charge.id,
        }),
      }),
    );
  }

  const { emailed, emailError } = delivery;

  // A family with no address isn't an outage; anything else is worth a look.
  if (!emailed && emailError !== INVOICE_EMAIL_NO_ADDRESS) {
    void reportOperationalError({
      supabase,
      surface: options?.context?.surface ?? "school_admin",
      organizationId: charge.organizationId,
      organizationName: org?.name ? String(org.name) : null,
      organizationSlug: orgSlug || null,
      operation: "tuition.invoice.email",
      error: emailError ?? INVOICE_EMAIL_FAILED,
      entityType: "tuition_charge",
      entityId: charge.id,
      metadata: { familyId: charge.familyId, recipients: emails.length },
      actor: {
        type: options?.context?.actorType ?? "system",
        userId: options?.context?.actorUserId ?? null,
        email: options?.context?.actorEmail ?? null,
      },
    });
  }

  if (!options?.skip) {
    const changeSummary = summarizePaymentAction({
      kind: "invoice_sent",
      amountCents: charge.amountCents,
      chargeLabel: charge.label,
      familyName: family?.name ? String(family.name) : undefined,
      recipientEmail: emails[0] ?? undefined,
    });
    void logTuitionActivity(supabase, {
      organizationId: charge.organizationId,
      action: ACTIVITY_ACTIONS.TUITION_CHARGE_INVOICE_SENT,
      entityType: "tuition_charge",
      entityId: charge.id,
      summary: `Sent invoice for “${charge.label}”`,
      changeSummary,
      logWhenEmpty: true,
      metadata: {
        familyId: charge.familyId,
        emailed,
        emailError,
      },
      context: options?.context,
    });
  }

  return { charge: updated, emailed, emailError };
}
