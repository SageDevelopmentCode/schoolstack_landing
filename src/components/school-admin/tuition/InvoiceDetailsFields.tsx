"use client";

import { useState } from "react";
import {
  formatCentsForInput,
  formatFeeAmount,
  parseDollarInputToCents,
  sanitizeDollarDraft,
} from "@/lib/admissions/application-form-schema";
import {
  GardenField,
  GardenSwitch,
  gInputClass,
  useGardenFieldId,
} from "@/components/school-admin/garden/kit";
import type { InvoiceKind } from "@/lib/tuition/types";

/*
 * The invoice's own fields (what it's for, description, amount, due date and
 * whether it counts toward tuition), shared by every New invoice entry point. Limits mirror the server
 * rules in src/lib/tuition/custom-invoices.ts.
 */

export const INVOICE_TITLE_MAX = 120;
export const INVOICE_DESCRIPTION_MAX = 1000;
const MIN_CENTS = 50;
const MAX_CENTS = 10_000_000;

export function localDateOnly(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatInvoiceDueDate(dateOnly: string): string {
  const [year, month, day] = dateOnly.split("-").map(Number);
  if (!year || !month || !day) return dateOnly;
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export type InvoiceDraftErrors = {
  title: string | null;
  description: string | null;
  amount: string | null;
  dueDate: string | null;
};

export function useInvoiceDraft() {
  const [kind, setKind] = useState<InvoiceKind>("incidental");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amountDraft, setAmountDraft] = useState("");
  const [dueDate, setDueDate] = useState(() => localDateOnly(7));

  const amountCents = parseDollarInputToCents(amountDraft);
  const errors: InvoiceDraftErrors = {
    title: !title.trim()
      ? "Say what this invoice is for."
      : title.trim().length > INVOICE_TITLE_MAX
        ? `Keep this under ${INVOICE_TITLE_MAX} characters.`
        : null,
    description:
      description.trim().length > INVOICE_DESCRIPTION_MAX
        ? `Keep the description under ${INVOICE_DESCRIPTION_MAX} characters.`
        : null,
    amount:
      amountCents == null || amountCents < MIN_CENTS
        ? `Enter an amount of at least ${formatFeeAmount(MIN_CENTS)}.`
        : amountCents > MAX_CENTS
          ? "That amount is too large."
          : null,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? null : "Choose a due date.",
  };

  return {
    kind,
    setKind,
    title,
    setTitle,
    description,
    setDescription,
    amountDraft,
    setAmountDraft,
    dueDate,
    setDueDate,
    amountCents,
    errors,
    valid: !Object.values(errors).some(Boolean) && amountCents != null,
    /** Anything typed, for the discard guard. */
    dirty: Boolean(title.trim() || description.trim() || amountDraft.trim()),
  };
}

export type InvoiceDraft = ReturnType<typeof useInvoiceDraft>;

/**
 * What it's for, description, amount, due date and the "Count this toward
 * tuition" switch (a tuition prepayment). Errors show once `showErrors` is on.
 */
export function InvoiceDetailsFields({
  draft,
  showErrors,
  onKindChange,
}: {
  draft: InvoiceDraft;
  showErrors: boolean;
  /** Defaults to draft.setKind; the flow passes its own to trim the picked children. */
  onKindChange?: (kind: InvoiceKind) => void;
}) {
  const setKind = onKindChange ?? draft.setKind;
  const titleId = useGardenFieldId("invoice-title");
  const descriptionId = useGardenFieldId("invoice-description");
  const amountId = useGardenFieldId("invoice-amount");
  const dueId = useGardenFieldId("invoice-due");
  const shown = (message: string | null) => (showErrors ? message : null);
  const { errors } = draft;

  return (
    <>
      <GardenField
        id={titleId}
        label="What's this for?"
        hint="The family sees this as the invoice name."
        error={shown(errors.title)}
        counter={
          draft.title.length > INVOICE_TITLE_MAX - 20
            ? { value: draft.title.length, max: INVOICE_TITLE_MAX }
            : undefined
        }
      >
        <input
          id={titleId}
          type="text"
          value={draft.title}
          maxLength={INVOICE_TITLE_MAX}
          placeholder="Field trip: Discovery Center"
          onChange={(event) => draft.setTitle(event.target.value)}
          aria-invalid={shown(errors.title) ? true : undefined}
          data-garden-skip
          className={gInputClass(shown(errors.title))}
          data-testid="tuition-invoice-title"
        />
      </GardenField>

      <GardenField
        id={descriptionId}
        label="Description"
        optional
        hint="Extra detail for the family, shown on the invoice and their receipt."
        error={shown(errors.description)}
        counter={
          draft.description.length > INVOICE_DESCRIPTION_MAX - 100
            ? { value: draft.description.length, max: INVOICE_DESCRIPTION_MAX }
            : undefined
        }
      >
        <textarea
          id={descriptionId}
          value={draft.description}
          rows={3}
          maxLength={INVOICE_DESCRIPTION_MAX}
          onChange={(event) => draft.setDescription(event.target.value)}
          data-garden-skip
          className={gInputClass(shown(errors.description), "resize-y")}
          data-testid="tuition-invoice-description"
        />
      </GardenField>

      <div className="grid gap-4 sm:grid-cols-2">
        <GardenField id={amountId} label="Amount" error={shown(errors.amount)}>
          <div className="relative">
            <span
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[var(--sf-soft)]"
            >
              $
            </span>
            <input
              id={amountId}
              type="text"
              inputMode="decimal"
              value={draft.amountDraft}
              placeholder="0.00"
              onChange={(event) => draft.setAmountDraft(sanitizeDollarDraft(event.target.value))}
              onBlur={() => {
                const cents = parseDollarInputToCents(draft.amountDraft);
                if (cents != null) draft.setAmountDraft(formatCentsForInput(cents));
              }}
              aria-invalid={shown(errors.amount) ? true : undefined}
              data-garden-skip
              className={gInputClass(shown(errors.amount), "!pl-7 tabular-nums")}
              data-testid="tuition-invoice-amount"
            />
          </div>
        </GardenField>
        <GardenField id={dueId} label="Due date" error={shown(errors.dueDate)}>
          <input
            id={dueId}
            type="date"
            value={draft.dueDate}
            onChange={(event) => draft.setDueDate(event.target.value)}
            aria-invalid={shown(errors.dueDate) ? true : undefined}
            data-garden-skip
            className={gInputClass(shown(errors.dueDate), "tabular-nums")}
            data-testid="tuition-invoice-due-date"
          />
        </GardenField>
      </div>

      <div className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]/70 p-4">
        <GardenSwitch
          checked={draft.kind === "tuition_prepayment"}
          onChange={(on) => setKind(on ? "tuition_prepayment" : "incidental")}
          label="Count this toward tuition"
          description="Tuition paid early, for example with the Idaho Parental Choice Tax Credit. When it's paid, the child's remaining tuition payments go down by this amount."
          data-testid="tuition-invoice-prepayment"
        />
      </div>
    </>
  );
}
