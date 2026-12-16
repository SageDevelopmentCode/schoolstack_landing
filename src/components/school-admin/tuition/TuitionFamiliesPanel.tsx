"use client";

import { useAdminConfirm } from "@/components/school-admin/garden/useAdminConfirm";
import { GardenLoadError } from "@/components/school-admin/garden/kit";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  tabPanelTransition,
  tabPanelVariants,
} from "@/lib/school-admin/admin-modal-motion";
import { useSchoolAdminStoryTheme } from "@/components/school-admin/SchoolAdminStoryShell";
import { SchoolAdminSplitPaneSkeleton } from "@/components/school-admin/skeletons";
import AdminButton from "@/components/school-admin/ui/story/AdminButton";
import AdminCard from "@/components/school-admin/ui/story/AdminCard";
import AdminChip from "@/components/school-admin/ui/story/AdminChip";
import TuitionBillingSplitModal from "@/components/school-admin/tuition/TuitionBillingSplitModal";
import TuitionFamilyListSidebar, {
  EnrollmentStatusChip,
} from "@/components/school-admin/tuition/TuitionFamilyListSidebar";
import TuitionFamilyTabBar from "@/components/school-admin/tuition/TuitionFamilyTabBar";
import TuitionNewInvoiceFlow from "@/components/school-admin/tuition/TuitionNewInvoiceFlow";
import { recipientFamilyFromSummary } from "@/components/school-admin/tuition/useTuitionInvoicesModel";
import TuitionManualPaymentModal from "@/components/school-admin/tuition/TuitionManualPaymentModal";
import TuitionRateCatalogAssignModal from "@/components/school-admin/tuition/TuitionRateCatalogAssignModal";
import TuitionStudentBadge from "@/components/school-admin/tuition/TuitionStudentBadge";
import { useTuitionPreviewData } from "@/components/school-admin/tuition/tuition-preview-data";
import {
  DEFAULT_TUITION_FAMILY_TAB,
  type TuitionFamilyTabId,
} from "@/components/school-admin/tuition/tuition-family-tabs";
import {
  adminChipToneFromChargeBadge,
  formatParentChargeDueLine,
  formatParentChargeStatusBadge,
} from "@/lib/tuition/charge-status-display";
import { listChargesForFamily } from "@/lib/tuition/charges";
import { isTuitionPrepaymentInvoice } from "@/lib/tuition/invoice-kind";
import {
  TUITION_REFUND_BLOCKED_MESSAGES,
  tuitionRefundBlockReason,
} from "@/lib/tuition/refund-eligibility";
import { listTuitionPaymentsForFamily } from "@/lib/tuition/payments";
import { childFirstNameFromFullName } from "@/lib/tuition/parent-billing-summary";
import { formatCents } from "@/lib/tuition/pricing";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { INVOICE_KIND_LABELS, isCustomInvoice } from "@/lib/tuition/invoice-kind";
import {
  buildGuardianColorIndexMap,
  formatSharePercent,
  groupChargesForSplitBilling,
  resolveGuardianName,
  resolveShareBps,
} from "@/lib/tuition/split-billing-schedule-display";
import {
  buildStudentColorIndexMap,
  getStudentBadgeColors,
} from "@/lib/tuition/student-badge-colors";
import { parentThemeToAdminCompat } from "@/lib/organization-settings/parent-theme";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { partitionUnassignedEnrollments } from "@/lib/tuition/tuition-readiness";
import { toastTuitionSyncResult } from "@/lib/tuition/sync-assignments-toast";
import type {
  CatalogTuitionSummary,
  FamilyAssignmentSummary,
  FamilyBillingSummary,
  RatePlanWithDetails,
  TuitionCharge,
  UnassignedEnrollmentSummary,
} from "@/lib/tuition/types";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { createClient } from "@/utils/supabase/client";

const OPEN_CHARGE_STATUSES = new Set(["scheduled", "sent", "overdue"]);

const FAMILIES_PAGE_SIZE = 50;

function tuitionUnenrolledToggleStorageKey(organizationId: string): string {
  return `tuition-show-unenrolled:${organizationId}`;
}

function readStoredShowUnenrolledFamilies(organizationId: string): boolean {
  if (typeof window === "undefined") return false;
  return (
    sessionStorage.getItem(tuitionUnenrolledToggleStorageKey(organizationId)) === "true"
  );
}

function persistShowUnenrolledFamilies(
  organizationId: string,
  showUnenrolledFamilies: boolean,
): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(
    tuitionUnenrolledToggleStorageKey(organizationId),
    String(showUnenrolledFamilies),
  );
}

function pickDefaultFamilyId(
  rows: FamilyBillingSummary[],
  options: {
    preferredId?: string | null;
    previousId?: string | null;
    includeUnenrolled?: boolean;
  },
): string | null {
  const visibleRows = options.includeUnenrolled
    ? rows
    : rows.filter((row) => row.tuitionListVisibility === "active");
  if (
    options.preferredId &&
    visibleRows.some((row) => row.familyId === options.preferredId)
  ) {
    return options.preferredId;
  }
  if (
    options.previousId &&
    visibleRows.some((row) => row.familyId === options.previousId)
  ) {
    return options.previousId;
  }
  const activeRow = rows.find((row) => row.tuitionListVisibility === "active");
  return activeRow?.familyId ?? visibleRows[0]?.familyId ?? null;
}


async function fetchFamiliesPage(
  organizationId: string,
  offset: number,
): Promise<{
  families: FamilyBillingSummary[];
  hasMore: boolean;
}> {
  const params = new URLSearchParams({
    organizationId,
    limit: String(FAMILIES_PAGE_SIZE),
    offset: String(offset),
  });
  const response = await fetch(`/api/school-admin/tuition/families?${params}`);
  const payload = (await response.json()) as {
    families?: FamilyBillingSummary[];
    hasMore?: boolean;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error ?? "Failed to load families.");
  }
  return {
    families: payload.families ?? [],
    hasMore: payload.hasMore ?? false,
  };
}

type TuitionFamiliesPanelProps = {
  organizationId: string;
  slug: string;
  branding: OrganizationBranding;
  reloadToken?: number;
  initialFamilyId?: string | null;
  initialFamilies?: FamilyBillingSummary[];
  previewMode?: boolean;
  ratePlans: RatePlanWithDetails[];
  onAdjust: (familyId: string, assignmentId: string, studentName: string | null) => void;
  onEditAssignment: (assignmentId: string) => void;
  onRefresh: () => void;
};

function CatalogTuitionAmount({
  catalogTuition,
  theme,
  size = "lg",
}: {
  catalogTuition: CatalogTuitionSummary;
  theme: ParentThemeTokens;
  size?: "lg" | "sm";
}) {
  const hasDiscount = catalogTuition.baseCents !== catalogTuition.adjustedCents;
  const amountClass = size === "lg" ? "text-lg font-semibold" : "text-sm font-medium";

  return (
    <p className={`${amountClass} flex items-center gap-2`} style={{ color: theme.ink }}>
      {hasDiscount ? (
        <>
          <span style={{ color: theme.muted, textDecoration: "line-through" }}>
            {formatCents(catalogTuition.baseCents)}
          </span>
          <span>{formatCents(catalogTuition.adjustedCents)}</span>
        </>
      ) : (
        <span>{formatCents(catalogTuition.adjustedCents)}</span>
      )}
    </p>
  );
}

