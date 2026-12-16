import { chargeRemainingCents } from "./billing-splits";
import {
  formatBillingDueDate,
  formatDueCountdown,
} from "./due-date-display";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { formatCents } from "./pricing";
import type { TuitionCharge } from "./types";

export type ChargeStatusBadgeTone =
  | "success"
  | "neutral"
  | "info"
  | "accent"
  | "warning"
  | "danger";

export type AdminChargeChipTone =
  | "success"
  | "warning"
  | "alert"
  | "info"
  | "purple";

export function adminChipToneFromChargeBadge(
  tone: ChargeStatusBadgeTone,
): AdminChargeChipTone {
  switch (tone) {
    case "success":
      return "success";
    case "warning":
      return "warning";
    case "danger":
      return "alert";
    case "accent":
      return "purple";
    case "info":
    case "neutral":
      return "info";
    default: {
      tone satisfies never;
      return "info";
    }
  }
}

export type ChargeStatusBadge = {
  label: string;
  tone: ChargeStatusBadgeTone;
};

export function formatParentChargeStatusBadge(
  charge: TuitionCharge,
  options?: { pendingCheckoutPayment?: boolean },
): ChargeStatusBadge {
  if (options?.pendingCheckoutPayment) {
    return { label: "PROCESSING", tone: "info" };
  }

  if (charge.status === "waived") {
    return { label: "WAIVED", tone: "neutral" };
  }

  if (charge.chargeType === "late_fee") {
    return { label: "LATE FEE", tone: "warning" };
  }

  switch (charge.status) {
    case "paid":
      return { label: "PAID", tone: "success" };
    case "overdue":
      return { label: "OVERDUE", tone: "danger" };
    case "scheduled":
      return { label: "SCHEDULED", tone: "info" };
    case "sent":
      return { label: "SENT", tone: "accent" };
    case "void":
      return { label: "VOID", tone: "neutral" };
    default: {
      charge.status satisfies never;
      return { label: "UNKNOWN", tone: "neutral" };
    }
  }
}

export function formatParentChargeDueLine(
  charge: TuitionCharge,
  todayIso?: string,
): string {
  if (charge.status === "paid") {
    const paidDate = charge.paidAt
      ? formatBillingDueDate(charge.paidAt.slice(0, 10))
      : formatBillingDueDate(charge.dueDate);
    return `Paid ${paidDate}`;
  }

  if (charge.status === "waived") {
    const waivedDate = formatBillingDueDate(charge.updatedAt.slice(0, 10));
    return `Waived ${waivedDate}`;
  }

  const dueDateLabel = formatBillingDueDate(charge.dueDate);
  const countdown = formatDueCountdown(charge.dueDate, todayIso);

  if (charge.status === "overdue" || countdown.urgency === "overdue") {
    return `Due ${dueDateLabel} (${countdown.label})`;
  }

  return `Due ${dueDateLabel} (${countdown.label})`;
}

/** Tuition amounts show whole dollars; custom invoices keep their cents ($12.50). */
export function formatChargeMoney(
  charge: Pick<TuitionCharge, "chargeType">,
  cents: number,
): string {
  return charge.chargeType === "invoice" ? formatFeeAmount(cents) : formatCents(cents);
}

export type ParentChargeAmountDisplay = {
  text: string;
  isPaid: boolean;
};

export function formatParentChargeAmountLabel(
  charge: TuitionCharge,
): ParentChargeAmountDisplay {
  if (charge.status === "paid") {
    const paidCents =
      charge.paidCents > 0 ? charge.paidCents : charge.amountCents;
    return {
      text: `Paid ${formatChargeMoney(charge, paidCents)}`,
      isPaid: true,
    };
  }

  return {
    text: formatChargeMoney(charge, chargeRemainingCents(charge)),
    isPaid: false,
  };
}
