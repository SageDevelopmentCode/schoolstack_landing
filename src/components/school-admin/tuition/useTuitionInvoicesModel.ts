"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { writeFilterParams } from "@/components/school-admin/finances/useFinancesTransactionsModel";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import {
  invoiceStatusesForFilter,
  parseInvoiceStatusFilter,
  summarizeInvoices,
  type AdminInvoiceRecord,
  type InvoiceListSummary,
  type InvoiceRecipientFamily,
  type InvoiceStatusFilter,
} from "@/lib/tuition/invoice-list";
import type { FamilyBillingSummary } from "@/lib/tuition/types";

/*
 * View-model for Tuition → Invoices: the school-wide list (server-paginated,
 * status filter in the URL), tile counts, and row actions (send, mark paid,
 * cancel). Marketing demos read the demo's own charges and never fetch.
 */

const PAGE_SIZE = 50;
const FILTER_PARAM = "invoices";

const EMPTY_SUMMARY: InvoiceListSummary = {
  openCount: 0,
  openCents: 0,
  overdueCount: 0,
  paidCount: 0,
  paidCents: 0,
  totalCount: 0,
};

function readFilterFromUrl(): InvoiceStatusFilter {
  if (typeof window === "undefined") return "all";
  return parseInvoiceStatusFilter(new URL(window.location.href).searchParams.get(FILTER_PARAM));
}

/** Recipient families from family summaries (the demo and the Families tab). */
export function recipientFamilyFromSummary(family: FamilyBillingSummary): InvoiceRecipientFamily {
  return {
    familyId: family.familyId,
    familyName: family.familyName,
    children: family.assignments.map((assignment) => ({
      assignmentId: assignment.assignmentId,
      studentName: assignment.studentName?.trim() || "Student",
      programName: assignment.programName,
    })),
    payers: family.billingSplits.map((split) => ({
      guardianId: split.guardianId,
      guardianName: split.guardianName,
    })),
  };
}

type Options = {
  organizationId: string;
  /** Read-only demo without demo data: show the empty tab, never fetch. */
  previewMode?: boolean;
  /** Demo families (charges come from the demo's own data). */
  previewFamilies?: FamilyBillingSummary[];
};