function UnassignedStudentRow({
  enrollment,
  theme,
  onAssign,
  assigning,
}: {
  enrollment: UnassignedEnrollmentSummary;
  theme: ParentThemeTokens;
  onAssign: () => void;
  assigning: boolean;
}) {
  return (
    <li className="flex flex-col gap-2 text-sm sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-1">
        <span className="font-medium" style={{ color: theme.ink }}>
          {enrollment.studentName}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <EnrollmentStatusChip status={enrollment.status} theme={theme} />
          <AdminChip theme={theme} tone="purple">
            {enrollment.programName}
          </AdminChip>
        </div>
      </div>
      <AdminButton
        theme={theme}
        variant="primary"
        size="compact"
        className="self-start shrink-0"
        disabled={assigning}
        onClick={onAssign}
      >
        Assign tuition
      </AdminButton>
    </li>
  );
}

function AssignmentMetaBadges({
  assignment,
  theme,
}: {
  assignment: FamilyAssignmentSummary;
  theme: ParentThemeTokens;
}) {
  const catalogDetail = [assignment.rateCatalogDetailLabel, assignment.rateCatalogPeriodLabel]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-1.5">
      <EnrollmentStatusChip
        status={assignment.enrollmentStatus}
        theme={theme}
        enrolledAt={assignment.enrolledAt}
      />
      <AdminChip theme={theme} tone="purple">
        Rate catalog: {assignment.ratePlanName}
      </AdminChip>
      {assignment.tierLabel ? (
        <AdminChip theme={theme} tone="info">
          {assignment.tierLabel}
        </AdminChip>
      ) : null}
      {!assignment.pendingPaymentPlanSelection ? (
        <AdminChip theme={theme} tone="info">
          {assignment.paymentPlanLabel}
        </AdminChip>
      ) : null}
      {assignment.pendingPaymentPlanSelection ? (
        <AdminChip theme={theme} tone="warning">
          Awaiting schedule choice
        </AdminChip>
      ) : null}
      {assignment.activeAdjustmentCount > 0 && assignment.adjustmentSummaryLabel ? (
        <AdminChip
          theme={theme}
          tone="success"
          className="max-w-full truncate"
        >
          <span title={assignment.adjustmentSummaryFull ?? assignment.adjustmentSummaryLabel}>
            {assignment.adjustmentSummaryLabel}
          </span>
        </AdminChip>
      ) : null}
      </div>
      {catalogDetail ? (
        <p className="text-xs" style={{ color: theme.muted }}>
          {catalogDetail}
        </p>
      ) : null}
    </div>
  );
}

