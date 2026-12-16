"use client";

import { useMemo, useState } from "react";
import { ArrowRight, FileSpreadsheet, Loader2, Plus } from "lucide-react";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import {
  BusyLabel,
  GardenEmptyState,
  GardenFilterChips,
  GardenNotice,
  GardenStatTiles,
} from "@/components/school-admin/garden/kit";
import { GardenLoadError } from "@/components/school-admin/dashboard/garden/shared";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import { useAdminConfirm } from "@/components/school-admin/garden/useAdminConfirm";
import TuitionManualPaymentModal from "@/components/school-admin/tuition/TuitionManualPaymentModal";
import TuitionNewInvoiceFlow from "@/components/school-admin/tuition/TuitionNewInvoiceFlow";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import {
  recipientFamilyFromSummary,
  useTuitionInvoicesModel,
} from "@/components/school-admin/tuition/useTuitionInvoicesModel";
import { G_TABLE, G_TD, G_TH, GSearchInput, gRowClass } from "@/components/school-parent/garden/fields";
import { GCard, GChip, gBtnOutlineSm, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import { parentThemeToAdminCompat } from "@/lib/organization-settings/parent-theme";
import { formatParentChargeDueLine } from "@/lib/tuition/charge-status-display";
import { INVOICE_KIND_LABELS, invoiceStatusChip } from "@/lib/tuition/invoice-kind";
import type { AdminInvoiceRecord, InvoiceStatusFilter } from "@/lib/tuition/invoice-list";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import type { FamilyBillingSummary } from "@/lib/tuition/types";

type TuitionInvoicesPanelProps = {
  organizationId: string;
  branding: OrganizationBranding;
  previewMode?: boolean;
  /** Demo families (the demo's invoices and children to pick from). */
  previewFamilies?: FamilyBillingSummary[];
  onOpenFamily: (familyId: string) => void;
  /** Invoices change family balances: refresh the Tuition KPIs. */
  onChanged?: () => void;
};

const FILTERS: Array<{ key: InvoiceStatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "overdue", label: "Overdue" },
  { key: "paid", label: "Paid" },
  { key: "canceled", label: "Canceled" },
];

const OPEN = new Set(["scheduled", "sent", "overdue"]);

function remaining(invoice: AdminInvoiceRecord): number {
  return Math.max(invoice.amountCents - invoice.paidCents, 0);
}

/** The tuition due line, in invoice words ("Canceled", not "Waived"). */
function dueLine(invoice: AdminInvoiceRecord): string {
  return formatParentChargeDueLine(invoice).replace(/^Waived\b/, "Canceled");
}

/** Child and payer; the family is the "Open family" link beside it. */
function whoLine(invoice: AdminInvoiceRecord): string {
  return [invoice.studentName, invoice.payerName ? `${invoice.payerName} pays` : null]
    .filter(Boolean)
    .join(" · ");
}

