"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, FileText } from "lucide-react";
import DetailPanelSection from "@/components/school-admin/admissions/DetailPanelSection";
import DetailPanelSectionGroup from "@/components/school-admin/admissions/DetailPanelSectionGroup";
import { GardenEmptyState, GardenLoadError } from "@/components/school-admin/garden/kit";
import { GChip, GSkeleton, gBtnOutlineSm } from "@/components/school-parent/garden/ui";
import StudentDocumentViewer, {
  formatStudentDocumentDate,
  StudentDocumentFileIcon,
  studentDocumentMetaLine,
} from "@/components/student-documents/StudentDocumentViewer";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import {
  fetchTeacherStudentDocuments,
  teacherStudentDocumentFileFetcher,
} from "@/lib/student-documents/client";
import type { TeacherStudentDocument } from "@/lib/student-documents/types";

/**
 * Staff student drawer → Documents (read-only). Lists only the files the
 * school shared with this staff member; access is managed by admins.
 */
export default function TeacherStudentDocumentsTab({
  organizationId,
  studentId,
  studentFirstName,
  theme,
  C,
}: {
  organizationId: string;
  studentId: string;
  studentFirstName: string;
  theme: ParentThemeTokens;
  C: AdminThemeTokens;
}) {
  const [documents, setDocuments] = useState<TeacherStudentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<TeacherStudentDocument | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchTeacherStudentDocuments(organizationId, studentId);
      if (id !== requestId.current) return;
      setDocuments(payload.documents);
    } catch (loadError) {
      if (id !== requestId.current) return;
      setError(loadError instanceof Error ? loadError.message : "Failed to load documents.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [organizationId, studentId]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const fetchFile = useMemo(
    () => teacherStudentDocumentFileFetcher(organizationId, studentId),
    [organizationId, studentId],
  );

  return (
    <>
      <DetailPanelSectionGroup C={C}>
        <DetailPanelSection
          C={C}
          title="Documents"
          description={`Files the school shared with you about ${studentFirstName}, like an education plan.`}
        >
          <div className="flex flex-col gap-3" data-testid="teacher-student-documents">
            {loading ? (
              <div className="flex flex-col gap-2" role="status" aria-live="polite">
                <span className="sr-only">Loading documents</span>
                <GSkeleton className="h-[72px] !rounded-[16px]" />
                <GSkeleton className="h-[72px] !rounded-[16px]" />
              </div>
            ) : error ? (
              <GardenLoadError title="Documents didn't load" description={error} onRetry={() => void load()} />
            ) : documents.length === 0 ? (
              <GardenEmptyState
                icon={FileText}
                title={`No documents shared for ${studentFirstName}`}
                description="When the school shares a plan or report with you, it shows up here."
                data-testid="teacher-student-documents-empty"
              />
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center gap-3 rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white px-3.5 py-3"
                    data-testid={`teacher-student-document-${doc.id}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-sky)] text-[var(--sf-ink)]/75">
                      <StudentDocumentFileIcon doc={doc} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[14.5px] font-extrabold text-[var(--sf-ink)]">{doc.title}</span>
                        <GChip tone={doc.familyVisible ? "success" : "neutral"}>
                          {doc.familyVisible ? "Family can see" : "Staff only"}
                        </GChip>
                      </div>
                      <div className="mt-0.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                        {studentDocumentMetaLine(doc)}
                        {` · Added ${formatStudentDocumentDate(doc.createdAt)}`}
                        {doc.uploadedByName ? ` by ${doc.uploadedByName}` : ""}
                      </div>
                      {doc.description ? (
                        <p className="m-0 mt-1 text-[13px] font-semibold text-[var(--sf-ink)]/80">{doc.description}</p>
                      ) : null}
                    </div>
                    <button type="button" className={gBtnOutlineSm} onClick={() => setViewing(doc)}>
                      Open
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DetailPanelSection>
      </DetailPanelSectionGroup>

      <StudentDocumentViewer
        theme={theme}
        open={viewing !== null}
        doc={viewing}
        onClose={() => setViewing(null)}
        fetchFile={fetchFile}
      />
    </>
  );
}