export default function TuitionFamiliesPanel({
  organizationId,
  slug,
  branding,
  reloadToken = 0,
  initialFamilyId = null,
  initialFamilies,
  previewMode = false,
  ratePlans,
  onAdjust,
  onEditAssignment,
  onRefresh,
}: TuitionFamiliesPanelProps) {
  void branding;
  const { theme } = useSchoolAdminStoryTheme();
  const C = useMemo(() => parentThemeToAdminCompat(theme), [theme]);
  const { confirm, dialog: confirmDialog } = useAdminConfirm(C);
  // Marketing demos: actions change the demo's own tuition state instead of calling the API.
  const preview = useTuitionPreviewData();
  const [familiesLoadError, setFamiliesLoadError] = useState<string | null>(null);
  const supabase = useMemo(() => createClient(), []);
  const hasInitialFamilies = initialFamilies !== undefined;
  const [familySearchQuery, setFamilySearchQuery] = useState("");
  const [showUnenrolledFamilies, setShowUnenrolledFamilies] = useState(() =>
    readStoredShowUnenrolledFamilies(organizationId),
  );
  const reducedMotion = useReducedMotion() ?? false;
  const [families, setFamilies] = useState<FamilyBillingSummary[]>(
    initialFamilies ?? [],
  );
  const [hasMoreFamilies, setHasMoreFamilies] = useState(false);
  const [loadingMoreFamilies, setLoadingMoreFamilies] = useState(false);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(() => {
    if (initialFamilyId && initialFamilies?.some((row) => row.familyId === initialFamilyId)) {
      return initialFamilyId;
    }
    return initialFamilies?.[0]?.familyId ?? null;
  });
  const [loading, setLoading] = useState(!hasInitialFamilies);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [invoiceNotice, setInvoiceNotice] = useState<string | null>(null);
  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<UnassignedEnrollmentSummary | null>(
    null,
  );
  const [manualPaymentCharge, setManualPaymentCharge] = useState<{
    id: string;
    label: string;
    amountCents: number;
    paidCents: number;
  } | null>(null);
  const [activeFamilyTab, setActiveFamilyTab] = useState<TuitionFamilyTabId>(
    DEFAULT_TUITION_FAMILY_TAB,
  );
  const [familyCharges, setFamilyCharges] = useState<
    Awaited<ReturnType<typeof listChargesForFamily>>
  >([]);
  const [familyPayments, setFamilyPayments] = useState<PaymentRecord[]>([]);
  const selectedFamilyIdRef = useRef<string | null>(null);
  const showUnenrolledFamiliesRef = useRef(showUnenrolledFamilies);

  useEffect(() => {
    showUnenrolledFamiliesRef.current = showUnenrolledFamilies;
  }, [showUnenrolledFamilies]);

  const unenrolledCount = useMemo(
    () => families.filter((family) => family.tuitionListVisibility === "unenrolled").length,
    [families],
  );

  const handleToggleUnenrolled = useCallback(() => {
    setShowUnenrolledFamilies((current) => {
      const next = !current;
      persistShowUnenrolledFamilies(organizationId, next);
      if (current) {
        const selected = families.find((family) => family.familyId === selectedFamilyIdRef.current);
        if (selected?.tuitionListVisibility === "unenrolled") {
          const nextSelected = pickDefaultFamilyId(families, {
            includeUnenrolled: false,
          });
          selectedFamilyIdRef.current = nextSelected;
          setSelectedFamilyId(nextSelected);
          setActiveFamilyTab(DEFAULT_TUITION_FAMILY_TAB);
        }
      }
      return next;
    });
  }, [families, organizationId]);


  const selectFamily = useCallback((familyId: string) => {
    selectedFamilyIdRef.current = familyId;
    setSelectedFamilyId(familyId);
    setActiveFamilyTab(DEFAULT_TUITION_FAMILY_TAB);
  }, []);

  const loadFamilies = useCallback(async () => {
    if (previewMode) return;

    setLoading(true);
    try {
      const { families: rows, hasMore } = await fetchFamiliesPage(organizationId, 0);
      setFamilies(rows);
      setHasMoreFamilies(hasMore);
      const prev = selectedFamilyIdRef.current;
      const preferred =
        initialFamilyId && rows.some((row) => row.familyId === initialFamilyId)
          ? initialFamilyId
          : null;
      const preferredRow = preferred
        ? rows.find((row) => row.familyId === preferred)
        : null;
      let includeUnenrolled = showUnenrolledFamiliesRef.current;
      if (preferredRow?.tuitionListVisibility === "unenrolled") {
        includeUnenrolled = true;
        setShowUnenrolledFamilies(true);
        persistShowUnenrolledFamilies(organizationId, true);
      }
      const next = pickDefaultFamilyId(rows, {
        preferredId: preferred,
        previousId: prev,
        includeUnenrolled,
      });
      if (next !== prev) {
        setActiveFamilyTab(DEFAULT_TUITION_FAMILY_TAB);
      }
      selectedFamilyIdRef.current = next;
      setSelectedFamilyId(next);
      setFamiliesLoadError(null);
    } catch (err) {
      setFamiliesLoadError(formatActionError(err, "Failed to load families."));
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.load",
        error: "",
      }, err);
    } finally {
      setLoading(false);
    }
  }, [initialFamilyId, organizationId, previewMode]);

  const loadMoreFamilies = useCallback(async () => {
    if (previewMode || !hasMoreFamilies || loadingMoreFamilies) return;
    setLoadingMoreFamilies(true);
    try {
      const { families: rows, hasMore } = await fetchFamiliesPage(
        organizationId,
        families.length,
      );
      setFamilies((prev) => {
        const existing = new Set(prev.map((family) => family.familyId));
        const merged = [...prev];
        for (const row of rows) {
          if (!existing.has(row.familyId)) merged.push(row);
        }
        return merged;
      });
      setHasMoreFamilies(hasMore);
    } finally {
      setLoadingMoreFamilies(false);
    }
  }, [families.length, hasMoreFamilies, loadingMoreFamilies, organizationId, previewMode]);

  const refreshFamilySummaries = useCallback(async () => {
    if (previewMode && initialFamilies) return initialFamilies;

    const { families: rows, hasMore } = await fetchFamiliesPage(organizationId, 0);
    setFamilies(rows);
    setHasMoreFamilies(hasMore);
    return rows;
  }, [initialFamilies, organizationId, previewMode]);

  const refreshSelectedFamilyDetails = useCallback(async (familyId: string) => {
    if (previewMode) {
      setFamilyCharges([]);
      setFamilyPayments([]);
      return;
    }

    const [charges, payments] = await Promise.all([
      listChargesForFamily(supabase, familyId),
      listTuitionPaymentsForFamily(supabase, familyId),
    ]);
    setFamilyCharges(charges);
    setFamilyPayments(payments);
  }, [previewMode, supabase]);

  useEffect(() => {
    if (previewMode || hasInitialFamilies) return;
    queueMicrotask(() => {
      void loadFamilies();
    });
  }, [hasInitialFamilies, loadFamilies, previewMode, reloadToken]);

  useEffect(() => {
    if (!initialFamilies) return;
    queueMicrotask(() => {
      setFamilies(initialFamilies);
      setLoading(false);
      setHasMoreFamilies(false);
      const nextId = pickDefaultFamilyId(initialFamilies, {
        preferredId: initialFamilyId,
        previousId: selectedFamilyIdRef.current,
        includeUnenrolled: showUnenrolledFamiliesRef.current,
      });
      selectedFamilyIdRef.current = nextId;
      setSelectedFamilyId(nextId);
    });
  }, [initialFamilies, initialFamilyId]);

  const selectedFamily =
    families.find((f) => f.familyId === selectedFamilyId) ?? null;

  const handleManualPayment = async (amountCents: number) => {
    if (!manualPaymentCharge) return;
    if (preview) {
      preview.recordPayment(manualPaymentCharge.id, amountCents);
      adminToast.success("Manual payment recorded");
      setManualPaymentCharge(null);
      return;
    }
    if (previewMode) return;
    const chargeId = manualPaymentCharge.id;
    setActionLoading(chargeId);
    try {
      const response = await fetch(`/api/tuition/charges/${chargeId}/manual-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to record manual payment.");
      }
      adminToast.success("Manual payment recorded");
      setManualPaymentCharge(null);
      await refreshFamilySummaries();
      if (selectedFamilyId) {
        await refreshSelectedFamilyDetails(selectedFamilyId);
      }
    } catch (err) {
      const message = formatActionError(err, "Failed to record manual payment.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.record_payment",
        error: "",
      }, err);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleWaiveCharge = async (charge: {
    id: string;
    label: string;
    amountCents: number;
    chargeType: TuitionCharge["chargeType"];
    status: string;
  }) => {
    const isLateFee = charge.chargeType === "late_fee";
    const isInvoice = charge.chargeType === "invoice";
    const confirmMessage = isLateFee
      ? `Waive this ${formatCents(charge.amountCents)} late fee? It will be removed from the family's balance.`
      : isInvoice
        ? `Cancel the ${formatFeeAmount(charge.amountCents)} invoice “${charge.label}”? The family won't be able to pay it anymore.`
        : `Waive ${charge.label}? This forgives the overdue installment and any linked late fees.`;

    if (
      !(await confirm({
        title: isLateFee
          ? `Waive the ${formatCents(charge.amountCents)} late fee?`
          : isInvoice
            ? "Cancel this invoice?"
            : `Waive ${charge.label}?`,
        description: confirmMessage,
        confirmLabel: isLateFee ? "Waive late fee" : isInvoice ? "Cancel invoice" : "Waive charge",
      }))
    ) {
      return;
    }

    if (preview) {
      preview.waiveCharge(charge.id);
      adminToast.success(isLateFee ? "Late fee waived." : `${charge.label} waived.`, {
        description: `${formatCents(charge.amountCents)} was removed from the family's balance.`,
      });
      return;
    }

    setActionLoading(charge.id);
    setPanelError(null);
    try {
      const response = await fetch(`/api/tuition/charges/${charge.id}/waive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to waive charge.");
      }
      adminToast.success(
        isLateFee ? "Late fee waived." : isInvoice ? "Invoice canceled." : `${charge.label} waived.`,
        {
          description: `${isInvoice ? formatFeeAmount(charge.amountCents) : formatCents(charge.amountCents)} was removed from the family's balance.`,
        },
      );
      await refreshFamilySummaries();
      if (selectedFamilyId) {
        await refreshSelectedFamilyDetails(selectedFamilyId);
      }
    } catch (err) {
      const message = formatActionError(err, "Failed to waive charge.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.waive_charge",
        error: "",
      }, err);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendInvoice = async (chargeId: string) => {
    if (preview) {
      preview.markChargeSent(chargeId);
      setInvoiceNotice("Invoice sent by email.");
      adminToast.success("Invoice sent");
      return;
    }
    setActionLoading(chargeId);
    setInvoiceNotice(null);
    try {
      const response = await fetch(`/api/tuition/charges/${chargeId}/send`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        error?: string;
        emailed?: boolean;
      };
      if (!response.ok) {
        const message = payload.error ?? "Failed to send invoice.";
        setPanelError(message);
        adminToast.error(message);
        return;
      }
      const notice = payload.emailed
        ? "Invoice sent by email."
        : "Charge marked sent. Email was not sent (mail not configured or family has no email).";
      setInvoiceNotice(notice);
      adminToast.success(payload.emailed ? "Invoice sent" : "Charge marked sent");
      await refreshFamilySummaries();
      if (selectedFamilyId) {
        await refreshSelectedFamilyDetails(selectedFamilyId);
      }
    } catch (err) {
      const message = formatActionError(err, "Failed to send invoice.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.send_invoice",
        error: "",
      }, err);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleInvoiceCreated = async (familyId: string) => {
    setActiveFamilyTab("schedule");
    await refreshFamilySummaries();
    await refreshSelectedFamilyDetails(familyId);
  };

  const handleRefund = async (paymentId: string, amountCents?: number) => {
    if (
      !(await confirm({
        title: amountCents != null ? `Refund ${formatCents(amountCents)}?` : "Refund this payment?",
        description: "The payment is refunded to the family. This can't be undone from here.",
        confirmLabel: "Refund payment",
      }))
    ) {
      return;
    }
    if (preview) {
      preview.refundPayment(paymentId);
      adminToast.success("Refund processed.", {
        description: amountCents != null ? `${formatCents(amountCents)} refunded.` : undefined,
      });
      return;
    }
    setActionLoading(paymentId);
    try {
      const response = await fetch(`/api/tuition/payments/${paymentId}/refund`, {
        method: "POST",
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Failed to process refund.");
      }
      adminToast.success("Refund processed.", {
        description: amountCents != null ? `${formatCents(amountCents)} refunded.` : undefined,
      });
      await refreshFamilySummaries();
      if (selectedFamilyId) {
        await refreshSelectedFamilyDetails(selectedFamilyId);
      }
    } catch (err) {
      const message = formatActionError(err, "Failed to process refund.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.refund",
        error: "",
      }, err);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnassign = async (assignmentId: string) => {
    if (
      !(await confirm({
        title: "Unassign tuition for this student?",
        description: "Future unpaid charges will be removed.",
        confirmLabel: "Unassign tuition",
      }))
    ) {
      return;
    }

    if (preview) {
      preview.unassign(assignmentId);
      adminToast.success("Tuition unassigned");
      return;
    }

    setActionLoading(assignmentId);
    setPanelError(null);
    try {
      const response = await fetch(`/api/tuition/assignments/${assignmentId}/unassign`, {
        method: "POST",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        const message = payload.error ?? "Failed to unassign tuition.";
        setPanelError(message);
        adminToast.error(message);
        return;
      }
      adminToast.success("Tuition unassigned");
      await loadFamilies();
      onRefresh();
    } catch (error) {
      const message = formatActionError(error, "Failed to unassign tuition.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.unassign",
        error: "",
      }, error);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const activeCatalogsForProgram = useCallback(
    (programId: string) =>
      ratePlans.filter(
        (plan) => plan.status === "active" && plan.programId === programId,
      ),
    [ratePlans],
  );

  const assignEnrollmentTuition = useCallback(
    async (enrollment: UnassignedEnrollmentSummary, ratePlanId: string) => {
      if (preview) {
        preview.assign(enrollment, ratePlanId);
        adminToast.success("Tuition assigned");
        return;
      }
      setActionLoading(enrollment.enrollmentId);
      setPanelError(null);
      try {
        const response = await fetch(
          `/api/tuition/enrollments/${enrollment.enrollmentId}/assign`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ratePlanId }),
          },
        );
        const payload = (await response.json()) as { error?: string };
        if (!response.ok) {
          const message = payload.error ?? "Failed to assign tuition.";
          setPanelError(message);
          adminToast.error(message);
          return;
        }
        adminToast.success("Tuition assigned");
        await loadFamilies();
        onRefresh();
      } catch (error) {
        const message = formatActionError(error, "Failed to assign tuition.");
        void reportPortalOperationalError("school_admin", {
          organizationId,
          operation: "tuition.families.assign",
          error: "",
        }, error);
        setPanelError(message);
        adminToast.error(message);
      } finally {
        setActionLoading(null);
      }
    },
    [loadFamilies, onRefresh, organizationId, preview],
  );

  const openAssignFlow = useCallback(
    (enrollment: UnassignedEnrollmentSummary) => {
      const catalogs = activeCatalogsForProgram(enrollment.programId);
      if (catalogs.length === 0) {
        adminToast.error(
          "No active rate catalog for this program. Publish one in Rate catalog first.",
        );
        return;
      }
      if (catalogs.length === 1) {
        void assignEnrollmentTuition(enrollment, catalogs[0].id);
        return;
      }
      setAssignTarget(enrollment);
    },
    [activeCatalogsForProgram, assignEnrollmentTuition],
  );

  const handleSyncUnambiguousAssignments = async () => {
    if (preview) {
      preview.demoOnlySave("Tuition assignments synced");
      return;
    }
    setActionLoading("sync");
    setPanelError(null);
    try {
      const response = await fetch("/api/tuition/sync-assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId }),
      });
      const payload = (await response.json()) as {
        error?: string;
        assignedCount?: number;
        skippedAmbiguousCount?: number;
      };
      if (!response.ok) {
        const message = payload.error ?? "Failed to sync tuition assignments.";
        setPanelError(message);
        adminToast.error(message);
        return;
      }
      toastTuitionSyncResult(payload);
      await loadFamilies();
      onRefresh();
    } catch (error) {
      const message = formatActionError(error, "Failed to sync tuition assignments.");
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "tuition.families.sync",
        error: "",
      }, error);
      setPanelError(message);
      adminToast.error(message);
    } finally {
      setActionLoading(null);
    }
  };

  const autopayChipTone = (
    status: FamilyBillingSummary["autopayStatus"],
  ): "success" | "warning" | "info" => {
    if (status === "on") return "success";
    if (status === "partial") return "warning";
    return "info";
  };

  useEffect(() => {
    if (!selectedFamilyId || previewMode) return;
    void Promise.all([
      listChargesForFamily(supabase, selectedFamilyId),
      listTuitionPaymentsForFamily(supabase, selectedFamilyId),
    ]).then(([charges, payments]) => {
      setFamilyCharges(charges);
      setFamilyPayments(payments);
    });
  }, [previewMode, selectedFamilyId, supabase, families]);

  const displayedFamilyCharges = useMemo(() => {
    if (!selectedFamilyId) return [];
    if (preview) return preview.chargesForFamily(selectedFamilyId);
    return previewMode ? [] : familyCharges;
  }, [familyCharges, preview, previewMode, selectedFamilyId]);
  const displayedFamilyPayments = useMemo(() => {
    if (!selectedFamilyId) return [];
    if (preview) return preview.paymentsForFamily(selectedFamilyId);
    return previewMode ? [] : familyPayments;
  }, [familyPayments, preview, previewMode, selectedFamilyId]);

  const assignmentContextByAssignmentId = useMemo(() => {
    if (!selectedFamily) {
      return new Map<string, { studentName: string | null; enrollmentId: string }>();
    }
    return new Map(
      selectedFamily.assignments.map((assignment) => [
        assignment.assignmentId,
        {
          studentName: assignment.studentName,
          enrollmentId: assignment.enrollmentId,
        },
      ]),
    );
  }, [selectedFamily]);

  const hasMultipleStudents = (selectedFamily?.assignments.length ?? 0) > 1;

  const studentColorMap = useMemo(() => {
    if (!selectedFamily) return new Map<string, number>();
    return buildStudentColorIndexMap(
      selectedFamily.assignments.map((assignment) => assignment.enrollmentId),
    );
  }, [selectedFamily]);

  const upcomingFamilyCharges = useMemo(
    () =>
      displayedFamilyCharges.filter((charge) =>
        OPEN_CHARGE_STATUSES.has(charge.status),
      ),
    [displayedFamilyCharges],
  );

  const waivedFamilyCharges = useMemo(
    () =>
      displayedFamilyCharges
        .filter((charge) => charge.status === "waived")
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [displayedFamilyCharges],
  );

  const scheduleChargeGroups = useMemo(() => {
    if (!selectedFamily?.hasBillingSplit) return [];
    return groupChargesForSplitBilling(upcomingFamilyCharges);
  }, [selectedFamily?.hasBillingSplit, upcomingFamilyCharges]);

  const guardianColorMap = useMemo(() => {
    if (!selectedFamily?.hasBillingSplit) return new Map<string, number>();
    return buildGuardianColorIndexMap(
      selectedFamily.billingSplits.map((split) => split.guardianId),
    );
  }, [selectedFamily]);

  const resolveStudentBadgeForAssignment = (assignmentId: string) => {
    if (!hasMultipleStudents) return null;
    const context = assignmentContextByAssignmentId.get(assignmentId);
    if (!context?.studentName) return null;
    const firstName = childFirstNameFromFullName(context.studentName);
    const badgeColors = getStudentBadgeColors(
      C,
      studentColorMap.get(context.enrollmentId) ?? 0,
    );
    return { firstName, badgeColors };
  };

  const resolveStudentBadgeForPayment = (tuitionChargeId: string | null) => {
    if (!tuitionChargeId) return null;
    const charge = familyCharges.find((item) => item.id === tuitionChargeId);
    if (!charge) return null;
    return resolveStudentBadgeForAssignment(charge.assignmentId);
  };

  const renderScheduleChargeRow = (
    charge: TuitionCharge,
    options?: {
      label?: string;
      backgroundColor?: string;
      roundedClassName?: string;
    },
  ) => {
    const isWaived = charge.status === "waived";
    const studentBadge = resolveStudentBadgeForAssignment(charge.assignmentId);
    const statusBadge = formatParentChargeStatusBadge(charge);
    const canWaiveLateFee = charge.chargeType === "late_fee";
    const canWaiveTuition =
      charge.chargeType === "tuition" && charge.status === "overdue";
    const isInvoice = isCustomInvoice(charge);
    const canCancelInvoice = isInvoice && charge.paidCents === 0;

    return (
      <div
        key={charge.id}
        className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${options?.roundedClassName ?? "rounded-md"}${isWaived ? " opacity-70" : ""}`}
        style={{
          backgroundColor: options?.backgroundColor ?? (isWaived ? "#FAFBFA" : "#F4F8F4"),
          border: "1px solid #E0E7E0",
        }}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {studentBadge ? (
              <TuitionStudentBadge
                firstName={studentBadge.firstName}
                badgeColors={studentBadge.badgeColors}
              />
            ) : null}
            <p style={{ color: theme.ink }}>{options?.label ?? charge.label}</p>
            {isInvoice ? (
              <AdminChip theme={theme} tone="info">
                {INVOICE_KIND_LABELS[charge.metadata.invoiceKind ?? "incidental"]}
              </AdminChip>
            ) : null}
            <AdminChip
              theme={theme}
              tone={adminChipToneFromChargeBadge(statusBadge.tone)}
            >
              {statusBadge.label}
            </AdminChip>
          </div>
          <p className="text-xs" style={{ color: theme.muted }}>
            {formatParentChargeDueLine(charge)}
          </p>
          {isInvoice && charge.metadata.description ? (
            <p className="mt-0.5 max-w-md text-xs" style={{ color: theme.muted }}>
              {charge.metadata.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            className="font-medium tabular-nums"
            style={{ color: isWaived ? theme.muted : theme.ink }}
          >
            {isInvoice ? formatFeeAmount(charge.amountCents) : formatCents(charge.amountCents)}
          </span>
          {OPEN_CHARGE_STATUSES.has(charge.status) ? (
            <>
              {charge.status === "scheduled" ? (
                <AdminButton
                  theme={theme}
                  variant="primary"
                  size="compact"
                  disabled={actionLoading === charge.id}
                  onClick={() => void handleSendInvoice(charge.id)}
                >
                  Send invoice
                </AdminButton>
              ) : null}
              {canWaiveLateFee ? (
                <AdminButton
                  theme={theme}
                  variant="outline"
                  size="compact"
                  disabled={actionLoading === charge.id}
                  onClick={() => void handleWaiveCharge(charge)}
                >
                  Waive late fee
                </AdminButton>
              ) : null}
              {canWaiveTuition ? (
                <AdminButton
                  theme={theme}
                  variant="outline"
                  size="compact"
                  disabled={actionLoading === charge.id}
                  onClick={() => void handleWaiveCharge(charge)}
                >
                  Waive charge
                </AdminButton>
              ) : null}
              {canCancelInvoice ? (
                <AdminButton
                  theme={theme}
                  variant="outline"
                  size="compact"
                  disabled={actionLoading === charge.id}
                  onClick={() => void handleWaiveCharge(charge)}
                >
                  Cancel invoice
                </AdminButton>
              ) : null}
              <AdminButton
                theme={theme}
                variant="soft"
                size="compact"
                disabled={actionLoading === charge.id}
                onClick={() =>
                  setManualPaymentCharge({
                    id: charge.id,
                    label: charge.label,
                    amountCents: charge.amountCents,
                    paidCents: charge.paidCents,
                  })
                }
              >
                Mark paid
              </AdminButton>
            </>
          ) : null}
        </div>
      </div>
    );
  };

  if (loading) {
    return <SchoolAdminSplitPaneSkeleton C={C} label="Loading families" />;
  }

  if (!families.length && familiesLoadError) {
    return (
      <GardenLoadError
        title="Families didn't load"
        description={`${familiesLoadError} Your family billing is unchanged.`}
        onRetry={() => void loadFamilies()}
        retrying={loading}
      />
    );
  }

  if (!families.length) {
    return (
      <AdminCard theme={theme} padding="canvas" className="text-center">
        <p className="text-lg font-semibold font-heading" style={{ color: theme.ink }}>
          No family billing yet
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: theme.muted }}>
          When students enroll and are assigned a rate plan, families will appear here
          with their tuition schedule and balance.
        </p>
      </AdminCard>
    );
  }

  const detailPane = selectedFamily ? (
    <AdminCard theme={theme} padding="canvas" className="flex min-h-[420px] flex-col gap-4">
      {invoiceNotice ? (
        <p
          className="rounded-md border px-3 py-2 text-sm"
          style={{
            backgroundColor: "#F4F8F4",
            color: theme.muted,
            borderColor: "#DCE4DC",
          }}
          data-testid="tuition-invoice-notice"
        >
          {invoiceNotice}
        </p>
      ) : null}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            className="font-heading text-base font-semibold"
            style={{ color: theme.ink, fontFamily: theme.fontDisplay }}
          >
            {selectedFamily.familyName}
          </h2>
          {selectedFamily.billingSplitSummary ? (
            <p className="mt-1 text-xs" style={{ color: theme.muted }}>
              Split billing: {selectedFamily.billingSplitSummary}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <AdminButton
            theme={theme}
            variant="outline"
            size="compact"
            onClick={() => setSplitModalOpen(true)}
            data-testid="tuition-billing-split-button"
          >
            Billing split
          </AdminButton>
          <AdminButton
            theme={theme}
            variant="primary"
            size="compact"
            disabled={selectedFamily.assignments.length === 0}
            title={
              selectedFamily.assignments.length === 0
                ? "Assign tuition to a child first. Invoices are billed per child."
                : undefined
            }
            onClick={() => setInvoiceModalOpen(true)}
            data-testid="tuition-new-invoice-button"
          >
            New invoice
          </AdminButton>
        </div>
      </div>

      {panelError ? (
        <p className="text-sm" style={{ color: "#AD574C" }}>
          {panelError}
        </p>
      ) : null}

      {selectedFamily.hasOverdueTuition || selectedFamily.hasOpenLateFee ? (
        <div
          className="rounded-lg px-3 py-2.5 text-sm"
          style={{
            backgroundColor: "#FFF3DF",
            border: "1px solid #E8D4B0",
            color: theme.ink,
          }}
          data-testid="tuition-family-billing-alert"
        >
          <p>
            {selectedFamily.hasOverdueTuition && selectedFamily.hasOpenLateFee
              ? `This family has overdue tuition and a ${formatCents(selectedFamily.openLateFeeCents)} late fee.`
              : selectedFamily.hasOverdueTuition
                ? "This family has overdue tuition."
                : `This family has a ${formatCents(selectedFamily.openLateFeeCents)} late fee.`}{" "}
            Review the Schedule tab to waive charges.
          </p>
          {activeFamilyTab !== "schedule" ? (
            <button
              type="button"
              className="mt-1 text-xs font-semibold underline"
              style={{ color: "#A26B22" }}
              onClick={() => setActiveFamilyTab("schedule")}
            >
              Open Schedule
            </button>
          ) : null}
        </div>
      ) : null}

      <TuitionFamilyTabBar
        theme={theme}
        activeTab={activeFamilyTab}
        onTabChange={setActiveFamilyTab}
      />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeFamilyTab}
              variants={tabPanelVariants(reducedMotion)}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={tabPanelTransition(reducedMotion)}
            >
          {activeFamilyTab === "assignments" ? (
            <div
              className="flex flex-col gap-4"
              id="tuition-family-panel-assignments"
              role="tabpanel"
              aria-labelledby="tuition-family-tab-assignments"
              data-testid="tuition-family-panel-assignments"
            >
              {(() => {
                const assignedEnrollmentIds = new Set(
                  selectedFamily.assignments.map((assignment) => assignment.enrollmentId),
                );
                const { enrolling, enrolledUnassigned } = partitionUnassignedEnrollments(
                  selectedFamily.unassignedEnrollments,
                );
                const enrollingWithoutAssignment = enrolling.filter(
                  (enrollment) => !assignedEnrollmentIds.has(enrollment.enrollmentId),
                );

                return (
                  <>
                    {enrollingWithoutAssignment.length > 0 ? (
                      <div
                        className="rounded-lg p-4 flex flex-col gap-3"
                        style={{
                          backgroundColor: "#EAF4EB",
                          border: "1px solid #C7DFCB",
                        }}
                      >
                        <div>
                          <p className="text-sm font-medium" style={{ color: theme.ink }}>
                            Enrollment in progress
                          </p>
                          <p className="text-sm mt-1" style={{ color: theme.muted }}>
                            Tuition rate is set. Installments are created when enrollment is complete.
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <ul className="flex flex-col gap-2">
                            {enrollingWithoutAssignment.map((enrollment) => (
                              <UnassignedStudentRow
                                key={enrollment.enrollmentId}
                                enrollment={enrollment}
                                theme={theme}
                                assigning={actionLoading === enrollment.enrollmentId}
                                onAssign={() => openAssignFlow(enrollment)}
                              />
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : null}

                    {enrolledUnassigned.length > 0 ? (
                      <div
                        className="rounded-lg p-4 flex flex-col gap-3"
                        style={{
                          backgroundColor: "#EAF4EB",
                          border: "1px solid #C7DFCB",
                        }}
                      >
                        <div>
                          <p className="text-sm font-medium" style={{ color: theme.ink }}>
                            Tuition not assigned yet
                          </p>
                          <p className="text-sm mt-1" style={{ color: theme.muted }}>
                            These students are enrolled but don&apos;t have a rate plan applied.
                            This usually means they enrolled before your rate plan was ready.
                          </p>
                        </div>

                        <div className="flex flex-col gap-2">
                          <ul className="flex flex-col gap-2">
                            {enrolledUnassigned.map((enrollment) => (
                              <UnassignedStudentRow
                                key={enrollment.enrollmentId}
                                enrollment={enrollment}
                                theme={theme}
                                assigning={actionLoading === enrollment.enrollmentId}
                                onAssign={() => openAssignFlow(enrollment)}
                              />
                            ))}
                          </ul>
                          <button
                            type="button"
                            className="text-xs text-left underline-offset-2 hover:underline self-start"
                            style={{ color: theme.muted }}
                            disabled={actionLoading === "sync"}
                            onClick={() => void handleSyncUnambiguousAssignments()}
                          >
                            Assign all with a single rate catalog (skip students who need a choice)
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </>
                );
              })()}

              {selectedFamily.assignments.length > 0 ? (
                <div
                  className="rounded-lg p-4 flex flex-col gap-3"
                  style={{ backgroundColor: "#F4F8F4", border: "1px solid #E0E7E0" }}
                >
                  <p className="text-sm font-medium" style={{ color: theme.ink }}>
                    Enrollment assignments
                  </p>
                  {selectedFamily.readiness === "no_charges" ? (
                    <p className="text-sm" style={{ color: theme.muted }}>
                      Charges appear after tuition is assigned and the payment schedule is
                      confirmed.
                    </p>
                  ) : null}
                  <ul className="flex flex-col gap-3">
                    {selectedFamily.assignments.map((assignment) => (
                      <li
                        key={assignment.assignmentId}
                        className="flex flex-col gap-1 text-sm"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ color: theme.ink }}>
                            {assignment.studentName ?? "Student"}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <AdminButton
                              theme={theme}
                              variant="outline"
                              size="compact"
                              onClick={() => onEditAssignment(assignment.assignmentId)}
                              aria-label={
                                assignment.pendingPaymentPlanSelection
                                  ? `Set payment schedule for ${assignment.studentName ?? "student"}`
                                  : `Edit tier and schedule for ${assignment.studentName ?? "student"}`
                              }
                            >
                              {assignment.pendingPaymentPlanSelection
                                ? "Set schedule"
                                : "Edit"}
                            </AdminButton>
                            <AdminButton
                              theme={theme}
                              variant="soft"
                              size="compact"
                              aria-label={`Adjust tuition for ${assignment.studentName ?? "student"}`}
                              onClick={() =>
                                onAdjust(
                                  selectedFamily.familyId,
                                  assignment.assignmentId,
                                  assignment.studentName,
                                )
                              }
                            >
                              Adjust tuition
                            </AdminButton>
                            <AdminButton
                              theme={theme}
                              variant="outline"
                              size="compact"
                              disabled={actionLoading === assignment.assignmentId}
                              onClick={() => void handleUnassign(assignment.assignmentId)}
                            >
                              Unassign
                            </AdminButton>
                          </div>
                        </div>
                        <AssignmentMetaBadges assignment={assignment} theme={theme} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (() => {
                const assignedEnrollmentIds = new Set(
                  selectedFamily.assignments.map((assignment) => assignment.enrollmentId),
                );
                const { enrolling, enrolledUnassigned } = partitionUnassignedEnrollments(
                  selectedFamily.unassignedEnrollments,
                );
                const enrollingWithoutAssignment = enrolling.filter(
                  (enrollment) => !assignedEnrollmentIds.has(enrollment.enrollmentId),
                );
                const showEmptyState =
                  enrollingWithoutAssignment.length === 0 &&
                  enrolledUnassigned.length === 0;

                return showEmptyState ? (
                  <p className="text-sm" style={{ color: theme.muted }}>
                    No enrollment assignments yet.
                  </p>
                ) : null;
              })()}
            </div>
          ) : null}

          {activeFamilyTab === "balance" ? (
            <div
              id="tuition-family-panel-balance"
              role="tabpanel"
              aria-labelledby="tuition-family-tab-balance"
              data-testid="tuition-family-panel-balance"
            >
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xs uppercase" style={{ color: theme.muted }}>
                    {selectedFamily.catalogTuition ? "Tuition rate" : "Balance due"}
                  </p>
                  {selectedFamily.catalogTuition ? (
                    <CatalogTuitionAmount
                      catalogTuition={selectedFamily.catalogTuition}
                      theme={theme}
                    />
                  ) : (
                    <p className="text-lg font-semibold" style={{ color: theme.ink }}>
                      {formatCents(selectedFamily.balanceDueCents)}
                    </p>
                  )}
                  {selectedFamily.catalogTuition && selectedFamily.hasPendingEnrollment ? (
                    <p className="text-xs mt-1" style={{ color: theme.muted }}>
                      Billing starts after enrollment is complete.
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-xs uppercase" style={{ color: theme.muted }}>
                    Paid YTD
                  </p>
                  <p className="text-lg font-semibold" style={{ color: theme.ink }}>
                    {formatCents(selectedFamily.paidYtdCents)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase" style={{ color: theme.muted }}>
                    Next due
                  </p>
                  <p className="text-sm font-medium" style={{ color: theme.ink }}>
                    {selectedFamily.nextDue
                      ? `${selectedFamily.nextDue.label} · ${formatCents(selectedFamily.nextDue.amountCents)}`
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {activeFamilyTab === "autopay" ? (
            <div
              className="rounded-lg p-4 flex flex-col gap-3"
              style={{ backgroundColor: "#F4F8F4", border: "1px solid #E0E7E0" }}
              id="tuition-family-panel-autopay"
              role="tabpanel"
              aria-labelledby="tuition-family-tab-autopay"
              data-testid="tuition-family-panel-autopay"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium" style={{ color: theme.ink }}>
                  Autopay
                </p>
                <AdminChip theme={theme} tone={autopayChipTone(selectedFamily.autopayStatus)}>
                  {selectedFamily.autopayStatus === "on"
                    ? "On"
                    : selectedFamily.autopayStatus === "partial"
                      ? "Partial"
                      : "Off"}
                </AdminChip>
              </div>

              {selectedFamily.guardianAutopay.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {selectedFamily.guardianAutopay.map((guardian) => (
                    <li
                      key={guardian.guardianId}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span style={{ color: theme.ink }}>{guardian.name}</span>
                      <span className="text-xs" style={{ color: theme.muted }}>
                        Autopay {guardian.autopayEnabled ? "on" : "off"} · Card{" "}
                        {guardian.hasPaymentMethod ? "on file" : "missing"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm" style={{ color: theme.muted }}>
                  Card on file: {selectedFamily.hasPaymentMethod ? "Yes" : "No"}
                </p>
              )}

              {selectedFamily.lastAutopayFailedAt ? (
                <p className="text-xs" style={{ color: "#AD574C" }}>
                  Last autopay failed on{" "}
                  {new Date(selectedFamily.lastAutopayFailedAt).toLocaleDateString()}
                </p>
              ) : null}
            </div>
          ) : null}

          {activeFamilyTab === "schedule" ? (
            <div
              id="tuition-family-panel-schedule"
              role="tabpanel"
              aria-labelledby="tuition-family-tab-schedule"
              data-testid="tuition-family-panel-schedule"
            >
              <p className="text-sm font-medium mb-2" style={{ color: theme.ink }}>
                Schedule
              </p>
              <div className="flex flex-col gap-2">
                {upcomingFamilyCharges.length > 0 ? (
                  selectedFamily.hasBillingSplit ? (
                    scheduleChargeGroups.flatMap((group) =>
                      group.isSplitGroup
                        ? [
                            <div
                              key={group.key}
                              className="overflow-hidden rounded-md border"
                              style={{ borderColor: "#E0E7E0" }}
                              data-testid="tuition-split-schedule-group"
                            >
                              <div
                                className="px-3 py-2 text-xs font-medium"
                                style={{
                                  color: theme.muted,
                                  backgroundColor: "#FAFBFA",
                                  borderBottom: "1px solid #E0E7E0",
                                }}
                              >
                                {group.baseLabel} · {formatCents(group.totalCents)} total
                              </div>
                              <div className="flex flex-col gap-1 p-1">
                                {group.charges.map((charge) => {
                                  const guardianId = charge.guardianId ?? "";
                                  const rowColors = getStudentBadgeColors(
                                    C,
                                    guardianColorMap.get(guardianId) ?? 0,
                                  );
                                  const shareBps = resolveShareBps(
                                    charge,
                                    group.totalCents,
                                    selectedFamily.billingSplits,
                                  );
                                  const guardianName = resolveGuardianName(
                                    charge,
                                    selectedFamily.billingSplits,
                                  );

                                  return renderScheduleChargeRow(charge, {
                                    label: `${guardianName} · ${formatSharePercent(shareBps)}`,
                                    backgroundColor: rowColors.backgroundColor,
                                    roundedClassName: "rounded-sm",
                                  });
                                })}
                              </div>
                            </div>,
                          ]
                        : group.charges.map((charge) => renderScheduleChargeRow(charge)),
                    )
                  ) : (
                    upcomingFamilyCharges.map((charge) => renderScheduleChargeRow(charge))
                  )
                ) : null}
                {upcomingFamilyCharges.length === 0 ? (
                  displayedFamilyCharges.length > 0 ? (
                    <p
                      className="text-sm px-3 py-2 rounded-md"
                      style={{
                        color: theme.muted,
                        backgroundColor: "#F4F8F4",
                        border: "1px solid #E0E7E0",
                      }}
                    >
                      {waivedFamilyCharges.length > 0
                        ? "No upcoming charges. See waived charges below."
                        : "No upcoming charges. Paid installments appear in Payment history."}
                    </p>
                  ) : (
                    <p
                      className="text-sm px-3 py-2 rounded-md"
                      style={{
                        color: theme.muted,
                        backgroundColor: "#F4F8F4",
                        border: "1px solid #E0E7E0",
                      }}
                    >
                      No charges yet. Assign a rate plan and choose a payment schedule to generate
                      the billing schedule.
                    </p>
                  )
                ) : null}
                {waivedFamilyCharges.length > 0 ? (
                  <div className="mt-3">
                    <p
                      className="text-xs font-medium mb-2"
                      style={{ color: theme.muted }}
                    >
                      Waived
                    </p>
                    <div className="flex flex-col gap-2">
                      {waivedFamilyCharges.map((charge) =>
                        renderScheduleChargeRow(charge),
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {activeFamilyTab === "payments" ? (
            <div
              id="tuition-family-panel-payments"
              role="tabpanel"
              aria-labelledby="tuition-family-tab-payments"
              data-testid="tuition-family-panel-payments"
            >
              <p className="text-sm font-medium mb-2" style={{ color: theme.ink }}>
                Payment history
              </p>
              {displayedFamilyPayments.some((payment) => payment.status === "succeeded") ? (
                <div className="flex flex-col gap-2">
                  {displayedFamilyPayments
                    .filter((payment) => payment.status === "succeeded")
                    .map((payment) => {
                      const studentBadge = resolveStudentBadgeForPayment(
                        payment.tuitionChargeId,
                      );
                      const paidCharge = payment.tuitionChargeId
                        ? displayedFamilyCharges.find(
                            (item) => item.id === payment.tuitionChargeId,
                          )
                        : undefined;
                      const refundBlock = tuitionRefundBlockReason({
                        amountCents: payment.amountCents,
                        amountAppliedCents: payment.amountAppliedCents,
                        isPrepayment: paidCharge
                          ? isTuitionPrepaymentInvoice(paidCharge)
                          : false,
                        // The family's charge list leaves voided rows out.
                        chargeVoided:
                          payment.chargeVoided ?? paidCharge?.status === "void",
                      });
                      return (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm"
                        style={{ backgroundColor: "#F4F8F4", border: "1px solid #E0E7E0" }}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            {studentBadge ? (
                              <TuitionStudentBadge
                                firstName={studentBadge.firstName}
                                badgeColors={studentBadge.badgeColors}
                              />
                            ) : null}
                            <p style={{ color: theme.ink }}>
                              {payment.label ?? "Tuition payment"}
                            </p>
                          </div>
                          <p className="text-xs" style={{ color: theme.muted }}>
                            {payment.paidAt
                              ? new Date(payment.paidAt).toLocaleDateString()
                              : payment.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium" style={{ color: theme.ink }}>
                            {formatCents(payment.amountCents)}
                          </span>
                          <AdminButton
                            theme={theme}
                            variant="outline"
                            size="compact"
                            disabled={actionLoading === payment.id || refundBlock != null}
                            title={
                              refundBlock
                                ? TUITION_REFUND_BLOCKED_MESSAGES[refundBlock]
                                : undefined
                            }
                            onClick={() => void handleRefund(payment.id, payment.amountCents)}
                          >
                            Refund
                          </AdminButton>
                        </div>
                      </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-sm" style={{ color: theme.muted }}>
                  No payments recorded yet.
                </p>
              )}
            </div>
          ) : null}
            </motion.div>
          </AnimatePresence>
    </AdminCard>
  ) : (
    <AdminCard theme={theme} padding="canvas">
      <p className="text-sm" style={{ color: theme.muted }}>
        Select a family from the list to view billing details.
      </p>
    </AdminCard>
  );

  return (
    <>
      <div className="mb-3 lg:hidden">
        <TuitionFamilyListSidebar
          families={families}
          selectedId={selectedFamilyId}
          onSelect={selectFamily}
          theme={theme}
          layout="strip"
          searchQuery={familySearchQuery}
          onSearchChange={setFamilySearchQuery}
          showUnenrolledFamilies={showUnenrolledFamilies}
          unenrolledCount={unenrolledCount}
          onToggleUnenrolled={handleToggleUnenrolled}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[280px_1fr]">
        <div className="hidden lg:block">
          <TuitionFamilyListSidebar
            families={families}
            selectedId={selectedFamilyId}
            onSelect={selectFamily}
            theme={theme}
            hasMore={hasMoreFamilies}
            loadingMore={loadingMoreFamilies}
            onLoadMore={() => void loadMoreFamilies()}
            searchQuery={familySearchQuery}
            onSearchChange={setFamilySearchQuery}
            showUnenrolledFamilies={showUnenrolledFamilies}
            unenrolledCount={unenrolledCount}
            onToggleUnenrolled={handleToggleUnenrolled}
          />
        </div>
        {detailPane}
      </div>

      <TuitionBillingSplitModal
        open={splitModalOpen && selectedFamily != null}
        organizationId={organizationId}
        familyId={selectedFamily?.familyId ?? ""}
        familyName={selectedFamily?.familyName ?? ""}
        branding={branding}
        onClose={() => setSplitModalOpen(false)}
        onSaved={() => void loadFamilies()}
      />

      <TuitionNewInvoiceFlow
        open={invoiceModalOpen && selectedFamily != null}
        organizationId={organizationId}
        family={selectedFamily ? recipientFamilyFromSummary(selectedFamily) : null}
        onClose={() => setInvoiceModalOpen(false)}
        onCreated={() => {
          if (selectedFamily) void handleInvoiceCreated(selectedFamily.familyId);
        }}
      />

      <TuitionManualPaymentModal
        open={manualPaymentCharge != null}
        charge={manualPaymentCharge}
        branding={branding}
        saving={manualPaymentCharge != null && actionLoading === manualPaymentCharge.id}
        onClose={() => setManualPaymentCharge(null)}
        onConfirm={handleManualPayment}
      />

      {assignTarget ? (
        <TuitionRateCatalogAssignModal
          open={assignTarget != null}
          organizationId={organizationId}
          enrollmentId={assignTarget.enrollmentId}
          studentName={assignTarget.studentName}
          programId={assignTarget.programId}
          programName={assignTarget.programName}
          ratePlans={ratePlans}
          onClose={() => setAssignTarget(null)}
          onAssigned={() => {
            void loadFamilies();
            onRefresh();
          }}
        />
      ) : null}
      {confirmDialog}
    </>
  );
}
