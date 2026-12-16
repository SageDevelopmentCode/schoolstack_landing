"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Receipt, Users } from "lucide-react";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import {
  BusyLabel,
  GardenEmptyState,
  GardenNotice,
  GardenSelect,
  GardenSwitch,
  gBtnDangerSm,
} from "@/components/school-admin/garden/kit";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import {
  InvoiceDetailsFields,
  formatInvoiceDueDate,
  useInvoiceDraft,
} from "@/components/school-admin/tuition/InvoiceDetailsFields";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { GSearchInput } from "@/components/school-parent/garden/fields";
import { G_FOCUS, GChip, gBtnOutlineSm, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import type {
  InvoiceBatchFailure,
  InvoiceNotEmailed,
  InvoiceRecipientFamily,
} from "@/lib/tuition/invoice-list";

/*
 * New invoice, as a 3-step Garden dialog (guided form dialog recipe):
 * 1. Details · 2. Who it's for (one or more children across families; a
 * tuition prepayment is one child) · 3. Review & send.
 * Opened from a family, step 2 lists only that family's children.
 */

const STEPS = ["Details", "Who it's for", "Review & send"] as const;
const ERROR_TOAST_ID = "tuition-invoice-batch-error";
const UNCONFIRMED_DESCRIPTION =
  "Check your connection and press Retry. Retry looks for what was already saved first, so no child is billed twice.";
const EMAIL_TOAST_ID = "tuition-invoice-email-error";

export type NewInvoiceCreated = { createdCount: number; familyIds: string[] };

type TuitionNewInvoiceFlowProps = {
  open: boolean;
  organizationId: string;
  /** Opened from one family: only its children, the first one picked. */
  family?: InvoiceRecipientFamily | null;
  /** Demo walkthroughs: the children to pick from, without the network. */
  previewRecipients?: InvoiceRecipientFamily[] | null;
  onClose: () => void;
  onCreated: (result: NewInvoiceCreated) => void;
};

type Recipient = {
  familyId: string;
  familyName: string;
  assignmentId: string;
  studentName: string;
  guardianId: string | null;
  payerName: string | null;
};

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function childCount(count: number): string {
  return `${count} ${count === 1 ? "child" : "children"}`;
}

/** Append new send failures. A charge already recorded stays as it was. */
function mergeNotEmailed(current: InvoiceNotEmailed[], batch: InvoiceNotEmailed[]): InvoiceNotEmailed[] {
  const seen = new Set(current.map((entry) => entry.chargeId));
  const added: InvoiceNotEmailed[] = [];
  for (const entry of batch) {
    if (seen.has(entry.chargeId)) continue;
    seen.add(entry.chargeId);
    added.push(entry);
  }
  return added.length === 0 ? current : [...current, ...added];
}

/**
 * Drop charges this Resend delivered, refresh the ones it still couldn't send,
 * and leave every other charge (including ones a later create attempt added).
 */
function settleNotEmailed(
  current: InvoiceNotEmailed[],
  attempted: InvoiceNotEmailed[],
  stillNot: InvoiceNotEmailed[],
): InvoiceNotEmailed[] {
  const attemptedIds = new Set(attempted.map((entry) => entry.chargeId));
  const stillById = new Map(stillNot.map((entry) => [entry.chargeId, entry]));
  const next = current.flatMap((entry) => {
    if (!attemptedIds.has(entry.chargeId)) return [entry];
    const updated = stillById.get(entry.chargeId);
    return updated ? [updated] : [];
  });
  const seen = new Set(next.map((entry) => entry.chargeId));
  for (const entry of stillNot) {
    if (!seen.has(entry.chargeId)) next.push(entry);
  }
  return next;
}

type SettleNotEmailed = (attempted: InvoiceNotEmailed[], stillNot: InvoiceNotEmailed[]) => InvoiceNotEmailed[];

/**
 * Created, but not emailed: say why (the first reason) and offer Resend.
 * The toast sits above the dialog, so Resend stays available while Retry is
 * still open for children whose invoices were not created.
 */
function toastNotEmailed(
  title: string,
  entries: InvoiceNotEmailed[],
  onResent: () => void,
  onSettled?: SettleNotEmailed,
) {
  const one = entries.length === 1;
  adminToast.error(title, {
    id: EMAIL_TOAST_ID,
    description: `${entries[0]?.error ?? "The email didn't go out."} ${one ? "It's" : "They're"} in Billing already; Resend emails ${one ? "it" : "them"} again.`,
    action: { label: "Resend", onClick: () => void resendInvoiceEmails(entries, onResent, onSettled) },
  });
}

async function resendInvoiceEmails(
  entries: InvoiceNotEmailed[],
  onResent: () => void,
  onSettled?: SettleNotEmailed,
) {
  const stillNot: InvoiceNotEmailed[] = [];
  for (const entry of entries) {
    try {
      const response = await fetch(`/api/tuition/charges/${entry.chargeId}/send`, { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        emailed?: boolean;
        emailError?: string | null;
      };
      if (!response.ok) stillNot.push({ ...entry, error: payload.error ?? "Couldn't send the invoice." });
      else if (!payload.emailed) stillNot.push({ ...entry, error: payload.emailError ?? entry.error });
    } catch (err) {
      stillNot.push({ ...entry, error: formatActionError(err, "Couldn't send the invoice.") });
    }
  }
  onResent();
  const pending = onSettled?.(entries, stillNot) ?? stillNot;
  if (pending.length > 0) {
    const title =
      stillNot.length > 0
        ? pending.length === 1
          ? "Invoice still not emailed."
          : `${pending.length} invoices still not emailed.`
        : pending.length === 1
          ? "Invoice created, but not emailed."
          : `${pending.length} invoices created, but not emailed.`;
    toastNotEmailed(title, pending, onResent, onSettled);
    return;
  }
  adminToast.dismiss(EMAIL_TOAST_ID);
  const sent = entries.length;
  adminToast.success(sent === 1 ? "Invoice emailed." : `${sent} invoices emailed.`, {
    description: "The family has it in their inbox and their Billing tab.",
  });
}

function StepStrip({
  step,
  reached,
  onGo,
}: {
  step: number;
  reached: number;
  onGo: (index: number) => void;
}) {
  return (
    <ol className="m-0 flex list-none items-center gap-1.5 p-0" aria-label="Steps">
      {STEPS.map((label, index) => {
        const done = index < step;
        const current = index === step;
        const reachable = index <= reached && !current;
        return (
          <li key={label} className="flex min-w-0 items-center gap-1.5">
            {index > 0 ? <span aria-hidden className="h-[1.5px] w-3 shrink-0 bg-[var(--sf-ink)]/15 sm:w-5" /> : null}
            <button
              type="button"
              disabled={!reachable}
              onClick={() => onGo(index)}
              aria-current={current ? "step" : undefined}
              data-testid={`tuition-invoice-step-${index + 1}`}
              className={`flex min-w-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12.5px] font-extrabold transition-colors disabled:cursor-default ${G_FOCUS} ${
                current
                  ? "bg-[var(--sf-accent-wash)] text-[var(--sf-ink)]"
                  : reachable
                    ? "text-[var(--sf-ink)]/75 hover:bg-[var(--sf-ink)]/5"
                    : "text-[var(--sf-soft)]"
              }`}
            >
              <span
                aria-hidden
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11px] tabular-nums ${
                  done
                    ? "border-[var(--sf-ink)] bg-[var(--sf-forest)] text-white"
                    : current
                      ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white"
                      : "border-[var(--sf-ink)]/25 bg-white"
                }`}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3.5} /> : index + 1}
              </span>
              <span className={current ? "truncate" : "hidden truncate sm:inline"}>{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Custom check or radio mark for a child row (the native input stays for a11y). */
function PickMark({ checked, single }: { checked: boolean; single: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-[var(--sf-clay)]/35 ${
        single ? "rounded-full" : "rounded-[6px]"
      } ${checked ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white" : "border-[var(--sf-ink)]/25 bg-white"}`}
    >
      {checked ? <Check className="h-3 w-3" strokeWidth={3.5} /> : null}
    </span>
  );
}

function NewInvoiceFlowBody({
  open,
  organizationId,
  family,
  previewRecipients,
  onClose,
  onCreated,
}: TuitionNewInvoiceFlowProps) {
  const { theme } = useSchoolAdminStoryTheme();
  const preview = useTuitionPreviewData();
  const draft = useInvoiceDraft();
  const bodyRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);

  const fixedFamilies = family ? [family] : (previewRecipients ?? null);
  const [loaded, setLoaded] = useState<InvoiceRecipientFamily[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const families = fixedFamilies ?? loaded;

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(family?.children[0] ? [family.children[0].assignmentId] : []),
  );
  const [payers, setPayers] = useState<Record<string, string | null>>({});
  const [search, setSearch] = useState("");
  const [sendNow, setSendNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [failed, setFailed] = useState<InvoiceBatchFailure[]>([]);
  const [createdSoFar, setCreatedSoFar] = useState(0);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // Send failures from earlier attempts. A ref, because Retry on the create-error
  // toast calls the submit closure from that attempt and would miss a state update.
  const notEmailedRef = useRef<InvoiceNotEmailed[]>([]);
  const settleResend = (attempted: InvoiceNotEmailed[], stillNot: InvoiceNotEmailed[]) => {
    notEmailedRef.current = settleNotEmailed(notEmailedRef.current, attempted, stillNot);
    return notEmailedRef.current.slice();
  };
  // One key per dialog, sent on every attempt: if a response is lost, the
  // retry gets back the invoices already saved instead of billing twice.
  const [requestKey] = useState(() => crypto.randomUUID());

  const isPrepayment = draft.kind === "tuition_prepayment";

  const loadRecipients = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(
        `/api/school-admin/tuition/invoice-recipients?organizationId=${encodeURIComponent(organizationId)}`,
      );
      const payload = (await response.json().catch(() => ({}))) as {
        families?: InvoiceRecipientFamily[];
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error ?? "Couldn't load the children.");
      setLoaded(payload.families ?? []);
    } catch (err) {
      setLoadError(formatActionError(err, "Couldn't load the children."));
      void reportPortalOperationalError(
        "school_admin",
        { organizationId, operation: "tuition.invoices.load_recipients", error: "" },
        err,
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  const needsFetch = open && !fixedFamilies && !preview;
  useEffect(() => {
    if (!needsFetch || loaded) return;
    queueMicrotask(() => void loadRecipients());
  }, [needsFetch, loaded, loadRecipients]);

  const payerFor = useCallback(
    (entry: InvoiceRecipientFamily): string | null => {
      if (entry.payers.length === 0) return null;
      const chosen = payers[entry.familyId];
      if (chosen !== undefined && (chosen !== null || !isPrepayment)) return chosen;
      // A prepayment lowers one payer's installments, so it always names one.
      return isPrepayment ? entry.payers[0].guardianId : null;
    },
    [payers, isPrepayment],
  );

  const recipients: Recipient[] = useMemo(() => {
    const list: Recipient[] = [];
    for (const entry of families ?? []) {
      const guardianId = payerFor(entry);
      const payerName = guardianId
        ? (entry.payers.find((payer) => payer.guardianId === guardianId)?.guardianName ?? null)
        : null;
      for (const child of entry.children) {
        if (!selected.has(child.assignmentId)) continue;
        list.push({
          familyId: entry.familyId,
          familyName: entry.familyName,
          assignmentId: child.assignmentId,
          studentName: child.studentName,
          guardianId,
          payerName,
        });
      }
    }
    return list;
  }, [families, selected, payerFor]);

  const filteredFamilies = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return families ?? [];
    return (families ?? [])
      .map((entry) =>
        entry.familyName.toLowerCase().includes(query)
          ? entry
          : {
              ...entry,
              children: entry.children.filter((child) =>
                child.studentName.toLowerCase().includes(query),
              ),
            },
      )
      .filter((entry) => entry.children.length > 0);
  }, [families, search]);

  const goTo = (next: number) => {
    setStep(next);
    setReached((value) => Math.max(value, next));
    setConfirmDiscard(false);
    bodyRef.current?.scrollTo({ top: 0 });
  };

  const changeKind = (kind: typeof draft.kind) => {
    draft.setKind(kind);
    setPickError(null);
    if (kind === "tuition_prepayment" && selected.size > 1) {
      // Keep the first picked child, in list order.
      const first = recipients[0]?.assignmentId;
      setSelected(new Set(first ? [first] : []));
    }
  };

  const toggleChild = (assignmentId: string) => {
    setPickError(null);
    setFailed([]);
    setSelected((current) => {
      if (isPrepayment) return new Set([assignmentId]);
      const next = new Set(current);
      if (next.has(assignmentId)) next.delete(assignmentId);
      else next.add(assignmentId);
      return next;
    });
  };

  const toggleFamily = (entry: InvoiceRecipientFamily, pick: boolean) => {
    setPickError(null);
    setFailed([]);
    setSelected((current) => {
      const next = new Set(current);
      for (const child of entry.children) {
        if (pick) next.add(child.assignmentId);
        else next.delete(child.assignmentId);
      }
      return next;
    });
  };

  const next = () => {
    if (step === 0) {
      if (!draft.valid) {
        setShowErrors(true);
        return;
      }
      goTo(1);
      return;
    }
    if (step === 1) {
      if (recipients.length === 0) {
        setPickError(isPrepayment ? "Choose the child this prepayment is for." : "Choose at least one child.");
        return;
      }
      if (isPrepayment && recipients.length > 1) {
        setPickError("A tuition prepayment is for one child.");
        return;
      }
      goTo(2);
    }
  };

  const amountCents = draft.amountCents ?? 0;
  const amountLabel = formatFeeAmount(amountCents);

  const submit = async (only?: Recipient[]) => {
    const list = only ?? recipients;
    if (list.length === 0 || submitting) return;
    if (preview) {
      preview.demoOnlySave("Invoice");
      onClose();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    // Whether the server may have saved invoices we never heard about.
    const unconfirmed = (message: string) => {
      setSubmitError(`${message} ${UNCONFIRMED_DESCRIPTION}`);
      adminToast.error(
        list.length === 1 ? "We couldn't confirm the invoice was created." : "We couldn't confirm the invoices were created.",
        {
          id: ERROR_TOAST_ID,
          description: UNCONFIRMED_DESCRIPTION,
          action: { label: "Retry", onClick: () => void submit(list) },
        },
      );
    };
    try {
      const response = await fetch("/api/school-admin/tuition/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          requestKey,
          kind: draft.kind,
          title: draft.title.trim(),
          description: draft.description.trim(),
          amountCents,
          dueDate: draft.dueDate,
          sendNow,
          recipients: list.map(({ familyId, assignmentId, guardianId, studentName }) => ({
            familyId,
            assignmentId,
            guardianId,
            studentName,
          })),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        created?: Array<{ familyId: string }>;
        emailed?: number;
        notEmailed?: InvoiceNotEmailed[];
        failed?: InvoiceBatchFailure[];
        reused?: number;
        error?: string;
      };
      if (response.status >= 500 && !Array.isArray(payload.created)) {
        // A crash or gateway timeout can land after some invoices were saved.
        unconfirmed(payload.error ?? "The server didn't finish answering.");
        void reportPortalOperationalError(
          "school_admin",
          { organizationId, operation: "tuition.invoices.create", error: `HTTP ${response.status}` },
          new Error(payload.error ?? `HTTP ${response.status}`),
        );
        return;
      }
      const created = payload.created ?? [];
      const reused = payload.reused ?? 0;
      const reusedNote =
        reused > 0 ? ` ${reused === 1 ? "One was" : `${reused} were`} already saved on the first try.` : "";
      const failures = payload.failed ?? [];

      if (created.length === 0) {
        const message = payload.error ?? failures[0]?.error ?? "Couldn't create the invoice.";
        setSubmitError(message);
        setFailed(failures);
        adminToast.error(list.length === 1 ? "Couldn't create the invoice." : "Couldn't create the invoices.", {
          id: ERROR_TOAST_ID,
          description: `${message} Nothing was billed, and your invoice is still in the form.`,
          action: { label: "Retry", onClick: () => void submit(list) },
        });
        return;
      }

      const familyIds = [...new Set(created.map((charge) => charge.familyId))];
      const total = createdSoFar + created.length;
      setCreatedSoFar(total);
      onCreated({ createdCount: created.length, familyIds });
      if (sendNow) {
        notEmailedRef.current = mergeNotEmailed(notEmailedRef.current, payload.notEmailed ?? []);
      }
      const refreshAfterResend = () => onCreated({ createdCount: 0, familyIds });

      if (failures.length > 0) {
        setFailed(failures);
        // Only the children still without an invoice stay picked, so nothing is billed twice.
        setSelected(new Set(failures.map((failure) => failure.assignmentId)));
        const retryList = list.filter((item) =>
          failures.some((failure) => failure.assignmentId === item.assignmentId),
        );
        adminToast.error(`${created.length} of ${list.length} invoices created.`, {
          id: ERROR_TOAST_ID,
          description: `${childCount(failures.length)} didn't get one. The dialog lists why; Retry sends only those.`,
          action: { label: "Retry", onClick: () => void submit(retryList) },
        });
        const pending = notEmailedRef.current.slice();
        if (pending.length > 0) {
          toastNotEmailed(
            pending.length === 1
              ? "Invoice created, but not emailed."
              : `${pending.length} invoices created, but not emailed.`,
            pending,
            refreshAfterResend,
            settleResend,
          );
        }
        return;
      }

      adminToast.dismiss(ERROR_TOAST_ID);
      const notEmailed = notEmailedRef.current.slice();
      const one = total === 1;
      if (notEmailed.length > 0) {
        toastNotEmailed(
          one ? "Invoice created, but not emailed." : `${total} invoices created, ${notEmailed.length} not emailed.`,
          notEmailed,
          refreshAfterResend,
          settleResend,
        );
      } else if (!sendNow) {
        adminToast.success(one ? "Invoice created." : `${total} invoices created.`, {
          description: `${amountLabel}${one ? "" : " each"}, in ${one ? "the family's" : "each family's"} Billing tab. Send ${one ? "it" : "them"} from the Invoices tab when you're ready.${reusedNote}`,
        });
      } else {
        adminToast.success(one ? "Invoice sent." : `${total} invoices sent.`, {
          description: `${amountLabel}${one ? "" : " each"}, emailed and in ${one ? "the family's" : "each family's"} Billing tab.${reusedNote}`,
        });
      }
      onClose();
    } catch (err) {
      // No answer (dropped connection, timeout): the invoices may be saved.
      unconfirmed(formatActionError(err, "The connection dropped before the server answered."));
      void reportPortalOperationalError(
        "school_admin",
        { organizationId, operation: "tuition.invoices.create", error: "" },
        err,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const failedRecipients = recipients.filter((item) =>
    failed.some((failure) => failure.assignmentId === item.assignmentId),
  );

  const requestClose = () => {
    if (submitting) return;
    const dirty = draft.dirty || (!family && selected.size > 0);
    if (dirty && createdSoFar === 0 && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const statusLine =
    step === 0
      ? draft.valid
        ? `${amountLabel} · due ${formatInvoiceDueDate(draft.dueDate)}`
        : null
      : step === 1
        ? recipients.length > 0
          ? `${plural(recipients.length, "invoice")} · ${formatFeeAmount(amountCents * recipients.length)} total`
          : null
        : `${plural(recipients.length, "invoice")} × ${amountLabel} = ${formatFeeAmount(amountCents * recipients.length)}`;

  const footer = confirmDiscard ? (
    <>
      <button type="button" className={gBtnOutlineSm} onClick={() => setConfirmDiscard(false)}>
        Keep editing
      </button>
      <button type="button" className={gBtnDangerSm} onClick={onClose} data-testid="tuition-invoice-discard">
        Discard
      </button>
      <p className="m-0 text-center text-[13px] font-extrabold text-[var(--sf-ink)] sm:order-first sm:mr-auto sm:self-center sm:text-left">
        Discard this invoice?
      </p>
    </>
  ) : (
    <>
      {step === 0 ? (
        <button type="button" className={gBtnOutlineSm} onClick={requestClose}>
          Cancel
        </button>
      ) : (
        <button type="button" className={gBtnOutlineSm} onClick={() => goTo(step - 1)} disabled={submitting}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back
        </button>
      )}
      {step < 2 ? (
        <button type="button" className={gBtnPopSm} onClick={next} data-testid="tuition-invoice-next">
          Next
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          className={gBtnPopSm}
          disabled={submitting}
          aria-busy={submitting || undefined}
          onClick={() => void submit(failedRecipients.length > 0 ? failedRecipients : undefined)}
          data-testid="tuition-invoice-submit"
        >
          <BusyLabel busy={submitting} busyLabel={sendNow ? "Sending…" : "Saving…"}>
            {failedRecipients.length > 0
              ? `Retry ${plural(failedRecipients.length, "invoice")}`
              : sendNow
                ? recipients.length === 1
                  ? "Create and send"
                  : `Create and send ${recipients.length}`
                : recipients.length === 1
                  ? "Create invoice"
                  : `Create ${recipients.length} invoices`}
          </BusyLabel>
        </button>
      )}
      {statusLine ? (
        <p
          className="m-0 text-center text-[12.5px] font-bold tabular-nums text-[var(--sf-soft)] sm:order-first sm:mr-auto sm:self-center sm:text-left"
          data-testid="tuition-invoice-summary"
          aria-live="polite"
        >
          {statusLine}
        </p>
      ) : null}
    </>
  );

  const selectedChildName = recipients[0]?.studentName ?? "the child";

  return (
    <GDialog
      theme={theme}
      open={open}
      onClose={requestClose}
      closeDisabled={submitting}
      size="lg"
      icon={<Receipt className="h-5 w-5" aria-hidden />}
      title="New invoice"
      description={family ? family.familyName : "Bill one child, or several at once."}
      headerExtra={<StepStrip step={step} reached={reached} onGo={goTo} />}
      bodyRef={bodyRef}
      footerBordered
      footer={footer}
      data-testid="tuition-invoice-modal"
    >
      <div className="flex flex-col gap-4 pb-1">
        {step === 0 ? (
          <>
            <InvoiceDetailsFields draft={draft} showErrors={showErrors} onKindChange={changeKind} />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <p className="m-0 text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">
              {isPrepayment
                ? "Pick the one child this prepayment is for."
                : "Pick every child who should get this invoice. Each gets their own, for the same amount."}
            </p>

            {loading && !families ? (
              <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading children">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="h-14 animate-pulse rounded-[16px] bg-[var(--sf-ink)]/5 motion-reduce:animate-none" />
                ))}
              </div>
            ) : loadError && !families ? (
              <GardenNotice
                tone="alert"
                role="alert"
                title="Couldn't load the children"
                action={
                  <button type="button" className={gBtnOutlineSm} onClick={() => void loadRecipients()}>
                    Try again
                  </button>
                }
              >
                {loadError}
              </GardenNotice>
            ) : families && families.length === 0 ? (
              <GardenEmptyState
                icon={Users}
                title="No children have tuition billing yet"
                description="Assign tuition to children on the Families tab first. Invoices are billed per child."
              />
            ) : families ? (
              <>
                {!family ? (
                  <GSearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Search families or children"
                    label="Search families or children"
                    data-testid="tuition-invoice-search"
                  />
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  <GChip tone={recipients.length > 0 ? "info" : "neutral"}>
                    <span className="tabular-nums">{recipients.length} selected</span>
                  </GChip>
                  {recipients.length > 0 && !isPrepayment ? (
                    <button
                      type="button"
                      className={gLinkSm}
                      onClick={() => {
                        setSelected(new Set());
                        setFailed([]);
                      }}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
                {pickError ? (
                  <GardenNotice tone="alert" role="alert">
                    {pickError}
                  </GardenNotice>
                ) : null}

                {filteredFamilies.length === 0 ? (
                  <p className="m-0 text-[13px] font-semibold text-[var(--sf-soft)]">
                    No children match &ldquo;{search.trim()}&rdquo;.{" "}
                    <button type="button" className={gLinkSm} onClick={() => setSearch("")}>
                      Clear search
                    </button>
                  </p>
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-2.5 p-0" data-testid="tuition-invoice-recipients">
                    {filteredFamilies.map((entry) => {
                      const fullEntry = families.find((item) => item.familyId === entry.familyId) ?? entry;
                      const pickedCount = fullEntry.children.filter((child) => selected.has(child.assignmentId)).length;
                      const allPicked = pickedCount === fullEntry.children.length;
                      const payerId = payerFor(fullEntry);
                      return (
                        <li
                          key={entry.familyId}
                          className={`rounded-[16px] border-[1.5px] px-3.5 py-3 transition-colors ${
                            pickedCount > 0
                              ? "border-[var(--sf-ink)]/25 bg-[var(--sf-paper)]"
                              : "border-[var(--sf-ink)]/10 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="m-0 min-w-0 truncate text-[14px] font-extrabold text-[var(--sf-ink)]">
                              {entry.familyName}
                            </p>
                            {!isPrepayment && fullEntry.children.length > 1 ? (
                              <button
                                type="button"
                                className={gLinkSm}
                                onClick={() => toggleFamily(fullEntry, !allPicked)}
                              >
                                {allPicked ? "Clear" : "Select all"}
                              </button>
                            ) : null}
                          </div>
                          <div className="mt-2 flex flex-col gap-1">
                            {entry.children.map((child) => {
                              const checked = selected.has(child.assignmentId);
                              return (
                                <label
                                  key={child.assignmentId}
                                  className="flex cursor-pointer items-center gap-3 rounded-[12px] px-1.5 py-1.5 hover:bg-[var(--sf-accent-wash)]"
                                >
                                  <input
                                    type={isPrepayment ? "radio" : "checkbox"}
                                    name={isPrepayment ? "invoice-prepayment-child" : undefined}
                                    className="peer sr-only"
                                    checked={checked}
                                    onChange={() => toggleChild(child.assignmentId)}
                                    data-garden-skip
                                    data-testid={`tuition-invoice-child-${child.assignmentId}`}
                                  />
                                  <PickMark checked={checked} single={isPrepayment} />
                                  <span className="min-w-0">
                                    <span className="block truncate text-[14px] font-bold text-[var(--sf-ink)]">
                                      {child.studentName}
                                    </span>
                                    {child.programName ? (
                                      <span className="block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">
                                        {child.programName}
                                      </span>
                                    ) : null}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                          {fullEntry.payers.length > 0 && pickedCount > 0 ? (
                            <div className="mt-2.5 border-t-[1.5px] border-dashed border-[var(--sf-ink)]/12 pt-2.5">
                              <label
                                htmlFor={`invoice-payer-${entry.familyId}`}
                                className="mb-1 block text-[12.5px] font-extrabold text-[var(--sf-ink)]"
                              >
                                Payer <span className="font-semibold text-[var(--sf-soft)]">· this family splits billing</span>
                              </label>
                              <GardenSelect
                                id={`invoice-payer-${entry.familyId}`}
                                value={payerId ?? ""}
                                onChange={(value) =>
                                  setPayers((current) => ({ ...current, [entry.familyId]: value || null }))
                                }
                                data-testid={`tuition-invoice-payer-${entry.familyId}`}
                                options={[
                                  ...(isPrepayment ? [] : [{ value: "", label: "Either guardian" }]),
                                  ...fullEntry.payers.map((payer) => ({
                                    value: payer.guardianId,
                                    label: payer.guardianName,
                                  })),
                                ]}
                              />
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            ) : null}

            {isPrepayment ? (
              <GardenNotice tone="info" data-testid="tuition-invoice-prepayment-note">
                Once it&apos;s paid, {selectedChildName}&apos;s remaining tuition payments go down by the same
                amount. If they&apos;re all paid already, it becomes credit on the family&apos;s account.
              </GardenNotice>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]/70 p-4 text-[13.5px]">
              <dt className="font-extrabold text-[var(--sf-soft)]">For</dt>
              <dd className="m-0 font-bold text-[var(--sf-ink)]">{draft.title.trim()}</dd>
              {isPrepayment ? (
                <>
                  <dt className="font-extrabold text-[var(--sf-soft)]">Tuition</dt>
                  <dd className="m-0 font-bold text-[var(--sf-ink)]" data-testid="tuition-invoice-review-prepayment">
                    Counts toward tuition
                  </dd>
                </>
              ) : null}
              {draft.description.trim() ? (
                <>
                  <dt className="font-extrabold text-[var(--sf-soft)]">Description</dt>
                  <dd className="m-0 whitespace-pre-line font-semibold text-[var(--sf-ink)]/80">
                    {draft.description.trim()}
                  </dd>
                </>
              ) : null}
              <dt className="font-extrabold text-[var(--sf-soft)]">Amount</dt>
              <dd className="m-0 font-bold tabular-nums text-[var(--sf-ink)]">
                {amountLabel}
                {recipients.length > 1 ? " each" : ""}
              </dd>
              <dt className="font-extrabold text-[var(--sf-soft)]">Due</dt>
              <dd className="m-0 font-bold tabular-nums text-[var(--sf-ink)]">{formatInvoiceDueDate(draft.dueDate)}</dd>
              <dt className="font-extrabold text-[var(--sf-soft)]">Total</dt>
              <dd className="m-0 font-extrabold tabular-nums text-[var(--sf-ink)]" data-testid="tuition-invoice-total">
                {formatFeeAmount(amountCents * recipients.length)}
                <span className="font-semibold text-[var(--sf-soft)]"> · {plural(recipients.length, "invoice")}</span>
              </dd>
            </dl>

            <div>
              <p className="m-0 mb-1.5 text-[13px] font-extrabold text-[var(--sf-ink)]">Going to</p>
              <ul
                className="m-0 flex max-h-56 list-none flex-col gap-1 overflow-y-auto rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-2"
                data-testid="tuition-invoice-review-list"
              >
                {recipients.map((item) => {
                  const failure = failed.find((entry) => entry.assignmentId === item.assignmentId);
                  return (
                    <li key={item.assignmentId} className="rounded-[10px] px-2 py-1.5">
                      <p className="m-0 text-[13.5px] font-bold text-[var(--sf-ink)]">
                        {item.studentName}
                        <span className="font-semibold text-[var(--sf-soft)]">
                          {" "}
                          · {item.familyName}
                          {item.payerName ? ` · ${item.payerName} pays` : ""}
                        </span>
                      </p>
                      {failure ? (
                        <p className="m-0 mt-0.5 text-[12.5px] font-bold text-[#9a3422]">{failure.error}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]/70 p-4">
              <GardenSwitch
                checked={sendNow}
                onChange={setSendNow}
                disabled={submitting}
                label="Email the invoice to the family now"
                description="It shows in their Billing tab either way. You can send it later from the Invoices tab."
                data-testid="tuition-invoice-send-now"
              />
            </div>

            {isPrepayment ? (
              <GardenNotice tone="info">
                When it&apos;s paid, {selectedChildName}&apos;s remaining tuition payments go down by{" "}
                {amountLabel}, and the receipt says it was applied to tuition.
              </GardenNotice>
            ) : null}

            {failed.length > 0 && createdSoFar > 0 ? (
              <GardenNotice tone="warning" role="alert" data-testid="tuition-invoice-partial">
                {`${plural(createdSoFar, "invoice")} created. ${childCount(failed.length)} didn't get one; the reason is under each name. Retry sends only those.`}
              </GardenNotice>
            ) : submitError ? (
              <GardenNotice tone="alert" role="alert" data-testid="tuition-invoice-error">
                {submitError}
              </GardenNotice>
            ) : null}
          </>
        ) : null}
      </div>
    </GDialog>
  );
}

/** New invoice dialog. A fresh draft every time it opens; it still animates out on close. */
export default function TuitionNewInvoiceFlow(props: TuitionNewInvoiceFlowProps) {
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(props.open);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setSession((value) => value + 1);
  }
  return <NewInvoiceFlowBody key={session} {...props} />;
}
