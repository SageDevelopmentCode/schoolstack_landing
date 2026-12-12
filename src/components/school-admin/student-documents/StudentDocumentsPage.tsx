"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, FileText, Upload } from "lucide-react";
import { GCard, GChip, GSkeleton, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  GardenEmptyState,
  GardenFilterChips,
  GardenLoadError,
  GardenSelect,
  GardenStatTiles,
} from "@/components/school-admin/garden/kit";
import { G_TABLE, G_TD, G_TH, GardenRefetchVeil, GardenSearchInput, gRowClass } from "@/components/school-admin/garden/blocks";
import { studentDocumentReadLabel } from "@/components/school-admin/students/documents/AdminStudentDocumentRow";
import StudentDocumentEditorDialog from "@/components/school-admin/students/documents/StudentDocumentEditorDialog";
import {
  formatStudentDocumentDate,
  StudentDocumentFileIcon,
} from "@/components/student-documents/StudentDocumentViewer";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { buildParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import { adminStudentDocumentsHref } from "@/lib/student-documents/links";
import {
  STUDENT_DOCUMENT_CATEGORIES,
  STUDENT_DOCUMENT_CATEGORY_LABELS,
  studentDocumentCategoryLabel,
  studentDocumentStaffAccessLabel,
  type SchoolStudentDocument,
  type StudentDocumentCategory,
} from "@/lib/student-documents/types";
import { useSchoolStudentDocumentsModel, type SchoolDocumentsFilter } from "./useSchoolStudentDocumentsModel";

const HEADINGS = ["Student", "Document", "Family", "Staff", "Uploaded"];

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * My School → Student documents. Every file attached to a student, who can
 * see it, and whether the family has read it. A row opens that student's
 * drawer on its Documents tab, where access is changed.
 */
export default function StudentDocumentsPage({
  organizationId,
  slug,
  branding,
}: {
  organizationId: string;
  slug: string;
  branding: OrganizationBranding;
}) {
  const theme = useMemo(() => buildParentThemeTokens(branding), [branding]);
  const model = useSchoolStudentDocumentsModel({ slug, organizationId });
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const studentsPath = schoolAdminPath(slug, "my_school", "students");
  const { counts } = model;

  const subtitle = !model.loaded
    ? "Education plans, evaluations and reports attached to each student."
    : counts.active === 0
      ? "Upload a file to a student's record and choose whether the family and which staff can see it."
      : [
          `${plural(counts.active, "document")} for ${plural(counts.students, "student")}`,
          counts.unread > 0 ? `${counts.unread} not read by the family yet` : counts.shared > 0 ? "families have read everything shared" : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const openStudent = (doc: SchoolStudentDocument) => router.push(adminStudentDocumentsHref(studentsPath, doc.studentId));

  return (
    <AdminGardenPage
      theme={theme}
      data-testid="admin-student-documents-page"
      overlays={
        <StudentDocumentEditorDialog
          theme={theme}
          open={uploadOpen}
          mode={{ kind: "create", studentId: null }}
          studentOptions={model.students}
          studentTeachers={null}
          staffOptions={model.staffOptions}
          busy={model.uploading}
          onClose={() => setUploadOpen(false)}
          onSubmit={async (values) => {
            const ok = await model.upload(values);
            if (ok) setUploadOpen(false);
            return ok;
          }}
        />
      }
    >
      <AdminGardenPageHeader
        kicker="My school"
        title={
          <>
            Student <span className="text-[var(--sf-clay)]">documents</span>
          </>
        }
        subtitle={subtitle}
        refresh={
          model.loaded
            ? {
                onRefresh: () => void model.load({ announce: true }),
                refreshing: model.refreshing,
                lastUpdatedAt: model.lastUpdatedAt,
                label: "Refresh student documents",
              }
            : undefined
        }
        actions={
          <button
            type="button"
            className={gBtnPopSm}
            onClick={() => setUploadOpen(true)}
            disabled={!model.loaded || model.students.length === 0}
            data-testid="student-documents-page-upload"
          >
            <Upload className="h-4 w-4" aria-hidden />
            Upload document
          </button>
        }
      />

      {model.loaded && counts.active + counts.archived > 0 ? (
        <GardenStatTiles
          ariaLabel="Student documents at a glance"
          stats={[
            {
              id: "active",
              label: "Documents",
              value: counts.active,
              accent: "forest",
              onClick: () => model.setFilter("active"),
              active: model.filter === "active",
            },
            {
              id: "unread",
              label: "Not read yet",
              value: counts.unread,
              accent: "gold",
              onClick: () => model.setFilter("unread"),
              active: model.filter === "unread",
              hint: "Shared, no family read receipt",
            },
            {
              id: "hidden",
              label: "Hidden from family",
              value: counts.hidden,
              accent: "berry",
              onClick: () => model.setFilter("hidden"),
              active: model.filter === "hidden",
            },
          ]}
        />
      ) : null}

      <DocumentsTableCard model={model} onOpen={openStudent} onUpload={() => setUploadOpen(true)} studentsPath={studentsPath} />
    </AdminGardenPage>
  );
}

function DocumentsTableCard({
  model,
  onOpen,
  onUpload,
  studentsPath,
}: {
  model: ReturnType<typeof useSchoolStudentDocumentsModel>;
  onOpen: (doc: SchoolStudentDocument) => void;
  onUpload: () => void;
  studentsPath: string;
}) {
  if (model.loading) {
    return (
      <GCard index={2}>
        <div className="flex flex-col gap-2" role="status" aria-live="polite">
          <span className="sr-only">Loading student documents</span>
          <GSkeleton className="h-11 w-full max-w-sm !rounded-[14px]" />
          {Array.from({ length: 5 }).map((_, i) => (
            <GSkeleton key={i} className="h-[58px] !rounded-[14px]" />
          ))}
        </div>
      </GCard>
    );
  }
  if (model.error) {
    return (
      <GardenLoadError
        title="Student documents didn't load"
        description={model.error}
        onRetry={() => void model.load()}
        retrying={model.loading}
      />
    );
  }

  const { counts } = model;
  if (counts.active + counts.archived === 0) {
    return (
      <GCard index={2} kicker="Records" title="No student documents yet">
        <GardenEmptyState
          icon={FileText}
          title="Nothing uploaded yet"
          description="Add an education plan, evaluation or progress report to a student's record. You can also upload from a student's profile in My Students."
          data-testid="student-documents-page-empty"
          action={
            model.students.length > 0 ? (
              <button type="button" className={gLinkSm} onClick={onUpload}>
                Upload the first document
              </button>
            ) : (
              <a href={studentsPath} className={gLinkSm}>
                Go to My Students
              </a>
            )
          }
        />
      </GCard>
    );
  }

  const filterOptions: { key: SchoolDocumentsFilter; label: string; count?: number }[] = [
    { key: "active", label: "All", count: counts.active },
    ...(counts.unread > 0 ? [{ key: "unread" as const, label: "Not read yet", count: counts.unread }] : []),
    ...(counts.hidden > 0 ? [{ key: "hidden" as const, label: "Hidden from family", count: counts.hidden }] : []),
    ...(counts.archived > 0 ? [{ key: "archived" as const, label: "Archived", count: counts.archived }] : []),
  ];
  const shown = model.filtered;

  return (
    <GCard
      index={2}
      kicker="Records"
      title="All student documents"
      action={
        <span className="text-[12.5px] font-bold tabular-nums text-[var(--sf-soft)]" aria-live="polite">
          {shown.length} shown
        </span>
      }
      data-testid="student-documents-table"
    >
      <div className="mb-4 flex flex-col gap-3 border-b-[1.5px] border-dashed border-[var(--sf-ink)]/12 pb-4 xl:flex-row xl:items-center xl:justify-between">
        <GardenFilterChips
          options={filterOptions}
          value={model.filter}
          onChange={(key) => model.setFilter(key as SchoolDocumentsFilter)}
          ariaLabel="Filter documents"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-[190px]">
            <GardenSelect
              value={model.category}
              onChange={(value) => model.setCategory(value as StudentDocumentCategory | "all")}
              aria-label="Document type"
              options={[
                { value: "all", label: "All types" },
                ...STUDENT_DOCUMENT_CATEGORIES.map((category) => ({
                  value: category,
                  label: STUDENT_DOCUMENT_CATEGORY_LABELS[category],
                })),
              ]}
            />
          </div>
          <GardenSearchInput
            value={model.search}
            onChange={model.setSearch}
            placeholder="Search students or documents"
            label="Search documents"
            className="w-full sm:w-[280px]"
          />
        </div>
      </div>

      {model.refreshError ? (
        <div className="mb-4">
          <GardenLoadError
            title="Couldn't update the list"
            description={`${model.refreshError} You're seeing the last documents that loaded.`}
            onRetry={() => void model.load()}
            retrying={model.refreshing}
          />
        </div>
      ) : null}

      {shown.length === 0 ? (
        <div className="rounded-[16px] bg-[var(--sf-paper)] p-4 text-[13.5px] font-semibold text-[var(--sf-soft)]">
          No documents match {model.search.trim() ? <>&ldquo;{model.search.trim()}&rdquo;</> : "these filters"}.{" "}
          <button
            type="button"
            className={gLinkSm}
            onClick={() => {
              model.setSearch("");
              model.setCategory("all");
              model.setFilter("active");
            }}
          >
            Show all documents
          </button>
        </div>
      ) : (
        <GardenRefetchVeil active={model.refreshing}>
          {/* Phones: one tappable card per document */}
          <ul className="m-0 flex list-none flex-col gap-2 p-0 lg:hidden">
            {shown.map((doc) => {
              const readLabel = studentDocumentReadLabel(doc);
              return (
                <li key={doc.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(doc)}
                    className={`flex w-full flex-col gap-2 rounded-[16px] border-[1.5px] px-3.5 py-3 text-left transition-colors ${
                      model.flashKey === doc.id
                        ? "border-[var(--sf-forest)]/40 bg-[var(--sf-mint)]"
                        : "border-[var(--sf-ink)]/10 bg-white"
                    } focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[14.5px] font-extrabold text-[var(--sf-ink)]">{doc.title}</span>
                        <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                          {doc.studentName} · {studentDocumentCategoryLabel(doc.category)}
                        </span>
                      </span>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--sf-ink)]/40" aria-hidden />
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      <GChip tone={doc.familyVisible ? "success" : "neutral"}>
                        {doc.familyVisible ? "Family can see" : "Hidden from family"}
                      </GChip>
                      {readLabel ? (
                        <GChip tone={doc.acknowledgements.length > 0 ? "success" : "warning"}>{readLabel}</GChip>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Desktop (the admin sidebar leaves too little room for a table below lg) */}
          <div className="-mx-1 hidden overflow-x-auto lg:block">
            <table className={`${G_TABLE} min-w-[720px]`}>
              <thead>
                <tr>
                  {HEADINGS.map((heading) => (
                    <th key={heading} scope="col" className={G_TH}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((doc) => {
                  const readLabel = studentDocumentReadLabel(doc);
                  return (
                    <tr
                      key={doc.id}
                      tabIndex={0}
                      onClick={() => onOpen(doc)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onOpen(doc);
                        }
                      }}
                      aria-label={`Open ${doc.studentName}'s documents`}
                      data-testid="student-documents-row"
                      className={gRowClass({ interactive: true, flashed: model.flashKey === doc.id })}
                    >
                      <td className={G_TD}>
                        <span className="block whitespace-nowrap text-[14px] font-extrabold text-[var(--sf-ink)]">{doc.studentName}</span>
                      </td>
                      <td className={G_TD}>
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--sf-sky)] text-[var(--sf-ink)]/70"
                          >
                            <StudentDocumentFileIcon doc={doc} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[18rem] truncate text-[13.5px] font-extrabold text-[var(--sf-ink)]">
                              {doc.title}
                            </span>
                            <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">
                              {studentDocumentCategoryLabel(doc.category)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className={G_TD}>
                        {doc.familyVisible && readLabel ? (
                          <GChip tone={doc.acknowledgements.length > 0 ? "success" : "warning"}>{readLabel}</GChip>
                        ) : (
                          <GChip tone="neutral">Hidden</GChip>
                        )}
                      </td>
                      <td className={`${G_TD} text-[13px] font-bold text-[var(--sf-ink)]/75`}>
                        {studentDocumentStaffAccessLabel(doc.staffAccess, doc.selectedStaffIds.length)}
                      </td>
                      <td className={`${G_TD} whitespace-nowrap text-[13px] font-semibold tabular-nums text-[var(--sf-soft)]`}>
                        {formatStudentDocumentDate(doc.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GardenRefetchVeil>
      )}
    </GCard>
  );
}
