"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAdminAction } from "@/components/school-admin/garden/useAdminAction";
import { familyOutcome } from "@/components/school-admin/students/documents/useStudentDocumentsModel";
import type { StudentDocumentEditorValues } from "@/components/school-admin/students/documents/StudentDocumentEditorDialog";
import { adminToast } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { fetchSchoolStudentDocuments, uploadAdminStudentDocument } from "@/lib/student-documents/client";
import type {
  SchoolStudentDocument,
  StudentDocumentCategory,
  StudentDocumentPersonOption,
} from "@/lib/student-documents/types";

export type SchoolDocumentsFilter = "active" | "unread" | "hidden" | "archived";

export function isAwaitingFamilyRead(doc: SchoolStudentDocument): boolean {
  return !doc.archivedAt && doc.familyVisible && doc.acknowledgements.length === 0;
}

/**
 * My School → Student documents: every document at the school, filters,
 * search, and uploading for any enrolled student.
 */
export function useSchoolStudentDocumentsModel({ slug, organizationId }: { slug: string; organizationId: string }) {
  const [documents, setDocuments] = useState<SchoolStudentDocument[]>([]);
  const [staffOptions, setStaffOptions] = useState<StudentDocumentPersonOption[]>([]);
  const [students, setStudents] = useState<StudentDocumentPersonOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() => Date.now());
  const [filter, setFilter] = useState<SchoolDocumentsFilter>("active");
  const [category, setCategory] = useState<StudentDocumentCategory | "all">("all");
  const [search, setSearch] = useState("");
  const action = useAdminAction();
  const requestId = useRef(0);
  const loadedRef = useRef(false);

  const load = useCallback(
    async ({ announce = false }: { announce?: boolean } = {}) => {
      const id = ++requestId.current;
      if (loadedRef.current) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const payload = await fetchSchoolStudentDocuments(slug);
        if (id !== requestId.current) return;
        setDocuments(payload.documents);
        setStaffOptions(payload.staffOptions);
        setStudents(payload.students);
        setRefreshError(null);
        setLoaded(true);
        loadedRef.current = true;
        setLastUpdatedAt(Date.now());
        if (announce) adminToast.success("Student documents updated.", { id: "student-documents-refresh" });
      } catch (err) {
        if (id !== requestId.current) return;
        void reportPortalOperationalError(
          "school_admin",
          { organizationId, operation: "student_documents.load_school", error: "" },
          err,
        );
        const message = err instanceof Error ? err.message : "Failed to load student documents.";
        if (loadedRef.current) setRefreshError(message);
        else setError(message);
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [organizationId, slug],
  );

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const counts = useMemo(() => {
    const active = documents.filter((doc) => !doc.archivedAt);
    return {
      active: active.length,
      shared: active.filter((doc) => doc.familyVisible).length,
      unread: active.filter(isAwaitingFamilyRead).length,
      hidden: active.filter((doc) => !doc.familyVisible).length,
      archived: documents.length - active.length,
      students: new Set(active.map((doc) => doc.studentId)).size,
    };
  }, [documents]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filter === "archived" ? !doc.archivedAt : doc.archivedAt) return false;
      if (filter === "unread" && !isAwaitingFamilyRead(doc)) return false;
      if (filter === "hidden" && doc.familyVisible) return false;
      if (category !== "all" && doc.category !== category) return false;
      if (!query) return true;
      return [doc.title, doc.studentName, doc.familyName ?? "", doc.fileName].some((value) =>
        value.toLowerCase().includes(query),
      );
    });
  }, [category, documents, filter, search]);

  /** Upload for any student. Returns true when saved (the dialog closes only then). */
  const upload = useCallback(
    async (values: StudentDocumentEditorValues): Promise<boolean> => {
      const file = values.file;
      if (!file || !values.studentId) return false;
      const student = students.find((option) => option.id === values.studentId);
      const studentName = student?.name ?? "Student";
      const firstName = studentName.split(" ")[0] || studentName;
      const result = await action.run(
        () =>
          uploadAdminStudentDocument(
            slug,
            values.studentId,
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
          ).catch((err: unknown) => {
            void reportPortalOperationalError(
              "school_admin",
              { organizationId, operation: "student_documents.upload", error: "" },
              err,
            );
            throw err;
          }),
        {
          key: "school-student-document-upload",
          id: "school-student-document-upload",
          retry: false,
          success: ({ document, notified }) => ({
            title: `“${document.title}” is on ${firstName}'s record.`,
            description: familyOutcome(document, notified, `${firstName}'s family`),
          }),
          error: {
            title: "Couldn't upload the document.",
            description: "Nothing was uploaded. Your choices are still in the form.",
            fallback: "Failed to upload the document.",
          },
        },
      );
      if (!result.ok) return false;
      const doc = result.result.document;
      setDocuments((current) => [
        { ...doc, studentName, studentFirstName: firstName, familyName: null },
        ...current,
      ]);
      setFilter((current) => (current === "archived" ? "active" : current));
      action.flash(doc.id);
      return true;
    },
    [action, organizationId, slug, students],
  );

  return {
    documents,
    filtered,
    counts,
    staffOptions,
    students,
    loading,
    loaded,
    refreshing,
    error,
    refreshError,
    lastUpdatedAt,
    load,
    filter,
    setFilter,
    category,
    setCategory,
    search,
    setSearch,
    upload,
    uploading: action.pendingKey === "school-student-document-upload",
    flashKey: action.lastSavedKey,
  };
}

export type SchoolStudentDocumentsModel = ReturnType<typeof useSchoolStudentDocumentsModel>;
