"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { Check, FileUp, Lock, ShieldCheck, Users, UserRoundCheck, X } from "lucide-react";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { gBtnOutlineSm, gBtnPopSm, G_FOCUS } from "@/components/school-parent/garden/ui";
import {
  BusyLabel,
  GardenField,
  GardenSelect,
  GardenSwitch,
  gInputClass,
} from "@/components/school-admin/garden/kit";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import {
  formatStudentDocumentSize,
  STUDENT_DOCUMENT_CATEGORIES,
  STUDENT_DOCUMENT_CATEGORY_LABELS,
  type StudentDocument,
  type StudentDocumentCategory,
  type StudentDocumentPersonOption,
  type StudentDocumentStaffAccess,
} from "@/lib/student-documents/types";
import {
  STUDENT_DOCUMENT_ACCEPT,
  STUDENT_DOCUMENT_DESCRIPTION_MAX,
  STUDENT_DOCUMENT_TITLE_MAX,
  validateStudentDocumentFile,
} from "@/lib/student-documents/validate";

export type StudentDocumentEditorValues = {
  studentId: string;
  file: File | null;
  title: string;
  description: string;
  category: StudentDocumentCategory;
  familyVisible: boolean;
  staffAccess: StudentDocumentStaffAccess;
  selectedStaffIds: string[];
  notifyFamily: boolean;
};

export type StudentDocumentEditorMode =
  | { kind: "create"; studentId: string | null; studentFirstName?: string }
  | { kind: "edit"; doc: StudentDocument; studentFirstName?: string };

const ACCESS_OPTIONS: {
  key: StudentDocumentStaffAccess;
  label: string;
  icon: typeof Lock;
}[] = [
  { key: "assigned_teachers", label: "Student's teachers", icon: UserRoundCheck },
  { key: "admins_only", label: "Admins only", icon: Lock },
  { key: "all_staff", label: "All staff", icon: Users },
  { key: "selected_staff", label: "Specific staff", icon: ShieldCheck },
];

function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, STUDENT_DOCUMENT_TITLE_MAX);
}

function initialValues(mode: StudentDocumentEditorMode): StudentDocumentEditorValues {
  if (mode.kind === "edit") {
    return {
      studentId: mode.doc.studentId,
      file: null,
      title: mode.doc.title,
      description: mode.doc.description,
      category: mode.doc.category,
      familyVisible: mode.doc.familyVisible,
      staffAccess: mode.doc.staffAccess,
      selectedStaffIds: mode.doc.selectedStaffIds,
      notifyFamily: true,
    };
  }
  return {
    studentId: mode.studentId ?? "",
    file: null,
    title: "",
    description: "",
    category: "education_plan",
    familyVisible: true,
    staffAccess: "assigned_teachers",
    selectedStaffIds: [],
    notifyFamily: true,
  };
}

/**
 * Upload a student document, or change one's title, type, family access and
 * staff access. Admins only. `onSubmit` returns true when saved; the dialog
 * stays open (with what was typed) when it wasn't.
 */
