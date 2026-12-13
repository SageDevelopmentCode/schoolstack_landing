"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import {
  BusyLabel,
  GardenField,
  GardenNotice,
  GardenSelect,
  gInputClass,
  useGardenFieldId,
} from "@/components/school-admin/garden/kit";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import {
  billableDueDatesForAssignment,
  filterPaymentPlansForBillingStart,
  maxInstallmentsForBillingStart,
} from "@/lib/tuition/billing-start";
import { getAssignmentById } from "@/lib/tuition/assignments";
import { getRatePlanWithDetails } from "@/lib/tuition/rate-plans";
import { formatCents } from "@/lib/tuition/pricing";
import { paymentScheduleLabel } from "@/lib/tuition/setup-wizard";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import type {
  RatePlanWithDetails,
  TuitionEnrollmentAssignment,
  TuitionPaymentPlan,
} from "@/lib/tuition/types";
import { createClient } from "@/utils/supabase/client";

type TuitionAssignmentModalProps = {
  open: boolean;
  organizationId: string;
  assignmentId: string;
  branding: OrganizationBranding;
  ratePlans: RatePlanWithDetails[];
  onClose: () => void;
  onSaved: () => void;
};

type FormSnapshot = {
  ratePlanId: string;
  rateTierId: string;
  paymentPlanId: string;
  billingStart: string;
};

function resolveTierId(
  ratePlan: RatePlanWithDetails,
  assignment: TuitionEnrollmentAssignment | null,
): string {
  if (
    assignment?.rateTierId &&
    ratePlan.tiers.some((tier) => tier.id === assignment.rateTierId)
  ) {
    return assignment.rateTierId;
  }
  return (
    ratePlan.tiers.find((tier) => tier.isDefault)?.id ??
    ratePlan.tiers[0]?.id ??
    ""
  );
}

function resolvePaymentPlanId(
  ratePlan: RatePlanWithDetails,
  assignment: TuitionEnrollmentAssignment | null,
): string {
  if (
    assignment?.paymentPlanId &&
    ratePlan.paymentPlans.some((plan) => plan.id === assignment.paymentPlanId)
  ) {
    return assignment.paymentPlanId;
  }
  const defaultPlan =
    ratePlan.paymentPlans.find((plan) => plan.isDefault) ?? ratePlan.paymentPlans[0];
  return defaultPlan?.id ?? "";
}

