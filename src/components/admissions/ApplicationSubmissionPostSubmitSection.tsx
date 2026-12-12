"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { countUpcomingOpenObservationSlots } from "@/lib/admissions/admissions-observation-availability";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { createClient } from "@/utils/supabase/client";
import { DetailButton } from "@/components/school-admin/admissions/detail-garden";
import ConfirmDialog from "@/components/school-admin/ConfirmDialog";
import PostSubmitStepCompleteDialog from "@/components/school-admin/admissions/PostSubmitStepCompleteDialog";
import PostSubmitStepDocumentationDialog, {
  type PostSubmitStepDocumentationSaveHelpers,
  type PostSubmitStepDocumentationSaveInput,
} from "@/components/school-admin/admissions/PostSubmitStepDocumentationDialog";
import DetailPanelSection from "@/components/school-admin/admissions/DetailPanelSection";
import DetailPanelStepTimeline, {
  type DetailPanelStepTimelineItem,
} from "@/components/school-admin/admissions/DetailPanelStepTimeline";
import { formatScheduledVisitWhenLabel } from "@/lib/admissions/admissions-availability";
import {
  SUBMISSION_POST_APPLICATION_STEPS_ANCHOR_ID,
  type AdminPostSubmitStep,
} from "@/lib/admissions/admin-post-submit-steps";
import { postSubmitStepDocumentationSummary } from "@/lib/admissions/post-submit-step-documentation";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { useSubmissionDetailPreview } from "@/components/school-admin/admissions/SubmissionDetailPreviewContext";

type ApplicationSubmissionPostSubmitSectionProps = {
  C: AdminThemeTokens;
  organizationId: string;
  applicationId: string;
  steps: AdminPostSubmitStep[];
  onStepUpdated?: () => void;
};

type PendingAction =
  | { type: "complete"; step: AdminPostSubmitStep }
  | { type: "undo"; step: AdminPostSubmitStep };

function formatBookingLabel(step: AdminPostSubmitStep): string {
  if (!step.booking) return "";
  const docSummary = postSubmitStepDocumentationSummary(step);
  if (step.booking.completedManuallyAt) {
    const base = formatScheduledVisitWhenLabel(step.booking);
    return docSummary ? `${base} · ${docSummary}` : base;
  }
  const scheduled = `Scheduled ${formatScheduledVisitWhenLabel(step.booking)}`;
  return docSummary ? `${scheduled} · ${docSummary}` : scheduled;
}

