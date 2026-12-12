"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, EyeOff, Loader2, Save, Send } from "lucide-react";
import {
  ApplicationFormConflictError,
  canonicalApplyFormPublicPath,
  createApplyForm,
  duplicateForm,
  getApplicationForm,
  isApplicationFormSummaryStub,
  isApplyFormVersion,
  isPublicSlugAvailable,
  listApplicationFormSummaries,
  listProgramsWithoutApplyForm,
  publicApplicationFormPath,
  publishForm,
  unpublishForm,
  updateApplicationForm,
  type ProgramOption,
} from "@/lib/admissions/application-forms";
import { revalidatePublishedApplyEntryCache } from "@/lib/admissions/revalidate-published-apply-entry";
import {
  applySystemSchemaChanged,
  ensureApplySystemSchema,
  isSystemSection,
  validateApplySystemSchema,
} from "@/lib/admissions/apply-system-fields";
import {
  createEnrollmentChecklistTemplate,
  getEnrollmentChecklistWithItems,
  listEnrollmentChecklistTemplates,
  listProgramsWithoutEnrollmentChecklist,
  publishEnrollmentChecklistTemplate,
  saveEnrollmentChecklistItems,
  unpublishEnrollmentChecklistTemplate,
  updateEnrollmentChecklistTemplate,
  validateEnrollmentChecklistItems,
  ensureUniqueChecklistItemKeys,
  hasDuplicateChecklistItemKeys,
  type EnrollmentChecklistTemplate,
} from "@/lib/admissions/enrollment-checklist-templates";
import {
  summarizeEnrollmentDocumentChanges,
  type EnrollmentDocumentChange,
} from "@/lib/admissions/enrollment-checklist-document-changes";
import type { EnrollmentChecklistItem } from "@/lib/admissions/enrollment-checklist-schema";
import { buildChecklistPreviewItems } from "@/lib/admissions/enrollment-checklist-variants";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { orgPaymentsReadyForFees } from "@/lib/stripe/organization-payment-account";
import {
  cloneApplicationSection,
  emptyApplicationSection,
  normalizeApplicationFormNotificationConfig,
  normalizePublicSlug,
  validateApplicationFormNotificationConfig,
  validateApplicationFormSchema,
  validatePublicSlug,
  type ApplicationFormSchema,
  type ApplicationFormVersion,
  type ApplicationSection,
} from "@/lib/admissions/application-form-schema";
import {
  buildParentThemeTokens,
  parentThemeToAdminCompat,
} from "@/lib/organization-settings/parent-theme";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";

import {
  adminToast,
  formatActionError,
  sessionExpiredUserMessage,
} from "@/lib/school-admin/admin-toast";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import { createClient } from "@/utils/supabase/client";
import AdmissionsFamilyAccessGuideButton from "./AdmissionsFamilyAccessGuide";
import ApplicationFormEditorToolbar from "./ApplicationFormEditorToolbar";
import ChecklistProgramDropdown from "./ChecklistProgramDropdown";
import ApplicationFormFocusCanvas from "./ApplicationFormFocusCanvas";
import EnrollmentFlowsStoryShell from "./EnrollmentFlowsStoryShell";
import EnrollmentFlowsStoryHeader from "./EnrollmentFlowsStoryHeader";
import AdminButton from "@/components/school-admin/ui/story/AdminButton";
import AdminDisplayHeading from "@/components/school-admin/ui/story/AdminDisplayHeading";
import EnrollmentFlowsEmptyState from "./EnrollmentFlowsEmptyState";
import EnrollmentFlowsOverview from "./EnrollmentFlowsOverview";
import CreateApplyFormProgramDialog from "./CreateApplyFormProgramDialog";
import CreateEnrollmentChecklistProgramDialog from "./CreateEnrollmentChecklistProgramDialog";
import {
  flowSelectionToSearchParams,
  resolveFlowSelection,
  shouldStartInEditor,
  type FlowListSelection,
} from "./enrollment-flow-selection";
import { listProgramsDetailed, setProgramPinned } from "@/lib/admissions/programs";
import {
  loadUpcomingObservationOpenings,
  toEnrollmentFlowProgramSummary,
} from "@/lib/school-admin/enrollment-flows-list-shared";
import type { EnrollmentFlowProgramSummary } from "@/lib/school-admin/load-enrollment-flows-list-data";
import ApplicationFormOutline from "./ApplicationFormOutline";
import ApplicationFormPreview from "./ApplicationFormPreview";
import ChecklistPreviewMenuButton from "./ChecklistPreviewMenuButton";
import EnrollmentChecklistBuilder from "./EnrollmentChecklistBuilder";
import EnrollmentChecklistPreview from "./EnrollmentChecklistPreview";
import EnrollmentChecklistResignConfirmDialog from "./EnrollmentChecklistResignConfirmDialog";
import ConfirmDialog from "@/components/school-admin/ConfirmDialog";
import SchoolAdminSelect from "@/components/school-admin/ui/SchoolAdminSelect";
import { GardenCanvasSkeleton } from "./flows/GardenCanvasSkeleton";
import { applyFormReadiness, checklistReadiness, type ReadinessItem } from "./flows/flowReadiness";
import { FlowReadinessRail, FlowStatusPill } from "./flows/FlowReadinessRail";
import { FlowStageStepper } from "./flows/FlowStageStepper";
import { FlowStageFooter } from "./flows/FlowStageFooter";
import ApplicationFormReviewStage from "./ApplicationFormReviewStage";
import {
  BUILDER_STAGES,
  BUILDER_STAGE_IDS,
  firstStageNeedingWork,
  focusForStage,
  isBuilderStage,
  stageIndex,
  stageInfo,
  stageOfFocus,
  stageStatuses,
  type BuilderStage,
} from "./builder-stages";
import GardenFlowActions from "./flows/GardenFlowActions";
import {
  DEFAULT_BUILDER_FOCUS,
  type BuilderFocus,
} from "./builder-focus";
import { writeBuilderStageParam } from "./enrollment-flow-selection";
import { parseOperationalError } from "@/lib/operational-errors-client";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import {
  serializeChecklistEditableState,
  serializeEditableFormState,
  type ChecklistEditableSnapshot,
  type EditableFormSnapshot,
} from "@/lib/admissions/editable-snapshots";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import type { EnrollmentFlowsListData } from "@/lib/school-admin/load-enrollment-flows-list-data";

type ApplicationFormsPageProps = {
  organizationId: string;
  branding: OrganizationBranding;
  schoolName: string;
  slug: string;
  initialListData?: EnrollmentFlowsListData;
  listDeferred?: boolean;
  previewMode?: boolean;
  initialFlowSelection?: FlowListSelection;
  startOnOverview?: boolean;
  previewChecklistItemsByTemplateId?: Record<string, EnrollmentChecklistItem[]>;
  /** Stage the application form builder opens on (demos). Otherwise `?stage=`, then live → Questions, draft → first stage needing work. */
  initialBuilderStage?: BuilderStage;
};

type EditableFormState = EditableFormSnapshot;

type ChecklistEditableState = ChecklistEditableSnapshot;

type PendingChecklistAction = "save" | "publish";

function parseChecklistSavedSnapshot(
  snapshot: string | null,
): ChecklistEditableState | null {
  if (!snapshot) return null;
  try {
    return JSON.parse(snapshot) as ChecklistEditableState;
  } catch {
    return null;
  }
}

async function requestEnrollmentAgreementResignForChanges(
  templateId: string,
  documentChanges: EnrollmentDocumentChange[],
  message?: string,
): Promise<void> {
  for (const change of documentChanges) {
    if (!change.documentTemplateId) continue;

    const response = await fetch(
      `/api/admissions/enrollment-checklist-templates/${templateId}/request-resign`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentTemplateId: change.documentTemplateId,
          sectionIds: change.changedSections.map((section) => section.sectionId),
          message,
        }),
      },
    );

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      throw new Error(payload?.error ?? "Failed to request enrollment agreement re-sign.");
    }
  }
}

function isPaymentsSetupError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("connect stripe") ||
    normalized.includes("payments before publishing")
  );
}

function PaymentsSetupErrorMessage({
  message,
  orgSlug,
  C,
}: {
  message: string;
  orgSlug: string;
  C: AdminThemeTokens;
}) {
  if (!isPaymentsSetupError(message)) {
    return <>{message}</>;
  }

  return (
    <>
      {message}{" "}
      <Link
        href={schoolAdminPath(orgSlug, "admissions", "payments")}
        className="font-medium underline underline-offset-2"
        style={{ color: C.accent }}
      >
        Set up payments
      </Link>
    </>
  );
}

function cloneChecklistItems(items: EnrollmentChecklistItem[]): EnrollmentChecklistItem[] {
  return items.map((item) => ({
    ...item,
    metadata: { ...item.metadata },
    document: item.document
      ? item.document.kind === "pdf"
        ? { ...item.document }
        : {
            ...item.document,
            sections: item.document.sections.map((section) => ({ ...section })),
            consentOptions: item.document.consentOptions?.map((option) => ({
              ...option,
            })),
          }
      : undefined,
    formSchema: item.formSchema
      ? {
          ...item.formSchema,
          fields: item.formSchema.fields.map((field) => ({
            ...field,
            options: field.options ? [...field.options] : undefined,
          })),
        }
      : undefined,
    fileUpload: item.fileUpload ? { ...item.fileUpload } : undefined,
    payment: item.payment
      ? {
          ...item.payment,
          lineItems: item.payment.lineItems?.map((lineItem) => ({ ...lineItem })),
        }
      : undefined,
    acknowledgment: item.acknowledgment
      ? {
          ...item.acknowledgment,
          options: item.acknowledgment.options?.map((option) => ({ ...option })),
        }
      : undefined,
  }));
}

