"use client";

import { useState } from "react";
import { FileText, Upload } from "lucide-react";
import DetailPanelSection from "@/components/school-admin/admissions/DetailPanelSection";
import DetailPanelSectionGroup from "@/components/school-admin/admissions/DetailPanelSectionGroup";
import { GardenEmptyState, GardenLoadError } from "@/components/school-admin/garden/kit";
import { GSkeleton, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import StudentDocumentViewer from "@/components/student-documents/StudentDocumentViewer";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import type { StudentDocument } from "@/lib/student-documents/types";
import AdminStudentDocumentRow, { StudentDocumentAccessChips } from "./AdminStudentDocumentRow";
import StudentDocumentEditorDialog, { type StudentDocumentEditorMode } from "./StudentDocumentEditorDialog";
import { useStudentDocumentsModel } from "./useStudentDocumentsModel";

/**
 * Student drawer → Documents. Admins upload files to this student's record
 * (an education plan, an evaluation) and choose whether the family and which
 * staff can see each one.
 */
export default function StudentDocumentsTab({
  slug,
  organizationId,
  studentId,
  studentFirstName,
  theme,
  C,
  onCountChange,
}: {
  slug: string;
  organizationId: string;
  studentId: string;
  studentFirstName: string;
  theme: ParentThemeTokens;
  C: AdminThemeTokens;
  onCountChange?: (count: number) => void;
}) {
  const model = useStudentDocumentsModel({ slug, organizationId, studentId, studentFirstName, onCountChange });
  const [editor, setEditor] = useState<StudentDocumentEditorMode | null>(null);
  const [viewing, setViewing] = useState<StudentDocument | null>(null);

  const editorOpen = editor !== null;
  const shown = model.showArchived ? model.documents : model.activeDocuments;

  return (
    <>
      <DetailPanelSectionGroup C={C}>
        <DetailPanelSection
          C={C}
          title="Documents"
          description={`Files on ${studentFirstName}'s record, like an education plan or evaluation. You choose who can see each one.`}
        >
          <div className="flex flex-col gap-3" data-testid="student-documents-tab">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-[13px] font-bold tabular-nums text-[var(--sf-soft)]">
                {model.loading
                  ? "Loading documents…"
                  : model.error
                    ? ""
                    : model.activeDocuments.length === 1
                      ? "1 document"
                      : `${model.activeDocuments.length} documents`}
              </p>
              <button
                type="button"
                className={gBtnPopSm}
                onClick={() => setEditor({ kind: "create", studentId, studentFirstName })}
                disabled={model.loading || Boolean(model.error)}
                data-testid="student-documents-upload"
              >
                <Upload className="h-4 w-4" aria-hidden />
                Upload document
              </button>
            </div>

            {model.loading ? (
              <div className="flex flex-col gap-2" role="status" aria-live="polite">
                <span className="sr-only">Loading documents</span>
                <GSkeleton className="h-[86px] !rounded-[16px]" />
                <GSkeleton className="h-[86px] !rounded-[16px]" />
              </div>
            ) : model.error ? (
              <GardenLoadError
                title="Documents didn't load"
                description={model.error}
                onRetry={() => void model.load()}
              />
            ) : model.activeDocuments.length === 0 && !model.showArchived ? (
              <GardenEmptyState
                icon={FileText}
                title={`No documents for ${studentFirstName} yet`}
                description="Upload an education plan, evaluation or report, then choose whether the family and which staff can see it."
                data-testid="student-documents-empty"
              />
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {shown.map((doc) => (
                  <AdminStudentDocumentRow
                    key={doc.id}
                    doc={doc}
                    busy={model.pendingKey === `student-document-${doc.id}`}
                    flashing={model.flashKey === doc.id}
                    onOpen={() => setViewing(doc)}
                    onEdit={() => setEditor({ kind: "edit", doc, studentFirstName })}
                    onArchive={(archived) => void model.setArchived(doc, archived)}
                  />
                ))}
              </ul>
            )}

            {!model.loading && !model.error && model.archivedDocuments.length > 0 ? (
              <button
                type="button"
                className={`${gLinkSm} self-start`}
                onClick={() => model.setShowArchived(!model.showArchived)}
                aria-pressed={model.showArchived}
              >
                {model.showArchived
                  ? "Hide archived"
                  : `Show archived (${model.archivedDocuments.length})`}
              </button>
            ) : null}
          </div>
        </DetailPanelSection>
      </DetailPanelSectionGroup>

      <StudentDocumentEditorDialog
        theme={theme}
        open={editorOpen}
        mode={editor ?? { kind: "create", studentId, studentFirstName }}
        studentTeachers={model.studentTeachers}
        staffOptions={model.staffOptions}
        busy={
          editor?.kind === "edit"
            ? model.pendingKey === `student-document-${editor.doc.id}`
            : model.uploading
        }
        onClose={() => setEditor(null)}
        onSubmit={async (values) => {
          const ok =
            editor?.kind === "edit" ? await model.saveAccess(editor.doc, values) : await model.upload(values);
          if (ok) setEditor(null);
          return ok;
        }}
      />

      <StudentDocumentViewer
        theme={theme}
        open={viewing !== null}
        doc={viewing}
        onClose={() => setViewing(null)}
        fetchFile={model.fetchFile}
        aside={
          viewing ? (
            <StudentDocumentAccessChips doc={model.documents.find((doc) => doc.id === viewing.id) ?? viewing} />
          ) : null
        }
      />
    </>
  );
}
