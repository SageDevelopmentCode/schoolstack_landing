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

export type InvoiceEmailDelivery = {
  emailed: boolean;
  emailError: string | null;
  /** Addresses that threw or were rejected, even when another address succeeded. */
  failures: string[];
};

/** Whether a previous send of this charge actually delivered an email. */
export type InvoiceEmailOutcome = {
  emailed: boolean;
  emailError: string | null;
};

/**
 * Latest saved delivery for each charge. Charge status is written before the
 * email is attempted, so a missing row means delivery was not proven.
 * The newest invoice-sent event wins when a charge was sent more than once.
 */
export async function findInvoiceEmailOutcomes(
  supabase: SupabaseClient,
  chargeIds: string[],
): Promise<Map<string, InvoiceEmailOutcome>> {
  const ids = [...new Set(chargeIds.filter((id) => id.length > 0))];
  if (ids.length === 0) return new Map();

  const { data, error } = await supabase
    .from("activity_events")
    .select("entity_id, metadata, created_at")
    .eq("action", ACTIVITY_ACTIONS.TUITION_CHARGE_INVOICE_SENT)
    .in("entity_id", ids)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const byCharge = new Map<string, InvoiceEmailOutcome>();
  for (const row of data ?? []) {
    const id = typeof row.entity_id === "string" ? row.entity_id : "";
    if (!id || byCharge.has(id)) continue;
    const metadata =
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : null;
    if (!metadata || typeof metadata.emailed !== "boolean") continue;
    byCharge.set(id, {
      emailed: metadata.emailed,
      emailError: typeof metadata.emailError === "string" ? metadata.emailError : null,
    });
  }
  return byCharge;
}

export const INVOICE_EMAIL_NO_ADDRESS =
  "This family has no email address on file.";
export const INVOICE_EMAIL_FAILED = "The email service didn't accept the invoice.";

/**
 * Sends one invoice email per address and keeps going past a failure, so one bad
 * address can't hide the others. Returns the first reason when none went out,
 * and every address that failed even when another one succeeded.
 */
export async function deliverInvoiceEmails(
  emails: string[],
  send: (email: string) => Promise<{ ok: boolean }>,
): Promise<InvoiceEmailDelivery> {
  if (emails.length === 0) {
    return { emailed: false, emailError: INVOICE_EMAIL_NO_ADDRESS, failures: [] };
  }

  let emailed = false;
  const failures: string[] = [];
  for (const email of emails) {
    try {
      const result = await send(email);
      if (result.ok) emailed = true;
      else failures.push(INVOICE_EMAIL_FAILED);
    } catch (error) {
      failures.push(messageFromCause(error) ?? INVOICE_EMAIL_FAILED);
    }
  }

  return {
    emailed,
    emailError: emailed ? null : (failures[0] ?? INVOICE_EMAIL_FAILED),
    failures,
  };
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
  let delivery: InvoiceEmailDelivery = {
    emailed: false,
    emailError: INVOICE_EMAIL_NO_ADDRESS,
    failures: [],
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

  const { emailed, emailError, failures } = delivery;

  // A family with no address isn't an outage. A rejected address is, including
  // when another address on the same invoice still went out.
  if (
    (emailed && failures.length > 0) ||
    (!emailed && emailError !== INVOICE_EMAIL_NO_ADDRESS)
  ) {
    void reportOperationalError({
      supabase,
      surface: options?.context?.surface ?? "school_admin",
      organizationId: charge.organizationId,
      organizationName: org?.name ? String(org.name) : null,
      organizationSlug: orgSlug || null,
      operation: "tuition.invoice.email",
      error: failures.length > 0 ? failures.join("; ") : (emailError ?? INVOICE_EMAIL_FAILED),
      entityType: "tuition_charge",
      entityId: charge.id,
      metadata: {
        familyId: charge.familyId,
        recipients: emails.length,
        failed: failures.length,
      },
      actor: {
        type: options?.context?.actorType ?? "system",
        userId: options?.context?.actorUserId ?? null,
        email: options?.context?.actorEmail ?? null,
      },
    }).catch(() => undefined);
  }

  if (!options?.skip) {
    const changeSummary = summarizePaymentAction({
      kind: "invoice_sent",
      amountCents: charge.amountCents,
      chargeLabel: charge.label,
      familyName: family?.name ? String(family.name) : undefined,
      recipientEmail: emails[0] ?? undefined,
    });
    await logTuitionActivity(supabase, {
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