function formatSupabaseError(err: unknown, fallback: string): string {
  const sessionMessage = sessionExpiredUserMessage(err);
  if (sessionMessage) return sessionMessage;
  const parsed = parseOperationalError(err);
  return parsed.message === "Unknown error" ? fallback : parsed.message;
}

async function revalidatePublishedFormCache(
  form: Pick<ApplicationFormVersion, "organization_id" | "public_slug" | "form_kind">,
  previousPublicSlug?: string | null,
) {
  try {
    await revalidatePublishedApplyEntryCache({
      organizationId: form.organization_id,
      publicSlug: form.public_slug,
      previousPublicSlug,
      formKind: form.form_kind,
    });
  } catch {
    // The public page still refreshes when the short cache window expires.
  }
}

function toEditableState(form: ApplicationFormVersion): EditableFormState {
  return {
    title: form.title,
    intro: form.intro ?? "",
    programId: form.program_id,
    publicSlug: form.public_slug ?? "",
    schema: {
      sections: form.schema.sections.map((section) => ({
        ...section,
        fields: section.fields.map((field) => ({
          ...field,
          options: field.options ? [...field.options] : undefined,
        })),
      })),
      acknowledgments: form.schema.acknowledgments.map((ack) => ({ ...ack })),
    },
    feeConfig: { ...form.fee_config },
    postSubmitConfig: {
      actions: form.post_submit_config.actions.map((action) => ({ ...action })),
    },
    notificationConfig: normalizeApplicationFormNotificationConfig({
      submission_notify_emails: [
        ...form.notification_config.submission_notify_emails,
      ],
      draft_reminders: { ...form.notification_config.draft_reminders },
    }),
  };
}

function sanitizeFocus(
  focus: BuilderFocus,
  schema: ApplicationFormSchema,
): BuilderFocus {
  if (focus.kind === "step" || focus.kind === "field") {
    const step = schema.sections.find((s) => s.id === focus.stepId);
    if (!step) return DEFAULT_BUILDER_FOCUS;
    if (focus.kind === "field") {
      const field = step.fields.find((f) => f.id === focus.fieldId);
      if (!field) return { kind: "step", stepId: step.id };
    }
  }
  return focus;
}

function EnrollmentChecklistProgramGate({
  C,
  slug,
  programs,
  programId,
  onProgramChange,
}: {
  C: AdminThemeTokens;
  slug: string;
  programs: ProgramOption[];
  programId: string | null;
  onProgramChange: (programId: string | null) => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 text-center">
      {programs.length === 0 ? (
        <div className="max-w-sm">
          <p className="text-sm font-semibold" style={{ color: C.textPrimary }}>
            Create a program first
          </p>
          <p className="mt-1 text-xs" style={{ color: C.textSecondary }}>
            You need at least one program before setting up this enrollment checklist.
          </p>
          <a
            href={schoolAdminPath(slug, "admissions", "programs")}
            className="mt-4 inline-flex rounded-sm px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: C.accent }}
          >
            Go to Programs
          </a>
        </div>
      ) : (
        <div className="max-w-sm">
          <p className="text-sm font-semibold" style={{ color: C.textPrimary }}>
            Select a program
          </p>
          <p className="mt-1 text-xs" style={{ color: C.textSecondary }}>
            Choose a program before adding checklist items.
          </p>
          <SchoolAdminSelect
            C={C}
            value={programId ?? ""}
            onChange={(value) => onProgramChange(value || null)}
            options={programs.map((program) => ({
              value: program.id,
              label: program.name,
            }))}
            placeholder="Select a program"
            ariaLabel="Program"
            className="mt-4 w-full max-w-xs"
            triggerClassName="text-xs font-medium"
          />
        </div>
      )}
    </div>
  );
}

/** Wall-clock time for "Saved just now" (called from event handlers only). */
function nowMs(): number {
  return Date.now();
}

