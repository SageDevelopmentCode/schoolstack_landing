"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, Loader2, Users } from "lucide-react";
import type { FamilyGuardianRecord } from "@/lib/admissions/family-guardians";
import { BusyLabel, GardenNotice, gInputClass } from "@/components/school-admin/garden/kit";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { G_FOCUS, gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import type { FamilyBillingSplitSummary } from "@/lib/tuition/types";

type SplitRow = {
  guardianId: string;
  guardianName: string;
  sharePercent: string;
};

type TuitionBillingSplitModalProps = {
  open: boolean;
  organizationId: string;
  familyId: string;
  familyName: string;
  branding: OrganizationBranding;
  onClose: () => void;
  onSaved: () => void;
};

type LoadedSplit = {
  guardians: FamilyGuardianRecord[];
  splits: FamilyBillingSplitSummary[];
};

function guardianName(guardian: FamilyGuardianRecord): string {
  return [guardian.firstName, guardian.lastName].filter(Boolean).join(" ").trim();
}

function evenRows(guardians: FamilyGuardianRecord[]): SplitRow[] {
  const evenShare = (100 / guardians.length).toFixed(1).replace(/\.0$/, "");
  return guardians.map((guardian) => ({
    guardianId: guardian.id,
    guardianName: guardianName(guardian),
    sharePercent: evenShare,
  }));
}

const MODES = [
  {
    key: "combined",
    label: "Combined billing",
    description: "The family receives one combined tuition bill.",
  },
  {
    key: "split",
    label: "Split between guardians",
    description: "Each guardian gets separate charges for their share.",
  },
] as const;

/** Billing split: one combined bill, or each guardian pays their share (Garden dialog). */
export default function TuitionBillingSplitModal({
  open,
  organizationId,
  familyId,
  familyName,
  branding,
  onClose,
  onSaved,
}: TuitionBillingSplitModalProps) {
  void branding;
  const { theme } = useSchoolAdminStoryTheme();
  // Marketing demos read and save the demo's own split (no network).
  const preview = useTuitionPreviewData();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [rows, setRows] = useState<SplitRow[]>([]);
  const [guardians, setGuardians] = useState<FamilyGuardianRecord[]>([]);
  const modeRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open || !familyId) return;

    const apply = ({ guardians: loadedGuardians, splits: loadedSplits }: LoadedSplit) => {
      setGuardians(loadedGuardians);
      setEnabled(loadedSplits.length > 0);
      if (loadedSplits.length > 0) {
        setRows(
          loadedSplits.map((split) => ({
            guardianId: split.guardianId,
            guardianName: split.guardianName,
            sharePercent: String(split.shareBps / 100),
          })),
        );
      } else if (loadedGuardians.length >= 2) {
        setRows(evenRows(loadedGuardians));
      } else {
        setRows([]);
      }
    };

    void (async () => {
      setLoading(true);
      setError(null);
      setLoadError(null);
      try {
        if (preview) {
          apply(preview.billingSplit(familyId));
          return;
        }
        const response = await fetch(`/api/tuition/families/${familyId}/billing-splits`);
        const body = (await response.json()) as {
          error?: string;
          splits?: FamilyBillingSplitSummary[];
          guardians?: FamilyGuardianRecord[];
        };
        if (!response.ok) {
          throw new Error(body.error ?? "Failed to load billing split.");
        }
        apply({ guardians: body.guardians ?? [], splits: body.splits ?? [] });
      } catch (err) {
        setLoadError(formatActionError(err, "Failed to load billing split."));
        void reportPortalOperationalError(
          "school_admin",
          { organizationId, operation: "tuition.billing_split.load", error: "" },
          err,
        );
      } finally {
        setLoading(false);
      }
    })();
    // Re-read only when the dialog opens for a family, not when the demo's data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, open]);

  const totalPercent = rows.reduce((sum, row) => sum + (Number(row.sharePercent) || 0), 0);
  const totalOk = Math.abs(totalPercent - 100) < 0.05;
  const canSave = !loading && !loadError && guardians.length >= 2 && (!enabled || totalOk);

  const handleSave = async () => {
    if (!canSave) return;
    const splits = rows.map((row) => ({
      guardianId: row.guardianId,
      guardianName: row.guardianName,
      shareBps: Math.round(Number(row.sharePercent) * 100),
    }));
    if (preview) {
      preview.saveBillingSplit(familyId, enabled ? splits : null);
      adminToast.success(enabled ? "Billing split saved" : "Billing split removed");
      onSaved();
      onClose();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/tuition/families/${familyId}/billing-splits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          enabled
            ? {
                enabled: true,
                splits: splits.map(({ guardianId, shareBps }) => ({ guardianId, shareBps })),
              }
            : { enabled: false },
        ),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(body.error ?? "Failed to save billing split.");
      }
      adminToast.success(enabled ? "Billing split saved" : "Billing split removed");
      onSaved();
      onClose();
    } catch (err) {
      const message = formatActionError(err, "Failed to save billing split.");
      setError(message);
      adminToast.error(message);
      void reportPortalOperationalError(
        "school_admin",
        { organizationId, operation: "tuition.billing_split.save", error: "" },
        err,
      );
    } finally {
      setSaving(false);
    }
  };

  const selectMode = (index: number) => {
    setEnabled(MODES[index].key === "split");
    modeRefs.current[index]?.focus();
  };

  const onModeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
    selectMode((index + step + MODES.length) % MODES.length);
  };

  return (
    <GDialog
      theme={theme}
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      icon={<Users className="h-5 w-5" aria-hidden />}
      title="Billing split"
      description={familyName}
      data-testid="tuition-billing-split-modal"
      footer={
        <>
          <button type="button" className={gBtnOutlineSm} onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            className={gBtnPopSm}
            disabled={saving || !canSave}
            onClick={() => void handleSave()}
          >
            <BusyLabel busy={saving} busyLabel="Saving…">
              Save
            </BusyLabel>
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {loading ? (
          <p className="m-0 flex items-center gap-2 text-sm font-semibold text-[var(--sf-soft)]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Loading…
          </p>
        ) : loadError ? (
          <GardenNotice tone="alert" role="alert">
            {loadError}
          </GardenNotice>
        ) : guardians.length < 2 ? (
          <GardenNotice tone="info">
            Add at least two parents with portal access before splitting tuition billing.
          </GardenNotice>
        ) : (
          <>
            <div role="radiogroup" aria-label="Billing mode" className="grid gap-2.5 sm:grid-cols-2">
              {MODES.map((mode, index) => {
                const selected = (mode.key === "split") === enabled;
                return (
                  <button
                    key={mode.key}
                    ref={(node) => {
                      modeRefs.current[index] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectMode(index)}
                    onKeyDown={(event) => onModeKeyDown(event, index)}
                    data-testid={mode.key === "split" ? "billing-split-split" : "billing-split-combined"}
                    className={`flex items-start gap-3 rounded-[18px] border-[1.5px] px-4 py-3.5 text-left transition-all duration-200 ${G_FOCUS} ${
                      selected
                        ? "border-[var(--sf-ink)] bg-[var(--sf-paper)] shadow-[0_3px_0_0_var(--sf-ink)]"
                        : "border-[var(--sf-ink)]/15 bg-white hover:-translate-y-0.5 hover:border-[var(--sf-ink)]/35"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white" : "border-[var(--sf-ink)]/25 bg-white"
                      }`}
                    >
                      {selected ? <Check className="h-3 w-3" strokeWidth={3.5} /> : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">{mode.label}</span>
                      <span className="mt-0.5 block text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
                        {mode.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {enabled ? (
              <div className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]/70 p-4">
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                  {rows.map((row) => {
                    const inputId = `billing-split-${row.guardianId}`;
                    return (
                      <li key={row.guardianId} className="flex items-center gap-3">
                        <label htmlFor={inputId} className="min-w-0 flex-1 truncate text-[14px] font-extrabold text-[var(--sf-ink)]">
                          {row.guardianName}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            id={inputId}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            step={0.1}
                            value={row.sharePercent}
                            onChange={(event) => {
                              const value = event.target.value;
                              setRows((current) =>
                                current.map((item) =>
                                  item.guardianId === row.guardianId ? { ...item, sharePercent: value } : item,
                                ),
                              );
                            }}
                            data-garden-skip
                            className={gInputClass(null, "!w-24 text-right tabular-nums")}
                          />
                          <span className="text-sm font-extrabold text-[var(--sf-soft)]" aria-hidden>
                            %
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p
                  className={`m-0 mt-3 text-[12.5px] font-bold ${totalOk ? "text-[var(--sf-soft)]" : "text-[#9a3422]"}`}
                  role={totalOk ? undefined : "alert"}
                >
                  Total: {totalPercent.toFixed(1).replace(/\.0$/, "")}%{totalOk ? "" : " · must equal 100%"}
                </p>
                <p className="m-0 mt-1 text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
                  Each guardian gets their own charge for their share of every payment.
                </p>
              </div>
            ) : null}
          </>
        )}

        {error ? (
          <GardenNotice tone="alert" role="alert">
            {error}
          </GardenNotice>
        ) : null}
      </div>
    </GDialog>
  );
}