export default function StudentDocumentEditorDialog({
  theme,
  open,
  mode,
  studentOptions,
  studentTeachers,
  staffOptions,
  busy,
  onSubmit,
  onClose,
}: {
  theme: ParentThemeTokens;
  open: boolean;
  mode: StudentDocumentEditorMode;
  /** For the school-wide page: pick the student. Omit when the student is fixed. */
  studentOptions?: StudentDocumentPersonOption[];
  /** The student's teachers, named under "Student's teachers" (null while unknown). */
  studentTeachers: StudentDocumentPersonOption[] | null;
  staffOptions: StudentDocumentPersonOption[];
  busy: boolean;
  onSubmit: (values: StudentDocumentEditorValues) => Promise<boolean>;
  onClose: () => void;
}) {
  // Create uploads reuse one key (`new-null` school-wide, `new-${studentId}` on a
  // student). Reset when the dialog opens, and when an open dialog switches
  // document or student. A failed save stays open, so those choices remain.
  const nextKey = mode.kind === "edit" ? mode.doc.id : `new-${mode.studentId}`;
  const [values, setValues] = useState(() => initialValues(mode));
  const [errors, setErrors] = useState<Partial<Record<"file" | "title" | "studentId" | "staff", string>>>({});
  const [dragOver, setDragOver] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevKey, setPrevKey] = useState(nextKey);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseId = useId().replace(/:/g, "");

  if (open !== prevOpen || (open && nextKey !== prevKey)) {
    setPrevOpen(open);
    setPrevKey(nextKey);
    if (open) {
      setValues(initialValues(mode));
      setErrors({});
      setDragOver(false);
    }
  }

  const isCreate = mode.kind === "create";
  const set = <K extends keyof StudentDocumentEditorValues>(key: K, value: StudentDocumentEditorValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const pickFile = (file: File | null | undefined) => {
    if (!file) return;
    const problem = validateStudentDocumentFile(file);
    setErrors((current) => ({ ...current, file: problem ?? undefined }));
    if (problem) return;
    setValues((current) => ({
      ...current,
      file,
      title: current.title.trim() ? current.title : titleFromFileName(file.name),
    }));
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragOver(false);
    pickFile(event.dataTransfer.files?.[0]);
  };

  // Shared before? Then turning family access back on won't notify again.
  const everShared = mode.kind === "edit" && Boolean(mode.doc.sharedWithFamilyAt);
  const showNotify = values.familyVisible && !everShared && !(mode.kind === "edit" && mode.doc.familyVisible);

  const submit = async () => {
    const nextErrors: typeof errors = {};
    if (isCreate && !values.file) nextErrors.file = "Choose a file to upload.";
    if (!values.title.trim()) nextErrors.title = "Give the document a title.";
    if (studentOptions && !values.studentId) nextErrors.studentId = "Choose a student.";
    if (values.staffAccess === "selected_staff" && values.selectedStaffIds.length === 0) {
      nextErrors.staff = "Pick at least one staff member.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    await onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() });
  };

  const firstName = mode.studentFirstName?.trim() || "the student";
  const teacherNames = studentTeachers?.map((teacher) => teacher.name).join(", ") ?? "";
  const accessHint: Record<StudentDocumentStaffAccess, string> = {
    assigned_teachers: studentTeachers
      ? teacherNames
        ? `${teacherNames}, plus school admins.`
        : `${firstName} has no assigned or lead teacher yet, so only admins can see it for now.`
      : "The student's assigned and lead classroom teachers, plus school admins.",
    admins_only: "Only school admins can open it.",
    all_staff: "Everyone on staff at the school can open it.",
    selected_staff: "Only the staff members you pick, plus school admins.",
  };

  return (
    <GDialog
      theme={theme}
      open={open}
      onClose={onClose}
      closeDisabled={busy}
      size="lg"
      title={isCreate ? "Upload a document" : "Document access"}
      description={
        isCreate
          ? `Attach a file to ${firstName}'s record and choose who can see it.`
          : `Change who can see “${mode.doc.title}”.`
      }
      icon={<FileUp className="h-5 w-5" aria-hidden />}
      data-testid="student-document-editor"
      footerBordered
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <button type="button" className={gBtnOutlineSm} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={gBtnPopSm}
            onClick={() => void submit()}
            disabled={busy}
            aria-busy={busy || undefined}
            data-testid="student-document-save"
          >
            <BusyLabel busy={busy} busyLabel={isCreate ? "Uploading…" : "Saving…"}>
              {isCreate ? "Upload document" : "Save changes"}
            </BusyLabel>
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {studentOptions ? (
          <GardenField id={`${baseId}-student`} label="Student" required error={errors.studentId}>
            <GardenSelect
              id={`${baseId}-student`}
              value={values.studentId}
              onChange={(value) => set("studentId", value)}
              placeholder="Choose a student"
              options={studentOptions.map((option) => ({ value: option.id, label: option.name }))}
              error={errors.studentId}
            />
          </GardenField>
        ) : null}

        {isCreate ? (
          <div>
            <span className="mb-1.5 block text-[13px] font-extrabold text-[var(--sf-ink)]">
              File<span className="ml-0.5 text-[var(--sf-clay-deep)]" aria-hidden>*</span>
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept={STUDENT_DOCUMENT_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              data-testid="student-document-file-input"
              onChange={(event) => {
                pickFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            {values.file ? (
              <div className="flex items-center gap-3 rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/15 bg-white px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sf-mint)]">
                  <Check className="h-5 w-5 text-[var(--sf-forest)]" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-[14px] font-extrabold text-[var(--sf-ink)]">{values.file.name}</p>
                  <p className="m-0 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                    {formatStudentDocumentSize(values.file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--sf-ink)]/60 hover:bg-[var(--sf-ink)]/5 ${G_FOCUS}`}
                  onClick={() => set("file", null)}
                  aria-label="Remove file"
                  disabled={busy}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                aria-describedby={errors.file ? `${baseId}-file-error` : undefined}
                className={`flex w-full flex-col items-center gap-2 rounded-[18px] border-2 border-dashed px-5 py-7 text-center transition-colors ${
                  dragOver
                    ? "border-[var(--sf-clay)] bg-[var(--sf-accent-wash)]"
                    : "border-[var(--sf-ink)]/20 bg-[var(--sf-paper)] hover:border-[var(--sf-ink)]/40"
                } ${G_FOCUS}`}
              >
                <FileUp className="h-6 w-6 text-[var(--sf-ink)]/60" aria-hidden />
                <span className="text-[14px] font-extrabold text-[var(--sf-ink)]">
                  Drop a file here, or choose one
                </span>
                <span className="text-[12.5px] font-semibold text-[var(--sf-soft)]">PDF, Word, JPG or PNG · up to 20 MB</span>
              </button>
            )}
            {errors.file ? (
              <p id={`${baseId}-file-error`} role="alert" className="m-0 mt-1.5 text-[12.5px] font-bold text-[#9a3422]">
                {errors.file}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <GardenField
            id={`${baseId}-title`}
            label="Title"
            required
            error={errors.title}
            counter={values.title.length > STUDENT_DOCUMENT_TITLE_MAX - 40 ? { value: values.title.length, max: STUDENT_DOCUMENT_TITLE_MAX } : undefined}
          >
            <input
              id={`${baseId}-title`}
              value={values.title}
              maxLength={STUDENT_DOCUMENT_TITLE_MAX}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Fall personalized education plan"
              className={gInputClass(errors.title)}
              data-testid="student-document-title"
            />
          </GardenField>
          <GardenField id={`${baseId}-category`} label="Type">
            <GardenSelect
              id={`${baseId}-category`}
              value={values.category}
              onChange={(value) => set("category", value as StudentDocumentCategory)}
              options={STUDENT_DOCUMENT_CATEGORIES.map((category) => ({
                value: category,
                label: STUDENT_DOCUMENT_CATEGORY_LABELS[category],
              }))}
            />
          </GardenField>
        </div>

        <GardenField
          id={`${baseId}-note`}
          label="Note"
          optional
          hint="Shown with the document, to the family and staff who can see it."
        >
          <textarea
            id={`${baseId}-note`}
            value={values.description}
            maxLength={STUDENT_DOCUMENT_DESCRIPTION_MAX}
            rows={2}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Goals for the fall term. We'll review it together at conferences."
            className={`${gInputClass(null)} min-h-[72px] resize-y`}
          />
        </GardenField>

        <div className="flex flex-col gap-3 rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-paper)] p-4">
          <GardenSwitch
            checked={values.familyVisible}
            onChange={(next) => set("familyVisible", next)}
            label="Family can see this"
            description={
              values.familyVisible
                ? `${firstName === "the student" ? "The family" : `${firstName}'s family`} can open it in the parent portal and mark it as read.`
                : "Hidden from the family. Turn this on to share it with them."
            }
            data-testid="student-document-family-switch"
          />
          {showNotify ? (
            <label className="flex cursor-pointer items-start gap-2.5 border-t border-[var(--sf-ink)]/10 pt-3">
              <input
                type="checkbox"
                checked={values.notifyFamily}
                onChange={(event) => set("notifyFamily", event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--sf-clay)]"
                data-testid="student-document-notify"
              />
              <span>
                <span className="block text-[13.5px] font-extrabold text-[var(--sf-ink)]">Notify the family</span>
                <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                  They get a portal notification and an email with a link to it.
                </span>
              </span>
            </label>
          ) : null}
        </div>

        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-1.5 block text-[13px] font-extrabold text-[var(--sf-ink)]">Who on staff can see this</legend>
          <div role="radiogroup" aria-label="Who on staff can see this" className="grid gap-2 sm:grid-cols-2">
            {ACCESS_OPTIONS.map((option) => {
              const selected = values.staffAccess === option.key;
              const Icon = option.icon;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => set("staffAccess", option.key)}
                  data-testid={`student-document-access-${option.key}`}
                  className={`flex items-center gap-2.5 rounded-[14px] border-[1.5px] px-3.5 py-2.5 text-left text-[13.5px] font-extrabold transition-colors ${
                    selected
                      ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)] text-[var(--sf-ink)]"
                      : "border-[var(--sf-ink)]/15 bg-white text-[var(--sf-ink)]/75 hover:border-[var(--sf-ink)]/35"
                  } ${G_FOCUS}`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {option.label}
                  {selected ? <Check className="ml-auto h-4 w-4" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
          <p className="m-0 mt-2 text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
            {accessHint[values.staffAccess]}
          </p>

          {values.staffAccess === "selected_staff" ? (
            <div className="mt-3">
              {staffOptions.length === 0 ? (
                <p className="m-0 text-[13px] font-semibold text-[var(--sf-soft)]">No staff members yet.</p>
              ) : (
                <ul
                  className="m-0 grid max-h-[220px] list-none gap-1 overflow-y-auto rounded-[14px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-1.5 sm:grid-cols-2"
                  aria-label="Staff who can see this"
                >
                  {staffOptions.map((staff) => {
                    const checked = values.selectedStaffIds.includes(staff.id);
                    return (
                      <li key={staff.id}>
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13.5px] font-bold text-[var(--sf-ink)] hover:bg-[var(--sf-accent-wash)]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              set(
                                "selectedStaffIds",
                                event.target.checked
                                  ? [...values.selectedStaffIds, staff.id]
                                  : values.selectedStaffIds.filter((id) => id !== staff.id),
                              )
                            }
                            className="h-4 w-4 accent-[var(--sf-clay)]"
                          />
                          <span className="truncate">{staff.name}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {errors.staff ? (
                <p role="alert" className="m-0 mt-1.5 text-[12.5px] font-bold text-[#9a3422]">
                  {errors.staff}
                </p>
              ) : null}
            </div>
          ) : null}
        </fieldset>
      </div>
    </GDialog>
  );
}
