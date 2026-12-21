"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CircleAlert,
  CreditCard,
  Hourglass,
  Loader2,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import ParentBillingUpcomingChargesPanel from "@/components/school-parent/billing/ParentBillingUpcomingChargesPanel";
import ParentBillingPaymentReceiptPanel from "@/components/school-parent/billing/ParentBillingPaymentReceiptPanel";
import ParentBillingStoryHeader from "@/components/school-parent/billing/ParentBillingStoryHeader";
import {
  PARENT_BILLING_AGREEMENTS_TAB,
  PARENT_BILLING_SUMMARY_TAB,
} from "@/components/school-parent/billing/ParentBillingNav";
import ParentBillingSummaryPanel from "@/components/school-parent/billing/ParentBillingSummaryPanel";
import ParentBillingTuitionAgreementsSection from "@/components/school-parent/billing/ParentBillingTuitionAgreementsSection";
import ParentBillingChildDetailPanel from "@/components/school-parent/billing/ParentBillingChildDetailPanel";
import { parentBillingViewTransition } from "@/components/school-parent/billing/parent-billing-view-transition";
import ParentAutopayConfirmModal from "@/components/school-parent/billing/ParentAutopayConfirmModal";
import TuitionPayAmountField, {
  resolveTuitionPayAmountCents,
  type TuitionPayAmountMode,
} from "@/components/school-parent/billing/TuitionPayAmountField";
import PaymentMethodSelectionModal from "@/components/admissions/PaymentMethodSelectionModal";
import { chargeRemainingCents } from "@/lib/tuition/billing-splits";
import { isChargePayable } from "@/lib/tuition/charge-payability";
import {
  listPendingTuitionPaymentsForFamily,
  resolveLastPaymentDaySummary,
} from "@/lib/tuition/payments";
import type { PaymentRecord } from "@/lib/stripe/application-payments";
import { buildStudentColorIndexMap } from "@/lib/tuition/student-badge-colors";
import {
  buildTuitionPaymentReceiptDetail,
  resolveRelatedTuitionPayments,
} from "@/lib/tuition/tuition-payment-receipt-detail";
import { formatCents } from "@/lib/tuition/pricing";
import { pickRecentLateFeeNotice } from "@/lib/tuition/late-fee-notice";
import { formatCentsForInput } from "@/lib/admissions/application-form-schema";
import type { SavedPaymentMethodSummary } from "@/lib/tuition/payment-methods";
import {
  childFirstNameFromFullName,
  countOpenChargesOnEarliestDueDate,
  listOpenChargesOnEarliestDueDate,
  pickNextPendingChildKey,
  resolveFamilyPayNowLabel,
  type ParentBillingFamilySummary,
} from "@/lib/tuition/parent-billing-summary";
import type { FamilyBillingReadiness } from "@/lib/tuition/tuition-readiness";
import { parentThemeToAdminCompat } from "@/lib/organization-settings/parent-theme";
import { useParentTheme } from "@/components/school-parent/ParentThemeContext";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import type { TuitionCharge, TuitionAdjustment } from "@/lib/tuition/types";
import type { ParentTuitionPaymentRecord } from "@/lib/tuition/payments";
import type { CheckoutPaymentMethod } from "@/lib/stripe/processing-fee";
import type { ParentBillingInitialData } from "@/lib/tuition/load-parent-billing-data";
import type { ParentFormDetail, ParentFormListItem } from "@/lib/school-parent/forms-documents/types";
import { classifyParentFormListStatus } from "@/lib/school-parent/forms-documents/utils";
import type { ParentBillingPageMeta } from "@/lib/tuition/parent-billing-page-meta";
import { getAssignmentPaymentContext } from "@/lib/tuition/family-checklist-responses";
import { isProgramParentPortalPreviewFamilyId } from "@/lib/admissions/program-parent-portal-preview-data";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { parentToast } from "@/lib/school-parent/parent-toast";
import { createClient } from "@/utils/supabase/client";
import ParentGardenFrame from "@/components/school-parent/garden/ParentGardenFrame";
import BillingSetupCard from "@/components/school-parent/billing/garden/BillingSetupCard";
import BillingInvoicesCard from "@/components/school-parent/billing/garden/BillingInvoicesCard";
import { listOpenInvoices } from "@/lib/tuition/invoice-kind";
import { PARENT_BILLING_NEXT_PAYMENT_ID } from "@/components/school-parent/billing/ParentBillingDueCard";
import { PORTAL_EASE, useCelebrate } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GIcon,
  GSkeleton,
  gBtnOnAccent,
  gBtnOutlineSm,
  gBtnPopSm,
  gLinkSm,
} from "@/components/school-parent/garden/ui";
import {
  buildParentBillingSetupSteps,
  type ParentBillingSetupStepKey,
} from "@/lib/tuition/parent-billing-setup-steps";
import { formatPaymentMethodLabel } from "@/lib/tuition/payment-methods";
import { PORTAL_HOME_CONTAINER_CLASS } from "@/lib/portal-home/layout";

type ParentBillingPageProps = {
  organizationId: string;
  familyId: string;
  branding: OrganizationBranding;
  slug: string;
  previewMode?: boolean;
  initialData?: ParentBillingInitialData;
  billingDeferred?: boolean;
  pageMeta?: ParentBillingPageMeta | null;
  /**
   * Mirror the child/summary tab into `?child=` / `?tab=` (default). Off for fixture previews
   * embedded in another page (marketing demos), whose URL isn't the portal's.
   */
  syncTabToUrl?: boolean;
};

function ParentBillingPageFallback() {
  const { theme } = useParentTheme();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <ParentGardenFrame theme={theme}>
        <div className={PORTAL_HOME_CONTAINER_CLASS}>
          <div className="flex flex-col gap-3">
            <GSkeleton className="h-3 w-36 !rounded-full" />
            <GSkeleton className="h-10 w-72 max-w-full !rounded-2xl" />
            <p
              role="status"
              className="m-0 inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--sf-soft)]"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading billing…
            </p>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
            <GSkeleton className="h-72" />
            <div className="flex flex-col gap-5">
              <GSkeleton className="h-56" />
              <GSkeleton className="h-44" />
            </div>
          </div>
          <GSkeleton className="h-48" />
        </div>
      </ParentGardenFrame>
    </div>
  );
}

const OPEN_CHARGE_STATUSES = new Set(["scheduled", "sent", "overdue"]);

