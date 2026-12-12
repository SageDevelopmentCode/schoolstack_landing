"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { Tick } from "@/components/garden/ui";
import { GChip, GSkeleton, gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import StudentDocumentViewer, {
  formatStudentDocumentDate,
  StudentDocumentFileIcon,
} from "@/components/student-documents/StudentDocumentViewer";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import {
  formatStudentDocumentSize,
  studentDocumentCategoryLabel,
  type ParentStudentDocument,
} from "@/lib/student-documents/types";
import type { ParentChildDocumentsModel } from "../useParentChildDocuments";

/** "Sam read this Dec 3": another guardian in the family already read it. */
function otherReadersLine(doc: ParentStudentDocument): string | null {
  if (doc.myAcknowledgedAt) return null;
  const first = doc.acknowledgements[0];
  if (!first) return null;
  const name = first.name?.trim() || "Someone in your family";
  return `${name} read this ${formatStudentDocumentDate(first.acknowledgedAt)}`;
}

/**
 * School record → Documents. Plans and reports the school shared about this
 * child: open or download each one, and tell the school "I've read this".
 */
export default function ChildDocumentsSection({
  theme,
  firstName,
  documentsModel,
  readOnly,
  initialDocumentId,
  onInitialDocumentOpened,
}: {
  theme: ParentThemeTokens;
  firstName: string;
  documentsModel: ParentChildDocumentsModel;
  readOnly: boolean;
  /** From a notification link: open this document once it has loaded. */
  initialDocumentId?: string | null;
  onInitialDocumentOpened?: () => void;
}) {
  const { documents, loading, error, loaded, fetchFile, acknowledge, acknowledgingId } = documentsModel;
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [pendingInitial, setPendingInitial] = useState(initialDocumentId ?? null);
  const [linkHandled, setLinkHandled] = useState(false);

  // Deep link: open the linked document as soon as the list has it.
  if (pendingInitial && loaded) {
    setPendingInitial(null);
    setLinkHandled(true);
    if (documents.some((doc) => doc.id === pendingInitial)) setViewingId(pendingInitial);
  }

  // Tell the page the link is used up (after render), so it doesn't reopen.
  const onLinkHandledRef = useRef(onInitialDocumentOpened);
  useEffect(() => {
    onLinkHandledRef.current = onInitialDocumentOpened;
  }, [onInitialDocumentOpened]);
  useEffect(() => {
    if (linkHandled) onLinkHandledRef.current?.();
  }, [linkHandled]);

  const viewing = documents.find((doc) => doc.id === viewingId) ?? null;
  const unread = documents.filter((doc) => !doc.myAcknowledgedAt).length;

  if (loading && !loaded) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-live="polite">
        <span className="sr-only">Loading documents</span>
        <GSkeleton className="h-[76px] !rounded-[18px]" />
        <GSkeleton className="h-[76px] !rounded-[18px]" />
      </div>
    );
  }

  if (error && !loaded) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/15 bg-[var(--sf-peach)]/50 px-5 py-5 sm:flex-row sm:items-center"
      >
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">We couldn&apos;t load {firstName}&apos;s documents</p>
          <p className="m-0 mt-0.5 text-[13px] font-semibold text-[var(--sf-ink)]/70">{error}</p>
        </div>
        <button type="button" className={gBtnOutlineSm} onClick={documentsModel.retry}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="parent-children-documents">
      <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-soft)]">
        {unread > 0
          ? `${unread === 1 ? "1 document" : `${unread} documents`} from school to read. Let the school know once you have.`
          : `Plans and reports the school shared about ${firstName}.`}
      </p>

      <ul className="sf-paper m-0 flex list-none flex-col rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 p-1.5">
        {documents.map((doc) => {
          const others = otherReadersLine(doc);
          return (
            <li
              key={doc.id}
              className="flex flex-wrap items-center gap-3 border-b-[1.5px] border-dashed border-[var(--sf-ink)]/10 px-2 py-3 last:border-b-0"
              data-testid={`parent-child-document-${doc.id}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-sky)] text-[var(--sf-ink)]/75">
                <StudentDocumentFileIcon doc={doc} />
              </span>
              <button
                type="button"
                onClick={() => setViewingId(doc.id)}
                className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-clay)]/50"
              >
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-extrabold text-[var(--sf-ink)]">{doc.title}</span>
                  {doc.myAcknowledgedAt ? null : <GChip tone="warning">New</GChip>}
                </span>
                <span className="mt-0.5 block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                  {[
                    studentDocumentCategoryLabel(doc.category),
                    `Shared ${formatStudentDocumentDate(doc.sharedAt)}`,
                    formatStudentDocumentSize(doc.sizeBytes),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {doc.myAcknowledgedAt ? (
                  <span className="mt-1 flex items-center gap-1 text-[12.5px] font-bold text-[var(--sf-forest)]">
                    <Check className="h-3.5 w-3.5" aria-hidden />
                    You read this {formatStudentDocumentDate(doc.myAcknowledgedAt)}
                  </span>
                ) : others ? (
                  <span className="mt-1 block text-[12.5px] font-semibold text-[var(--sf-soft)]">{others}</span>
                ) : null}
              </button>
              <button type="button" className={gBtnOutlineSm} onClick={() => setViewingId(doc.id)}>
                Open
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>

      {fetchFile ? (
        <StudentDocumentViewer
          theme={theme}
          open={viewing !== null}
          doc={viewing}
          onClose={() => setViewingId(null)}
          fetchFile={fetchFile}
          subtitle={
            viewing
              ? `${studentDocumentCategoryLabel(viewing.category)} · Shared ${formatStudentDocumentDate(viewing.sharedAt)}`
              : undefined
          }
          footer={
            viewing ? (
              viewing.myAcknowledgedAt ? (
                <span className="flex items-center gap-2 text-[13.5px] font-extrabold text-[var(--sf-forest)]">
                  <Tick className="h-6 w-6" color="var(--sf-forest)" fill="var(--sf-mint)" />
                  You read this {formatStudentDocumentDate(viewing.myAcknowledgedAt)}
                </span>
              ) : (
                <button
                  type="button"
                  className={gBtnPopSm}
                  onClick={() => void acknowledge(viewing)}
                  disabled={readOnly || acknowledgingId === viewing.id}
                  aria-busy={acknowledgingId === viewing.id}
                  data-testid="parent-child-document-acknowledge"
                >
                  {acknowledgingId === viewing.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Check className="h-4 w-4" aria-hidden />
                  )}
                  {acknowledgingId === viewing.id ? "Saving…" : "I've read this"}
                </button>
              )
            ) : null
          }
        />
      ) : null}
    </div>
  );
}