export default function ApplicationFormsPage({
  organizationId,
  branding,
  schoolName,
  slug,
  initialListData,
  listDeferred = false,
  previewMode = false,
  initialFlowSelection,
  startOnOverview,
  previewChecklistItemsByTemplateId,
  initialBuilderStage,
}: ApplicationFormsPageProps) {
  const theme = useMemo(() => buildParentThemeTokens(branding), [branding]);
  const C = useMemo(() => parentThemeToAdminCompat(theme), [theme]);
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const flowParam = searchParams.get("flow");
  const applyIdParam = searchParams.get("apply");
  const checklistIdParam = searchParams.get("checklist");
  // Read once: later writes come from the builder itself.
  const [initialStageParam] = useState(() => {
    const value = searchParams.get("stage");
    return isBuilderStage(value) ? value : null;
  });
  const initialStageParamUsedRef = useRef(false);
  const stageInitFormIdRef = useRef<string | null>(null);
  const lastStepIdRef = useRef<string | null>(null);
  const hasInitialList = initialListData !== undefined;
  const openEditorInitially = useMemo(
    () =>
      shouldStartInEditor({
        flowParam,
        applyIdParam,
        checklistIdParam,
        initialFlowSelection,
        startOnOverview,
      }),
    [
      applyIdParam,
      checklistIdParam,
      flowParam,
      initialFlowSelection,
      startOnOverview,
    ],
  );

  const [forms, setForms] = useState<ApplicationFormVersion[]>(
    initialListData?.forms ?? [],
  );
  const [checklists, setChecklists] = useState<EnrollmentChecklistTemplate[]>(
    initialListData?.checklists ?? [],
  );
  const [programs, setPrograms] = useState<EnrollmentFlowProgramSummary[]>(
    initialListData?.programs ?? [],
  );
  const [upcomingObservationOpenings, setUpcomingObservationOpenings] = useState<
    number | null
  >(initialListData?.upcomingObservationOpenings ?? null);
  const [showOverview, setShowOverview] = useState(() => !openEditorInitially);
  const [selection, setSelection] = useState<FlowListSelection>(() => {
    if (!openEditorInitially) return null;
    if (initialFlowSelection) return initialFlowSelection;
    if (initialListData) {
      return resolveFlowSelection(
        initialListData.forms,
        initialListData.checklists,
        flowParam,
        applyIdParam,
        checklistIdParam,
        null,
      );
    }
    return null;
  });
  const [editable, setEditable] = useState<EditableFormState | null>(null);
  const [focus, setFocus] = useState<BuilderFocus>(DEFAULT_BUILDER_FOCUS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checklistPreviewOpen, setChecklistPreviewOpen] = useState(false);
  const [checklistPreviewInitialItemId, setChecklistPreviewInitialItemId] = useState<
    string | undefined
  >();
  const [loading, setLoading] = useState(
    previewMode ? false : !hasInitialList || listDeferred,
  );
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupHighlight, setSetupHighlight] = useState<"publicSlug" | null>(null);
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const [checklistUnpublishOpen, setChecklistUnpublishOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<{ id: string; at: number } | null>(null);
  const [checklistFocusRequest, setChecklistFocusRequest] = useState<{
    itemId: string;
    nonce: number;
  } | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);
  const [stripePaymentsReady, setStripePaymentsReady] = useState(
    initialListData?.stripePaymentsReady ?? true,
  );
  const [checklistEditable, setChecklistEditable] = useState<ChecklistEditableState | null>(
    null,
  );
  const [applySavedSnapshot, setApplySavedSnapshot] = useState<string | null>(null);
  const [checklistSavedSnapshot, setChecklistSavedSnapshot] = useState<string | null>(
    null,
  );
  const [checklistResignDialogOpen, setChecklistResignDialogOpen] = useState(false);
  const [pendingChecklistAction, setPendingChecklistAction] =
    useState<PendingChecklistAction | null>(null);
  const [pendingDocumentChanges, setPendingDocumentChanges] = useState<
    EnrollmentDocumentChange[]
  >([]);
  const [createApplyDialogOpen, setCreateApplyDialogOpen] = useState(false);
  const [createChecklistDialogOpen, setCreateChecklistDialogOpen] = useState(false);
  const [selectedApplyFormHydrated, setSelectedApplyFormHydrated] = useState(false);
  const isApplyDirtyRef = useRef(false);
  const isChecklistDirtyRef = useRef(false);
  const loadedFullFormIdsRef = useRef(new Set<string>());
  const [loadedFormIds, setLoadedFormIds] = useState<Set<string>>(() => new Set());

  const markFormsLoaded = useCallback((ids: Iterable<string>) => {
    const next = new Set(loadedFullFormIdsRef.current);
    for (const id of ids) {
      next.add(id);
    }
    loadedFullFormIdsRef.current = next;
    setLoadedFormIds(new Set(next));
  }, []);

  const resetLoadedFormIds = useCallback(() => {
    loadedFullFormIdsRef.current = new Set();
    setLoadedFormIds(new Set());
  }, []);

  useEffect(() => {
    if (!previewMode || !initialListData) return;
    const formIds = initialListData.forms.map((form) => form.id);
    if (formIds.length === 0) return;
    markFormsLoaded(formIds);
    queueMicrotask(() => setSelectedApplyFormHydrated(true));
  }, [previewMode, initialListData, markFormsLoaded]);

  const selectedForm =
    selection?.kind === "apply"
      ? (forms.find((f) => f.id === selection.id) ?? null)
      : null;
  const selectedChecklist =
    selection?.kind === "checklist"
      ? (checklists.find((c) => c.id === selection.id) ?? null)
      : null;
  const applyForms = useMemo(
    () => forms.filter((form) => isApplyFormVersion(form) && form.status !== "archived"),
    [forms],
  );
  const programsWithApplyForm = useMemo(
    () =>
      new Set(
        applyForms
          .map((form) => form.program_id)
          .filter((programId): programId is string => Boolean(programId)),
      ),
    [applyForms],
  );
  const availableProgramsForApply = useMemo(
    () => listProgramsWithoutApplyForm(programs, forms),
    [programs, forms],
  );
  const canCreateApplyForm =
    programs.length > 0 && availableProgramsForApply.length > 0;
  const activeChecklists = useMemo(
    () => checklists.filter((checklist) => checklist.status !== "archived"),
    [checklists],
  );
  const programsWithEnrollmentChecklist = useMemo(
    () =>
      new Set(
        activeChecklists
          .map((checklist) => checklist.programId)
          .filter((programId): programId is string => Boolean(programId)),
      ),
    [activeChecklists],
  );
  const availableProgramsForChecklist = useMemo(
    () => listProgramsWithoutEnrollmentChecklist(programs, checklists),
    [programs, checklists],
  );
  const canCreateChecklist =
    programs.length > 0 && availableProgramsForChecklist.length > 0;
  const programNameById = useMemo(
    () => new Map(programs.map((program) => [program.id, program.name])),
    [programs],
  );
  const enrollmentChecklistByProgramId = useMemo(
    () =>
      new Map(
        activeChecklists
          .filter((checklist) => checklist.programId)
          .map((checklist) => [checklist.programId as string, checklist]),
      ),
    [activeChecklists],
  );
  const selectedProgramEnrollmentChecklist =
    editable?.programId && enrollmentChecklistByProgramId.has(editable.programId)
      ? enrollmentChecklistByProgramId.get(editable.programId) ?? null
      : null;
  const isApplyFormSelected = selectedForm
    ? isApplyFormVersion(selectedForm)
    : false;
  const isArchived = selectedForm?.status === "archived";
  const isDraft = selectedForm?.status === "draft";
  const isPublished = selectedForm?.status === "published";
  const readOnly = isArchived;
  const publishedPublicUrl =
    isPublished && selectedForm
      ? isApplyFormSelected
        ? canonicalApplyFormPublicPath(slug)
        : selectedForm.public_slug
          ? publicApplicationFormPath(slug, selectedForm.public_slug)
          : null
      : null;
  const checklistIsArchived = selectedChecklist?.status === "archived";
  const checklistIsDraft = selectedChecklist?.status === "draft";
  const checklistIsPublished = selectedChecklist?.status === "published";
  const checklistReadOnly = checklistIsArchived;

  const checklistPreviewItems = useMemo(() => {
    if (!checklistEditable) return [];
    return buildChecklistPreviewItems(
      checklistEditable.items,
      checklistPreviewInitialItemId,
    );
  }, [checklistEditable, checklistPreviewInitialItemId]);

  const openChecklistPreview = useCallback((initialItemId?: string) => {
    setChecklistPreviewInitialItemId(initialItemId);
    setChecklistPreviewOpen(true);
  }, []);

  const isApplyDirty = useMemo(() => {
    if (!editable || !applySavedSnapshot) return false;
    return serializeEditableFormState(editable) !== applySavedSnapshot;
  }, [editable, applySavedSnapshot]);

  const isChecklistDirty = useMemo(() => {
    if (!checklistEditable || !checklistSavedSnapshot) return false;
    return (
      serializeChecklistEditableState(checklistEditable) !== checklistSavedSnapshot
    );
  }, [checklistEditable, checklistSavedSnapshot]);

  const applyReadiness = useMemo(
    () =>
      editable
        ? applyFormReadiness(editable, {
            isApplyForm: isApplyFormSelected,
            stripePaymentsReady,
          })
        : null,
    [editable, isApplyFormSelected, stripePaymentsReady],
  );
  const applyStageStatuses = useMemo(
    () => stageStatuses(applyReadiness?.items ?? []),
    [applyReadiness],
  );
  const applyStage = stageOfFocus(focus);
  const applyEditorOpen = !showOverview && selection?.kind === "apply";

  // Questions remembers the last step the admin had open.
  useEffect(() => {
    if (focus.kind === "step" || focus.kind === "field") {
      lastStepIdRef.current = focus.stepId;
    }
  }, [focus]);

  // `?stage=` keeps the stage across reloads. replaceState: no server
  // re-render, no history entry. Re-runs when the editor URL (?apply=) lands.
  useEffect(() => {
    if (previewMode) return;
    writeBuilderStageParam(applyEditorOpen ? applyStage : null);
  }, [applyEditorOpen, applyStage, applyIdParam, previewMode]);
  const applyIssueStepIds = useMemo(
    () =>
      new Set(
        (applyReadiness?.items ?? [])
          .filter((item) => item.status === "todo" && item.stepId)
          .map((item) => item.stepId as string),
      ),
    [applyReadiness],
  );
  const checklistReadinessState = useMemo(
    () =>
      checklistEditable
        ? checklistReadiness(checklistEditable, { stripePaymentsReady })
        : null,
    [checklistEditable, stripePaymentsReady],
  );

  const isDirty =
    selection?.kind === "apply"
      ? isApplyDirty
      : selection?.kind === "checklist"
        ? isChecklistDirty
        : false;

  const guardEnabled =
    (selection?.kind === "apply" && editable !== null) ||
    (selection?.kind === "checklist" && checklistEditable !== null);

  const { dialogOpen: leaveDialogOpen, requestAction, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard({ isDirty, enabled: guardEnabled });

  useEffect(() => {
    isApplyDirtyRef.current = isApplyDirty;
  }, [isApplyDirty]);

  useEffect(() => {
    isChecklistDirtyRef.current = isChecklistDirty;
  }, [isChecklistDirty]);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [formRows, checklistRows, programRows, paymentsReady, observationOpenings] =
        await Promise.all([
          listApplicationFormSummaries(supabase, organizationId),
          listEnrollmentChecklistTemplates(supabase, organizationId),
          listProgramsDetailed(supabase, organizationId),
          orgPaymentsReadyForFees(supabase, organizationId),
          loadUpcomingObservationOpenings(supabase, organizationId),
        ]);
      resetLoadedFormIds();
      setForms(formRows);
      setChecklists(checklistRows);
      setPrograms(programRows.map(toEnrollmentFlowProgramSummary));
      setUpcomingObservationOpenings(observationOpenings);
      setStripePaymentsReady(paymentsReady);
      setSelection((prev) =>
        resolveFlowSelection(
          formRows,
          checklistRows,
          flowParam,
          applyIdParam,
          checklistIdParam,
          prev,
        ),
      );
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.load",
        error: "",
      }, err);
      setError(formatActionError(err, "Failed to load forms."));
    } finally {
      setLoading(false);
    }
  }, [
    applyIdParam,
    checklistIdParam,
    flowParam,
    organizationId,
    resetLoadedFormIds,
    supabase,
  ]);

  const syncEditorUrl = useCallback(
    (nextSelection: FlowListSelection) => {
      if (!nextSelection) {
        router.replace(pathname);
        return;
      }
      const query = flowSelectionToSearchParams(nextSelection);
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [pathname, router],
  );

  const enterEditor = useCallback(
    (
      nextSelection: FlowListSelection,
      options?: { focus?: BuilderFocus },
    ) => {
      if (!nextSelection) return;
      setSelection(nextSelection);
      setShowOverview(false);
      syncEditorUrl(nextSelection);
      // Switching forms resets focus (selectedApplyFormId effect) and the first
      // sync picks the opening stage; re-opening the same form keeps its stage.
      if (options?.focus) setFocus(options.focus);
    },
    [syncEditorUrl],
  );

  const refreshObservationOpenings = useCallback(async () => {
    if (previewMode) return;
    // Shadow days may have been opened in the After submit stage; keep the
    // overview's "No open days" warning honest. Advisory, so failures are silent.
    const next = await loadUpcomingObservationOpenings(supabase, organizationId);
    if (next !== null) setUpcomingObservationOpenings(next);
  }, [organizationId, previewMode, supabase]);

  const handleGoToOverview = () => {
    requestAction(() => {
      setShowOverview(true);
      router.replace(pathname);
      void refreshObservationOpenings();
    });
  };

  // Retry calls the latest handler without the callback referencing itself.
  const handleTogglePinRef = useRef<(programId: string, pinned: boolean) => Promise<void>>(
    async () => {},
  );
  const handleTogglePin = useCallback(
    async (programId: string, pinned: boolean) => {
      if (previewMode) return;
      const program = programs.find((row) => row.id === programId);
      if (!program) return;
      const previousPinnedAt = program.pinned_at;
      const errorId = `flows-pin-error-${programId}`;
      // Optimistic: move the card now, roll back if the save fails.
      setPrograms((prev) =>
        prev.map((row) =>
          row.id === programId
            ? { ...row, pinned_at: pinned ? new Date().toISOString() : null }
            : row,
        ),
      );
      try {
        const saved = await setProgramPinned(supabase, programId, organizationId, pinned);
        setPrograms((prev) =>
          prev.map((row) => (row.id === programId ? { ...row, pinned_at: saved.pinned_at ?? null } : row)),
        );
        adminToast.dismiss(errorId);
        adminToast.success(pinned ? `${program.name} pinned` : `${program.name} unpinned`, {
          id: `flows-pin-${programId}`,
          description: pinned
            ? "Pinned programs show first on Enrollment flows for every admin."
            : "It's back in alphabetical order.",
        });
      } catch (err) {
        setPrograms((prev) =>
          prev.map((row) =>
            row.id === programId ? { ...row, pinned_at: previousPinnedAt } : row,
          ),
        );
        void reportPortalOperationalError("school_admin", {
          organizationId,
          operation: "programs.pin",
          error: "",
        }, err);
        adminToast.error(pinned ? "Couldn't pin the program" : "Couldn't unpin the program", {
          id: errorId,
          description: `${formatActionError(err, "Something went wrong.")} The order didn't change.`,
          action: {
            label: "Retry",
            onClick: () => void handleTogglePinRef.current(programId, pinned),
          },
        });
      }
    },
    [organizationId, previewMode, programs, supabase],
  );
  useEffect(() => {
    handleTogglePinRef.current = handleTogglePin;
  }, [handleTogglePin]);

  const ensureFormsLoaded = useCallback(
    async (formIds: string[]) => {
      if (previewMode) return;
      const pending = formIds.filter((id) => !loadedFullFormIdsRef.current.has(id));
      if (pending.length === 0) return;

      try {
        const results = await Promise.all(
          pending.map((id) => getApplicationForm(supabase, id)),
        );
        const loaded = results.filter(
          (form): form is ApplicationFormVersion => form !== null,
        );
        if (loaded.length === 0) return;

        markFormsLoaded(loaded.map((form) => form.id));
        setForms((prev) => {
          const byId = new Map(loaded.map((form) => [form.id, form]));
          return prev.map((row) => byId.get(row.id) ?? row);
        });
      } catch (err) {
        void reportPortalOperationalError("school_admin", {
          organizationId,
          operation: "forms.load_detail",
          error: "",
        }, err);
      }
    },
    [markFormsLoaded, organizationId, previewMode, supabase],
  );

  useEffect(() => {
    if (hasInitialList || listDeferred) return;
    queueMicrotask(() => {
      void loadForms();
    });
  }, [hasInitialList, listDeferred, loadForms]);

  const selectedApplyFormId =
    selection?.kind === "apply" ? selection.id : null;

  useEffect(() => {
    queueMicrotask(() => {
      setFocus(DEFAULT_BUILDER_FOCUS);
      setSetupHighlight(null);
      setApplySavedSnapshot(null);
    });
  }, [selectedApplyFormId]);

  useEffect(() => {
    if (!selectedApplyFormId) {
      queueMicrotask(() => setSelectedApplyFormHydrated(false));
      return;
    }
    const formId = selectedApplyFormId;
    if (previewMode) {
      markFormsLoaded([formId]);
      queueMicrotask(() => setSelectedApplyFormHydrated(true));
      return;
    }
    if (loadedFullFormIdsRef.current.has(formId)) {
      queueMicrotask(() => setSelectedApplyFormHydrated(true));
      return;
    }

    let cancelled = false;
    queueMicrotask(() => setSelectedApplyFormHydrated(false));

    async function loadFullForm() {
      try {
        const full = await getApplicationForm(supabase, formId);
        if (cancelled || !full) return;
        markFormsLoaded([full.id]);
        setForms((prev) => prev.map((row) => (row.id === full.id ? full : row)));
        if (!cancelled) {
          setSelectedApplyFormHydrated(true);
        }
      } catch (err) {
        void reportPortalOperationalError("school_admin", {
          organizationId,
          operation: "forms.load_detail",
          error: "",
        }, err);
        // syncEditable will surface edit errors if the full form cannot load.
      }
    }

    void loadFullForm();

    return () => {
      cancelled = true;
    };
  }, [markFormsLoaded, previewMode, selectedApplyFormId, supabase]);

  const selectedChecklistId =
    selection?.kind === "checklist" ? selection.id : null;

  useEffect(() => {
    queueMicrotask(() => setChecklistSavedSnapshot(null));
  }, [selectedChecklistId]);

  useEffect(() => {
    if (!selectedChecklist) {
      queueMicrotask(() => setChecklistEditable(null));
      return;
    }

    const checklist = selectedChecklist;
    let cancelled = false;

    async function syncChecklistEditable() {
      try {
        const previewItems = previewMode
          ? previewChecklistItemsByTemplateId?.[checklist.id]
          : undefined;
        const items = previewItems
          ? previewItems
          : (await getEnrollmentChecklistWithItems(supabase, checklist.id))?.items ?? [];

        if (previewMode && previewItems === undefined) {
          return;
        }
        if (cancelled) return;

        if (!isChecklistDirtyRef.current) {
          const nextChecklist: ChecklistEditableState = {
            name: checklist.name,
            programId: checklist.programId,
            items: cloneChecklistItems(items),
          };
          setChecklistEditable(nextChecklist);
          setChecklistSavedSnapshot(serializeChecklistEditableState(nextChecklist));
        }
      } catch (err) {
        void reportPortalOperationalError("school_admin", {
          organizationId,
          operation: "checklist.load",
          error: "",
        }, err);
        if (!cancelled) {
          setError(formatActionError(err, "Failed to load enrollment checklist."));
        }
      }
    }

    void syncChecklistEditable();

    return () => {
      cancelled = true;
    };
  }, [
    previewChecklistItemsByTemplateId,
    previewMode,
    selectedChecklist,
    supabase,
  ]);

  useEffect(() => {
    if (!selectedForm) {
      queueMicrotask(() => setEditable(null));
      return;
    }

    const form = selectedForm;
    const isApply = isApplyFormVersion(form);
    if (
      isApply &&
      (!selectedApplyFormHydrated || isApplicationFormSummaryStub(form))
    ) {
      return;
    }

    let cancelled = false;

    // Never persist from here: this tab's copy may be stale, and a write would
    // overwrite saves made elsewhere. Saves re-run ensureApplySystemSchema.
    queueMicrotask(() => {
      if (cancelled) return;
      let next = toEditableState(form);

      if (isApply) {
        const ensured = ensureApplySystemSchema(next.schema);
        if (applySystemSchemaChanged(next.schema, ensured)) {
          next = { ...next, schema: ensured };
        }
      }

      if (!isApplyDirtyRef.current) {
        setEditable(next);
        setApplySavedSnapshot(serializeEditableFormState(next));
      }

      // First time this form opens: land on the stage that matters most.
      if (stageInitFormIdRef.current !== form.id) {
        stageInitFormIdRef.current = form.id;
        let stage: BuilderStage | null = null;
        if (!initialStageParamUsedRef.current) {
          initialStageParamUsedRef.current = true;
          stage = initialStageParam;
        }
        stage ??= initialBuilderStage ?? null;
        if (!stage) {
          stage =
            form.status === "published"
              ? "questions"
              : firstStageNeedingWork(
                  // The fee check only ever warns, so Stripe status can't change the stage.
                  applyFormReadiness(next, { isApplyForm: isApply, stripePaymentsReady: true }).items,
                );
        }
        lastStepIdRef.current = null;
        setFocus(focusForStage(stage, next.schema.sections));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    selectedForm?.id,
    selectedForm?.updated_at,
    selectedForm?.status,
    selectedApplyFormHydrated,
    initialStageParam,
    initialBuilderStage,
  ]);

  const focusSlugSetup = (errorMessage: string) => {
    setFocus({ kind: "setup" });
    setSetupHighlight("publicSlug");
    setError(errorMessage);
  };

  const isSlugRelatedError = (message: string) =>
    /slug/i.test(message);

  const handleEditableChange = (patch: Partial<EditableFormState>) => {
    if (isApplyFormSelected && "publicSlug" in patch) {
      return;
    }
    if ("publicSlug" in patch) {
      setSetupHighlight(null);
      setError(null);
    }
    setEditable((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const buildSaveInput = () => {
    if (!editable) return null;
    return {
      title: editable.title,
      intro: editable.intro.trim() || null,
      program_id: editable.programId,
      public_slug: editable.publicSlug.trim()
        ? normalizePublicSlug(editable.publicSlug)
        : null,
      schema: editable.schema,
      fee_config: editable.feeConfig,
      post_submit_config: editable.postSubmitConfig,
      notification_config: normalizeApplicationFormNotificationConfig(
        editable.notificationConfig,
      ),
    };
  };

  const validateSlugForSave = async (): Promise<boolean> => {
    if (!selectedForm || !editable) return false;

    const slugValue = editable.publicSlug.trim()
      ? editable.publicSlug
      : isPublished
        ? selectedForm.public_slug
        : null;

    if (isPublished && !slugValue) {
      focusSlugSetup("A public URL slug is required for published forms.");
      return false;
    }

    const slugError = slugValue ? validatePublicSlug(slugValue) : null;
    if (slugError) {
      focusSlugSetup(slugError);
      return false;
    }

    if (slugValue) {
      const normalized = normalizePublicSlug(slugValue);
      const available = await isPublicSlugAvailable(
        supabase,
        organizationId,
        normalized,
        selectedForm.id,
      );
      if (!available) {
        focusSlugSetup(`The slug "${normalized}" is already used by another form.`);
        return false;
      }
    }

    return true;
  };

  const performCreateApply = async (programId: string) => {
    setCreating(true);
    setError(null);
    try {
      const programName = programs.find((program) => program.id === programId)?.name;
      const created = await createApplyForm(supabase, organizationId, {
        programId,
        programName,
      });
      markFormsLoaded([created.id]);
      setForms((prev) => [created, ...prev]);
      enterEditor({ kind: "apply", id: created.id });
      setSelectedApplyFormHydrated(true);
      setFocus(DEFAULT_BUILDER_FOCUS);
      setCreateApplyDialogOpen(false);
      adminToast.dismiss("flows-create-apply-form-error");
      adminToast.success("Application form created", {
        id: "flows-create-apply-form",
        description: "Add your questions, then publish when it's ready for families.",
      });
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.create_apply",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to create apply form.");
      setError(message);
      adminToast.error("Couldn't create the apply form", {
        id: "flows-create-apply-form-error",
        description: `${message} Nothing was created.`,
      });
    } finally {
      setCreating(false);
    }
  };

  const handleCreateApply = () => {
    if (!canCreateApplyForm) return;
    requestAction(() => {
      setCreateApplyDialogOpen(true);
    });
  };

  const handleConfirmCreateApply = (programId: string) => {
    requestAction(() => {
      void performCreateApply(programId);
    });
  };

  const performCreateChecklist = async (programId: string) => {
    setCreating(true);
    setError(null);
    try {
      const programName = programs.find((program) => program.id === programId)?.name;
      const created = await createEnrollmentChecklistTemplate(supabase, organizationId, {
        programId,
        programName,
      });
      setChecklists((prev) => [created, ...prev]);
      enterEditor({ kind: "checklist", id: created.id });
      setCreateChecklistDialogOpen(false);
      adminToast.dismiss("flows-create-enrollment-checklist-error");
      adminToast.success("Enrollment checklist created", {
        id: "flows-create-enrollment-checklist",
        description: "Add the items families complete after acceptance, then publish.",
      });
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "checklist.create",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to create enrollment checklist.");
      setError(message);
      adminToast.error("Couldn't create the checklist", {
        id: "flows-create-enrollment-checklist-error",
        description: `${message} Nothing was created.`,
      });
    } finally {
      setCreating(false);
    }
  };

  const handleCreateChecklist = () => {
    if (!canCreateChecklist) return;
    requestAction(() => {
      setCreateChecklistDialogOpen(true);
    });
  };

  const handleConfirmCreateChecklist = (programId: string) => {
    requestAction(() => {
      void performCreateChecklist(programId);
    });
  };

  const performDuplicateForm = async (formId: string) => {
    setCreating(true);
    setError(null);
    try {
      const copy = await duplicateForm(supabase, formId);
      markFormsLoaded([copy.id]);
      setForms((prev) => [copy, ...prev]);
      enterEditor({ kind: "apply", id: copy.id });
      setSelectedApplyFormHydrated(true);
      setFocus(DEFAULT_BUILDER_FOCUS);
      adminToast.dismiss("flows-duplicate-form-error");
      adminToast.success("Form duplicated", {
        id: "flows-duplicate-form",
        description: "You're now editing the copy. It stays a draft until you publish it.",
      });
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.duplicate",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to duplicate form.");
      setError(message);
      adminToast.error("Couldn't duplicate the form", {
        id: "flows-duplicate-form-error",
        description: `${message} The original form is unchanged.`,
      });
    } finally {
      setCreating(false);
    }
  };

  const performDuplicate = async () => {
    if (!selectedForm) return;
    await performDuplicateForm(selectedForm.id);
  };

  const handleDuplicate = () => {
    requestAction(() => {
      void performDuplicate();
    });
  };

  const handleDuplicateFormFromOverview = (formId: string) => {
    requestAction(() => {
      void performDuplicateForm(formId);
    });
  };

  const handleSelect = (nextSelection: FlowListSelection) => {
    requestAction(() => {
      enterEditor(nextSelection);
    });
  };

  const handleCreateApplyForProgram = (programId: string) => {
    if (programsWithApplyForm.has(programId)) {
      const form = applyForms.find((row) => row.program_id === programId);
      if (form) {
        handleSelect({ kind: "apply", id: form.id });
      }
      return;
    }
    if (!canCreateApplyForm) return;
    requestAction(() => {
      void performCreateApply(programId);
    });
  };

  const handleCreateChecklistForProgram = (programId: string) => {
    if (programsWithEnrollmentChecklist.has(programId)) {
      const checklist = activeChecklists.find((row) => row.programId === programId);
      if (checklist) {
        handleSelect({ kind: "checklist", id: checklist.id });
      }
      return;
    }
    if (!canCreateChecklist) return;
    requestAction(() => {
      void performCreateChecklist(programId);
    });
  };

  const handleOpenPostSubmit = (applyFormId: string) => {
    requestAction(() => {
      enterEditor({ kind: "apply", id: applyFormId }, { focus: { kind: "postSubmit" } });
    });
  };

  const handleSave = async () => {
    if (!selectedForm || !editable || readOnly) return;

    const validationErrors = [
      ...validateApplicationFormSchema(editable.schema),
      ...(isApplyFormSelected ? validateApplySystemSchema(editable.schema) : []),
    ];
    if (validationErrors.length > 0) {
      setError(validationErrors[0]);
      return;
    }

    const slugOk = await validateSlugForSave();
    if (!slugOk) return;

    const notificationError = validateApplicationFormNotificationConfig(
      normalizeApplicationFormNotificationConfig(editable.notificationConfig),
    );
    if (notificationError) {
      setError(notificationError);
      return;
    }

    const saveInput = buildSaveInput();
    if (!saveInput) return;

    setSaving(true);
    setError(null);
    try {
      const previousSlug = selectedForm.public_slug;
      const updated = await updateApplicationForm(
        supabase,
        selectedForm.id,
        saveInput,
        { expectedUpdatedAt: selectedForm.updated_at },
      );
      if (updated.status === "published") {
        await revalidatePublishedFormCache(updated, previousSlug);
      }
      setForms((prev) =>
        prev.map((f) => (f.id === updated.id ? updated : f)),
      );
      const nextEditable = toEditableState(updated);
      setEditable(nextEditable);
      setApplySavedSnapshot(serializeEditableFormState(nextEditable));
      adminToast.dismiss("flows-save-form-error");
      setLastSaved({ id: selectedForm.id, at: nowMs() });
      adminToast.success(isPublished ? "Form saved" : "Draft saved", {
        id: "flows-save-form",
        description: isPublished
          ? "Families see the update the next time they open the form."
          : "Publish when it's ready for families.",
      });
    } catch (err) {
      if (err instanceof ApplicationFormConflictError) {
        setError(err.message);
        adminToast.error("Couldn't save the form", {
        id: "flows-save-form-error",
        description: `${err.message} Your edits are still here.`,
      });
        return;
      }
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.save",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to save form.");
      if (isSlugRelatedError(message)) {
        focusSlugSetup(message);
      } else {
        setError(message);
      }
      adminToast.error("Couldn't save the form", {
        id: "flows-save-form-error",
        description: `${message} Your edits are still here.`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedForm || !isDraft) return;

    const validationErrors = [
      ...validateApplicationFormSchema(editable?.schema ?? selectedForm.schema),
      ...(isApplyFormSelected
        ? validateApplySystemSchema(editable?.schema ?? selectedForm.schema)
        : []),
    ];
    if (validationErrors.length > 0) {
      setError(validationErrors[0]);
      return;
    }

    const slugError = validatePublicSlug(editable?.publicSlug ?? selectedForm.public_slug);
    if (slugError) {
      focusSlugSetup(slugError);
      return;
    }

    const normalized = normalizePublicSlug(
      editable?.publicSlug ?? selectedForm.public_slug ?? "",
    );
    const available = await isPublicSlugAvailable(
      supabase,
      organizationId,
      normalized,
      selectedForm.id,
    );
    if (!available) {
      focusSlugSetup(`The slug "${normalized}" is already used by another form.`);
      return;
    }

    const notificationError = validateApplicationFormNotificationConfig(
      normalizeApplicationFormNotificationConfig(
        editable?.notificationConfig ?? selectedForm.notification_config,
      ),
    );
    if (notificationError) {
      setError(notificationError);
      return;
    }

    setPublishing(true);
    setSetupHighlight(null);
    setError(null);
    try {
      const saveInput = buildSaveInput();
      if (saveInput) {
        const saved = await updateApplicationForm(
          supabase,
          selectedForm.id,
          saveInput,
          { expectedUpdatedAt: selectedForm.updated_at },
        );
        setForms((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
      }
      const previousSlug = selectedForm.public_slug;
      const published = await publishForm(supabase, selectedForm.id);
      await revalidatePublishedFormCache(published, previousSlug);
      const nextEditable = toEditableState(published);
      setEditable(nextEditable);
      setApplySavedSnapshot(serializeEditableFormState(nextEditable));
      await loadForms();
      enterEditor({ kind: "apply", id: published.id });
      setSetupHighlight(null);
      adminToast.dismiss("flows-publish-form-error");
      setLastSaved({ id: published.id, at: nowMs() });
      adminToast.success("Form published", {
        id: "flows-publish-form",
        description: "Families can apply now. Use Share to copy your apply link.",
      });
    } catch (err) {
      if (err instanceof ApplicationFormConflictError) {
        setError(err.message);
        adminToast.error("Couldn't publish the form", {
        id: "flows-publish-form-error",
        description: `${err.message} It's still a draft. Your edits are still here.`,
      });
        return;
      }
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.publish",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to publish form.");
      if (isSlugRelatedError(message)) {
        focusSlugSetup(message);
      } else {
        setError(message);
      }
      adminToast.error("Couldn't publish the form", {
        id: "flows-publish-form-error",
        description: `${message} It's still a draft. Your edits are still here.`,
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!selectedForm || !isPublished) return;

    setUnpublishing(true);
    setError(null);
    try {
      const previousSlug = selectedForm.public_slug;
      const unpublished = await unpublishForm(supabase, selectedForm.id);
      await revalidatePublishedFormCache(unpublished, previousSlug);
      setForms((prev) =>
        prev.map((f) => (f.id === unpublished.id ? unpublished : f)),
      );
      setUnpublishOpen(false);
      adminToast.dismiss("flows-unpublish-form-error");
      adminToast.success("Form unpublished", {
        id: "flows-unpublish-form",
        description: "Families can no longer start this form. Your edits are kept.",
      });
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.unpublish",
        error: "",
      }, err);
      const message = formatActionError(err, "Failed to unpublish form.");
      setError(message);
      adminToast.error("Couldn't unpublish the form", {
        id: "flows-unpublish-form-error",
        description: `${message} It's still live for families.`,
      });
    } finally {
      setUnpublishing(false);
    }
  };

  const handleChecklistEditableChange = (patch: Partial<ChecklistEditableState>) => {
    setChecklistEditable((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleChecklistItemsChange = (items: EnrollmentChecklistItem[]) => {
    setChecklistEditable((prev) => (prev ? { ...prev, items } : prev));
  };

  const persistChecklistSave = async (options?: {
    requireResign?: boolean;
    documentChanges?: EnrollmentDocumentChange[];
    message?: string;
  }) => {
    if (!selectedChecklist || !checklistEditable || checklistReadOnly) return;

    const itemsToSave = ensureUniqueChecklistItemKeys(checklistEditable.items);
    if (hasDuplicateChecklistItemKeys(checklistEditable.items)) {
      setChecklistEditable((prev) =>
        prev ? { ...prev, items: itemsToSave } : prev,
      );
    }

    setSaving(true);
    setError(null);
    try {
      const updatedTemplate = await updateEnrollmentChecklistTemplate(
        supabase,
        selectedChecklist.id,
        {
          name: checklistEditable.name,
          program_id: checklistEditable.programId,
        },
        { logActivity: true },
      );
      const savedItems = await saveEnrollmentChecklistItems(
        supabase,
        selectedChecklist.id,
        itemsToSave,
      );

      if (options?.requireResign && options.documentChanges?.length) {
        await requestEnrollmentAgreementResignForChanges(
          selectedChecklist.id,
          options.documentChanges,
          options.message,
        );
      }

      setChecklists((prev) =>
        prev.map((checklist) =>
          checklist.id === updatedTemplate.id ? updatedTemplate : checklist,
        ),
      );
      const nextChecklist: ChecklistEditableState = {
        name: updatedTemplate.name,
        programId: updatedTemplate.programId,
        items: savedItems,
      };
      setChecklistEditable(nextChecklist);
      setChecklistSavedSnapshot(serializeChecklistEditableState(nextChecklist));
      adminToast.dismiss("flows-save-checklist-error");
      setLastSaved({ id: selectedChecklist.id, at: nowMs() });
      adminToast.success(
        options?.requireResign
          ? "Checklist saved and families notified to re-sign"
          : checklistIsPublished
            ? "Checklist saved"
            : "Checklist draft saved",
        {
          id: "flows-save-checklist",
          description: checklistIsPublished
            ? "Families in enrollment see the update."
            : "Publish when it's ready for families.",
        },
      );
    } catch (err) {
      const message = formatSupabaseError(err, "Failed to save checklist.");
      setError(message);
      adminToast.error("Couldn't save the checklist", {
        id: "flows-save-checklist-error",
        description: `${message} Your edits are still here.`,
      });
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "checklist.save",
        error: "",
        entityType: "enrollment_checklist_template",
        entityId: selectedChecklist.id,
      }, err);
    } finally {
      setSaving(false);
    }
  };

  const handleChecklistSave = async () => {
    if (!selectedChecklist || !checklistEditable || checklistReadOnly) return;

    const savedState = parseChecklistSavedSnapshot(checklistSavedSnapshot);
    const documentChanges = savedState
      ? summarizeEnrollmentDocumentChanges(
          savedState.items,
          checklistEditable.items,
        )
      : [];

    if (documentChanges.length > 0) {
      setPendingDocumentChanges(documentChanges);
      setPendingChecklistAction("save");
      setChecklistResignDialogOpen(true);
      return;
    }

    await persistChecklistSave();
  };

  const handleChecklistResignDialogConfirm = async (input: {
    requireResign: boolean;
    message?: string;
  }) => {
    const action = pendingChecklistAction;
    const documentChanges = pendingDocumentChanges;
    setChecklistResignDialogOpen(false);
    setPendingChecklistAction(null);
    setPendingDocumentChanges([]);

    if (!action) return;

    if (action === "save") {
      await persistChecklistSave({
        requireResign: input.requireResign,
        documentChanges,
        message: input.message,
      });
      return;
    }

    await persistChecklistPublish({
      requireResign: input.requireResign,
      documentChanges,
      message: input.message,
    });
  };

  const persistChecklistPublish = async (options?: {
    requireResign?: boolean;
    documentChanges?: EnrollmentDocumentChange[];
    message?: string;
  }) => {
    if (!selectedChecklist || !checklistEditable || !checklistIsDraft) return;

    const validationErrors = validateEnrollmentChecklistItems(checklistEditable.items, {
      paymentsReady: stripePaymentsReady,
    });
    if (validationErrors.length > 0) {
      setError(validationErrors[0]);
      return;
    }

    if (!checklistEditable.programId) {
      setError(
        "Link this checklist to a program before publishing. Families cannot enroll until a program is selected.",
      );
      return;
    }

    setPublishing(true);
    setError(null);
    try {
      await updateEnrollmentChecklistTemplate(supabase, selectedChecklist.id, {
        name: checklistEditable.name,
        program_id: checklistEditable.programId,
      });
      await saveEnrollmentChecklistItems(
        supabase,
        selectedChecklist.id,
        checklistEditable.items,
      );

      if (options?.requireResign && options.documentChanges?.length) {
        await requestEnrollmentAgreementResignForChanges(
          selectedChecklist.id,
          options.documentChanges,
          options.message,
        );
      }

      const published = await publishEnrollmentChecklistTemplate(
        supabase,
        selectedChecklist.id,
      );
      const loaded = await getEnrollmentChecklistWithItems(supabase, published.id);
      setChecklists((prev) =>
        prev.map((checklist) =>
          checklist.id === published.id ? published : checklist,
        ),
      );
      if (loaded) {
        const nextChecklist: ChecklistEditableState = {
          name: published.name,
          programId: published.programId,
          items: loaded.items,
        };
        setChecklistEditable(nextChecklist);
        setChecklistSavedSnapshot(serializeChecklistEditableState(nextChecklist));
      }
      await loadForms();
      enterEditor({ kind: "checklist", id: published.id });
      adminToast.dismiss("flows-publish-checklist-error");
      setLastSaved({ id: published.id, at: nowMs() });
      adminToast.success(
        options?.requireResign
          ? "Checklist published and families notified to re-sign"
          : "Checklist published",
        {
          id: "flows-publish-checklist",
          description: "Accepted families get this checklist when you start their enrollment.",
        },
      );
    } catch (err) {
      const message = formatSupabaseError(err, "Failed to publish checklist.");
      setError(message);
      adminToast.error("Couldn't publish the checklist", {
        id: "flows-publish-checklist-error",
        description: `${message} It's still a draft. Your edits are still here.`,
      });
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "checklist.publish",
        error: "",
        entityType: "enrollment_checklist_template",
        entityId: selectedChecklist.id,
      }, err);
    } finally {
      setPublishing(false);
    }
  };

  const handleChecklistPublish = async () => {
    if (!selectedChecklist || !checklistEditable || !checklistIsDraft) return;

    const savedState = parseChecklistSavedSnapshot(checklistSavedSnapshot);
    const documentChanges = savedState
      ? summarizeEnrollmentDocumentChanges(
          savedState.items,
          checklistEditable.items,
        )
      : [];

    if (documentChanges.length > 0) {
      setPendingDocumentChanges(documentChanges);
      setPendingChecklistAction("publish");
      setChecklistResignDialogOpen(true);
      return;
    }

    await persistChecklistPublish();
  };

  const handleChecklistUnpublish = async () => {
    if (!selectedChecklist || !checklistIsPublished) return;

    setUnpublishing(true);
    setError(null);
    try {
      const unpublished = await unpublishEnrollmentChecklistTemplate(
        supabase,
        selectedChecklist.id,
      );
      setChecklists((prev) =>
        prev.map((checklist) =>
          checklist.id === unpublished.id ? unpublished : checklist,
        ),
      );
      setChecklistUnpublishOpen(false);
      adminToast.dismiss("flows-unpublish-checklist-error");
      adminToast.success("Checklist unpublished", {
        id: "flows-unpublish-checklist",
        description: "New enrollments won't use it. Your edits are kept.",
      });
    } catch (err) {
      const message = formatSupabaseError(err, "Failed to unpublish checklist.");
      setError(message);
      adminToast.error("Couldn't unpublish the checklist", {
        id: "flows-unpublish-checklist-error",
        description: `${message} It's still live for families.`,
      });
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "checklist.unpublish",
        error: "",
        entityType: "enrollment_checklist_template",
        entityId: selectedChecklist.id,
      }, err);
    } finally {
      setUnpublishing(false);
    }
  };

  const updateSchema = (
    updater: (schema: ApplicationFormSchema) => ApplicationFormSchema,
  ) => {
    setEditable((prev) => {
      if (!prev) return prev;
      const schema = updater(prev.schema);
      setFocus((current) => sanitizeFocus(current, schema));
      return { ...prev, schema };
    });
  };

  const handleCopyPublicLink = async () => {
    if (!publishedPublicUrl) return;
    const absoluteUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${publishedPublicUrl}`
        : publishedPublicUrl;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      adminToast.dismiss("flows-copy-link-error");
      adminToast.success("Link copied", {
        id: "flows-copy-link",
        description: absoluteUrl,
      });
    } catch (err) {
      void reportPortalOperationalError("school_admin", {
        organizationId,
        operation: "forms.copy_link",
        error: "",
      }, err);
      const message = "Could not copy link to clipboard.";
      setError(message);
      adminToast.error("Couldn't unpublish the checklist", {
        id: "flows-unpublish-checklist-error",
        description: `${message} It's still live for families.`,
      });
    }
  };

  const addStep = () => {
    const section = emptyApplicationSection(
      `Step ${(editable?.schema.sections.length ?? 0) + 1}`,
    );
    updateSchema((schema) => ({
      ...schema,
      sections: [...schema.sections, section],
    }));
    setFocus({ kind: "step", stepId: section.id });
  };

  const deleteStep = (stepId: string) => {
    if (isApplyFormSelected) {
      const step = editable?.schema.sections.find((section) => section.id === stepId);
      if (step && isSystemSection(step)) return;
    }
    updateSchema((schema) => ({
      ...schema,
      sections: schema.sections.filter((s) => s.id !== stepId),
    }));
    setFocus(DEFAULT_BUILDER_FOCUS);
  };

  const reuseStep = (targetStepId: string, sourceSection: ApplicationSection) => {
    const cloned = cloneApplicationSection(sourceSection);
    updateSchema((schema) => ({
      ...schema,
      sections: schema.sections.map((section) =>
        section.id === targetStepId ? { ...cloned, id: targetStepId } : section,
      ),
    }));
    setFocus({ kind: "step", stepId: targetStepId });
    adminToast.dismiss("flows-step-replaced-error");
    adminToast.success("Step replaced", {
      id: "flows-step-replaced",
      description: "Save to keep the change.",
    });
  };

  const sourceFormsForReuse = useMemo(
    () =>
      selectedForm
        ? forms.filter(
            (form) =>
              form.id !== selectedForm.id &&
              form.status !== "archived",
          )
        : [],
    [forms, selectedForm],
  );

  const hydrateSourceFormsForReuse = useCallback(() => {
    void ensureFormsLoaded(sourceFormsForReuse.map((form) => form.id));
  }, [ensureFormsLoaded, sourceFormsForReuse]);

  const reorderSteps = (sections: ApplicationFormSchema["sections"]) => {
    if (isApplyFormSelected) {
      const systemStep = sections.find(isSystemSection);
      const otherSteps = sections.filter((section) => !isSystemSection(section));
      updateSchema((schema) => ({
        ...schema,
        sections: systemStep ? [systemStep, ...otherSteps] : sections,
      }));
      return;
    }
    updateSchema((schema) => ({ ...schema, sections }));
  };

  if (loading) {
    return (
      <EnrollmentFlowsStoryShell branding={branding}>
        <GardenCanvasSkeleton label="Loading enrollment flows" />
      </EnrollmentFlowsStoryShell>
    );
  }

  const hasFlows = forms.length > 0 || checklists.length > 0;

  const createApplyDialog = (
    <CreateApplyFormProgramDialog
      C={C}
      theme={theme}
      open={createApplyDialogOpen}
      programs={programs}
      programsWithApplyForm={programsWithApplyForm}
      loading={creating}
      onClose={() => !creating && setCreateApplyDialogOpen(false)}
      onConfirm={handleConfirmCreateApply}
    />
  );

  const createChecklistDialog = (
    <CreateEnrollmentChecklistProgramDialog
      C={C}
      theme={theme}
      open={createChecklistDialogOpen}
      programs={programs}
      programsWithEnrollmentChecklist={programsWithEnrollmentChecklist}
      loading={creating}
      onClose={() => !creating && setCreateChecklistDialogOpen(false)}
      onConfirm={handleConfirmCreateChecklist}
    />
  );

  const handleSelectApplyReadinessItem = (item: ReadinessItem) => {
    if (item.target) setFocus(item.target);
  };

  const goToApplyStage = (stage: BuilderStage) => {
    if (!editable) return;
    setFocus(focusForStage(stage, editable.schema.sections, lastStepIdRef.current));
  };
  const applyStageIndex = stageIndex(applyStage);
  const applyPrevStage: BuilderStage | undefined = BUILDER_STAGE_IDS[applyStageIndex - 1];
  const applyNextStage: BuilderStage | undefined = BUILDER_STAGE_IDS[applyStageIndex + 1];
  const applyLinkPath = isApplyFormSelected
    ? canonicalApplyFormPublicPath(slug)
    : editable?.publicSlug.trim()
      ? publicApplicationFormPath(slug, editable.publicSlug.trim())
      : null;

  const handleSelectChecklistReadinessItem = (item: ReadinessItem) => {
    if (!item.checklistItemId) return;
    setChecklistFocusRequest((prev) => ({
      itemId: item.checklistItemId!,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  const allFlowsBackControl = (
    <AdminButton theme={theme} variant="soft" size="compact" onClick={handleGoToOverview}>
      <ArrowLeft className="h-3.5 w-3.5" />
      All flows
    </AdminButton>
  );

  if (!hasFlows) {
    return (
      <EnrollmentFlowsStoryShell branding={branding}>
        <EnrollmentFlowsEmptyState
          C={C}
          theme={theme}
          slug={slug}
          hasPrograms={programs.length > 0}
          creating={creating}
          canCreateApplyForm={canCreateApplyForm}
          canCreateChecklist={canCreateChecklist}
          onCreateApply={handleCreateApply}
          onCreateChecklist={handleCreateChecklist}
        />
        {createApplyDialog}
        {createChecklistDialog}
      </EnrollmentFlowsStoryShell>
    );
  }

  if (showOverview) {
    return (
      <EnrollmentFlowsStoryShell branding={branding}>
        <EnrollmentFlowsOverview
          C={C}
          theme={theme}
          slug={slug}
          forms={forms}
          checklists={checklists}
          programs={programs}
          creating={creating}
          canCreateApplyForm={canCreateApplyForm}
          canCreateChecklist={canCreateChecklist}
          onSelect={handleSelect}
          onCreateApply={handleCreateApply}
          onCreateChecklist={handleCreateChecklist}
          onCreateApplyForProgram={handleCreateApplyForProgram}
          onCreateChecklistForProgram={handleCreateChecklistForProgram}
          onDuplicateForm={handleDuplicateFormFromOverview}
          onOpenPostSubmit={handleOpenPostSubmit}
          upcomingObservationOpenings={upcomingObservationOpenings}
          onTogglePin={previewMode ? undefined : (id, pinned) => void handleTogglePin(id, pinned)}
        />
        {createApplyDialog}
        {createChecklistDialog}
      </EnrollmentFlowsStoryShell>
    );
  }

  return (
    <EnrollmentFlowsStoryShell branding={branding}>
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {selectedChecklist && checklistEditable ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <EnrollmentFlowsStoryHeader
            theme={theme}
            flowTitle={
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <input
                type="text"
                value={checklistEditable.name}
                onChange={(e) =>
                  handleChecklistEditableChange({ name: e.target.value })
                }
                disabled={checklistReadOnly}
                className="sf-display min-w-[12rem] flex-1 truncate rounded-[10px] border-0 bg-transparent px-1 text-[1.15rem] text-[var(--sf-ink)] outline-none hover:bg-[var(--sf-accent-wash)] focus:bg-white focus:ring-2 focus:ring-[var(--sf-clay)]/25"
                placeholder="Enrollment checklist"
                aria-label="Checklist name"
                data-garden-skip
              />
                <FlowStatusPill
                  isPublished={checklistIsPublished}
                  dirty={isChecklistDirty}
                  saving={saving || publishing}
                  savedAt={lastSaved?.id === selectedChecklist.id ? lastSaved.at : null}
                />
              </span>
            }
            flowSwitcher={allFlowsBackControl}
            actions={
              checklistReadinessState ? (
                <GardenFlowActions
                  readOnly={checklistReadOnly}
                  isPublished={checklistIsPublished}
                  dirty={isChecklistDirty}
                  saving={saving}
                  publishing={publishing}
                  readiness={checklistReadinessState}
                  kindLabel="checklist"
                  onSave={handleChecklistSave}
                  onPublish={handleChecklistPublish}
                  onSelectReadinessItem={handleSelectChecklistReadinessItem}
                  extra={
                    <>
                      <ChecklistProgramDropdown
                        C={C}
                        programs={programs}
                        programId={checklistEditable.programId}
                        readOnly={checklistReadOnly}
                        onChange={(programId) =>
                          handleChecklistEditableChange({ programId })
                        }
                      />
                      <ChecklistPreviewMenuButton
                        C={C}
                        orgSlug={slug}
                        checklistId={selectedChecklist.id}
                        disabled={!checklistEditable.items.length}
                        isDirty={isChecklistDirty}
                        onPreviewHere={() => openChecklistPreview()}
                      />
                      <AdmissionsFamilyAccessGuideButton
                        variant="checklist"
                        C={C}
                        schoolSlug={slug}
                      />
                    </>
                  }
                  menuItems={
                    checklistIsPublished && !checklistReadOnly
                      ? [
                          {
                            key: "unpublish",
                            label: "Unpublish",
                            hint: "New enrollments won't use it",
                            icon: <EyeOff className="h-4 w-4" />,
                            destructive: true,
                            onSelect: () => setChecklistUnpublishOpen(true),
                          },
                        ]
                      : []
                  }
                />
              ) : null
            }
          />

          {error && selection?.kind === "checklist" ? (
            <div
              role="alert"
              className="mx-4 mt-3 rounded-[14px] border-[1.5px] border-[#b4412f]/30 bg-[#fdf0ec] px-4 py-2.5 text-[13px] font-semibold text-[#9a3422] sm:mx-5"
            >
              <PaymentsSetupErrorMessage message={error} orgSlug={slug} C={C} />
            </div>
          ) : null}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {checklistEditable.programId || checklistReadOnly ? (
              <EnrollmentChecklistBuilder
                branding={branding}
                theme={theme}
                schoolName={schoolName}
                organizationId={organizationId}
                template={selectedChecklist}
                orgSlug={slug}
                stripePaymentsReady={stripePaymentsReady}
                items={checklistEditable.items}
                isDirty={isChecklistDirty}
                onItemsChange={handleChecklistItemsChange}
                onPreviewItem={openChecklistPreview}
                readOnly={checklistReadOnly}
                requestFocusItem={checklistFocusRequest}
                aside={
                  checklistReadinessState ? (
                    <FlowReadinessRail
                      readiness={checklistReadinessState}
                      isPublished={checklistIsPublished}
                      kindLabel="checklist"
                      onSelect={handleSelectChecklistReadinessItem}
                      onPreview={
                        checklistEditable.items.length ? () => openChecklistPreview() : undefined
                      }
                    />
                  ) : null
                }
              />
            ) : (
              <EnrollmentChecklistProgramGate
                C={C}
                slug={slug}
                programs={programs}
                programId={checklistEditable.programId}
                onProgramChange={(programId) =>
                  handleChecklistEditableChange({ programId })
                }
              />
            )}
          </div>
        </div>
      ) : selectedChecklist ? (
        <GardenCanvasSkeleton label="Loading enrollment checklist" />
      ) : selectedForm && editable ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <EnrollmentFlowsStoryHeader
            theme={theme}
            flowTitle={
              <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <AdminDisplayHeading
                  theme={theme}
                  as="h1"
                  size="section"
                  className="min-w-0 truncate !text-[1.15rem] leading-tight"
                >
                  {editable.title || "Untitled form"}
                </AdminDisplayHeading>
                <FlowStatusPill
                  isPublished={isPublished}
                  dirty={isApplyDirty}
                  saving={saving || publishing}
                  savedAt={lastSaved?.id === selectedForm.id ? lastSaved.at : null}
                />
              </span>
            }
            flowSwitcher={allFlowsBackControl}
            actions={
              <ApplicationFormEditorToolbar
                C={C}
                theme={theme}
                schoolSlug={slug}
                readOnly={readOnly}
                isPublished={isPublished}
                publishedPublicUrl={publishedPublicUrl}
                saving={saving}
                isApplyDirty={isApplyDirty}
                isApplyFormSelected={isApplyFormSelected}
                publishing={publishing}
                creating={creating}
                onSave={handleSave}
                onPublish={handlePublish}
                onUnpublish={() => setUnpublishOpen(true)}
                onCopyPublicLink={handleCopyPublicLink}
                onPreview={() => setPreviewOpen(true)}
                onDuplicate={handleDuplicate}
                readiness={applyReadiness ?? undefined}
                onSelectReadinessItem={handleSelectApplyReadinessItem}
              />
            }
          />

          {error && (
            <div
              role="alert"
              className="mx-4 mt-3 rounded-[14px] border-[1.5px] border-[#b4412f]/30 bg-[#fdf0ec] px-4 py-2.5 text-[13px] font-semibold text-[#9a3422] sm:mx-5"
            >
              <PaymentsSetupErrorMessage message={error} orgSlug={slug} C={C} />
            </div>
          )}

          <FlowStageStepper
            stages={BUILDER_STAGES.map((stage) => ({
              id: stage.id,
              label: stage.label,
              status: applyStageStatuses[stage.id],
            }))}
            current={applyStage}
            onSelect={goToApplyStage}
          />

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
            {applyStage === "questions" ? (
              <ApplicationFormOutline
                C={C}
                theme={theme}
                sections={editable.schema.sections}
                focus={focus}
                readOnly={readOnly}
                lockSystemStep={isApplyFormSelected}
                onFocusChange={setFocus}
                onReorderSteps={reorderSteps}
                onAddStep={addStep}
                issueStepIds={applyIssueStepIds}
              />
            ) : null}

            <ApplicationFormFocusCanvas
              C={C}
              branding={branding}
              theme={theme}
              focus={focus}
              editable={editable}
              programs={programs}
              orgSlug={slug}
              organizationId={organizationId}
              readOnly={readOnly}
              lockSystemFields={isApplyFormSelected}
              lockApplySlug={isApplyFormSelected}
              setupHighlight={setupHighlight}
              slugError={setupHighlight === "publicSlug" ? error : null}
              stripePaymentsReady={stripePaymentsReady}
              onFocusChange={setFocus}
              onEditableChange={handleEditableChange}
              onUpdateSchema={updateSchema}
              onDeleteStep={deleteStep}
              sourceForms={sourceFormsForReuse}
              loadedFormIds={loadedFormIds}
              programNameById={programNameById}
              onReuseStep={reuseStep}
              onReuseDialogOpen={hydrateSourceFormsForReuse}
              programEnrollmentChecklist={selectedProgramEnrollmentChecklist}
              onOpenEnrollmentChecklist={(checklistId) => {
                enterEditor({ kind: "checklist", id: checklistId });
                setFocus(DEFAULT_BUILDER_FOCUS);
              }}
              reviewStage={
                applyReadiness ? (
                  <ApplicationFormReviewStage
                    editable={editable}
                    programName={
                      editable.programId ? programNameById.get(editable.programId) ?? null : null
                    }
                    applyLinkLabel={applyLinkPath ?? "No apply link yet"}
                    readiness={applyReadiness}
                    statuses={applyStageStatuses}
                    isPublished={isPublished}
                    publicUrl={publishedPublicUrl}
                    onSelectItem={handleSelectApplyReadinessItem}
                    onGoToStage={goToApplyStage}
                    onPreview={() => setPreviewOpen(true)}
                    onCopyLink={handleCopyPublicLink}
                  />
                ) : null
              }
            />
          </div>

          <FlowStageFooter
            index={applyStageIndex}
            total={BUILDER_STAGE_IDS.length}
            prevLabel={applyPrevStage ? stageInfo(applyPrevStage).label : null}
            nextLabel={applyNextStage ? stageInfo(applyNextStage).label : null}
            onPrev={() => applyPrevStage && goToApplyStage(applyPrevStage)}
            onNext={() => applyNextStage && goToApplyStage(applyNextStage)}
          />
        </div>
      ) : (
        <GardenCanvasSkeleton label="Loading form editor" />
      )}

      <EnrollmentChecklistPreview
        open={checklistPreviewOpen}
        onClose={() => setChecklistPreviewOpen(false)}
        branding={branding}
        schoolName={schoolName}
        slug={slug}
        enrollmentPath={selectedChecklist?.enrollmentPath ?? "enrollment"}
        title={checklistEditable?.name ?? selectedChecklist?.name ?? "Enrollment checklist"}
        items={checklistPreviewItems}
        allItems={checklistEditable?.items}
        initialItemId={checklistPreviewInitialItemId}
      />

      <ApplicationFormPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        branding={branding}
        schoolName={schoolName}
        slug={slug}
        publicSlug={
          editable?.publicSlug.trim()
            ? normalizePublicSlug(editable.publicSlug)
            : selectedForm?.public_slug ?? null
        }
        displayPath={
          isApplyFormSelected && isPublished
            ? canonicalApplyFormPublicPath(slug)
            : null
        }
        title={editable?.title ?? selectedForm?.title ?? "Application"}
        intro={
          editable?.intro.trim()
            ? editable.intro
            : selectedForm?.intro ?? null
        }
        schema={
          editable?.schema ??
          selectedForm?.schema ?? { sections: [], acknowledgments: [] }
        }
        feeConfig={
          editable?.feeConfig ??
          selectedForm?.fee_config ?? { enabled: false }
        }
      />

      <EnrollmentChecklistResignConfirmDialog
        C={C}
        open={checklistResignDialogOpen}
        documentChanges={pendingDocumentChanges}
        loading={saving || publishing}
        onConfirm={handleChecklistResignDialogConfirm}
        onClose={() => {
          if (!saving && !publishing) {
            setChecklistResignDialogOpen(false);
            setPendingChecklistAction(null);
            setPendingDocumentChanges([]);
          }
        }}
      />

      <ConfirmDialog
        C={C}
        open={unpublishOpen}
        title="Unpublish this form?"
        description={
          publishedPublicUrl
            ? `Families will no longer be able to access it at ${publishedPublicUrl} until you publish again.`
            : "Families will no longer be able to access this form until you publish again."
        }
        confirmLabel="Unpublish"
        variant="destructive"
        loading={unpublishing}
        onConfirm={handleUnpublish}
        onClose={() => !unpublishing && setUnpublishOpen(false)}
      />

      <ConfirmDialog
        C={C}
        open={checklistUnpublishOpen}
        title="Unpublish this checklist?"
        description="Families will not be able to access this enrollment checklist until you publish again."
        confirmLabel="Unpublish"
        variant="destructive"
        loading={unpublishing}
        onConfirm={handleChecklistUnpublish}
        onClose={() => !unpublishing && setChecklistUnpublishOpen(false)}
      />

      <ConfirmDialog
        C={C}
        open={leaveDialogOpen}
        title="Unsaved changes"
        description="You have unsaved changes. If you leave now, your changes will be lost."
        confirmLabel="Leave without saving"
        cancelLabel="Keep editing"
        variant="destructive"
        onConfirm={confirmLeave}
        onClose={cancelLeave}
      />

      {createApplyDialog}
      {createChecklistDialog}
    </div>
    </EnrollmentFlowsStoryShell>
  );
}