export function useTuitionInvoicesModel({ organizationId, previewMode = false, previewFamilies }: Options) {
  const preview = useTuitionPreviewData();
  const offline = Boolean(preview) || previewMode;

  const [filter, setFilter] = useState<InvoiceStatusFilter>(readFilterFromUrl);
  const [rows, setRows] = useState<AdminInvoiceRecord[]>([]);
  const [summary, setSummary] = useState<InvoiceListSummary>(EMPTY_SUMMARY);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(!offline);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [actionKey, setActionKey] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const rowsLengthRef = useRef(0);
  const flashTimerRef = useRef<number | null>(null);

  // Demo: every invoice charge in the demo's families.
  const previewRows = useMemo<AdminInvoiceRecord[] | null>(() => {
    if (!preview) return null;
    const result: AdminInvoiceRecord[] = [];
    for (const family of previewFamilies ?? []) {
      const studentByAssignment = new Map(
        family.assignments.map((assignment) => [assignment.assignmentId, assignment.studentName]),
      );
      const payerByGuardian = new Map(
        family.billingSplits.map((split) => [split.guardianId, split.guardianName]),
      );
      for (const charge of preview.chargesForFamily(family.familyId)) {
        if (charge.chargeType !== "invoice" || charge.status === "void") continue;
        result.push({
          ...charge,
          familyName: family.familyName,
          studentName: studentByAssignment.get(charge.assignmentId) ?? null,
          payerName: charge.guardianId ? (payerByGuardian.get(charge.guardianId) ?? null) : null,
        });
      }
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [preview, previewFamilies]);

  const load = useCallback(
    async (nextFilter: InvoiceStatusFilter, mode: "initial" | "refresh" | "more" = "initial") => {
      if (offline) return "ok" as const;
      const requestId = ++requestIdRef.current;
      if (mode === "more") {
        setLoadingMore(true);
        setLoadMoreError(null);
      } else if (mode === "refresh") {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const params = new URLSearchParams({
          organizationId,
          status: nextFilter,
          limit: String(PAGE_SIZE),
          offset: String(mode === "more" ? rowsLengthRef.current : 0),
        });
        const response = await fetch(`/api/school-admin/tuition/invoices?${params}`);
        const payload = (await response.json().catch(() => ({}))) as {
          invoices?: AdminInvoiceRecord[];
          summary?: InvoiceListSummary;
          totalCount?: number;
          error?: string;
        };
        if (!response.ok) throw new Error(payload.error ?? "Couldn't load invoices.");
        if (requestId !== requestIdRef.current) return "stale" as const;
        const page = payload.invoices ?? [];
        setRows((current) => {
          const next = mode === "more" ? [...current, ...page] : page;
          rowsLengthRef.current = next.length;
          return next;
        });
        setSummary(payload.summary ?? EMPTY_SUMMARY);
        setTotalCount(payload.totalCount ?? page.length);
        setError(null);
        return "ok" as const;
      } catch (err) {
        if (requestId !== requestIdRef.current) return "stale" as const;
        const message = formatActionError(err, "Couldn't load invoices.");
        if (mode === "more") setLoadMoreError(message);
        else if (mode === "initial") setError(message);
        void reportPortalOperationalError(
          "school_admin",
          { organizationId, operation: "tuition.invoices.load", error: "" },
          err,
        );
        return "error" as const;
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [offline, organizationId],
  );

  useEffect(() => {
    if (offline) return;
    queueMicrotask(() => void load(filter));
    // First load only; filter changes load through changeFilter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline, load]);

  useEffect(
    () => () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    },
    [],
  );

  const changeFilter = (next: InvoiceStatusFilter) => {
    if (next === filter) return;
    const previous = filter;
    setFilter(next);
    writeFilterParams({ [FILTER_PARAM]: next === "all" ? null : next });
    if (offline) return;
    void load(next, rows.length > 0 ? "refresh" : "initial").then((result) => {
      if (result !== "error" || rows.length === 0) return;
      // Keep the list on screen and put the previous filter back.
      setFilter(previous);
      writeFilterParams({ [FILTER_PARAM]: previous === "all" ? null : previous });
      adminToast.error("Couldn't filter invoices.", {
        id: "tuition-invoices-filter-error",
        description: "You're still seeing the previous list.",
        action: { label: "Retry", onClick: () => changeFilter(next) },
      });
    });
  };

  const refresh = () => (offline ? Promise.resolve("ok" as const) : load(filter, "refresh"));
  const loadMore = () => void load(filter, "more");
  const retry = () => void load(filter);

  const flash = (id: string) => {
    setFlashId(id);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlashId(null), 1600);
  };

  const visibleRows = previewRows
    ? previewRows.filter((row) => invoiceStatusesForFilter(filter).includes(row.status))
    : rows;
  const visibleSummary = previewRows ? summarizeInvoices(previewRows) : summary;

  async function runAction(
    invoice: AdminInvoiceRecord,
    key: "send" | "pay" | "cancel",
    work: () => Promise<{ title: string; description: string; partial?: boolean }>,
    failure: { title: string; description: string; operation: string },
  ): Promise<boolean> {
    const errorId = `tuition-invoice-${key}-error-${invoice.id}`;
    setActionKey(`${invoice.id}:${key}`);
    try {
      const done = await work();
      if (done.partial) {
        // Saved, but the part the admin cared about (the email) didn't happen.
        adminToast.error(done.title, {
          id: errorId,
          description: done.description,
          action: { label: "Retry", onClick: () => void runAction(invoice, key, work, failure) },
        });
        await refresh();
        return false;
      }
      adminToast.dismiss(errorId);
      adminToast.success(done.title, { description: done.description });
      flash(invoice.id);
      await refresh();
      return true;
    } catch (err) {
      const message = formatActionError(err, failure.title);
      adminToast.error(failure.title, {
        id: errorId,
        description: `${message} ${failure.description}`,
        action: { label: "Retry", onClick: () => void runAction(invoice, key, work, failure) },
      });
      void reportPortalOperationalError(
        "school_admin",
        { organizationId, operation: failure.operation, error: "" },
        err,
      );
      return false;
    } finally {
      setActionKey(null);
    }
  }

  const send = (invoice: AdminInvoiceRecord) =>
    runAction(
      invoice,
      "send",
      async () => {
        if (preview) {
          preview.markChargeSent(invoice.id);
          return { title: "Invoice sent.", description: `“${invoice.label}” is in ${invoice.familyName}'s Billing tab.` };
        }
        const response = await fetch(`/api/tuition/charges/${invoice.id}/send`, { method: "POST" });
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
          emailed?: boolean;
          emailError?: string | null;
        };
        if (!response.ok) throw new Error(payload.error ?? "Couldn't send the invoice.");
        return payload.emailed
          ? { title: "Invoice sent.", description: `Emailed to ${invoice.familyName}. It's also in their Billing tab.` }
          : {
              partial: true,
              title: "Invoice not emailed.",
              description: `${payload.emailError ?? "The email didn't go out."} It's still in ${invoice.familyName}'s Billing tab.`,
            };
      },
      { title: "Couldn't send the invoice.", description: "Nothing was emailed.", operation: "tuition.invoices.send" },
    );

  const recordPayment = (invoice: AdminInvoiceRecord, amountCents: number) =>
    runAction(
      invoice,
      "pay",
      async () => {
        if (preview) {
          preview.recordPayment(invoice.id, amountCents);
        } else {
          const response = await fetch(`/api/tuition/charges/${invoice.id}/manual-payment`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ amountCents }),
          });
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          if (!response.ok) throw new Error(payload.error ?? "Couldn't record the payment.");
        }
        return {
          title: "Payment recorded.",
          description: `${formatFeeAmount(amountCents)} recorded on “${invoice.label}” for ${invoice.familyName}.`,
        };
      },
      {
        title: "Couldn't record the payment.",
        description: "The invoice is unchanged.",
        operation: "tuition.invoices.record_payment",
      },
    );

  const cancel = (invoice: AdminInvoiceRecord) =>
    runAction(
      invoice,
      "cancel",
      async () => {
        if (preview) {
          preview.waiveCharge(invoice.id);
        } else {
          const response = await fetch(`/api/tuition/charges/${invoice.id}/waive`, { method: "POST" });
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          if (!response.ok) throw new Error(payload.error ?? "Couldn't cancel the invoice.");
        }
        return {
          title: "Invoice canceled.",
          description: `${formatFeeAmount(invoice.amountCents)} was removed from ${invoice.familyName}'s balance.`,
        };
      },
      {
        title: "Couldn't cancel the invoice.",
        description: "The family can still pay it.",
        operation: "tuition.invoices.cancel",
      },
    );

  return {
    filter,
    changeFilter,
    rows: visibleRows,
    summary: visibleSummary,
    totalCount: previewRows ? visibleRows.length : totalCount,
    hasMore: !previewRows && rows.length < totalCount,
    loading: !offline && loading,
    refreshing,
    error: offline ? null : error,
    retry,
    refresh,
    loadMore,
    loadingMore,
    loadMoreError,
    actionKey,
    flashId,
    send,
    recordPayment,
    cancel,
    isDemo: offline,
  };
}

export type TuitionInvoicesModel = ReturnType<typeof useTuitionInvoicesModel>;