export default function ApplicationSubmissionPostSubmitSection({
  C,
  organizationId,
  applicationId,
  steps,
  onStepUpdated,
}: ApplicationSubmissionPostSubmitSectionProps) {
  // Preview: step updates are disabled (no uploads or writes).
  const { previewMode } = useSubmissionDetailPreview();
  const params = useParams<{ slug?: string }>();
  const schoolSlug = typeof params?.slug === "string" ? params.slug : null;
  const hasPendingObservationStep = steps.some(
    (step) => step.status === "pending" && step.type === "schedule_observation_day",
  );
  // null = unknown (not loaded, failed, or preview): show no warning.
  const [observationOpenings, setObservationOpenings] = useState<number | null>(null);

  useEffect(() => {
    if (previewMode || !hasPendingObservationStep) return;
    let cancelled = false;
    queueMicrotask(() => {
      countUpcomingOpenObservationSlots(createClient(), organizationId)
        .then((count) => {
          if (!cancelled) setObservationOpenings(count);
        })
        .catch(() => {
          // Advisory only; never block the review drawer on it.
        });
    });
    return () => {
      cancelled = true;
    };
  }, [hasPendingObservationStep, organizationId, previewMode]);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [documentationStep, setDocumentationStep] =
    useState<AdminPostSubmitStep | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleMarkComplete(input: {
    notes: string;
    pendingFiles: File[];
  }) {
    if (!pendingAction || pendingAction.type !== "complete" || previewMode) return;

    setSubmitting(true);
    let responseStatus: number | undefined;
    try {
      const formData = new FormData();
      formData.set("actionId", pendingAction.step.actionId);
      if (input.notes) {
        formData.set("notes", input.notes);
      }
      for (const file of input.pendingFiles) {
        formData.append("attachments", file);
      }

      const response = await fetch(
        `/api/admissions/applications/${applicationId}/post-submit/complete`,
        {
          method: "POST",
          body: formData,
        },
      );
      responseStatus = response.status;

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          body.error ?? "Failed to update post-application step.",
        );
      }

      adminToast.dismiss(`post-submit-${applicationId}-error`);
      adminToast.success("Post-application step marked complete", {
        id: `post-submit-${applicationId}`,
        description: "The step shows as done for this family.",
      });
      setPendingAction(null);
      onStepUpdated?.();
    } catch (error) {
      if (responseStatus === undefined || responseStatus < 500) {
        void reportPortalOperationalError(
          "school_admin",
          {
            organizationId,
            operation: "admissions.post_submit.update",
            error: "",
            entityType: "application",
            entityId: applicationId,
          },
          error,
          responseStatus,
        );
      }
      adminToast.error("Couldn't update the step", {
        id: `post-submit-${applicationId}-error`,
        description: `${formatActionError(error, "Failed to update post-application step.")} Nothing was changed.`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUndoConfirm() {
    if (!pendingAction || pendingAction.type !== "undo" || previewMode) return;

    setSubmitting(true);
    let responseStatus: number | undefined;
    try {
      const response = await fetch(
        `/api/admissions/applications/${applicationId}/post-submit/complete`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionId: pendingAction.step.actionId }),
        },
      );
      responseStatus = response.status;

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          body.error ?? "Failed to update post-application step.",
        );
      }

      adminToast.dismiss(`post-submit-${applicationId}-error`);
      adminToast.success("Manual completion undone", {
        id: `post-submit-${applicationId}`,
        description: "The step is back to open for this family.",
      });
      setPendingAction(null);
      onStepUpdated?.();
    } catch (error) {
      if (responseStatus === undefined || responseStatus < 500) {
        void reportPortalOperationalError(
          "school_admin",
          {
            organizationId,
            operation: "admissions.post_submit.update",
            error: "",
            entityType: "application",
            entityId: applicationId,
          },
          error,
          responseStatus,
        );
      }
      adminToast.error("Couldn't update the step", {
        id: `post-submit-${applicationId}-error`,
        description: `${formatActionError(error, "Failed to update post-application step.")} Nothing was changed.`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  function isPostSubmitStepFileAlreadyRemoved(
    status: number,
    body: { code?: string; error?: string },
  ): boolean {
    return (
      status === 404 &&
      body.code === "not_found" &&
      body.error === "File not found."
    );
  }

  async function handleSaveDocumentation(
    input: PostSubmitStepDocumentationSaveInput,
    helpers: PostSubmitStepDocumentationSaveHelpers,
  ) {
    if (!documentationStep || previewMode) return;

    setSubmitting(true);
    let responseStatus: number | undefined;
    const actionId = documentationStep.actionId;

    try {
      for (const fileId of input.removedFileIds) {
        const deleteResponse = await fetch(
          `/api/admissions/applications/${applicationId}/post-submit/steps/${encodeURIComponent(actionId)}/files/${encodeURIComponent(fileId)}`,
          { method: "DELETE" },
        );
        responseStatus = deleteResponse.status;
        const deleteBody = (await deleteResponse.json().catch(() => ({}))) as {
          code?: string;
          error?: string;
        };
        if (!deleteResponse.ok) {
          if (
            !isPostSubmitStepFileAlreadyRemoved(
              deleteResponse.status,
              deleteBody,
            )
          ) {
            throw new Error(deleteBody.error ?? "Failed to remove file.");
          }
        }
        helpers.commitFileRemoval(fileId);
      }

      const formData = new FormData();
      formData.set("notes", input.notes);
      for (const file of input.pendingFiles) {
        formData.append("attachments", file);
      }

      const response = await fetch(
        `/api/admissions/applications/${applicationId}/post-submit/steps/${encodeURIComponent(actionId)}/documentation`,
        {
          method: "PATCH",
          body: formData,
        },
      );
      responseStatus = response.status;

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.error ?? "Failed to save documentation.");
      }

      adminToast.dismiss(`post-submit-docs-${applicationId}-error`);
      adminToast.success("Step documentation saved", {
        id: `post-submit-docs-${applicationId}`,
        description: "Notes and files are saved on this step.",
      });
      setDocumentationStep(null);
      onStepUpdated?.();
    } catch (error) {
      if (responseStatus === undefined || responseStatus < 500) {
        void reportPortalOperationalError(
          "school_admin",
          {
            organizationId,
            operation: "admissions.post_submit.documentation",
            error: "",
            entityType: "application",
            entityId: applicationId,
          },
          error,
          responseStatus,
        );
      }
      adminToast.error("Couldn't save documentation", {
        id: `post-submit-docs-${applicationId}-error`,
        description: `${formatActionError(error, "Failed to save documentation.")} Your notes are still in the form.`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const timelineItems: DetailPanelStepTimelineItem[] = useMemo(
    () =>
      steps.map((step) => {
        const isScheduled = step.status === "scheduled";
        const isManual = Boolean(step.booking?.completedManuallyAt);
        const noOpenDays =
          !isScheduled &&
          step.type === "schedule_observation_day" &&
          observationOpenings === 0;

        return {
          id: step.actionId,
          title: step.title,
          status: isScheduled ? "completed" : "not_started",
          kindLabel: "Post-application",
          optional: !step.required,
          meta: isScheduled
            ? formatBookingLabel(step)
            : noOpenDays
              ? "Not scheduled · No open days, so the family can't book"
              : "Not scheduled",
          trailingAction: isScheduled ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDocumentationStep(step)}
                className="text-[11px] font-medium underline-offset-2 hover:underline"
                style={{ color: C.textSecondary }}
              >
                Notes & files
              </button>
              {isManual ? (
                <button
                  type="button"
                  onClick={() => setPendingAction({ type: "undo", step })}
                  className="text-[11px] font-medium underline-offset-2 hover:underline"
                  style={{ color: C.textSecondary }}
                >
                  Undo
                </button>
              ) : null}
            </div>
          ) : (
            <DetailButton
              kind="secondary"
              C={C}
              type="button"
              onClick={() => setPendingAction({ type: "complete", step })}
              storyClassName="inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-medium"
            >
              Mark complete
            </DetailButton>
          ),
        };
      }),
    [C, observationOpenings, steps],
  );

  const showNoOpenDaysNotice =
    hasPendingObservationStep && observationOpenings === 0;

  const showStatusText = timelineItems.some(
    (item) => item.status !== "completed",
  );

  if (steps.length === 0) return null;

  const confirmTitle = "Undo manual completion?";
  const confirmDescription =
    pendingAction?.type === "undo"
      ? `Revert "${pendingAction.step.title}" to not started? The family will be able to schedule this step again in the portal.`
      : "";

  return (
    <>
      <DetailPanelSection
        C={C}
        id={SUBMISSION_POST_APPLICATION_STEPS_ANCHOR_ID}
        title="Post-application steps"
      >
        {showNoOpenDaysNotice ? (
          <div
            role="status"
            data-testid="post-submit-no-observation-days"
            className="mb-3 flex items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-[12px] leading-relaxed"
            style={{ backgroundColor: "#FFF4E8", color: "#7A4F14" }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#A26B22" }} aria-hidden />
            <span className="min-w-0">
              <strong className="font-bold">No observation days are open.</strong>{" "}
              This family can&apos;t book one until you open upcoming dates.
              {schoolSlug ? (
                <>
                  {" "}
                  <Link
                    href={`${schoolAdminPath(schoolSlug, "schedule")}?tab=shadow`}
                    className="font-bold underline underline-offset-2"
                  >
                    Open shadow days
                  </Link>
                </>
              ) : null}
            </span>
          </div>
        ) : null}
        <DetailPanelStepTimeline
          C={C}
          items={timelineItems}
          showStatusText={showStatusText}
        />
      </DetailPanelSection>

      <PostSubmitStepCompleteDialog
        C={C}
        open={pendingAction?.type === "complete"}
        step={pendingAction?.type === "complete" ? pendingAction.step : null}
        loading={submitting}
        onConfirm={(input) => void handleMarkComplete(input)}
        onClose={() => {
          if (!submitting) setPendingAction(null);
        }}
      />

      <ConfirmDialog
        C={C}
        open={pendingAction?.type === "undo"}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel="Undo"
        variant="destructive"
        loading={submitting}
        onConfirm={() => void handleUndoConfirm()}
        onClose={() => {
          if (!submitting) setPendingAction(null);
        }}
      />

      <PostSubmitStepDocumentationDialog
        C={C}
        organizationId={organizationId}
        applicationId={applicationId}
        open={documentationStep !== null}
        step={documentationStep}
        loading={submitting}
        onSave={(input, helpers) =>
          void handleSaveDocumentation(input, helpers)
        }
        onClose={() => {
          if (!submitting) setDocumentationStep(null);
        }}
      />
    </>
  );
}