export default function TuitionAssignmentModal({
  open,
  organizationId,
  assignmentId,
  branding,
  ratePlans,
  onClose,
  onSaved,
}: TuitionAssignmentModalProps) {
  void branding;
  const { theme } = useSchoolAdminStoryTheme();
  const supabase = useMemo(() => createClient(), []);
  // Marketing demos read and save the demo's own assignment (no network).
  const preview = useTuitionPreviewData();
  const catalogFieldId = useGardenFieldId("tuition-catalog");
  const tierFieldId = useGardenFieldId("tuition-tier");
  const startFieldId = useGardenFieldId("tuition-billing-start");
  const scheduleFieldId = useGardenFieldId("tuition-schedule");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrollmentProgramId, setEnrollmentProgramId] = useState<string | null>(null);
  const [ratePlanId, setRatePlanId] = useState("");
  const [rateTierId, setRateTierId] = useState<string>("");
  const [paymentPlanId, setPaymentPlanId] = useState<string>("");
  const [billingStart, setBillingStart] = useState<string>("");
  const [ratePlanName, setRatePlanName] = useState("");
  const [ratePlanEffectiveStart, setRatePlanEffectiveStart] = useState<string | null>(
    null,
  );
  const [ratePlanEffectiveEnd, setRatePlanEffectiveEnd] = useState<string | null>(
    null,
  );
  const [tierOptions, setTierOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [paymentPlans, setPaymentPlans] = useState<TuitionPaymentPlan[]>([]);
  const [paymentOptions, setPaymentOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [pendingPaymentPlanSelection, setPendingPaymentPlanSelection] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<FormSnapshot | null>(null);
  const [loadedAssignment, setLoadedAssignment] =
    useState<TuitionEnrollmentAssignment | null>(null);

  const catalogOptions = useMemo(
    () =>
      enrollmentProgramId
        ? ratePlans.filter(
            (plan) =>
              plan.status === "active" && plan.programId === enrollmentProgramId,
          )
        : [],
    [enrollmentProgramId, ratePlans],
  );

  const showRateCatalogSelect = catalogOptions.length > 1;

  const applyRatePlanToForm = useCallback(
    (
      ratePlan: RatePlanWithDetails,
      assignment: TuitionEnrollmentAssignment | null,
      options?: { useAssignmentValues?: boolean },
    ) => {
      const useAssignment = options?.useAssignmentValues ?? false;
      const nextTierId = useAssignment
        ? resolveTierId(ratePlan, assignment)
        : resolveTierId(ratePlan, null);
      const nextPaymentPlanId = useAssignment
        ? resolvePaymentPlanId(ratePlan, assignment)
        : resolvePaymentPlanId(ratePlan, null);
      const resolvedBillingStart =
        (useAssignment ? assignment?.effectiveStart : null) ??
        ratePlan.effectiveStart ??
        "";

      setRatePlanId(ratePlan.id);
      setRatePlanName(ratePlan.name);
      setRatePlanEffectiveStart(ratePlan.effectiveStart);
      setRatePlanEffectiveEnd(ratePlan.effectiveEnd);
      setBillingStart(resolvedBillingStart);
      setPendingPaymentPlanSelection(
        useAssignment
          ? assignment?.metadata.pendingPaymentPlanSelection === true
          : ratePlan.paymentPlans.length > 1,
      );
      setRateTierId(nextTierId);
      setPaymentPlanId(nextPaymentPlanId);
      setPaymentPlans(ratePlan.paymentPlans);

      const maxInstallments = maxInstallmentsForBillingStart(
        ratePlan.effectiveStart,
        ratePlan.effectiveEnd,
        resolvedBillingStart,
      );
      const allowedPlans = filterPaymentPlansForBillingStart(
        ratePlan.paymentPlans,
        maxInstallments,
      );
      setTierOptions(
        ratePlan.tiers.map((tier) => ({
          value: tier.id,
          label: tier.label,
        })),
      );
      setPaymentOptions(
        allowedPlans.map((plan) => ({
          value: plan.id,
          label: plan.name || paymentScheduleLabel(plan.installmentCount),
        })),
      );
    },
    [],
  );

  const isAssignmentDirty =
    savedSnapshot != null &&
    (ratePlanId !== savedSnapshot.ratePlanId ||
      rateTierId !== savedSnapshot.rateTierId ||
      paymentPlanId !== savedSnapshot.paymentPlanId ||
      billingStart !== savedSnapshot.billingStart);

  useEffect(() => {
    if (!open || !assignmentId) return;

    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const previewRow = preview?.getAssignment(assignmentId) ?? null;
        const assignment = preview
          ? (previewRow?.assignment ?? null)
          : await getAssignmentById(supabase, assignmentId);
        if (!assignment) {
          setError("Assignment not found.");
          return;
        }
        setLoadedAssignment(assignment);

        let programId: string | null = previewRow?.programId ?? null;
        if (!preview) {
          const { data: enrollment, error: enrollmentError } = await supabase
            .from("enrollments")
            .select("program_id")
            .eq("id", assignment.enrollmentId)
            .maybeSingle();

          if (enrollmentError) throw enrollmentError;
          programId = enrollment?.program_id ? String(enrollment.program_id) : null;
        }
        setEnrollmentProgramId(programId);

        const fromProps = ratePlans.find((plan) => plan.id === assignment.ratePlanId);
        const ratePlan =
          fromProps ??
          (preview ? null : await getRatePlanWithDetails(supabase, assignment.ratePlanId));
        if (!ratePlan) {
          setError("Rate plan not found.");
          return;
        }

        applyRatePlanToForm(ratePlan, assignment, { useAssignmentValues: true });
        const resolvedBillingStart =
          assignment.effectiveStart ?? ratePlan.effectiveStart ?? "";
        setSavedSnapshot({
          ratePlanId: assignment.ratePlanId,
          rateTierId: resolveTierId(ratePlan, assignment),
          paymentPlanId: resolvePaymentPlanId(ratePlan, assignment),
          billingStart: resolvedBillingStart,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load assignment.");
        void reportPortalOperationalError(
          "school_admin",
          {
            organizationId,
            operation: "tuition.assignment.load",
            error: "",
          },
          err,
        );
      } finally {
        setLoading(false);
      }
    })();
    // Re-read only when the dialog opens for an assignment, not when the demo's data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyRatePlanToForm, assignmentId, open, ratePlans, supabase]);

  const handleRateCatalogChange = (nextPlanId: string) => {
    const ratePlan = catalogOptions.find((plan) => plan.id === nextPlanId);
    if (!ratePlan) return;
    applyRatePlanToForm(ratePlan, loadedAssignment, { useAssignmentValues: false });
  };

  const handleSave = async () => {
    if (!isAssignmentDirty) return;
    setSaving(true);
    setError(null);
    try {
      const patchBody: {
        ratePlanId?: string;
        rateTierId: string | null;
        paymentPlanId: string;
        effectiveStart?: string | null;
      } = {
        rateTierId: rateTierId || null,
        paymentPlanId,
      };
      if (savedSnapshot != null && ratePlanId !== savedSnapshot.ratePlanId) {
        patchBody.ratePlanId = ratePlanId;
      }
      if (savedSnapshot != null && billingStart !== savedSnapshot.billingStart) {
        patchBody.effectiveStart = billingStart || null;
      }

      if (preview) {
        preview.saveAssignment({
          assignmentId,
          ratePlanId,
          rateTierId: rateTierId || null,
          paymentPlanId,
          billingStart: billingStart || null,
        });
        setSavedSnapshot({ ratePlanId, rateTierId, paymentPlanId, billingStart });
        adminToast.success("Billing setup saved");
        onSaved();
        return;
      }

      const response = await fetch(`/api/tuition/assignments/${assignmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody),
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to update assignment.");
      }
      setSavedSnapshot({ ratePlanId, rateTierId, paymentPlanId, billingStart });
      adminToast.success("Billing setup saved");
      onSaved();
    } catch (err) {
      const message = formatActionError(err, "Failed to update assignment.");
      void reportPortalOperationalError(
        "school_admin",
        {
          organizationId,
          operation: "tuition.assignment.save",
          error: "",
        },
        err,
      );
      setError(message);
      adminToast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const modalTitle = pendingPaymentPlanSelection
    ? "Set payment schedule"
    : "Edit tier & schedule";

  // What the family pays with the current choices, for the summary line.
  const selectedCatalog = ratePlans.find((plan) => plan.id === ratePlanId) ?? null;
  const selectedTier = selectedCatalog?.tiers.find((tier) => tier.id === rateTierId) ?? null;
  const selectedSchedule = paymentPlans.find((plan) => plan.id === paymentPlanId) ?? null;
  const installmentCount =
    selectedSchedule && billingStart
      ? billableDueDatesForAssignment({
          installmentCount: selectedSchedule.installmentCount,
          billingDayOfMonth: selectedSchedule.billingDayOfMonth,
          billingStart,
          ratePlanStart: ratePlanEffectiveStart,
          ratePlanEnd: ratePlanEffectiveEnd,
        }).length
      : 0;
  const perPaymentCents =
    selectedTier && selectedSchedule
      ? Math.round(selectedTier.amountCents / Math.max(1, selectedSchedule.installmentCount))
      : null;

  const handleBillingStartChange = (nextStart: string) => {
    setBillingStart(nextStart);
    if (!nextStart) return;
    const nextMax = maxInstallmentsForBillingStart(
      ratePlanEffectiveStart,
      ratePlanEffectiveEnd,
      nextStart,
    );
    const allowedPlans = filterPaymentPlansForBillingStart(paymentPlans, nextMax);
    setPaymentOptions(
      allowedPlans.map((plan) => ({
        value: plan.id,
        label: plan.name || paymentScheduleLabel(plan.installmentCount),
      })),
    );
    if (paymentPlanId && !allowedPlans.some((plan) => plan.id === paymentPlanId)) {
      setPaymentPlanId(allowedPlans[0]?.id ?? "");
    }
  };

  return (
    <GDialog
      theme={theme}
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="md"
      icon={<CalendarClock className="h-5 w-5" aria-hidden />}
      title={modalTitle}
      description={ratePlanName || "Rate catalog"}
      data-testid="tuition-assignment-modal"
      footer={
        <>
          <button type="button" className={gBtnOutlineSm} onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            className={gBtnPopSm}
            onClick={() => void handleSave()}
            disabled={saving || loading || !isAssignmentDirty}
          >
            <BusyLabel busy={saving} busyLabel="Saving…">
              Save changes
            </BusyLabel>
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {loading ? (
          <p className="m-0 flex items-center gap-2 text-sm font-semibold text-[var(--sf-soft)]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Loading billing setup…
          </p>
        ) : (
          <>
            {showRateCatalogSelect ? (
              <GardenField id={catalogFieldId} label="Rate catalog">
                <GardenSelect
                  id={catalogFieldId}
                  value={ratePlanId}
                  onChange={handleRateCatalogChange}
                  options={catalogOptions.map((plan) => ({ value: plan.id, label: plan.name }))}
                />
              </GardenField>
            ) : null}

            <GardenField
              id={tierFieldId}
              label="Tuition rate tier"
              hint={tierOptions.length <= 1 ? "This catalog has one tier." : undefined}
            >
              <GardenSelect
                id={tierFieldId}
                value={rateTierId}
                onChange={setRateTierId}
                options={tierOptions}
                disabled={tierOptions.length <= 1}
              />
            </GardenField>

            <div className="grid gap-4 sm:grid-cols-2">
              <GardenField id={startFieldId} label="Billing start">
                <input
                  id={startFieldId}
                  type="date"
                  value={billingStart}
                  onChange={(event) => handleBillingStartChange(event.target.value)}
                  data-garden-skip
                  className={gInputClass()}
                />
              </GardenField>

              <GardenField id={scheduleFieldId} label="Payment schedule">
                <GardenSelect
                  id={scheduleFieldId}
                  value={paymentPlanId}
                  onChange={setPaymentPlanId}
                  options={paymentOptions}
                  disabled={paymentOptions.length <= 1}
                />
              </GardenField>
            </div>

            {perPaymentCents != null && installmentCount > 0 ? (
              <p
                className="m-0 rounded-[14px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] px-4 py-3 text-[13.5px] font-semibold text-[var(--sf-ink)]/80"
                data-testid="tuition-assignment-summary"
              >
                {installmentCount === 1 ? (
                  <>
                    One payment of{" "}
                    <span className="font-extrabold text-[var(--sf-ink)]">{formatCents(perPaymentCents)}</span>
                  </>
                ) : (
                  <>
                    {installmentCount} payments of{" "}
                    <span className="font-extrabold text-[var(--sf-ink)]">{formatCents(perPaymentCents)}</span>
                  </>
                )}
                , before any adjustments.
              </p>
            ) : null}

            <GardenNotice tone={pendingPaymentPlanSelection ? "warning" : "info"}>
              {pendingPaymentPlanSelection
                ? "The family has not confirmed a payment schedule yet. You can override the schedule here if needed."
                : "Changing catalog, tier, or schedule regenerates future unpaid charges."}
            </GardenNotice>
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
