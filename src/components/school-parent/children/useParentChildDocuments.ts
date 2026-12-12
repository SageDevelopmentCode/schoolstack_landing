"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { parentToast } from "@/lib/school-parent/parent-toast";
import {
  acknowledgeParentStudentDocument,
  fetchParentStudentDocuments,
  parentStudentDocumentFileFetcher,
  type FetchStudentDocumentFile,
} from "@/lib/student-documents/client";
import type { ParentStudentDocument } from "@/lib/student-documents/types";

type DocumentsState = {
  documents: ParentStudentDocument[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
};

const EMPTY: DocumentsState = { documents: [], loaded: false, loading: false, error: null };

function seedDocumentsState(
  initialByStudentId: Record<string, ParentStudentDocument[]> | undefined,
): Record<string, DocumentsState> {
  if (!initialByStudentId) return {};
  const seeded: Record<string, DocumentsState> = {};
  for (const [id, documents] of Object.entries(initialByStudentId)) {
    seeded[id] = { documents, loaded: true, loading: false, error: null };
  }
  return seeded;
}

/**
 * The documents the school shared about one child, for the family's School
 * record. Cached per student so switching children doesn't refetch. Previews
 * pass the list in (the parent API needs a signed-in guardian) and open files
 * through the admin session.
 */
export function useParentChildDocuments({
  organizationId,
  studentId,
  studentFirstName,
  enabled,
  initialByStudentId,
  fileFetcher,
}: {
  organizationId: string;
  studentId: string | null;
  studentFirstName: string;
  enabled: boolean;
  initialByStudentId?: Record<string, ParentStudentDocument[]>;
  /** When set (family preview), open files through this instead of the guardian API. */
  fileFetcher?: (studentId: string) => FetchStudentDocumentFile;
}) {
  const [byStudent, setByStudent] = useState<Record<string, DocumentsState>>(() =>
    seedDocumentsState(initialByStudentId),
  );
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);
  const requestIds = useRef<Record<string, number>>({});

  const load = useCallback(
    async (id: string) => {
      const requestId = (requestIds.current[id] ?? 0) + 1;
      requestIds.current[id] = requestId;
      setByStudent((prev) => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY), loading: true, error: null } }));
      try {
        const payload = await fetchParentStudentDocuments(organizationId, id);
        if (requestIds.current[id] !== requestId) return;
        setByStudent((prev) => ({
          ...prev,
          [id]: { documents: payload.documents, loaded: true, loading: false, error: null },
        }));
      } catch (error) {
        if (requestIds.current[id] !== requestId) return;
        const message = error instanceof Error ? error.message : "Failed to load documents.";
        setByStudent((prev) => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY), loading: false, error: message } }));
        void reportPortalOperationalError(
          "parent_portal",
          { organizationId, operation: "children.load_documents", error: "" },
          error,
        );
      }
    },
    [organizationId],
  );

  const current = studentId ? byStudent[studentId] : undefined;
  const needsLoad = enabled && Boolean(studentId) && !current;
  useEffect(() => {
    if (!needsLoad || !studentId) return;
    queueMicrotask(() => void load(studentId));
  }, [load, needsLoad, studentId]);

  const state = current ?? EMPTY;
  const unreadCount = state.documents.filter((doc) => !doc.myAcknowledgedAt).length;

  const fetchFile: FetchStudentDocumentFile | null = useMemo(() => {
    if (!studentId) return null;
    if (fileFetcher) return fileFetcher(studentId);
    if (!enabled) return null;
    return parentStudentDocumentFileFetcher(organizationId, studentId);
  }, [enabled, fileFetcher, organizationId, studentId]);

  const retry = useCallback(() => {
    if (studentId && enabled) void load(studentId);
  }, [enabled, load, studentId]);

  /** "I've read this". Returns true when saved. */
  const acknowledge = useCallback(
    async function acknowledgeDocument(doc: ParentStudentDocument): Promise<boolean> {
      if (!studentId || !enabled) return false;
      const errorId = `parent-document-ack-error-${doc.id}`;
      setAcknowledgingId(doc.id);
      try {
        const { document } = await acknowledgeParentStudentDocument(organizationId, studentId, doc.id);
        setByStudent((prev) => {
          const existing = prev[studentId];
          if (!existing) return prev;
          return {
            ...prev,
            [studentId]: {
              ...existing,
              documents: existing.documents.map((item) => (item.id === document.id ? document : item)),
            },
          };
        });
        parentToast.dismiss(errorId);
        parentToast.success("Thanks, the school can see you've read it.", {
          id: `parent-document-ack-${doc.id}`,
          description: `"${doc.title}" for ${studentFirstName}.`,
          // The viewer's footer shows "You read this", so keep the toast off it.
          position: "top-center",
        });
        return true;
      } catch (error) {
        parentToast.error(error instanceof Error ? error.message : "Couldn't save that.", {
          id: errorId,
          description: "It's still marked as not read. Try again in a moment.",
          position: "top-center",
          action: { label: "Retry", onClick: () => void acknowledgeDocument(doc) },
        });
        return false;
      } finally {
        setAcknowledgingId(null);
      }
    },
    [enabled, organizationId, studentFirstName, studentId],
  );

  return {
    documents: state.documents,
    loaded: state.loaded,
    loading: state.loading,
    error: state.error,
    unreadCount,
    retry,
    fetchFile,
    acknowledge,
    acknowledgingId,
  };
}

export type ParentChildDocumentsModel = ReturnType<typeof useParentChildDocuments>;