export default function TuitionInvoicesPanel({
  organizationId,
  branding,
  previewMode = false,
  previewFamilies,
  onOpenFamily,
  onChanged,
}: TuitionInvoicesPanelProps) {
  const { theme } = useSchoolAdminStoryTheme();
  const C = useMemo(() => parentThemeToAdminCompat(theme), [theme]);
  const { confirm, dialog: confirmDialog } = useAdminConfirm(C);
  const model = useTuitionInvoicesModel({ organizationId, previewMode, previewFamilies });
  // Read-only preview without demo data: show everything, change nothing.
  const preview = useTuitionPreviewData();
  const readOnly = previewMode && !preview;
  const [flowOpen, setFlowOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<AdminInvoiceRecord | null>(null);
  const [search, setSearch] = useState("");

  const previewRecipients = useMemo(
    () =>
      previewFamilies
        ?.map(recipientFamilyFromSummary)
        .filter((family) => family.children.length > 0)
        .sort((a, b) => a.familyName.localeCompare(b.familyName)) ?? null,
    [previewFamilies],
  );

  const query = search.trim().toLowerCase();
  const rows = query
    ? model.rows.filter((invoice) =>
        [invoice.label, invoice.familyName, invoice.studentName ?? "", invoice.metadata.description ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
    : model.rows;

  const { summary } = model;
  const tileValue = (count: number) =>
    model.loading ? <span aria-label="Loading">–</span> : <span className="tabular-nums">{count}</span>;
  const tileHint = (text: string) => (model.loading ? "Loading…" : <span className="tabular-nums">{text}</span>);
  const busyKey = (invoice: AdminInvoiceRecord, key: string) => model.actionKey === `${invoice.id}:${key}`;
  const rowBusy = (invoice: AdminInvoiceRecord) =>
    readOnly || (model.actionKey?.startsWith(`${invoice.id}:`) ?? false);

  const handleCancel = async (invoice: AdminInvoiceRecord) => {
    const ok = await confirm({
      title: "Cancel this invoice?",
      description: `Cancel the ${formatFeeAmount(invoice.amountCents)} invoice “${invoice.label}” for ${invoice.familyName}? The family won't be able to pay it anymore.`,
      confirmLabel: "Cancel invoice",
      cancelLabel: "Keep it",
    });
    if (!ok) return;
    if (await model.cancel(invoice)) onChanged?.();
  };

  const actions = (invoice: AdminInvoiceRecord) => {
    const open = OPEN.has(invoice.status);
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {open ? (
          <button
            type="button"
            className={gBtnOutlineSm}
            disabled={rowBusy(invoice)}
            aria-busy={busyKey(invoice, "send") || undefined}
            onClick={() => void model.send(invoice)}
            data-testid={`tuition-invoices-send-${invoice.id}`}
          >
            <BusyLabel busy={busyKey(invoice, "send")} busyLabel="Sending…">
              {invoice.status === "scheduled" ? "Send" : "Resend"}
            </BusyLabel>
          </button>
        ) : null}
        {open ? (
          <button
            type="button"
            className={gBtnOutlineSm}
            disabled={rowBusy(invoice)}
            onClick={() => setPayTarget(invoice)}
            data-testid={`tuition-invoices-mark-paid-${invoice.id}`}
          >
            Mark paid
          </button>
        ) : null}
        {open && invoice.paidCents === 0 ? (
          <button
            type="button"
            className={gBtnOutlineSm}
            disabled={rowBusy(invoice)}
            aria-busy={busyKey(invoice, "cancel") || undefined}
            onClick={() => void handleCancel(invoice)}
            data-testid={`tuition-invoices-cancel-${invoice.id}`}
          >
            <BusyLabel busy={busyKey(invoice, "cancel")} busyLabel="Canceling…">
              Cancel
            </BusyLabel>
          </button>
        ) : null}
      </div>
    );
  };

  const statusChip = (invoice: AdminInvoiceRecord) => {
    const chip = invoiceStatusChip(invoice);
    return <GChip tone={chip.tone}>{chip.label}</GChip>;
  };

  // Only prepayments get a chip: a plain invoice is the default, not a type.
  const kindChip = (invoice: AdminInvoiceRecord) =>
    invoice.metadata.invoiceKind === "tuition_prepayment" ? (
      <GChip tone="info">{INVOICE_KIND_LABELS.tuition_prepayment}</GChip>
    ) : null;

  const openFamily = (invoice: AdminInvoiceRecord) => (
    <button
      type="button"
      className={gLinkSm}
      onClick={() => onOpenFamily(invoice.familyId)}
      data-testid={`tuition-invoices-open-family-${invoice.id}`}
    >
      {invoice.familyName}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </button>
  );

  const newInvoiceButton = (
    <button
      type="button"
      className={gBtnPopSm}
      onClick={() => setFlowOpen(true)}
      disabled={readOnly}
      data-testid="tuition-invoices-new"
    >
      <Plus className="h-4 w-4" aria-hidden />
      New invoice
    </button>
  );

  return (
    <div className="flex flex-col gap-5" data-testid="tuition-invoices-panel">
      <GardenStatTiles
        ariaLabel="Invoice totals"
        valueClassName="text-[1.45rem] min-[420px]:text-[1.7rem] sm:text-[2rem] xl:text-[2.2rem]"
        stats={[
          {
            id: "open",
            label: "Open",
            value: tileValue(summary.openCount),
            hint: tileHint(`${formatFeeAmount(summary.openCents)} still owed`),
            accent: "berry",
            active: model.filter === "open",
            onClick: () => model.changeFilter(model.filter === "open" ? "all" : "open"),
            testId: "tuition-invoices-tile-open",
          },
          {
            id: "overdue",
            label: "Overdue",
            value: tileValue(summary.overdueCount),
            hint: "Past their due date",
            accent: "gold",
            active: model.filter === "overdue",
            onClick: () => model.changeFilter(model.filter === "overdue" ? "all" : "overdue"),
            testId: "tuition-invoices-tile-overdue",
          },
          {
            id: "paid",
            label: "Paid",
            value: tileValue(summary.paidCount),
            hint: tileHint(`${formatFeeAmount(summary.paidCents)} collected`),
            accent: "forest",
            active: model.filter === "paid",
            onClick: () => model.changeFilter(model.filter === "paid" ? "all" : "paid"),
            testId: "tuition-invoices-tile-paid",
          },
        ]}
      />

      <GCard
        index={2}
        kicker="Custom invoices"
        title="Invoices"
        action={newInvoiceButton}
        data-testid="tuition-invoices-card"
      >
        <div className="flex flex-col gap-4">
          <p className="m-0 text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">
            Bill families for anything outside the tuition schedule (field trips, supplies, a
            tuition prepayment). Families pay from Billing and get a receipt.
          </p>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <GardenFilterChips
              ariaLabel="Filter invoices"
              value={model.filter}
              onChange={(key) => model.changeFilter(key as InvoiceStatusFilter)}
              busy={model.refreshing}
              options={FILTERS.map((option) => ({
                key: option.key,
                label: option.label,
                count:
                  option.key === "all"
                    ? summary.totalCount
                    : option.key === "open"
                      ? summary.openCount
                      : option.key === "overdue"
                        ? summary.overdueCount
                        : option.key === "paid"
                          ? summary.paidCount
                          : undefined,
              }))}
            />
            <GSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search invoices"
              label="Search invoices by title, family or child"
              className="lg:w-72"
              data-testid="tuition-invoices-search"
            />
          </div>

          {model.loading ? (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading invoices">
              {[0, 1, 2, 3].map((key) => (
                <div key={key} className="h-14 animate-pulse rounded-[14px] bg-[var(--sf-ink)]/5 motion-reduce:animate-none" />
              ))}
            </div>
          ) : model.error ? (
            <GardenLoadError
              title="Invoices didn't load"
              description={model.error}
              onRetry={model.retry}
            />
          ) : model.rows.length === 0 && model.filter === "all" ? (
            <GardenEmptyState
              icon={FileSpreadsheet}
              title="No invoices yet"
              description="Create one for a field trip, supplies or a tuition prepayment. You can send the same invoice to several children at once."
              action={
                <button type="button" className={gBtnOutlineSm} onClick={() => setFlowOpen(true)} disabled={readOnly}>
                  <Plus className="h-4 w-4" aria-hidden />
                  New invoice
                </button>
              }
              data-testid="tuition-invoices-empty"
            />
          ) : rows.length === 0 ? (
            <p className="m-0 rounded-[14px] bg-[var(--sf-paper)] px-4 py-3 text-[13.5px] font-semibold text-[var(--sf-soft)]">
              No invoices match this filter.{" "}
              <button
                type="button"
                className={gLinkSm}
                onClick={() => {
                  setSearch("");
                  model.changeFilter("all");
                }}
              >
                Show all invoices
              </button>
            </p>
          ) : (
            <div className="relative">
              {model.refreshing ? (
                <div className="pointer-events-none absolute inset-0 z-10 rounded-[14px] bg-white/50" aria-hidden />
              ) : null}

              {/* Table from lg up (the admin sidebar takes room too) */}
              <div className="hidden overflow-x-auto lg:block">
                <table className={G_TABLE} data-testid="tuition-invoices-table">
                  <thead>
                    <tr>
                      <th className={G_TH} scope="col">Invoice</th>
                      <th className={G_TH} scope="col">For</th>
                      <th className={G_TH} scope="col">Due</th>
                      <th className={`${G_TH} text-right`} scope="col">Amount</th>
                      <th className={G_TH} scope="col">Status</th>
                      <th className={G_TH} scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className={gRowClass({ flashed: model.flashId === invoice.id })}
                        data-testid={`tuition-invoices-row-${invoice.id}`}
                      >
                        <td className={`${G_TD} max-w-[18rem]`}>
                          <p className="m-0 text-[14px] font-extrabold text-[var(--sf-ink)]">{invoice.label}</p>
                          {invoice.metadata.description ? (
                            <p className="m-0 mt-0.5 line-clamp-1 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                              {invoice.metadata.description}
                            </p>
                          ) : null}
                          {kindChip(invoice) ? <div className="mt-1">{kindChip(invoice)}</div> : null}
                        </td>
                        <td className={G_TD}>
                          {openFamily(invoice)}
                          <p className="m-0 text-[12.5px] font-semibold text-[var(--sf-soft)]">{whoLine(invoice)}</p>
                        </td>
                        <td className={`${G_TD} min-w-[8.5rem] text-[13px] font-semibold tabular-nums text-[var(--sf-soft)]`}>
                          {dueLine(invoice)}
                        </td>
                        <td className={`${G_TD} whitespace-nowrap text-right tabular-nums`}>
                          <span className="text-[14px] font-extrabold text-[var(--sf-ink)]">
                            {formatFeeAmount(invoice.amountCents)}
                          </span>
                          {invoice.paidCents > 0 && remaining(invoice) > 0 ? (
                            <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">
                              {formatFeeAmount(remaining(invoice))} left
                            </span>
                          ) : null}
                        </td>
                        <td className={G_TD}>{statusChip(invoice)}</td>
                        <td className={G_TD}>{actions(invoice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cards below lg */}
              <ul className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-2 lg:hidden" data-testid="tuition-invoices-cards">
                {rows.map((invoice) => (
                  <li
                    key={invoice.id}
                    className={`rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 p-3.5 ${gRowClass({
                      flashed: model.flashId === invoice.id,
                    })}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="m-0 text-[14px] font-extrabold text-[var(--sf-ink)]">{invoice.label}</p>
                        <p className="m-0 mt-0.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">{whoLine(invoice)}</p>
                      </div>
                      <span className="shrink-0 text-[14px] font-extrabold tabular-nums text-[var(--sf-ink)]">
                        {formatFeeAmount(invoice.amountCents)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {statusChip(invoice)}
                      {kindChip(invoice)}
                      <span className="text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
                        {dueLine(invoice)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {openFamily(invoice)}
                      {actions(invoice)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {model.hasMore && !model.loading && !model.error ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={gBtnOutlineSm}
                onClick={model.loadMore}
                disabled={model.loadingMore}
                aria-busy={model.loadingMore || undefined}
              >
                {model.loadingMore ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {model.loadingMore ? "Loading…" : "Load more"}
              </button>
              <span className="text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
                Showing {model.rows.length} of {model.totalCount}
              </span>
            </div>
          ) : null}
          {model.loadMoreError ? (
            <GardenNotice tone="alert" role="alert">
              Couldn&apos;t load more invoices. The list above is unchanged.{" "}
              <button type="button" className={gLinkSm} onClick={model.loadMore}>
                Try again
              </button>
            </GardenNotice>
          ) : null}
        </div>
      </GCard>

      <TuitionNewInvoiceFlow
        open={flowOpen}
        organizationId={organizationId}
        previewRecipients={previewRecipients}
        onClose={() => setFlowOpen(false)}
        onCreated={() => {
          void model.refresh();
          onChanged?.();
        }}
      />

      <TuitionManualPaymentModal
        open={payTarget != null}
        charge={
          payTarget
            ? {
                id: payTarget.id,
                label: payTarget.label,
                amountCents: payTarget.amountCents,
                paidCents: payTarget.paidCents,
              }
            : null
        }
        branding={branding}
        saving={payTarget != null && model.actionKey === `${payTarget.id}:pay`}
        onClose={() => setPayTarget(null)}
        onConfirm={async (amountCents) => {
          if (!payTarget) return;
          if (await model.recordPayment(payTarget, amountCents)) {
            setPayTarget(null);
            onChanged?.();
          }
        }}
      />

      {confirmDialog}
    </div>
  );
}