function ParentBillingPageContent({
  organizationId,
  familyId,
  branding,
  slug,
  previewMode = false,
  initialData,
  billingDeferred = false,
  pageMeta: _pageMeta = null,
  syncTabToUrl = true,
}: ParentBillingPageProps) {
  const { theme } = useParentTheme();
  const C = useMemo(() => parentThemeToAdminCompat(theme), [theme]);
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const deepLinkChargeId = searchParams.get("charge");
  const deepLinkChildParam = searchParams.get("child");
  const deepLinkTabParam = searchParams.get("tab");
  const deepLinkFormId = searchParams.get("form");
  const cardSaved = searchParams.get("card_saved");
  const paymentCompleted = searchParams.get("paid");
  const checkoutSessionId = searchParams.get("session_id");
  const hasInitialData = initialData !== undefined;
  const chargesDeferred = initialData?.chargesDeferred ?? false;
  const paymentsDeferred = initialData?.paymentsDeferred ?? false;

  const [charges, setCharges] = useState<TuitionCharge[]>(initialData?.charges ?? []);
  const [payments, setPayments] = useState<ParentTuitionPaymentRecord[]>(
    initialData?.payments ?? [],
  );
  const [pendingTuitionPayments, setPendingTuitionPayments] = useState<PaymentRecord[]>(
    [],
  );
  const [adjustments, setAdjustments] = useState<TuitionAdjustment[]>(
    initialData?.adjustments ?? [],
  );
  const [autopayEnabled, setAutopayEnabledState] = useState(
    initialData?.autopayEnabled ?? false,
  );
  const [savedPaymentMethod, setSavedPaymentMethod] = useState<SavedPaymentMethodSummary | null>(
    initialData?.savedPaymentMethod ?? null,
  );
  const [recentAutopayFailure, setRecentAutopayFailure] = useState(
    initialData?.recentAutopayFailure ?? null,
  );
  const [dismissedAutopayFailure, setDismissedAutopayFailure] = useState(false);
  const [dismissedLateFeeNotice, setDismissedLateFeeNotice] = useState(false);
  const [payAmountMode, setPayAmountMode] = useState<TuitionPayAmountMode>("balance");
  const [payCustomDraft, setPayCustomDraft] = useState("");
  const [autopayModalOpen, setAutopayModalOpen] = useState(false);
  const [pendingAutopayEnabled, setPendingAutopayEnabled] = useState(false);
  const [autopaySaving, setAutopaySaving] = useState(false);
  const [paymentMethodLoading, setPaymentMethodLoading] = useState(false);
  const [hasBillingSplit] = useState(initialData?.hasBillingSplit ?? false);
  const [initialLoading, setInitialLoading] = useState(!hasInitialData || billingDeferred);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingTabKey, setPendingTabKey] = useState<string | null>(null);
  const hasLoadedBillingRef = useRef(hasInitialData);
  const [payingChargeId, setPayingChargeId] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [pendingPayCharge, setPendingPayCharge] = useState<TuitionCharge | null>(null);
  const [pendingPayCharges, setPendingPayCharges] = useState<TuitionCharge[] | null>(null);
  const [payCheckoutLoading, setPayCheckoutLoading] = useState(false);
  const [payingCombined, setPayingCombined] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [manualUpcomingChargesPanelOpen, setManualUpcomingChargesPanelOpen] = useState(false);
  const [paymentReceiptPanelOpen, setPaymentReceiptPanelOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [dismissedDeepLinkChargeId, setDismissedDeepLinkChargeId] = useState<string | null>(null);
  const [highlightedChargeId, setHighlightedChargeId] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<FamilyBillingReadiness | null>(
    initialData?.readiness ?? null,
  );
  const [familySummary, setFamilySummary] = useState<ParentBillingFamilySummary | null>(
    initialData?.familySummary ?? null,
  );
  const [activeTabKey, setActiveTabKey] = useState<string>(() => {
    if (deepLinkChildParam) return deepLinkChildParam;
    if (deepLinkTabParam === PARENT_BILLING_AGREEMENTS_TAB) {
      return PARENT_BILLING_AGREEMENTS_TAB;
    }
    if (deepLinkTabParam === PARENT_BILLING_SUMMARY_TAB) {
      return PARENT_BILLING_SUMMARY_TAB;
    }
    return initialData?.initialChildKey ?? PARENT_BILLING_SUMMARY_TAB;
  });
  const [showTaxCreditPaymentBanner] = useState(
    initialData?.showTaxCreditPaymentBanner ?? false,
  );
  const [dismissedTaxCreditBanner, setDismissedTaxCreditBanner] = useState(false);
  const [tuitionAgreements, setTuitionAgreements] = useState<ParentFormListItem[]>(
    initialData?.tuitionAgreements ?? [],
  );
  const [loadFailed, setLoadFailed] = useState(false);
  /** Set after a confirmed card payment: drives the "payment received" moment. */
  const [paymentReceivedKey, setPaymentReceivedKey] = useState<string | null>(null);

  useCelebrate(
    paymentReceivedKey != null && !previewMode,
    theme,
    paymentReceivedKey ?? "parent-billing-paid",
  );

  useEffect(() => {
    if (!paymentReceivedKey) return;
    const timer = window.setTimeout(() => setPaymentReceivedKey(null), 8000);
    return () => window.clearTimeout(timer);
  }, [paymentReceivedKey]);

  const adjustmentsByAssignment = useMemo(() => {
    const map = new Map<string, TuitionAdjustment[]>();
    for (const adjustment of adjustments) {
      const existing = map.get(adjustment.assignmentId) ?? [];
      existing.push(adjustment);
      map.set(adjustment.assignmentId, existing);
    }
    return map;
  }, [adjustments]);

  const pendingPaymentByChargeId = useMemo(() => {
    const map = new Map<string, PaymentRecord>();
    for (const payment of pendingTuitionPayments) {
      if (payment.tuitionChargeId) {
        map.set(payment.tuitionChargeId, payment);
      }
    }
    return map;
  }, [pendingTuitionPayments]);

  const lateFeeNotice = useMemo(
    () => pickRecentLateFeeNotice(charges),
    [charges],
  );

  const lastPaymentSummary = useMemo(
    () => resolveLastPaymentDaySummary(payments),
    [payments],
  );

  const pendingPayResolution = useMemo(() => {
    if (pendingPayCharges && pendingPayCharges.length > 0) {
      const totalCents = pendingPayCharges.reduce(
        (sum, charge) => sum + chargeRemainingCents(charge),
        0,
      );
      return { amountCents: totalCents, error: null as string | null };
    }

    if (!pendingPayCharge) {
      return { amountCents: 0, error: null as string | null };
    }

    const { payRemainingYearCents } = getAssignmentPaymentContext(
      charges,
      pendingPayCharge.assignmentId,
      pendingPayCharge.id,
    );

    return resolveTuitionPayAmountCents({
      mode: payAmountMode,
      remainingCents: chargeRemainingCents(pendingPayCharge),
      customDraft: payCustomDraft,
      payRemainingYearCents:
        payRemainingYearCents > chargeRemainingCents(pendingPayCharge)
          ? payRemainingYearCents
          : undefined,
    });
  }, [charges, pendingPayCharge, pendingPayCharges, payAmountMode, payCustomDraft]);

  const combinedPaymentLineItems = useMemo(() => {
    if (!pendingPayCharges?.length || !familySummary) return undefined;

    return pendingPayCharges.map((charge) => {
      const child = familySummary.children.find(
        (row) => row.assignmentId === charge.assignmentId,
      );
      const studentName = child
        ? childFirstNameFromFullName(child.studentName)
        : "Student";

      return {
        id: charge.id,
        label: `${studentName} — ${charge.label}`,
        amountCents: chargeRemainingCents(charge),
      };
    });
  }, [pendingPayCharges, familySummary]);

  const singlePayModalLabel = useMemo(() => {
    if (!pendingPayCharge) return "Tuition payment";
    if (!familySummary) return pendingPayCharge.label;

    const child = familySummary.children.find(
      (row) => row.assignmentId === pendingPayCharge.assignmentId,
    );
    const studentName = child
      ? childFirstNameFromFullName(child.studentName)
      : null;
    return studentName
      ? `${studentName} — ${pendingPayCharge.label}`
      : pendingPayCharge.label;
  }, [pendingPayCharge, familySummary]);

  const loadBilling = useCallback(async (): Promise<ParentBillingFamilySummary | null> => {
    if (previewMode || isProgramParentPortalPreviewFamilyId(familyId)) return null;

    if (hasLoadedBillingRef.current) {
      setRefreshing(true);
    } else {
      setInitialLoading(true);
    }
    try {
      const params = new URLSearchParams({ organizationId, familyId, slug });
      const [billingResponse, pendingPaymentRows] = await Promise.all([
        fetch(`/api/parent-portal/billing?${params}`),
        listPendingTuitionPaymentsForFamily(supabase, familyId),
      ]);
      const payload = (await billingResponse.json().catch(() => ({}))) as Partial<
        ParentBillingInitialData
      > & { error?: string };

      if (!billingResponse.ok || !payload.familySummary || !payload.readiness) {
        throw new Error(
          typeof payload.error === "string" && payload.error
            ? payload.error
            : "Failed to load billing data.",
        );
      }

      const summary = payload.familySummary;
      setCharges(payload.charges ?? []);
      setPayments(payload.payments ?? []);
      setPendingTuitionPayments(pendingPaymentRows);
      setAdjustments(payload.adjustments ?? []);
      setReadiness(payload.readiness);
      setFamilySummary(summary);
      setAutopayEnabledState(payload.autopayEnabled ?? false);
      setSavedPaymentMethod(payload.savedPaymentMethod ?? null);
      setActiveTabKey((prev) => {
        if (prev && summary.children.some((child) => child.childKey === prev)) {
          return prev;
        }
        if (summary.children.length <= 1) {
          return summary.children[0]?.childKey ?? PARENT_BILLING_SUMMARY_TAB;
        }
        return PARENT_BILLING_SUMMARY_TAB;
      });

      hasLoadedBillingRef.current = true;
      setLoadFailed(false);
      return summary;
    } catch (error) {
      setLoadFailed(true);
      if (hasLoadedBillingRef.current) {
        parentToast.error("We couldn't refresh billing. Please try again.");
      }
      void reportPortalOperationalError(
        "parent_portal",
        {
          organizationId,
          operation: "billing.load",
          error: "",
        },
        error,
      );
      return null;
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [familyId, organizationId, previewMode, slug, supabase]);

  const fetchDeferredBillingLists = useCallback(async () => {
    if (previewMode || isProgramParentPortalPreviewFamilyId(familyId)) return;

    const params = new URLSearchParams({
      organizationId,
      familyId,
      limit: "200",
      offset: "0",
    });

    const requests: Promise<Response>[] = [];
    if (chargesDeferred) {
      requests.push(fetch(`/api/parent-portal/billing/charges?${params}`));
    }
    if (paymentsDeferred) {
      requests.push(fetch(`/api/parent-portal/billing/payments?${params}`));
    }
    if (requests.length === 0) return;

    const responses = await Promise.all(requests);
    const payloads = await Promise.all(responses.map((res) => res.json().catch(() => ({}))));

    if (chargesDeferred) {
      const chargesPayload = payloads[0];
      if (responses[0]?.ok) {
        setCharges(chargesPayload.charges ?? []);
      }
    }

    if (paymentsDeferred) {
      const paymentsPayload = payloads[chargesDeferred ? 1 : 0];
      const paymentsResponse = responses[chargesDeferred ? 1 : 0];
      if (paymentsResponse?.ok) {
        setPayments(paymentsPayload.payments ?? []);
      }
    }
  }, [chargesDeferred, familyId, organizationId, paymentsDeferred, previewMode]);

  useEffect(() => {
    if (!initialData || (!chargesDeferred && !paymentsDeferred)) return;
    queueMicrotask(() => {
      void fetchDeferredBillingLists();
    });
  }, [chargesDeferred, fetchDeferredBillingLists, initialData, paymentsDeferred]);

  useEffect(() => {
    if (previewMode || hasInitialData) return;
    queueMicrotask(() => {
      void loadBilling();
    });
  }, [hasInitialData, loadBilling, previewMode]);

  const deepLinkTargetCharge = useMemo(() => {
    if (!deepLinkChargeId || initialLoading) return null;
    const targetCharge = charges.find((charge) => charge.id === deepLinkChargeId);
    if (!targetCharge || !OPEN_CHARGE_STATUSES.has(targetCharge.status)) return null;
    return targetCharge;
  }, [deepLinkChargeId, initialLoading, charges]);

  // Invoices have their own card on the page; the email link scrolls to it instead.
  const deepLinkOpensUpcomingChargesPanel =
    deepLinkTargetCharge !== null &&
    deepLinkTargetCharge.chargeType !== "invoice" &&
    dismissedDeepLinkChargeId !== deepLinkChargeId;

  const upcomingChargesPanelOpen =
    manualUpcomingChargesPanelOpen || deepLinkOpensUpcomingChargesPanel;

  useEffect(() => {
    if (!deepLinkTargetCharge || !deepLinkChargeId) return;

    const scrollToCharge = () => {
      document
        .querySelector(`[data-charge-id="${deepLinkChargeId}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    let rafId = 0;
    queueMicrotask(() => {
      setHighlightedChargeId(deepLinkChargeId);
      rafId = window.requestAnimationFrame(scrollToCharge);
    });
    const scrollTimeout = window.setTimeout(scrollToCharge, 300);
    const highlightTimeout = window.setTimeout(() => {
      setHighlightedChargeId(null);
    }, 3000);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(scrollTimeout);
      window.clearTimeout(highlightTimeout);
    };
  }, [deepLinkTargetCharge, deepLinkChargeId]);

  const childViews = useMemo(() => familySummary?.children ?? [], [familySummary]);
  const hasMultipleChildren = childViews.length > 1;

  const openInvoices = useMemo(() => listOpenInvoices(charges), [charges]);
  const invoiceCountByAssignmentId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const invoice of openInvoices) {
      counts.set(invoice.assignmentId, (counts.get(invoice.assignmentId) ?? 0) + 1);
    }
    return counts;
  }, [openInvoices]);
  const childNameByAssignmentId = useMemo(
    () =>
      new Map(
        childViews
          .filter((child) => child.assignmentId)
          .map((child) => [child.assignmentId as string, child.studentName.split(" ")[0] ?? child.studentName]),
      ),
    [childViews],
  );
  const deepLinkChildKeyFromCharge = useMemo(() => {
    if (!deepLinkTargetCharge) return null;
    return (
      familySummary?.children.find(
        (child) => child.assignmentId === deepLinkTargetCharge.assignmentId,
      )?.childKey ?? null
    );
  }, [deepLinkTargetCharge, familySummary?.children]);

  const resolvedActiveTabKey = useMemo(() => {
    if (deepLinkChildParam) return deepLinkChildParam;
    if (deepLinkTabParam === PARENT_BILLING_AGREEMENTS_TAB) {
      return PARENT_BILLING_AGREEMENTS_TAB;
    }
    if (deepLinkTabParam === PARENT_BILLING_SUMMARY_TAB) {
      return PARENT_BILLING_SUMMARY_TAB;
    }
    if (deepLinkChildKeyFromCharge) return deepLinkChildKeyFromCharge;
    return activeTabKey;
  }, [
    deepLinkChildParam,
    deepLinkTabParam,
    deepLinkChildKeyFromCharge,
    activeTabKey,
  ]);
  const hasAgreements = tuitionAgreements.length > 0;
  const pendingAgreementCount = useMemo(
    () => tuitionAgreements.filter((item) => item.listStatus === "needs_action").length,
    [tuitionAgreements],
  );
  const isAgreementsTab = resolvedActiveTabKey === PARENT_BILLING_AGREEMENTS_TAB;
  const isSummaryTab =
    hasMultipleChildren && resolvedActiveTabKey === PARENT_BILLING_SUMMARY_TAB;
  const activeChild = isSummaryTab
    ? null
    : childViews.find((child) => child.childKey === resolvedActiveTabKey) ??
      childViews[0] ??
      null;
  const displayChild = hasMultipleChildren ? activeChild : (childViews[0] ?? null);
  const studentColorMap = useMemo(
    () => buildStudentColorIndexMap(childViews.map((child) => child.childKey)),
    [childViews],
  );
  const selectedPaymentReceipt = useMemo(() => {
    if (!selectedPaymentId) return null;
    const relatedPayments = resolveRelatedTuitionPayments(
      payments,
      selectedPaymentId,
    );
    return buildTuitionPaymentReceiptDetail(relatedPayments);
  }, [payments, selectedPaymentId]);
  const hasPendingSchedule = familySummary?.hasPendingSchedule ?? false;
  const pendingScheduleCount = childViews.filter(
    (child) => child.status === "needs_schedule",
  ).length;

  const scheduleWarningMessage = hasPendingSchedule
    ? {
        title:
          pendingScheduleCount === 1 && childViews.length === 1
            ? "Action needed: choose a payment schedule"
            : `Action needed: choose payment schedules (${pendingScheduleCount} ${pendingScheduleCount === 1 ? "child" : "children"})`,
        body:
          pendingScheduleCount === 1 && childViews.length === 1
            ? "Select an installment plan below, then confirm to generate tuition charges."
            : `${pendingScheduleCount} ${pendingScheduleCount === 1 ? "child still needs" : "children still need"} a payment schedule. Select and confirm below for each student.`,
      }
    : null;

  const scrollToScheduleSelector = () => {
    document
      .getElementById("parent-tuition-plan-selector")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectTab = (tabKey: string) => {
    if (tabKey === resolvedActiveTabKey) return;
    setPendingTabKey(tabKey);
    setActiveTabKey(tabKey);
    if (!syncTabToUrl) return;
    const params = new URLSearchParams(searchParams.toString());
    if (tabKey === PARENT_BILLING_SUMMARY_TAB) {
      params.set("tab", PARENT_BILLING_SUMMARY_TAB);
      params.delete("child");
      params.delete("form");
    } else if (tabKey === PARENT_BILLING_AGREEMENTS_TAB) {
      params.set("tab", PARENT_BILLING_AGREEMENTS_TAB);
      params.delete("child");
    } else {
      params.set("child", tabKey);
      params.delete("tab");
      params.delete("form");
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const openCharges = useMemo(
    () => charges.filter((charge) => OPEN_CHARGE_STATUSES.has(charge.status)),
    [charges],
  );

  const headerOpenChargeCount = useMemo(() => {
    if (isSummaryTab || !activeChild) {
      return openCharges.length;
    }
    return openCharges.filter(
      (charge) => charge.assignmentId === activeChild.assignmentId,
    ).length;
  }, [openCharges, isSummaryTab, activeChild]);

  const headerTotalRemainingCents = useMemo(() => {
    if (isSummaryTab || !activeChild) {
      return familySummary?.totalRemainingCents ?? 0;
    }
    return activeChild.totalRemainingCents;
  }, [isSummaryTab, activeChild, familySummary?.totalRemainingCents]);

  const combinedChargesOnEarliestDueDate = useMemo(
    () => listOpenChargesOnEarliestDueDate(charges),
    [charges],
  );

  const nextChargeRecord = familySummary?.nextCharge
    ? [...charges]
        .filter(
          (charge) =>
            charge.dueDate === familySummary.nextCharge?.dueDate &&
            ["scheduled", "sent", "overdue"].includes(charge.status),
        )
        // Prefer an installment over a custom invoice, so "Apply tax credit/lump sum" lands on tuition.
        .sort(
          (a, b) =>
            Number(a.chargeType === "invoice") - Number(b.chargeType === "invoice") ||
            (a.installmentNumber ?? 0) - (b.installmentNumber ?? 0),
        )[0]
    : null;

  const chargesOnEarliestDueDate = countOpenChargesOnEarliestDueDate(charges);
  const familyPayNowLabel = resolveFamilyPayNowLabel({
    chargesOnEarliestDueDate,
  });

  const readinessMessage = (() => {
    if (!readiness) return null;
    if (charges.length > 0) return null;

    const childrenLabel =
      readiness.childrenNames.length > 0
        ? readiness.childrenNames.join(", ")
        : "your student";

    switch (readiness.state) {
      case "needs_assignment":
        return {
          title: "Tuition has not been assigned yet",
          body: `Billing for ${childrenLabel} has not been set up by your school yet. Charges will appear here once tuition is assigned.`,
          href: null,
          cta: null,
        };
      case "needs_payment_plan":
        if (hasPendingSchedule) return null;
        return {
          title: "Choose your payment schedule",
          body: "Select an installment plan below to generate your tuition charges.",
          href: null,
          cta: null,
        };
      case "no_charges":
        return {
          title: "Your schedule is being prepared",
          body: "Your school is finalizing tuition details. Check back soon or complete any remaining enrollment steps.",
          href: readiness.enrollmentChecklistHref,
          cta: readiness.enrollmentChecklistHref ? "Go to enrollment" : null,
        };
      default:
        return null;
    }
  })();

  const hasPageBanners =
    scheduleWarningMessage != null ||
    readinessMessage != null ||
    (lateFeeNotice != null && !dismissedLateFeeNotice) ||
    (recentAutopayFailure != null && !dismissedAutopayFailure);

  const pendingPayContext = useMemo(() => {
    if (!pendingPayCharge) {
      return {
        payRemainingYearCents: 0,
        futureOpenCharges: [],
      };
    }
    return getAssignmentPaymentContext(
      charges,
      pendingPayCharge.assignmentId,
      pendingPayCharge.id,
    );
  }, [charges, pendingPayCharge]);

  const handlePay = (chargeId: string, options?: { extra?: boolean }) => {
    if (previewMode) return;
    const charge = charges.find((row) => row.id === chargeId);
    if (!charge) return;
    if (!isChargePayable(charge) || chargeRemainingCents(charge) <= 0) return;

    setPayError(null);
    // Invoices are paid for exactly the invoiced amount.
    setPayAmountMode(
      options?.extra && charge.chargeType !== "invoice" ? "custom" : "balance",
    );
    setPayCustomDraft(formatCentsForInput(chargeRemainingCents(charge)));
    setPendingPayCharges(null);
    setPendingPayCharge(charge);
    setPaymentModalOpen(true);
  };

  const handlePayExtra = (chargeId: string) => {
    handlePay(chargeId, { extra: true });
  };

  const handlePayCombined = () => {
    if (previewMode) return;
    const combinedCharges = combinedChargesOnEarliestDueDate;
    if (combinedCharges.length < 2) return;

    setPayError(null);
    setPayAmountMode("balance");
    setPayCustomDraft("");
    setPendingPayCharge(null);
    setPendingPayCharges(combinedCharges);
    setPaymentModalOpen(true);
  };

  const handleClosePaymentModal = () => {
    if (payCheckoutLoading) return;
    setPaymentModalOpen(false);
    setPendingPayCharge(null);
    setPendingPayCharges(null);
    setPayError(null);
    setPayingChargeId(null);
    setPayingCombined(false);
    setPayAmountMode("balance");
    setPayCustomDraft("");
  };

  const handleConfirmTuitionPayment = async (method: CheckoutPaymentMethod) => {
    if (previewMode) return;

    if (pendingPayCharges && pendingPayCharges.length > 0) {
      setPayCheckoutLoading(true);
      setPayError(null);
      setPayingCombined(true);

      let response: Response | undefined;
      try {
        response = await fetch("/api/tuition/charges/combined-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentMethod: method,
            orgSlug: slug,
            chargeIds: pendingPayCharges.map((charge) => charge.id),
          }),
        });
        const payload = (await response.json()) as {
          checkoutUrl?: string;
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            typeof payload.error === "string"
              ? payload.error
              : "Failed to start checkout.",
          );
        }

        if (payload.checkoutUrl) {
          parentToast.info("Opening secure checkout…");
          window.location.href = payload.checkoutUrl;
          return;
        }

        throw new Error("Failed to start checkout.");
      } catch (error) {
        setPayError(
          error instanceof Error ? error.message : "Failed to start checkout.",
        );
        setPayingCombined(false);
        void reportPortalOperationalError(
          "parent_portal",
          {
            organizationId,
            operation: "billing.checkout",
            error: "",
          },
          error,
          response?.status,
        );
      } finally {
        setPayCheckoutLoading(false);
      }
      return;
    }

    if (!pendingPayCharge) return;

    const { amountCents, error: amountError } = pendingPayResolution;
    if (amountError) {
      setPayError(amountError);
      return;
    }

    setPayCheckoutLoading(true);
    setPayError(null);
    setPayingChargeId(pendingPayCharge.id);

    let response: Response | undefined;
    try {
      const body: {
        paymentMethod: CheckoutPaymentMethod;
        orgSlug: string;
        amountCents?: number;
      } = { paymentMethod: method, orgSlug: slug };

      const remainingCents = chargeRemainingCents(pendingPayCharge);
      if (amountCents > remainingCents) {
        body.amountCents = amountCents;
      }

      response = await fetch(`/api/tuition/charges/${pendingPayCharge.id}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string"
            ? payload.error
            : "Failed to start checkout.",
        );
      }

      if (payload.checkoutUrl) {
        parentToast.info("Opening secure checkout…");
        window.location.href = payload.checkoutUrl;
        return;
      }

      throw new Error("Failed to start checkout.");
    } catch (error) {
      setPayError(
        error instanceof Error ? error.message : "Failed to start checkout.",
      );
      setPayingChargeId(null);
      void reportPortalOperationalError(
        "parent_portal",
        {
          organizationId,
          operation: "billing.checkout",
          error: "",
        },
        error,
        response?.status,
      );
    } finally {
      setPayCheckoutLoading(false);
    }
  };

  const handleAutopayToggleRequest = (enabled: boolean) => {
    if (previewMode || enabled === autopayEnabled) return;
    setPendingAutopayEnabled(enabled);
    setAutopayModalOpen(true);
  };

  const handleAutopayConfirm = async () => {
    if (previewMode) return;
    setAutopaySaving(true);
    let response: Response | undefined;
    try {
      response = await fetch("/api/tuition/autopay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          familyId,
          enabled: pendingAutopayEnabled,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        autopayEnabled?: boolean;
        savedPaymentMethod?: SavedPaymentMethodSummary | null;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to update autopay.");
      }
      const nowEnabled = Boolean(payload.autopayEnabled);
      setAutopayEnabledState(nowEnabled);
      setSavedPaymentMethod(payload.savedPaymentMethod ?? null);
      setAutopayModalOpen(false);
      const cardLabel = formatPaymentMethodLabel(payload.savedPaymentMethod ?? null);
      parentToast.success(
        nowEnabled
          ? cardLabel
            ? `Autopay is on. We'll charge ${cardLabel} on each due date.`
            : "Autopay is on. Add a card so it can run on each due date."
          : "Autopay is off. You'll pay each charge yourself.",
      );
    } catch (error) {
      parentToast.error(
        error instanceof Error ? error.message : "Failed to update autopay.",
      );
      void reportPortalOperationalError(
        "parent_portal",
        {
          organizationId,
          operation: "billing.autopay_update",
          error: "",
        },
        error,
        response?.status,
      );
    } finally {
      setAutopaySaving(false);
    }
  };

  const handleManagePaymentMethod = async () => {
    if (previewMode) return;
    setPaymentMethodLoading(true);
    let response: Response | undefined;
    try {
      response = await fetch("/api/tuition/payment-method/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, familyId, orgSlug: slug }),
      });
      const payload = (await response.json()) as { checkoutUrl?: string; error?: string };
      if (payload.checkoutUrl) {
        parentToast.info("Opening secure card setup…");
        window.location.href = payload.checkoutUrl;
        return;
      }
      throw new Error(payload.error ?? "Could not start card setup.");
    } catch (error) {
      parentToast.error(
        error instanceof Error ? error.message : "Could not start card setup.",
      );
      setPaymentMethodLoading(false);
      void reportPortalOperationalError(
        "parent_portal",
        {
          organizationId,
          operation: "billing.payment_method_setup",
          error: "",
        },
        error,
        response?.status,
      );
    }
  };

  useEffect(() => {
    if (previewMode || cardSaved !== "1") return;

    queueMicrotask(() => {
      void loadBilling().then((summary) => {
        if (summary) parentToast.success("Payment method saved.");
        router.replace(pathname, { scroll: false });
      });
    });
  }, [cardSaved, loadBilling, pathname, previewMode, router]);

  useEffect(() => {
    if (previewMode || paymentCompleted !== "1") return;

    queueMicrotask(() => {
      void (async () => {
        if (checkoutSessionId?.trim()) {
          try {
            const response = await fetch(
              `/api/admissions/checkout-sessions/${encodeURIComponent(checkoutSessionId.trim())}/confirm`,
              { method: "POST" },
            );
            if (response.ok) {
              const payload = (await response.json()) as {
                paymentMethod?: string | null;
              };
              if (payload.paymentMethod === "us_bank_account") {
                parentToast.success(
                  "Bank payment submitted. Processing usually takes 3–5 business days.",
                );
              } else {
                parentToast.success("Payment received. Thank you!");
                setPaymentReceivedKey(
                  `parent-billing-paid-${checkoutSessionId.trim()}`,
                );
              }
            }
          } catch {
            // loadBilling still runs below
          }
        }

        await loadBilling();
        router.replace(pathname, { scroll: false });
      })();
    });
  }, [
    checkoutSessionId,
    loadBilling,
    pathname,
    paymentCompleted,
    previewMode,
    router,
  ]);

  const handleScheduleComplete = async () => {
    const currentKey = activeTabKey;
    const completedChild =
      childViews.find((child) => child.childKey === resolvedActiveTabKey) ??
      (childViews.length === 1 ? childViews[0] : undefined);
    const summary = await loadBilling();
    if (summary && completedChild) {
      parentToast.success(
        `${childFirstNameFromFullName(completedChild.studentName)}'s payment schedule is confirmed.`,
      );
    }
    if (
      currentKey &&
      currentKey !== PARENT_BILLING_SUMMARY_TAB &&
      summary
    ) {
      const nextKey =
        pickNextPendingChildKey(summary.children, currentKey) ?? currentKey;
      setActiveTabKey(nextKey);
      const nextChild =
        nextKey !== currentKey
          ? summary.children.find(
              (child) => child.childKey === nextKey && child.status === "needs_schedule",
            )
          : undefined;
      if (nextChild) {
        parentToast.info(
          `Next up: choose ${childFirstNameFromFullName(nextChild.studentName)}'s plan.`,
        );
      }
    }
  };

  const getOpenChargesForAssignment = (assignmentId: string | null) =>
    (assignmentId
      ? charges.filter((charge) => charge.assignmentId === assignmentId)
      : charges
    ).filter((charge) => OPEN_CHARGE_STATUSES.has(charge.status));

  const upcomingPanelAssignmentId = displayChild?.assignmentId ?? null;
  const upcomingPanelCharges = getOpenChargesForAssignment(upcomingPanelAssignmentId);
  const upcomingPanelStudentName = displayChild?.studentName ?? null;
  const upcomingPanelTotalRemainingCents = displayChild
    ? displayChild.totalRemainingCents
    : (familySummary?.totalRemainingCents ?? 0);

  const setupProgress = familySummary
    ? buildParentBillingSetupSteps({
        familySummary,
        readinessState: readiness?.state ?? null,
        hasAgreements,
        pendingAgreementCount,
        savedPaymentMethod,
        autopayEnabled,
      })
    : null;

  const focusNextPaymentButton = () => {
    const card = document.getElementById(PARENT_BILLING_NEXT_PAYMENT_ID);
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => {
      card?.querySelector<HTMLButtonElement>("[data-pay-primary]")?.focus({
        preventScroll: true,
      });
    }, 350);
  };

  const handleSetupStep = (key: ParentBillingSetupStepKey) => {
    if (previewMode) return;
    switch (key) {
      case "plan": {
        const target = setupProgress?.firstPendingChildKey;
        if (target && target !== resolvedActiveTabKey) {
          handleSelectTab(target);
          window.setTimeout(scrollToScheduleSelector, 450);
        } else {
          scrollToScheduleSelector();
        }
        return;
      }
      case "agreements":
        handleSelectTab(PARENT_BILLING_AGREEMENTS_TAB);
        return;
      case "payment_method":
        void handleManagePaymentMethod();
        return;
      case "pay":
        if (isAgreementsTab) {
          handleSelectTab(
            hasMultipleChildren
              ? PARENT_BILLING_SUMMARY_TAB
              : (childViews[0]?.childKey ?? PARENT_BILLING_SUMMARY_TAB),
          );
          window.setTimeout(focusNextPaymentButton, 450);
        } else {
          focusNextPaymentButton();
        }
        return;
    }
  };

  const setupCard = setupProgress ? (
    <BillingSetupCard
      progress={setupProgress}
      onStepAction={handleSetupStep}
      readOnly={previewMode}
    />
  ) : null;

  const noteMotion = {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, height: 0, marginTop: 0 },
    transition: { duration: 0.25, ease: PORTAL_EASE },
  } as const;

  const pageBanners = hasPageBanners ? (
    <div className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {scheduleWarningMessage ? (
          <motion.div key="schedule" {...noteMotion}>
            <div
              className="flex flex-col gap-4 rounded-[20px] bg-[var(--sf-clay)] p-5 text-white sm:flex-row sm:items-center"
              data-testid="parent-billing-schedule-warning"
            >
              <GIcon size="sm" className="!ring-white/70">
                <CircleAlert />
              </GIcon>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[17px] font-extrabold leading-snug">
                  {scheduleWarningMessage.title}
                </p>
                <p className="m-0 mt-0.5 text-sm font-semibold text-white/85">
                  {scheduleWarningMessage.body}
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToScheduleSelector}
                className={`${gBtnOnAccent} hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60`}
              >
                Review options below <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </motion.div>
        ) : null}

        {readinessMessage ? (
          <motion.div key="readiness" {...noteMotion}>
            <div
              className="flex flex-col gap-3 rounded-[20px] bg-[var(--sf-sky)] p-5 sm:flex-row sm:items-center sm:gap-4"
              data-testid="parent-billing-readiness"
            >
              <GIcon size="sm">
                <Hourglass />
              </GIcon>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">
                  {readinessMessage.title}
                </p>
                <p className="m-0 mt-0.5 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/70">
                  {readinessMessage.body}
                </p>
              </div>
              {readinessMessage.href && readinessMessage.cta ? (
                <Link href={readinessMessage.href} className={`${gBtnOutlineSm} shrink-0`}>
                  {readinessMessage.cta} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : null}
            </div>
          </motion.div>
        ) : null}

        {lateFeeNotice && !dismissedLateFeeNotice ? (
          <motion.div key="late-fee" {...noteMotion}>
            <div
              className="flex flex-col gap-3 rounded-[20px] bg-[var(--sf-peach)] p-4 sm:flex-row sm:items-center sm:gap-4"
              data-testid="parent-billing-late-fee-banner"
            >
              <GIcon size="sm">
                <ReceiptText />
              </GIcon>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">
                  A late fee was added to your balance
                </p>
                <p className="m-0 mt-0.5 text-[13px] font-semibold text-[var(--sf-ink)]/70">
                  {formatCents(lateFeeNotice.totalCents)} was added
                  {lateFeeNotice.labels.length === 1
                    ? ` for ${lateFeeNotice.labels[0]}`
                    : ` across ${lateFeeNotice.labels.length} late fees`}
                  . Pay below to stay current.
                </p>
              </div>
              <button
                type="button"
                className={`${gLinkSm} shrink-0 self-start sm:self-center`}
                onClick={() => setDismissedLateFeeNotice(true)}
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        ) : null}

        {recentAutopayFailure && !dismissedAutopayFailure ? (
          <motion.div key="autopay-failure" {...noteMotion}>
            <div
              className="flex flex-col gap-3 rounded-[20px] bg-[var(--sf-peach)] p-4 sm:flex-row sm:items-center sm:gap-4"
              data-testid="parent-billing-autopay-failure-banner"
            >
              <GIcon size="sm">
                <CreditCard />
              </GIcon>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">
                  Autopay could not process your last payment
                </p>
                <p className="m-0 mt-0.5 text-[13px] font-semibold text-[var(--sf-ink)]/70">
                  {recentAutopayFailure.summary} Update your card or pay manually to stay current.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  className={gBtnOutlineSm}
                  disabled={previewMode || paymentMethodLoading}
                  onClick={() => void handleManagePaymentMethod()}
                >
                  {paymentMethodLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : null}
                  Update card
                </button>
                <button
                  type="button"
                  className={gLinkSm}
                  onClick={() => setDismissedAutopayFailure(true)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  ) : null;

  if (initialLoading) {
    return <ParentBillingPageFallback />;
  }

  const showBillingContent =
    familySummary != null &&
    (isAgreementsTab || isSummaryTab || activeChild != null || displayChild != null);

  const panelChild = activeChild ?? displayChild;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <ParentGardenFrame theme={theme}>
      <div className={PORTAL_HOME_CONTAINER_CLASS}>
        {familySummary && childViews.length > 0 ? (
          <ParentBillingStoryHeader
            theme={theme}
            C={C}
            activeTabKey={resolvedActiveTabKey}
            pendingTabKey={pendingTabKey}
            loadingTabKey={refreshing ? resolvedActiveTabKey : null}
            refreshing={refreshing}
            childViews={childViews}
            openChargeCount={headerOpenChargeCount}
            totalRemainingCents={headerTotalRemainingCents}
            hasAgreements={hasAgreements}
            pendingAgreementCount={pendingAgreementCount}
            invoiceCountByAssignmentId={invoiceCountByAssignmentId}
            onSelectTab={handleSelectTab}
          />
        ) : null}

        {pageBanners}

        {!isAgreementsTab ? (
          <BillingInvoicesCard
            invoices={openInvoices}
            childNameByAssignmentId={childNameByAssignmentId}
            showChildNames={hasMultipleChildren}
            payingChargeId={payingChargeId}
            highlightedChargeId={highlightedChargeId}
            pendingPaymentByChargeId={pendingPaymentByChargeId}
            readOnly={previewMode}
            onPay={handlePay}
          />
        ) : null}

        {!familySummary && loadFailed && !previewMode ? (
          <GCard
            index={1}
            kicker="Billing"
            title="We couldn't load your billing"
            data-testid="parent-billing-load-error"
          >
            <p className="m-0 text-[15px] font-semibold text-[var(--sf-soft)]">
              Check your connection and try again.
            </p>
            <div className="mt-5">
              <button
                type="button"
                className={gBtnPopSm}
                disabled={refreshing || initialLoading}
                onClick={() => void loadBilling()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                Try again
              </button>
            </div>
          </GCard>
        ) : null}

        {showBillingContent ? (
          <div className="relative min-h-[120px]">
            {pendingTabKey ? (
              <div
                className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                aria-hidden
              >
                <Loader2 className="h-5 w-5 animate-spin text-[var(--sf-soft)]" />
              </div>
            ) : null}
            <AnimatePresence mode="wait">
              <motion.div
                key={resolvedActiveTabKey}
                {...parentBillingViewTransition}
                onAnimationComplete={() => setPendingTabKey(null)}
              >
              {isAgreementsTab ? (
                <ParentBillingTuitionAgreementsSection
                  theme={theme}
                  organizationId={organizationId}
                  agreements={tuitionAgreements}
                  readOnly={previewMode}
                  initialFormId={deepLinkFormId}
                  onAgreementUpdated={(detail: ParentFormDetail) => {
                    const wasSigned = tuitionAgreements.some(
                      (item) => item.form.id === detail.form.id && item.listStatus === "signed",
                    );
                    if (
                      !wasSigned &&
                      classifyParentFormListStatus(detail.response.status) === "signed"
                    ) {
                      parentToast.success(`Signed: ${detail.form.title}`);
                    }
                    setTuitionAgreements((current) =>
                      current.map((item) =>
                        item.form.id === detail.form.id
                          ? {
                              ...item,
                              form: detail.form,
                              response: detail.response,
                              listStatus: classifyParentFormListStatus(detail.response.status),
                            }
                          : item,
                      ),
                    );
                  }}
                />
              ) : isSummaryTab && familySummary ? (
                <ParentBillingSummaryPanel
                  theme={theme}
                  C={C}
                  summary={familySummary}
                  childViews={childViews}
                  payments={payments}
                  studentColorMap={studentColorMap}
                  autopayEnabled={autopayEnabled}
                  payingChargeId={payingChargeId}
                  payingCombined={payingCombined}
                  savedPaymentMethod={savedPaymentMethod}
                  paymentMethodLoading={paymentMethodLoading}
                  nextChargeId={nextChargeRecord?.id ?? null}
                  familyPayNowLabel={familyPayNowLabel}
                  chargesOnEarliestDueDate={chargesOnEarliestDueDate}
                  lastPaymentSummary={lastPaymentSummary}
                  showTaxCreditBanner={
                    showTaxCreditPaymentBanner && !dismissedTaxCreditBanner
                  }
                  taxCreditChargeId={nextChargeRecord?.id ?? null}
                  setupCard={setupCard}
                  paymentReceived={paymentReceivedKey != null}
                  onDismissTaxCreditBanner={() => setDismissedTaxCreditBanner(true)}
                  onApplyTaxCredit={handlePayExtra}
                  readOnly={previewMode}
                  onPay={handlePay}
                  onPayCombined={
                    combinedChargesOnEarliestDueDate.length > 1
                      ? handlePayCombined
                      : undefined
                  }
                  onSelectChild={handleSelectTab}
                  onAutopayToggleRequest={handleAutopayToggleRequest}
                  onManagePaymentMethod={() => void handleManagePaymentMethod()}
                  onPaymentClick={(paymentId) => {
                    setSelectedPaymentId(paymentId);
                    setPaymentReceiptPanelOpen(true);
                  }}
                />
              ) : panelChild ? (
                <ParentBillingChildDetailPanel
                  theme={theme}
                  C={C}
                  child={panelChild}
                  charges={charges}
                  openCharges={getOpenChargesForAssignment(panelChild.assignmentId)}
                  adjustmentsByAssignment={adjustmentsByAssignment}
                  payments={payments}
                  payingChargeId={payingChargeId}
                  autopayEnabled={autopayEnabled}
                  pendingPaymentByChargeId={pendingPaymentByChargeId}
                  savedPaymentMethod={savedPaymentMethod}
                  paymentMethodLoading={paymentMethodLoading}
                  onAutopayToggleRequest={handleAutopayToggleRequest}
                  onManagePaymentMethod={() => void handleManagePaymentMethod()}
                  readOnly={previewMode}
                  onPay={handlePay}
                  onPayExtra={handlePayExtra}
                  setupCard={setupCard}
                  paymentReceived={paymentReceivedKey != null}
                  onScheduleComplete={() => void handleScheduleComplete()}
                  onOpenUpcomingCharges={() => setManualUpcomingChargesPanelOpen(true)}
                  onPaymentClick={(paymentId) => {
                    setSelectedPaymentId(paymentId);
                    setPaymentReceiptPanelOpen(true);
                  }}
                />
              ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}
      </div>
      </ParentGardenFrame>

      <div
        id="parent-billing-child-panel"
        className="hidden"
        data-testid="parent-billing-child-panel"
        aria-hidden
      />

      <ParentAutopayConfirmModal
        C={C}
        theme={theme}
        onAddPaymentMethod={
          previewMode
            ? undefined
            : () => {
                setAutopayModalOpen(false);
                void handleManagePaymentMethod();
              }
        }
        open={autopayModalOpen}
        enabling={pendingAutopayEnabled}
        savedPaymentMethod={savedPaymentMethod}
        saving={autopaySaving}
        onConfirm={() => void handleAutopayConfirm()}
        onCancel={() => setAutopayModalOpen(false)}
      />

      <PaymentMethodSelectionModal
        C={C}
        appearance="parent-garden"
        theme={theme}
        open={
          paymentModalOpen &&
          (pendingPayCharge != null ||
            (pendingPayCharges != null && pendingPayCharges.length > 0))
        }
        onClose={handleClosePaymentModal}
        netAmountCents={pendingPayResolution.amountCents}
        label={
          pendingPayCharges && pendingPayCharges.length > 0
            ? `Combined tuition (${pendingPayCharges.length} students)`
            : singlePayModalLabel
        }
        lineItems={combinedPaymentLineItems}
        variant={
          pendingPayCharges && pendingPayCharges.length > 0 ? "combined" : "single"
        }
        savedPaymentMethod={savedPaymentMethod}
        loading={payCheckoutLoading}
        error={payError}
        confirmDisabled={Boolean(pendingPayResolution.error)}
        beforeSummary={
          pendingPayCharge &&
          !pendingPayCharges?.length &&
          pendingPayCharge.chargeType === "invoice" ? (
            pendingPayCharge.metadata.description ? (
              <p
                className="m-0 whitespace-pre-line rounded-[14px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/80"
                data-testid="parent-billing-invoice-pay-description"
              >
                {pendingPayCharge.metadata.description}
              </p>
            ) : null
          ) : pendingPayCharge && !pendingPayCharges?.length ? (
            <TuitionPayAmountField
              C={C}
              remainingCents={chargeRemainingCents(pendingPayCharge)}
              mode={payAmountMode}
              customDraft={payCustomDraft}
              payRemainingYearCents={pendingPayContext.payRemainingYearCents}
              showTaxCreditPreset={showTaxCreditPaymentBanner}
              futureOpenCharges={pendingPayContext.futureOpenCharges}
              onModeChange={setPayAmountMode}
              onCustomDraftChange={setPayCustomDraft}
            />
          ) : null
        }
        onConfirm={handleConfirmTuitionPayment}
      />

      <ParentBillingPaymentReceiptPanel
        theme={theme}
        C={C}
        open={paymentReceiptPanelOpen}
        receipt={selectedPaymentReceipt}
        studentColorMap={studentColorMap}
        pdfHref={
          selectedPaymentId &&
          !previewMode &&
          !isProgramParentPortalPreviewFamilyId(familyId)
            ? `/api/parent-portal/billing/payments/${encodeURIComponent(selectedPaymentId)}/receipt-pdf?${new URLSearchParams({ organizationId, familyId })}`
            : null
        }
        organizationId={organizationId}
        paymentId={selectedPaymentId}
        onClose={() => {
          setPaymentReceiptPanelOpen(false);
          setSelectedPaymentId(null);
        }}
      />

      <ParentBillingUpcomingChargesPanel
        theme={theme}
        C={C}
        open={upcomingChargesPanelOpen}
        charges={upcomingPanelCharges}
        studentName={upcomingPanelStudentName}
        totalRemainingCents={upcomingPanelTotalRemainingCents}
        adjustmentsByAssignment={adjustmentsByAssignment}
        payingChargeId={payingChargeId}
        highlightedChargeId={highlightedChargeId}
        autopayEnabled={autopayEnabled}
        pendingPaymentByChargeId={pendingPaymentByChargeId}
        readOnly={previewMode}
        onClose={() => {
          setManualUpcomingChargesPanelOpen(false);
          if (deepLinkChargeId) {
            setDismissedDeepLinkChargeId(deepLinkChargeId);
          }
        }}
        onPay={handlePay}
      />
    </div>
  );
}

export default function ParentBillingPage(props: ParentBillingPageProps) {
  return (
    <Suspense fallback={<ParentBillingPageFallback />}>
      <ParentBillingPageContent {...props} />
    </Suspense>
  );
}
