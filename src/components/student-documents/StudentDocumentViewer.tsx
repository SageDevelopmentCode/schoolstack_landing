"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Download, ExternalLink, FileText, Image as ImageIcon, Loader2 } from "lucide-react";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { GSkeleton, gBtnOutlineSm } from "@/components/school-parent/garden/ui";
import { buildEmbeddedPdfViewerUrl } from "@/lib/admissions/enrollment-checklist-document-storage";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { FetchStudentDocumentFile, StudentDocumentFileLink } from "@/lib/student-documents/client";
import {
  formatStudentDocumentSize,
  isImageStudentDocument,
  isPdfStudentDocument,
  studentDocumentCategoryLabel,
  type StudentDocumentCategory,
} from "@/lib/student-documents/types";

export type ViewableStudentDocument = {
  id: string;
  title: string;
  description: string;
  category: StudentDocumentCategory;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number;
};

export function formatStudentDocumentDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function StudentDocumentFileIcon({ doc, className = "h-5 w-5" }: { doc: ViewableStudentDocument; className?: string }) {
  const Icon = isImageStudentDocument(doc) ? ImageIcon : FileText;
  return <Icon className={className} aria-hidden />;
}

/** "Education plan · plan.pdf · 240 KB" */
export function studentDocumentMetaLine(doc: ViewableStudentDocument): string {
  return [studentDocumentCategoryLabel(doc.category), doc.fileName, formatStudentDocumentSize(doc.sizeBytes)]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Saves a document: asks the server for a download link and lets the browser
 * save it. Returns the error message, or null.
 */
export async function downloadStudentDocument(
  fetchFile: FetchStudentDocumentFile,
  documentId: string,
): Promise<string | null> {
  try {
    const link = await fetchFile(documentId, true);
    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.rel = "noopener";
    anchor.download = link.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Failed to download the document.";
  }
}

type ViewState =
  | { status: "loading" }
  | { status: "ready"; link: StudentDocumentFileLink }
  | { status: "error"; message: string };

/**
 * Reads one student document in a dialog: PDFs and images inline, Word files
 * as a download. Shared by the admin, staff and parent portals; `footer`
 * holds portal-specific actions (the family's "I've read this").
 */
export default function StudentDocumentViewer({
  theme,
  doc,
  open,
  onClose,
  fetchFile,
  subtitle,
  footer,
  aside,
}: {
  theme: ParentThemeTokens;
  doc: ViewableStudentDocument | null;
  open: boolean;
  onClose: () => void;
  fetchFile: FetchStudentDocumentFile;
  subtitle?: ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
}) {
  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const docId = open && doc ? doc.id : null;

  if (docId !== loadedFor) {
    setLoadedFor(docId);
    setState({ status: "loading" });
    setDownloadError(null);
  }

  // Only the newest request may update the viewer: a late answer for an
  // earlier document (or an earlier "Try again") is dropped.
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    if (!docId) return;
    const seq = ++requestSeq.current;
    setState({ status: "loading" });
    try {
      const link = await fetchFile(docId, false);
      if (seq !== requestSeq.current) return;
      setState({ status: "ready", link });
    } catch (error) {
      if (seq !== requestSeq.current) return;
      setState({ status: "error", message: error instanceof Error ? error.message : "Failed to open the document." });
    }
  }, [docId, fetchFile]);

  useEffect(() => {
    if (!docId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void load();
    });
    return () => {
      // Selection changed, viewer closed or unmounted: drop in-flight requests.
      cancelled = true;
      requestSeq.current += 1;
    };
  }, [docId, load]);

  const download = async () => {
    if (!doc) return;
    setDownloading(true);
    setDownloadError(null);
    const problem = await downloadStudentDocument(fetchFile, doc.id);
    setDownloading(false);
    setDownloadError(problem);
  };

  const isPdf = doc ? isPdfStudentDocument(doc) : false;
  const isImage = doc ? isImageStudentDocument(doc) : false;

  return (
    <GDialog
      theme={theme}
      open={open && Boolean(doc)}
      onClose={onClose}
      size="2xl"
      title={doc?.title ?? "Document"}
      description={subtitle ?? (doc ? studentDocumentMetaLine(doc) : undefined)}
      icon={doc ? <StudentDocumentFileIcon doc={doc} /> : undefined}
      data-testid="student-document-viewer"
      footerBordered
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={gBtnOutlineSm} onClick={() => void download()} disabled={downloading}>
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Download className="h-4 w-4" aria-hidden />
              )}
              {downloading ? "Preparing…" : "Download"}
            </button>
            {state.status === "ready" && (isPdf || isImage) ? (
              <a href={state.link.url} target="_blank" rel="noopener noreferrer" className={gBtnOutlineSm}>
                <ExternalLink className="h-4 w-4" aria-hidden />
                Open in new tab
              </a>
            ) : null}
            {downloadError ? (
              <span role="alert" className="text-[12.5px] font-bold text-[#9a3422]">
                {downloadError}
              </span>
            ) : null}
          </div>
          {footer}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {doc?.description ? (
          <p className="m-0 whitespace-pre-wrap rounded-[14px] bg-[var(--sf-paper)] px-4 py-3 text-[14px] font-semibold leading-relaxed text-[var(--sf-ink)]">
            {doc.description}
          </p>
        ) : null}
        {aside}
        {!doc ? null : !isPdf && !isImage ? (
          <div className="flex flex-col items-start gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/18 bg-[var(--sf-paper)] p-5">
            <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">Word files open on your device</p>
            <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-soft)]">
              Download {doc.fileName} to read it.
            </p>
          </div>
        ) : state.status === "loading" ? (
          <div role="status" aria-live="polite">
            <span className="sr-only">Loading document</span>
            <GSkeleton className="h-[60vh] min-h-[320px] !rounded-[18px]" />
          </div>
        ) : state.status === "error" ? (
          <div className="flex flex-col items-start gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/18 bg-[var(--sf-paper)] p-5">
            <p role="alert" className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">
              This document didn&apos;t open
            </p>
            <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-soft)]">{state.message}</p>
            <button type="button" className={gBtnOutlineSm} onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : isImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          <img
            src={state.link.url}
            alt={doc.title}
            className="max-h-[70vh] w-full rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white object-contain"
          />
        ) : (
          <iframe
            src={buildEmbeddedPdfViewerUrl(state.link.url)}
            title={doc.title}
            className="h-[65vh] min-h-[360px] w-full rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white"
          />
        )}
      </div>
    </GDialog>
  );
}
