import { formatInstantDateTimeInTimezone } from "@/lib/admissions/admissions-availability";
import type { ParentTuitionPaymentRecord } from "./payments";
import type { InvoiceKind } from "./types";
import { pickStripeStatusSourceForPayments } from "./stripe-provider-status-display";

export type TuitionPaymentReceiptLineItem = {
  studentName: string;
  chargeLabel: string;
  amountCents: number;
  enrollmentId: string | null;
  /** Set when this line paid a custom invoice. */
  invoiceKind?: InvoiceKind | null;
};

export type TuitionPaymentReceiptDetail = {
  paidAtLabel: string;
  paymentMethodLabel: string;
  lineItems: TuitionPaymentReceiptLineItem[];
  schoolAmountCents: number;
  processingFeeCents: number;
  totalPaidCents: number;
  lumpSumBreakdown?: {
    installmentCents: number;
    futureCents: number;
  };
  isCombined: boolean;
  studentNames: string[];
  enrollmentIds: string[];
  /** When set, parent receipt can show ACH Stripe status badge. */
  stripeStatusSource: Pick<
    ParentTuitionPaymentRecord,
    "paymentMethodType" | "stripeProviderStatus" | "status"
  > | null;
};

function formatPaidAtLabel(iso: string, timezone?: string): string {
  if (timezone) {
    return formatInstantDateTimeInTimezone(iso, timezone);
  }
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export function formatTuitionPaymentMethodLabel(
  payment: Pick<
    ParentTuitionPaymentRecord,
    "paymentMethodType" | "stripeCheckoutSessionId"
  >,
): string {
  if (payment.paymentMethodType === "card") return "Card";
  if (payment.paymentMethodType === "us_bank_account") return "Bank account";
  if (payment.stripeCheckoutSessionId) return "Paid online";
  return "Manual payment";
}

function resolvePaymentMethodLabel(
  payment: ParentTuitionPaymentRecord,
): string {
  return formatTuitionPaymentMethodLabel(payment);
}

export function resolveRelatedTuitionPayments(
  payments: ParentTuitionPaymentRecord[],
  paymentId: string,
): ParentTuitionPaymentRecord[] {
  const selected = payments.find((payment) => payment.id === paymentId);
  if (!selected) return [];

  if (selected.stripeCheckoutSessionId) {
    const grouped = payments.filter(
      (payment) =>
        payment.status === "succeeded" &&
        payment.stripeCheckoutSessionId === selected.stripeCheckoutSessionId,
    );
    if (grouped.length > 0) {
      return grouped;
    }
  }

  return selected.status === "succeeded" ? [selected] : [];
}

export function buildTuitionPaymentReceiptDetail(
  payments: ParentTuitionPaymentRecord[],
  options?: { organizationTimeZone?: string },
): TuitionPaymentReceiptDetail | null {
  const succeeded = payments.filter((payment) => payment.status === "succeeded");
  if (succeeded.length === 0) return null;

  const isCombined = succeeded.length > 1;

  const lineItems: TuitionPaymentReceiptLineItem[] = succeeded.map((payment) => ({
    studentName: payment.studentFirstName ?? "Student",
    chargeLabel: payment.label ?? "Tuition",
    amountCents: payment.amountCents,
    enrollmentId: payment.enrollmentId,
    invoiceKind: payment.invoiceKind ?? null,
  }));

  const schoolAmountCents = succeeded.reduce(
    (sum, payment) => sum + payment.amountCents,
    0,
  );
  const processingFeeCents = succeeded.reduce(
    (sum, payment) => sum + (payment.processingFeeCents ?? 0),
    0,
  );
  const totalPaidCents = succeeded.reduce(
    (sum, payment) => sum + (payment.chargedAmountCents ?? payment.amountCents),
    0,
  );

  const paidAt =
    succeeded
      .map((payment) => payment.paidAt)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? succeeded[0]!.createdAt;

  let lumpSumBreakdown: TuitionPaymentReceiptDetail["lumpSumBreakdown"];
  if (!isCombined) {
    const payment = succeeded[0]!;
    const installmentCents = payment.amountAppliedCents ?? payment.amountCents;
    const futureCents = payment.amountCents - installmentCents;
    if (futureCents > 0) {
      lumpSumBreakdown = { installmentCents, futureCents };
    }
  }

  const studentNames = [
    ...new Set(lineItems.map((item) => item.studentName)),
  ];
  const enrollmentIds = [
    ...new Set(
      succeeded
        .map((payment) => payment.enrollmentId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  return {
    paidAtLabel: formatPaidAtLabel(paidAt, options?.organizationTimeZone),
    paymentMethodLabel: resolvePaymentMethodLabel(succeeded[0]!),
    lineItems,
    schoolAmountCents,
    processingFeeCents,
    totalPaidCents,
    lumpSumBreakdown,
    isCombined,
    studentNames,
    enrollmentIds,
    stripeStatusSource: pickStripeStatusSourceForPayments(succeeded),
  };
}
