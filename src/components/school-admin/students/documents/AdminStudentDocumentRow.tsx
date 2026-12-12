"use client";

import { Archive, ArchiveRestore, Eye, EyeOff, Loader2, Settings2 } from "lucide-react";
import { GChip } from "@/components/school-parent/garden/ui";
import { gBtnOutlineXs } from "@/components/school-admin/garden/kit";
import {
  formatStudentDocumentDate,
  StudentDocumentFileIcon,
  studentDocumentMetaLine,
} from "@/components/student-documents/StudentDocumentViewer";
import { studentDocumentStaffAccessLabel, type StudentDocument } from "@/lib/student-documents/types";

/** "Read by Hayley · Dec 3" / "Read by Hayley and Sam" / "Not read yet". */
export function studentDocumentReadLabel(doc: StudentDocument): string | null {
  if (!doc.familyVisible) return null;
  const acks = doc.acknowledgements;
  if (acks.length === 0) return "Not read yet";
  const names = acks.map((ack) => ack.name?.split(" ")[0] || "A parent");
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return acks.length === 1 ? `Read by ${who} · ${formatStudentDocumentDate(acks[0].acknowledgedAt)}` : `Read by ${who}`;
}

export function StudentDocumentAccessChips({ doc }: { doc: StudentDocument }) {
  const readLabel = studentDocumentReadLabel(doc);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {doc.archivedAt ? <GChip tone="neutral">Archived</GChip> : null}
      {doc.familyVisible ? (
        <GChip tone="success">
          <Eye className="h-3 w-3" aria-hidden />
          Family can see
        </GChip>
      ) : (
        <GChip tone="neutral">
          <EyeOff className="h-3 w-3" aria-hidden />
          Hidden from family
        </GChip>
      )}
      <GChip tone="info">{studentDocumentStaffAccessLabel(doc.staffAccess, doc.selectedStaffIds.length)}</GChip>
      {readLabel ? <GChip tone={doc.acknowledgements.length > 0 ? "success" : "warning"}>{readLabel}</GChip> : null}
    </div>
  );
}

/** One document in the admin drawer's Documents tab. */
export default function AdminStudentDocumentRow({
  doc,
  busy,
  flashing,
  onOpen,
  onEdit,
  onArchive,
}: {
  doc: StudentDocument;
  busy: boolean;
  flashing: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onArchive: (archived: boolean) => void;
}) {
  const uploaded = [formatStudentDocumentDate(doc.createdAt), doc.uploadedByName].filter(Boolean).join(" · ");
  return (
    <li
      data-testid="admin-student-document-row"
      className={`flex flex-col gap-3 rounded-[16px] border-[1.5px] px-4 py-3.5 transition-colors sm:flex-row sm:items-start ${
        flashing ? "border-[var(--sf-forest)]/40 bg-[var(--sf-mint)]/50" : "border-[var(--sf-ink)]/10 bg-white"
      } ${doc.archivedAt ? "opacity-75" : ""}`}
    >
      <span
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-sky)] text-[var(--sf-ink)]/75"
      >
        <StudentDocumentFileIcon doc={doc} />
      </span>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className="m-0 max-w-full truncate text-left text-[14.5px] font-extrabold text-[var(--sf-ink)] hover:underline hover:decoration-2 hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-clay)]/50 rounded"
        >
          {doc.title}
        </button>
        <p className="m-0 mt-0.5 truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">
          {studentDocumentMetaLine(doc)}
          {uploaded ? ` · Uploaded ${uploaded}` : ""}
        </p>
        <div className="mt-2">
          <StudentDocumentAccessChips doc={doc} />
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
        <button type="button" className={gBtnOutlineXs} onClick={onOpen}>
          <Eye className="h-3.5 w-3.5" aria-hidden />
          Open
        </button>
        {doc.archivedAt ? (
          <button
            type="button"
            className={gBtnOutlineXs}
            onClick={() => onArchive(false)}
            disabled={busy}
            aria-busy={busy || undefined}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <ArchiveRestore className="h-3.5 w-3.5" aria-hidden />}
            {busy ? "Saving…" : "Restore"}
          </button>
        ) : (
          <>
            <button type="button" className={gBtnOutlineXs} onClick={onEdit} disabled={busy}>
              <Settings2 className="h-3.5 w-3.5" aria-hidden />
              Access
            </button>
            <button
              type="button"
              className={gBtnOutlineXs}
              onClick={() => onArchive(true)}
              disabled={busy}
              aria-busy={busy || undefined}
              aria-label={`Archive ${doc.title}`}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Archive className="h-3.5 w-3.5" aria-hidden />}
              {busy ? "Saving…" : "Archive"}
            </button>
          </>
        )}
      </div>
    </li>
  );
}
