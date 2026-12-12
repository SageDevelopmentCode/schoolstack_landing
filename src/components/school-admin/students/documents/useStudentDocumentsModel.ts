"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NOT_SAVED, useAdminAction } from "@/components/school-admin/garden/useAdminAction";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import {
  adminStudentDocumentFileFetcher,
  fetchAdminStudentDocuments,
  updateAdminStudentDocument,
  uploadAdminStudentDocument,
} from "@/lib/student-documents/client";
import type {
  StudentDocument,
  StudentDocumentPatch,
  StudentDocumentPersonOption,
} from "@/lib/student-documents/types";
import type { StudentDocumentEditorValues } from "./StudentDocumentEditorDialog";

/** What the toast says the family can now do. */
export function familyOutcome(doc: StudentDocument, notified: boolean, familyLabel: string): string {
  if (!doc.familyVisible) return `${familyLabel} can't see it.`;
  return notified ? `${familyLabel} can see it and was notified.` : `${familyLabel} can see it.`;
}

/**
 * One student's documents in the admin drawer: load (with error + retry),
 * upload, change access, archive with Undo. Every write follows the Garden
 * feedback contract through `useAdminAction`.
 */
export function useStudentDocumentsModel({
  slug,
  organizationId,
  studentId,
  studentFirstName,
  enabled = true,
  onCountChange,
}: {
  slug: string;
  organizationId: string;
  studentId: string;
  studentFirstName: string;
  enabled?: boolean;
  onCountChange?: (activeCount: number) => void;
}) {
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [studentTeachers, setStudentTeachers] = useState<StudentDocumentPersonOption[] | null>(null);
  const [staffOptions, setStaffOptions] = useState<StudentDocumentPersonOption[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const action = useAdminAction();
  const requestId = useRef(0);
  const onCountChangeRef = useRef(onCountChange);
  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  const familyLabel = `${studentFirstName}'s family`;
  const fetchFile = useMemo(() => adminStudentDocumentFileFetcher(slug, studentId), [slug, studentId]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchAdminStudentDocuments(slug, studentId);
      if (id !== requestId.current) return;
      setDocuments(payload.documents);
      setStudentTeachers(payload.studentTeachers);
      setStaffOptions(payload.staffOptions);
    } catch (err) {
      if (id !== requestId.current) return;
      void reportPortalOperationalError(
        "school_admin",
        { organizationId, operation: "student_documents.load", error: "" },
        err,
      );
      setError(err instanceof Error ? err.message : "Failed to load documents.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [organizationId, slug, studentId]);

  useEffect(() => {
    if (!enabled) return;
    queueMicrotask(() => {
      void load();
    });
  }, [enabled, load]);

  const activeDocuments = useMemo(() => documents.filter((doc) => !doc.archivedAt), [documents]);
  const archivedDocuments = useMemo(() => documents.filter((doc) => doc.archivedAt), [documents]);

  useEffect(() => {
    if (!loading && !error) onCountChangeRef.current?.(activeDocuments.length);
  }, [activeDocuments.length, error, loading]);

  const replace = useCallback((doc: StudentDocument) => {
    setDocuments((current) => {
      const exists = current.some((entry) => entry.id === doc.id);
      return exists ? current.map((entry) => (entry.id === doc.id ? doc : entry)) : [doc, ...current];
    });
  }, []);

  /** Returns true when uploaded (the dialog closes only then). */
  const upload = useCallback(
    async (values: StudentDocumentEditorValues): Promise<boolean> => {
      if (!values.file) return false;
      const file = values.file;
      const result = await action.run(
        async () => {
          try {
            return await uploadAdminStudentDocument(
              slug,
              studentId,
              {
                title: values.title,
                description: values.description,
                category: values.category,
                familyVisible: values.familyVisible,
                staffAccess: values.staffAccess,
                selectedStaffIds: values.selectedStaffIds,
                notifyFamily: values.notifyFamily,
              },
              file,
            );
          } catch (err) {
            void reportPortalOperationalError(
              "school_admin",
              { organizationId, operation: "student_documents.upload", error: "" },
              err,
            );
            throw err;
          }
        },
        {
          key: "student-document-upload",
          id: `student-document-upload-${studentId}`,
          retry: false,
          success: ({ document, notified }) => ({
            title: `“${document.title}” is on ${studentFirstName}'s record.`,
            description: familyOutcome(document, notified, familyLabel),
          }),
          error: {
            title: "Couldn't upload the document.",
            description: "Nothing was uploaded. Your choices are still in the form.",
            fallback: "Failed to upload the document.",
          },
        },
      );
      if (!result.ok) return false;
      replace(result.result.document);
      action.flash(result.result.document.id);
      return true;
    },
    [action, familyLabel, organizationId, replace, slug, studentFirstName, studentId],
  );

  const patch = useCallback(
    async (
      doc: StudentDocument,
      changes: StudentDocumentPatch & { notifyFamily?: boolean },
      copy: {
        success: (next: StudentDocument, notified: boolean) => { title: string; description?: string };
        error: string;
        successAction?: { label: string; onClick: () => void };
      },
    ): Promise<boolean> => {
      const run = () =>
        updateAdminStudentDocument(slug, studentId, doc.id, changes).catch((err: unknown) => {
          void reportPortalOperationalError(
            "school_admin",
            { organizationId, operation: "student_documents.update", error: "" },
            err,
          );
          throw err;
        });
      const result = await action.run(
        async () => {
          const response = await run();
          replace(response.document);
          return response;
        },
        {
          key: `student-document-${doc.id}`,
          id: `student-document-${doc.id}`,
          flashKey: doc.id,
          success: ({ document, notified }) => copy.success(document, notified),
          successAction: copy.successAction,
          error: { title: copy.error, description: NOT_SAVED, fallback: copy.error },
        },
      );
      return result.ok;
    },
    [action, organizationId, replace, slug, studentId],
  );

  const saveAccess = useCallback(
    (doc: StudentDocument, values: StudentDocumentEditorValues) =>
      patch(
        doc,
        {
          title: values.title,
          description: values.description,
          category: values.category,
          familyVisible: values.familyVisible,
          staffAccess: values.staffAccess,
          selectedStaffIds: values.selectedStaffIds,
          notifyFamily: values.notifyFamily,
        },
        {
          success: (next, notified) => ({
            title: `Saved “${next.title}”.`,
            description: familyOutcome(next, notified, familyLabel),
          }),
          error: `Couldn't save “${doc.title}”.`,
        },
      ),
    [familyLabel, patch],
  );

  const restore = useCallback(
    (doc: StudentDocument): Promise<boolean> =>
      patch(
        doc,
        { archived: false },
        {
          success: (next) => ({
            title: `“${next.title}” is back.`,
            description: familyOutcome(next, false, familyLabel),
          }),
          error: `Couldn't restore “${doc.title}”.`,
        },
      ),
    [familyLabel, patch],
  );

  const setArchived = useCallback(
    (doc: StudentDocument, archived: boolean): Promise<boolean> =>
      archived
        ? patch(
            doc,
            { archived: true },
            {
              success: (next) => ({
                title: `Archived “${next.title}”.`,
                description: "The family and staff can't see it any more. You still can, under Archived.",
              }),
              error: `Couldn't archive “${doc.title}”.`,
              successAction: { label: "Undo", onClick: () => void restore(doc) },
            },
          )
        : restore(doc),
    [patch, restore],
  );

  return {
    documents,
    activeDocuments,
    archivedDocuments,
    studentTeachers,
    staffOptions,
    loading,
    error,
    load,
    showArchived,
    setShowArchived,
    upload,
    saveAccess,
    setArchived,
    fetchFile,
    pendingKey: action.pendingKey,
    flashKey: action.lastSavedKey,
    uploading: action.pendingKey === "student-document-upload",
  };
}

export type StudentDocumentsModel = ReturnType<typeof useStudentDocumentsModel>;
