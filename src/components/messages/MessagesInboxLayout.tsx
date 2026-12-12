"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, Loader2, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import {
  buildAdminSectionedListItems,
  type AdminConversationListItem,
} from "@/lib/messages/admin-thread-sections";
import { contactKeyForThread } from "@/lib/messages/participants-from-contact";
import {
  threadDetailFromContact,
  threadDetailFromSummary,
  threadSummaryFromDetail,
  upsertThreadSummary,
} from "@/lib/messages/thread-placeholders";
import { useMessagesRefresh } from "@/lib/messages/messages-refresh-context";
import { useVisibilityPolling } from "@/lib/hooks/use-visibility-polling";
import { useMessageComposerDraft } from "@/hooks/useMessageComposerDraft";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { PORTAL_MESSAGE_DELETED_PREVIEW } from "@/lib/messages/constants";
import { registerWebPushSubscription } from "@/lib/messages/web-push-client";
import ConfirmDialog from "@/components/school-admin/ConfirmDialog";
import type {
  MessageContact,
  MessageThreadDetail,
  MessageThreadSummary,
  MessagesInboxData,
  PortalMessage,
} from "@/lib/messages/types";
import MessagesConversationList from "./MessagesConversationList";
import MessagesConversationListSkeleton from "./MessagesConversationListSkeleton";
import MessagesEmptyState from "./MessagesEmptyState";
import MessagesNewConversationModal from "./MessagesNewConversationModal";
import MessagesThreadView, {
  type MessagesComposeBanner,
} from "./MessagesThreadView";
import type { MessagesLayoutVariant } from "./MessagesAvatar";
import SkeletonBlock from "@/components/school-admin/skeletons/SkeletonBlock";
import ParentMessagesInboxHeader from "@/components/school-parent/messages/ParentMessagesInboxHeader";
import AdminMessagesInboxHeader from "@/components/school-admin/messages/AdminMessagesInboxHeader";
import AdminMessagesBroadcastModal from "@/components/school-admin/messages/AdminMessagesBroadcastModal";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import {
  isAdminGardenMessagesVariant,
  isAdminStoryMessagesVariant,
  isGardenMessagesVariant,
  isSplitPaneMessagesVariant,
  isStoryMessagesVariant,
} from "@/lib/messages/messages-layout-variant";
import { parentMessagesViewTransition } from "@/components/school-parent/messages/parent-messages-view-transition";
import ParentGardenMessagesView from "@/components/school-parent/messages/garden/ParentGardenMessagesView";
import type {
  MessagesFeedbackEvent,
  MessagesFeedbackHandler,
  MessagesInboxViewModel,
} from "./messages-inbox-view-model";
import TeacherStudentDetailPanel from "@/components/school-teacher/TeacherStudentDetailPanel";
import type { OrganizationBranding } from "@/lib/organization-settings/types";
import type { AdminEnrolledStudentSummary } from "@/lib/school-admin/enrolled-students";
import type { MessageStudentSummary } from "@/lib/messages/types";
import {
  initialInboxLoadingState,
  shouldDeferInboxFetch,
} from "@/lib/messages/thread-list-helpers";
import {
  createLoadGenerationGuard,
  createOptimisticSendTracker,
  reconcileThreadMessages,
} from "@/lib/messages/reconcile-thread-messages";
import {
  reportPortalOperationalError,
  type PortalOperationalSurface,
} from "@/lib/portal-operational-errors";
import { isBenignClientNetworkError } from "@/lib/client-network-errors";
import { buildParentFamilyPreviewMessagesQuery } from "@/lib/admin/mobile-preview/parent-portal-preview-api";
import {
  isMudKitchenSupportPlaceholder,
  MUDKITCHEN_SUPPORT_CONTACT_KEY,
  MUDKITCHEN_SUPPORT_TEAM_NAME,
  baseThreadsForInboxList,
  filterStoryInboxThreads,
  pinMudKitchenSupportThread,
} from "@/lib/messages/platform-support";

export type MessagesApiConfig = {
  basePath: string;
  organizationId: string;
  organizationSlug: string;
  schoolName: string;
  familyId?: string;
  guardianId?: string;
  programId?: string;
  familyPreview?: { slug: string; familyId: string };
  viewer: "parent" | "teacher" | "admin";
};

export type MessagesTeacherPortalConfig = {
  organizationId: string;
  organizationSlug: string;
  staffMemberId: string;
  branding: OrganizationBranding;
};

function messagesOperationalSurface(
  viewer: MessagesApiConfig["viewer"],
): PortalOperationalSurface {
  if (viewer === "parent") return "parent_portal";
  if (viewer === "teacher") return "teacher_portal";
  return "school_admin";
}

function toEnrolledStudentSummary(
  summary: MessageStudentSummary,
): AdminEnrolledStudentSummary {
  return {
    ...summary,
    classroomIds: [],
    hasStandingHealthItems: false,
  };
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Request failed.");
  }
  return data as T;
}

function mergeMessages(
  existing: PortalMessage[],
  incoming: PortalMessage[],
): PortalMessage[] {
  const map = new Map<string, PortalMessage>();
  for (const message of existing) {
    map.set(message.id, message);
  }
  for (const message of incoming) {
    map.set(message.id, message);
  }
  return [...map.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

function isGuardianStaffThread(thread: MessageThreadSummary | MessageThreadDetail): boolean {
  const hasParent = thread.participants.some(
    (participant) => participant.kind === "guardian" || participant.kind === "family",
  );
  const hasStaff = thread.participants.some(
    (participant) => participant.kind === "staff_member",
  );
  const hasOffice = thread.participants.some(
    (participant) => participant.kind === "school_office",
  );
  return hasParent && hasStaff && !hasOffice;
}

function resolveAdminComposeState(
  viewer: MessagesApiConfig["viewer"],
  thread: MessageThreadDetail | null,
  readOnly: boolean,
  staffDisplayName?: string | null,
): { disabled: boolean; banner: MessagesComposeBanner | null } {
  if (viewer !== "admin" || readOnly || !thread) {
    return { disabled: readOnly, banner: null };
  }

  if (!isGuardianStaffThread(thread)) {
    return { disabled: false, banner: null };
  }

  const displayName = staffDisplayName?.trim();
  if (displayName) {
    return {
      disabled: false,
      banner: {
        variant: "info",
        message:
          "Parent & teacher conversation — for your review. Replies appear as " +
          displayName +
          ", not the school office inbox.",
      },
    };
  }

  return {
    disabled: true,
    banner: {
      variant: "warning",
      message:
        "Parent & teacher conversation — for your review. Link a staff profile to reply, or message families via your school office inbox.",
    },
  };
}

export type MessagesInboxActions = {
  openNewConversation: () => void;
  canStartNewConversation: boolean;
};

export default function MessagesInboxLayout({
  api,
  initialInbox,
  readOnly = false,
  readOnlyFetchThreads = false,
  previewThreadMessages,
  deferContactsLoad = false,
  C,
  variant = "card",
  theme,
  teacherPortal = null,
  onRegisterActions,
  initialThreadId = null,
  fillHeight = false,
  onFeedback,
}: {
  api: MessagesApiConfig;
  initialInbox?: MessagesInboxData;
  readOnly?: boolean;
  readOnlyFetchThreads?: boolean;
  previewThreadMessages?: Record<string, PortalMessage[]>;
  deferContactsLoad?: boolean;
  C: AdminThemeTokens;
  variant?: MessagesLayoutVariant;
  theme?: ParentThemeTokens;
  teacherPortal?: MessagesTeacherPortalConfig | null;
  onRegisterActions?: (actions: MessagesInboxActions) => void;
  initialThreadId?: string | null;
  fillHeight?: boolean;
  /** Opt-in feedback events (toasts). Inline error behaviour is unchanged. */
  onFeedback?: MessagesFeedbackHandler;
}) {
  const searchParams = useSearchParams();
  const reportMessagesError = useCallback(
    (operation: string, err: unknown, responseStatus?: number) => {
      void reportPortalOperationalError(
        messagesOperationalSurface(api.viewer),
        {
          organizationId: api.organizationId,
          operation,
          error: "",
        },
        err,
        responseStatus,
      );
    },
    [api.organizationId, api.viewer],
  );
  const onFeedbackRef = useRef(onFeedback);
  useEffect(() => {
    onFeedbackRef.current = onFeedback;
  }, [onFeedback]);
  const emitFeedback = useCallback((event: MessagesFeedbackEvent) => {
    onFeedbackRef.current?.(event);
  }, []);
  /**
   * Latest handlers, so a "Retry" offered in a feedback event repeats the
   * failed step with current state (restored draft, still-open delete…).
   */
  const retryActionsRef = useRef<{
    loadContacts: () => void;
    loadThread: (threadId: string) => void;
    openContact: (contact: MessageContact) => void;
    createGroup: (members: MessageContact[], name: string) => void;
    send: () => void;
    confirmDelete: () => void;
  } | null>(null);
  const [threads, setThreads] = useState<MessageThreadSummary[]>(initialInbox?.threads ?? []);
  const [contacts, setContacts] = useState<MessageContact[]>(initialInbox?.contacts ?? []);
  const [viewerContext, setViewerContext] = useState(initialInbox?.viewerContext);
  const [prevInitialInbox, setPrevInitialInbox] = useState(initialInbox);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    if (!initialThreadId) return null;
    const summary = initialInbox?.threads.find((thread) => thread.id === initialThreadId);
    return summary?.id ?? null;
  });
  const [activeThread, setActiveThread] = useState<MessageThreadDetail | null>(() => {
    if (!initialThreadId) return null;
    const summary = initialInbox?.threads.find((thread) => thread.id === initialThreadId);
    if (!summary) return null;
    return threadDetailFromSummary(
      summary,
      previewThreadMessages?.[summary.id] ?? [],
    );
  });
  const [input, setInput] = useState("");
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(() =>
    initialInboxLoadingState(initialInbox),
  );
  const [isRefetchingInbox, setIsRefetchingInbox] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  const [newConversationOpen, setNewConversationOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [pushPromptDismissed, setPushPromptDismissed] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<AdminEnrolledStudentSummary | null>(
    null,
  );
  const [inboxSearch, setInboxSearch] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingMessage, setDeletingMessage] = useState(false);
  const {
    discardDialogOpen: attachmentDiscardDialogOpen,
    requestComposerNavigation,
    confirmDiscardAttachments,
    cancelDiscardAttachments,
    clearDraftForThread,
  } = useMessageComposerDraft({
    organizationId: api.organizationId,
    viewer: api.viewer,
    threadId: activeThreadId,
    input,
    setInput,
    stagedFiles,
    setStagedFiles,
    readOnly,
  });
  const {
    dialogOpen: attachmentRouteLeaveDialogOpen,
    confirmLeave: confirmAttachmentRouteLeave,
    cancelLeave: cancelAttachmentRouteLeave,
  } = useUnsavedChangesGuard({
    isDirty: stagedFiles.length > 0,
    enabled: !readOnly,
  });
  const handledThreadParam = useRef<string | null>(null);
  const activeThreadIdRef = useRef(activeThreadId);
  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);
  const optimisticSendRef = useRef(createOptimisticSendTracker());
  const loadGenerationRef = useRef(createLoadGenerationGuard());
  const hasLoadedThreadsRef = useRef((initialInbox?.threads.length ?? 0) > 0);

  if (initialInbox !== prevInitialInbox) {
    setPrevInitialInbox(initialInbox);
    if (initialInbox && !initialInbox.threadsDeferred) {
      setThreads(initialInbox.threads);
      if (initialInbox.contacts.length > 0) {
        setContacts(initialInbox.contacts);
      }
      if (initialInbox.viewerContext) {
        setViewerContext(initialInbox.viewerContext);
      }
      setLoadingInbox(false);
    }
  }

  const query = useMemo(() => {
    if (api.familyPreview) {
      return buildParentFamilyPreviewMessagesQuery({
        organizationId: api.organizationId,
        slug: api.familyPreview.slug,
        familyId: api.familyPreview.familyId,
        schoolName: api.schoolName,
        programId: api.programId,
      });
    }
    const params = new URLSearchParams({
      organizationId: api.organizationId,
      schoolName: api.schoolName,
    });
    if (api.programId) {
      params.set("programId", api.programId);
    }
    return params.toString();
  }, [api.familyPreview, api.organizationId, api.programId, api.schoolName]);

  const loadInbox = useCallback(async (options?: { silent?: boolean }) => {
    if (hasLoadedThreadsRef.current) {
      if (!options?.silent) {
        setIsRefetchingInbox(true);
      }
    } else {
      setLoadingInbox(true);
    }

    try {
      const data = await fetchJson<MessagesInboxData>(
        `${api.basePath}/threads?${query}`,
      );
      setThreads(data.threads);
      if (!deferContactsLoad) {
        setContacts(data.contacts);
      }
      setViewerContext(data.viewerContext);
      hasLoadedThreadsRef.current = data.threads.length > 0;
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages.");
      reportMessagesError("messages.load_inbox", err);
    } finally {
      setLoadingInbox(false);
      setIsRefetchingInbox(false);
    }
  }, [api.basePath, deferContactsLoad, query, reportMessagesError]);

  const loadContacts = useCallback(async () => {
    if (!deferContactsLoad || contacts.length > 0 || loadingContacts) return;

    setLoadingContacts(true);
    try {
      const data = await fetchJson<{ contacts: MessageContact[] }>(
        `${api.basePath}/contacts?${query}`,
      );
      setContacts(data.contacts);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load contacts.";
      setError(message);
      emitFeedback({
        type: "load_failed",
        scope: "contacts",
        message,
        retry: () => retryActionsRef.current?.loadContacts(),
      });
      reportMessagesError("messages.load_contacts", err);
    } finally {
      setLoadingContacts(false);
    }
  }, [
    api.basePath,
    contacts.length,
    deferContactsLoad,
    emitFeedback,
    loadingContacts,
    query,
    reportMessagesError,
  ]);

  const handleOpenNewConversation = useCallback(async () => {
    if (deferContactsLoad) {
      await loadContacts();
    }
    setNewConversationOpen(true);
  }, [deferContactsLoad, loadContacts]);

  const handleOpenBroadcast = useCallback(async () => {
    if (deferContactsLoad) {
      await loadContacts();
    }
    setBroadcastOpen(true);
  }, [deferContactsLoad, loadContacts]);

  const clearThreadUnread = useCallback((threadId: string) => {
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === threadId ? { ...thread, unreadCount: 0 } : thread,
      ),
    );
  }, []);

  const loadThread = useCallback(
    async (threadId: string, options?: { silent?: boolean }) => {
      const generation = loadGenerationRef.current.bump();
      if (!options?.silent) setLoadingMessages(true);
      try {
        const data = await fetchJson<{ thread: MessageThreadDetail }>(
          `${api.basePath}/threads/${threadId}?${query}`,
        );
        if (!loadGenerationRef.current.isLatest(generation)) return;

        setActiveThread((prev) => {
          if (!prev || prev.id !== threadId) return data.thread;
          return {
            ...data.thread,
            messages: reconcileThreadMessages(
              data.thread.messages,
              prev.messages,
              optimisticSendRef.current.getReconcileOptions(),
            ),
          };
        });
        setActiveThreadId(threadId);
        setThreads((prev) =>
          upsertThreadSummary(prev, threadSummaryFromDetail(data.thread)),
        );
        setError(null);
        void loadInbox({ silent: true });
      } catch (err) {
        if (!loadGenerationRef.current.isLatest(generation)) return;
        const message = err instanceof Error ? err.message : "Failed to load conversation.";
        setError(message);
        if (!options?.silent) {
          emitFeedback({
            type: "load_failed",
            scope: "thread",
            message,
            retry: () => retryActionsRef.current?.loadThread(threadId),
          });
        }
        reportMessagesError("messages.load_thread", err);
      } finally {
        if (loadGenerationRef.current.isLatest(generation) && !options?.silent) {
          setLoadingMessages(false);
        }
      }
    },
    [api.basePath, emitFeedback, loadInbox, query, reportMessagesError],
  );

  const selectThread = useCallback(
    async (thread: MessageThreadSummary) => {
      if (isMudKitchenSupportPlaceholder(thread.id)) {
        setMobileView("chat");
        setActiveThreadId(thread.id);
        setActiveThread(threadDetailFromSummary(thread, []));
        return;
      }

      setMobileView("chat");
      setActiveThreadId(thread.id);
      const useStaticPreviewMessages = readOnly && !readOnlyFetchThreads;
      setActiveThread((prev) =>
        threadDetailFromSummary(
          thread,
          useStaticPreviewMessages
            ? (previewThreadMessages?.[thread.id] ?? [])
            : prev?.id === thread.id
              ? prev.messages
              : [],
        ),
      );
      clearThreadUnread(thread.id);
      if (readOnly && !readOnlyFetchThreads) return;
      setLoadingMessages(true);
      try {
        await loadThread(thread.id, { silent: true });
      } finally {
        setLoadingMessages(false);
      }
    },
    [
      clearThreadUnread,
      loadThread,
      previewThreadMessages,
      readOnly,
      readOnlyFetchThreads,
    ],
  );

  const openContact = useCallback(
    async (contact: MessageContact) => {
      const existing = threads.find((thread) => {
        const key = contactKeyForThread(thread.participants, api.viewer, {
          guardianId: api.guardianId,
          staffMemberId:
            teacherPortal?.staffMemberId ?? viewerContext?.staffMemberId ?? null,
        });
        if (key !== contact.key) return false;
        if (!api.programId) {
          return !thread.programId;
        }
        if (contact.kind === "school_office") {
          return !thread.programId;
        }
        return thread.programId === api.programId;
      });

      if (existing) {
        await selectThread(existing);
        return;
      }

      if (readOnly) return;

      setMobileView("chat");
      setActiveThread(threadDetailFromContact(contact));
      setActiveThreadId(`pending-${contact.key}`);
      setLoadingMessages(true);
      try {
        const data = await fetchJson<{ threadId: string }>(`${api.basePath}/threads`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: api.organizationId,
            familyId: api.familyId,
            programId: api.programId ?? null,
            contact,
          }),
        });
        setActiveThreadId(data.threadId);
        await loadThread(data.threadId, { silent: true });
        emitFeedback({ type: "conversation_started", name: contact.name });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to start conversation.";
        setError(message);
        emitFeedback({
          type: "load_failed",
          scope: "start_conversation",
          message,
          retry: () => retryActionsRef.current?.openContact(contact),
        });
        reportMessagesError("messages.start_conversation", err);
        setActiveThread(null);
        setActiveThreadId(null);
        setMobileView("list");
      } finally {
        setLoadingMessages(false);
      }
    },
    [
      api.basePath,
      api.familyId,
      api.guardianId,
      api.organizationId,
      api.programId,
      api.viewer,
      emitFeedback,
      loadThread,
      readOnly,
      reportMessagesError,
      selectThread,
      teacherPortal?.staffMemberId,
      threads,
      viewerContext?.staffMemberId,
    ],
  );

  const teacherStaffMemberId =
    teacherPortal?.staffMemberId ?? viewerContext?.staffMemberId ?? null;

  const listedThreads = useMemo(() => {
    if (api.viewer === "parent" && api.guardianId) {
      return pinMudKitchenSupportThread(
        threads,
        activeThread ? threadSummaryFromDetail(activeThread) : null,
        { mode: "parent", guardianId: api.guardianId },
      );
    }
    if (api.viewer === "teacher" && teacherStaffMemberId) {
      return pinMudKitchenSupportThread(
        threads,
        activeThread ? threadSummaryFromDetail(activeThread) : null,
        { mode: "teacher", staffMemberId: teacherStaffMemberId },
      );
    }
    return threads;
  }, [
    activeThread,
    api.guardianId,
    api.viewer,
    teacherStaffMemberId,
    threads,
  ]);

  const handleSelect = useCallback(
    (key: string) => {
      requestComposerNavigation(() => {
        void (async () => {
          const thread = listedThreads.find((item) => item.id === key);
          if (thread) {
            await selectThread(thread);
            return;
          }

          const contact = contacts.find((item) => item.key === key);
          if (contact) {
            await openContact(contact);
          }
        })();
      });
    },
    [contacts, listedThreads, openContact, requestComposerNavigation, selectThread],
  );

  const [creatingGroup, setCreatingGroup] = useState(false);

  /** Admin only: create a group thread (office + picked parents/staff) and open it. */
  const handleCreateGroup = useCallback(
    async (members: MessageContact[], name: string): Promise<boolean> => {
      if (readOnly || creatingGroup || api.viewer !== "admin") return false;
      setCreatingGroup(true);
      try {
        const data = await fetchJson<{ threadId: string }>(`${api.basePath}/threads`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: api.organizationId,
            group: {
              name: name.trim() || undefined,
              members: members.map((member) => ({
                kind: member.kind,
                guardianId: member.guardianId,
                staffMemberId: member.staffMemberId,
              })),
            },
          }),
        });
        setNewConversationOpen(false);
        setMobileView("chat");
        setActiveThreadId(data.threadId);
        await loadThread(data.threadId);
        emitFeedback({
          type: "group_started",
          name: name.trim(),
          memberCount: members.length,
        });
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to start the group.";
        emitFeedback({
          type: "load_failed",
          scope: "start_group",
          message,
          retry: () => retryActionsRef.current?.createGroup(members, name),
        });
        reportMessagesError("messages.start_group", err);
        return false;
      } finally {
        setCreatingGroup(false);
      }
    },
    [
      api.basePath,
      api.organizationId,
      api.viewer,
      creatingGroup,
      emitFeedback,
      loadThread,
      readOnly,
      reportMessagesError,
    ],
  );

  const handleNewConversationSelect = useCallback(
    (contact: MessageContact) => {
      setNewConversationOpen(false);
      requestComposerNavigation(() => {
        void openContact(contact);
      });
    },
    [openContact, requestComposerNavigation],
  );

  const handleSend = useCallback(async () => {
    if (!activeThreadId || readOnly) return;
    const body = input.trim();
    if (!body && stagedFiles.length === 0) return;

    const priorMessageIds = new Set(
      (activeThread?.id === activeThreadId ? activeThread.messages : []).map(
        (message) => message.id,
      ),
    );

    const optimisticId = `pending-${crypto.randomUUID()}`;
    const optimisticMessage: PortalMessage = {
      id: optimisticId,
      threadId: activeThreadId,
      body,
      senderUserId: "self",
      senderKind: api.viewer === "parent" ? "guardian" : "staff_member",
      senderName: "You",
      isOwn: true,
      createdAt: new Date().toISOString(),
      timeLabel: "Now",
      editedAt: null,
      deletedAt: null,
      attachments: stagedFiles.map((file, index) => ({
        id: `pending-file-${index}`,
        fileName: file.name,
        mimeType: file.type || null,
        sizeBytes: file.size,
      })),
      pending: true,
    };

    optimisticSendRef.current.addPending(optimisticId);
    setActiveThread((prev) =>
      prev
        ? { ...prev, messages: [...prev.messages, optimisticMessage] }
        : prev,
    );

    const filesToSend = [...stagedFiles];
    setInput("");
    setStagedFiles([]);
    setSending(true);

    let threadIdForSend = activeThreadId;
    let responseStatus: number | undefined;
    try {
      if (isMudKitchenSupportPlaceholder(threadIdForSend)) {
        if (api.viewer === "parent") {
          const created = await fetchJson<{ threadId: string }>(`${api.basePath}/threads`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              organizationId: api.organizationId,
              programId: api.programId ?? null,
              contact: {
                key: MUDKITCHEN_SUPPORT_CONTACT_KEY,
                kind: "platform_support",
                name: MUDKITCHEN_SUPPORT_TEAM_NAME,
              },
            }),
          });
          threadIdForSend = created.threadId;
          setActiveThreadId(threadIdForSend);
          setActiveThread((prev) =>
            prev ? { ...prev, id: threadIdForSend } : prev,
          );
        } else if (api.viewer === "teacher") {
          const created = await fetchJson<{ threadId: string }>(`${api.basePath}/threads`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              organizationId: api.organizationId,
              contact: {
                key: MUDKITCHEN_SUPPORT_CONTACT_KEY,
                kind: "platform_support",
                name: MUDKITCHEN_SUPPORT_TEAM_NAME,
              },
            }),
          });
          threadIdForSend = created.threadId;
          setActiveThreadId(threadIdForSend);
          setActiveThread((prev) =>
            prev ? { ...prev, id: threadIdForSend } : prev,
          );
        }
      }

      let response: Response;
      if (filesToSend.length > 0) {
        const formData = new FormData();
        formData.set("organizationId", api.organizationId);
        formData.set("organizationSlug", api.organizationSlug);
        formData.set("schoolName", api.schoolName);
        formData.set("body", body);
        for (const file of filesToSend) {
          formData.append("files", file);
        }
        response = await fetch(`${api.basePath}/threads/${threadIdForSend}/messages`, {
          method: "POST",
          body: formData,
        });
      } else {
        response = await fetch(`${api.basePath}/threads/${threadIdForSend}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: api.organizationId,
            organizationSlug: api.organizationSlug,
            schoolName: api.schoolName,
            body,
          }),
        });
      }

      responseStatus = response.status;
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send message.");
      }

      const serverMessage = data.message as PortalMessage;
      optimisticSendRef.current.confirm(optimisticId, serverMessage.id);
      setActiveThread((prev) => {
        if (!prev) return prev;
        const withoutPending = prev.messages.filter((message) => message.id !== optimisticId);
        return {
          ...prev,
          messages: mergeMessages(withoutPending, [serverMessage]),
        };
      });
      await loadThread(threadIdForSend, { silent: true });
      clearDraftForThread(threadIdForSend);
    } catch (err) {
      let recovered = false;
      if (isBenignClientNetworkError(err)) {
        try {
          const data = await fetchJson<{ thread: MessageThreadDetail }>(
            `${api.basePath}/threads/${threadIdForSend}?${query}`,
          );
          const newOwnMessages = data.thread.messages.filter(
            (message) =>
              message.isOwn &&
              !priorMessageIds.has(message.id) &&
              !message.id.startsWith("pending-"),
          );
          const matched =
            filesToSend.length === 0
              ? newOwnMessages.find((message) => message.body.trim() === body)
              : newOwnMessages.at(-1);
          if (matched) {
            optimisticSendRef.current.confirm(optimisticId, matched.id);
            setActiveThread((prev) => {
              if (!prev || prev.id !== threadIdForSend) {
                return {
                  ...data.thread,
                  messages: reconcileThreadMessages(
                    data.thread.messages,
                    [],
                    optimisticSendRef.current.getReconcileOptions(),
                  ),
                };
              }
              const withoutPending = prev.messages.filter(
                (message) => message.id !== optimisticId,
              );
              return {
                ...data.thread,
                messages: reconcileThreadMessages(
                  data.thread.messages,
                  withoutPending,
                  optimisticSendRef.current.getReconcileOptions(),
                ),
              };
            });
            setThreads((prev) =>
              upsertThreadSummary(prev, threadSummaryFromDetail(data.thread)),
            );
            void loadInbox({ silent: true });
            recovered = true;
            setError(null);
            clearDraftForThread(threadIdForSend);
          }
        } catch {
          // keep failure path below
        }
      }

      if (!recovered) {
        optimisticSendRef.current.fail(optimisticId);
        setActiveThread((prev) =>
          prev
            ? {
                ...prev,
                messages: prev.messages.filter((message) => message.id !== optimisticId),
              }
            : prev,
        );
        const message = err instanceof Error ? err.message : "Failed to send message.";
        // Give the parent/teacher/admin their words and files back so nothing is lost.
        const stillOnThread =
          activeThreadIdRef.current === threadIdForSend ||
          activeThreadIdRef.current === activeThreadId;
        if (stillOnThread) {
          setInput((current) => (current.trim() ? current : body));
          setStagedFiles((current) => (current.length > 0 ? current : filesToSend));
        }
        setError(message);
        emitFeedback({
          type: "send_failed",
          message,
          restored: stillOnThread,
          retry: stillOnThread ? () => retryActionsRef.current?.send() : undefined,
        });
        reportMessagesError("messages.send", err, responseStatus);
      }
    } finally {
      setSending(false);
    }
  }, [
    activeThread,
    activeThreadId,
    api.basePath,
    api.organizationId,
    api.organizationSlug,
    api.programId,
    api.schoolName,
    api.viewer,
    emitFeedback,
    input,
    loadInbox,
    loadThread,
    query,
    readOnly,
    reportMessagesError,
    clearDraftForThread,
    stagedFiles,
  ]);

  const handleEditMessage = useCallback(
    async (messageId: string, body: string) => {
      if (!activeThreadId || readOnly) {
        throw new Error("Cannot edit message.");
      }

      const response = await fetch(
        `${api.basePath}/threads/${activeThreadId}/messages/${messageId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organizationId: api.organizationId,
            schoolName: api.schoolName,
            body,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to edit message.");
      }

      const serverMessage = data.message as PortalMessage;
      setActiveThread((prev) => {
        if (!prev) return prev;
        const messages = mergeMessages(
          prev.messages.filter((message) => message.id !== messageId),
          [serverMessage],
        );
        if (messages.at(-1)?.id === messageId) {
          setThreads((threadList) =>
            upsertThreadSummary(threadList, {
              ...threadSummaryFromDetail({ ...prev, messages }),
              lastMessagePreview: serverMessage.body,
            }),
          );
        }
        return { ...prev, messages };
      });
      emitFeedback({ type: "edited" });
    },
    [activeThreadId, api.basePath, api.organizationId, api.schoolName, emitFeedback, readOnly],
  );

  const handleRequestDelete = useCallback((messageId: string) => {
    setDeleteTargetId(messageId);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!activeThreadId || !deleteTargetId || readOnly) return;

    setDeletingMessage(true);
    try {
      const params = new URLSearchParams({
        organizationId: api.organizationId,
        schoolName: api.schoolName,
      });
      const response = await fetch(
        `${api.basePath}/threads/${activeThreadId}/messages/${deleteTargetId}?${params.toString()}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete message.");
      }

      const serverMessage = data.message as PortalMessage;
      setActiveThread((prev) => {
        if (!prev) return prev;
        const messages = mergeMessages(
          prev.messages.filter((message) => message.id !== deleteTargetId),
          [serverMessage],
        );
        if (messages.at(-1)?.id === deleteTargetId) {
          setThreads((threadList) =>
            upsertThreadSummary(threadList, {
              ...threadSummaryFromDetail({ ...prev, messages }),
              lastMessagePreview: serverMessage.deletedAt
                ? PORTAL_MESSAGE_DELETED_PREVIEW
                : serverMessage.body,
            }),
          );
        }
        return { ...prev, messages };
      });
      setDeleteTargetId(null);
      emitFeedback({ type: "deleted" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete message.";
      setError(message);
      emitFeedback({
        type: "delete_failed",
        message,
        retry: () => retryActionsRef.current?.confirmDelete(),
      });
      reportMessagesError("messages.delete", err);
    } finally {
      setDeletingMessage(false);
    }
  }, [
    activeThreadId,
    api.basePath,
    api.organizationId,
    api.schoolName,
    deleteTargetId,
    emitFeedback,
    readOnly,
    reportMessagesError,
  ]);

  useEffect(() => {
    retryActionsRef.current = {
      loadContacts: () => {
        void loadContacts();
      },
      loadThread: (threadId) => {
        void loadThread(threadId);
      },
      openContact: (contact) => {
        void openContact(contact);
      },
      createGroup: (members, name) => {
        void handleCreateGroup(members, name);
      },
      send: () => {
        void handleSend();
      },
      confirmDelete: () => {
        void handleConfirmDelete();
      },
    };
  }, [handleConfirmDelete, handleCreateGroup, handleSend, loadContacts, loadThread, openContact]);

  const onThreadMessage = useCallback(
    (threadId: string) => {
      if (threadId === activeThreadId) {
        void loadThread(threadId, { silent: true });
      }
    },
    [activeThreadId, loadThread],
  );

  const messagesRefresh = useMessagesRefresh();
  const realtimeConnected = messagesRefresh?.realtimeConnected ?? false;

  useEffect(() => {
    if (!messagesRefresh || readOnly) return undefined;
    return messagesRefresh.registerInboxConsumer({
      activeThreadId,
      onInboxChange: loadInbox,
      onThreadMessage,
    });
  }, [activeThreadId, loadInbox, messagesRefresh, onThreadMessage, readOnly]);

  const pollInbox = useCallback(() => {
    void loadInbox();
    if (activeThreadId && !isMudKitchenSupportPlaceholder(activeThreadId)) {
      void loadThread(activeThreadId, { silent: true });
    }
  }, [activeThreadId, loadInbox, loadThread]);

  useVisibilityPolling(pollInbox, 300_000, !readOnly && !realtimeConnected);

  useEffect(() => {
    hasLoadedThreadsRef.current = threads.length > 0;
  }, [threads]);

  useEffect(() => {
    if (
      shouldDeferInboxFetch({
        initialInbox,
        threadsHydrated: false,
        readOnly,
      })
    ) {
      if (readOnly && (initialInbox?.threads.length ?? 0) > 0) {
        hasLoadedThreadsRef.current = true;
      }
      return;
    }
    queueMicrotask(() => {
      void loadInbox();
    });
  }, [initialInbox, loadInbox, readOnly]);

  useEffect(() => {
    const threadParam = searchParams.get("thread");
    if (!threadParam || loadingInbox) return;
    if (handledThreadParam.current === threadParam) return;
    handledThreadParam.current = threadParam;
    queueMicrotask(() => {
      setMobileView("chat");
      if (readOnly && !readOnlyFetchThreads) {
        const thread = threads.find((item) => item.id === threadParam);
        if (thread) {
          void selectThread(thread);
        }
        return;
      }
      const thread = threads.find((item) => item.id === threadParam);
      if (thread) {
        void selectThread(thread);
        return;
      }
      setLoadingMessages(true);
      void loadThread(threadParam).finally(() => setLoadingMessages(false));
    });
  }, [
    loadThread,
    loadingInbox,
    readOnly,
    readOnlyFetchThreads,
    searchParams,
    selectThread,
    threads,
  ]);

  useEffect(() => {
    if (readOnly || pushPromptDismissed) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "default") return;

    const key = `messages-push-prompt:${api.organizationId}`;
    if (localStorage.getItem(key)) return;

    const timer = window.setTimeout(() => {
      void registerWebPushSubscription(api.organizationId).then((ok) => {
        localStorage.setItem(key, ok ? "granted" : "dismissed");
        if (!ok) setPushPromptDismissed(true);
      });
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [api.organizationId, pushPromptDismissed, readOnly]);

  const contactKeysWithThreads = new Set(
    threads
      .map((thread) =>
        contactKeyForThread(thread.participants, api.viewer, {
          guardianId: api.guardianId,
          staffMemberId:
            teacherPortal?.staffMemberId ?? viewerContext?.staffMemberId ?? null,
        }),
      )
      .filter(Boolean),
  );

  const embedded = variant === "embedded";
  const storyVariant = isStoryMessagesVariant(variant);
  const adminStory = isAdminStoryMessagesVariant(variant);
  const adminGarden = isAdminGardenMessagesVariant(variant) && api.viewer === "admin";
  const splitPane = isSplitPaneMessagesVariant(variant);

  const threadsForList = useMemo(() => {
    let base = baseThreadsForInboxList(api.viewer, listedThreads, threads);
    if (
      activeThread &&
      !activeThread.id.startsWith("pending-") &&
      !base.some((thread) => thread.id === activeThread.id)
    ) {
      base = [threadSummaryFromDetail(activeThread), ...base];
    }

    return filterStoryInboxThreads(base, inboxSearch, storyVariant);
  }, [activeThread, api.viewer, inboxSearch, listedThreads, storyVariant, threads]);

  useEffect(() => {
    onRegisterActions?.({
      openNewConversation: () => {
        void handleOpenNewConversation();
      },
      canStartNewConversation: deferContactsLoad || contacts.length > 0,
    });
  }, [contacts.length, deferContactsLoad, handleOpenNewConversation, onRegisterActions]);

  const adminComposeState = useMemo(
    () =>
      resolveAdminComposeState(
        api.viewer,
        activeThread,
        readOnly,
        viewerContext?.staffDisplayName,
      ),
    [activeThread, api.viewer, readOnly, viewerContext?.staffDisplayName],
  );

  const handleStudentClick = useCallback(
    (studentId: string) => {
      if (api.viewer !== "teacher" || !teacherStaffMemberId) return;

      const summary =
        activeThread?.subtitleStudentSummaries?.find(
          (student) => student.id === studentId,
        ) ??
        threads
          .find((thread) =>
            thread.subtitleStudentSummaries?.some((student) => student.id === studentId),
          )
          ?.subtitleStudentSummaries?.find((student) => student.id === studentId) ??
        contacts
          .find((contact) =>
            contact.subtitleStudentSummaries?.some((student) => student.id === studentId),
          )
          ?.subtitleStudentSummaries?.find((student) => student.id === studentId);

      if (!summary) return;
      setSelectedStudent(toEnrolledStudentSummary(summary));
    },
    [activeThread, api.viewer, contacts, teacherStaffMemberId, threads],
  );

  const listItems = useMemo(() => {
    if ((adminStory || adminGarden) && api.viewer === "admin") {
      return buildAdminSectionedListItems(threadsForList);
    }

    if (splitPane) {
      return threadsForList.map((thread) => ({ type: "thread" as const, thread }));
    }

    return [
      ...threadsForList.map((thread) => ({ type: "thread" as const, thread })),
      ...contacts
        .filter((contact) => !contactKeysWithThreads.has(contact.key))
        .map((contact) => ({ type: "contact" as const, contact })),
    ];
  }, [adminGarden, adminStory, api.viewer, contactKeysWithThreads, contacts, splitPane, threadsForList]);

  const activeKey = activeThreadId;
  const reducedMotion = useReducedMotion() ?? false;

  const emptyInboxDescription =
    api.viewer === "parent" && api.programId
      ? "No conversations yet. Message a co-op family from the home page, or start a new conversation with the school office."
      : api.viewer === "parent"
        ? "No conversations yet. Start a new conversation with the school office or your child's teachers."
        : api.viewer === "teacher"
          ? "No conversations yet. Message MudKitchen Support or start a conversation with families and colleagues."
          : "No conversations yet. Start a new conversation to reach families and colleagues.";

  const newMessageDisabled = deferContactsLoad ? loadingContacts : contacts.length === 0;

  if (isGardenMessagesVariant(variant) && theme) {
    const contactsBusyOrEmpty = deferContactsLoad ? loadingContacts : contacts.length === 0;
    const gardenModel: MessagesInboxViewModel = {
      viewer: api.viewer,
      schoolName: api.schoolName,
      readOnly,
      loadingInbox,
      isRefetchingInbox,
      error,
      threads: threadsForList,
      allThreads: listedThreads,
      activeThread,
      activeThreadId,
      mobileView,
      loadingMessages,
      inboxSearch,
      contacts,
      loadingContacts,
      contactKeysWithThreads,
      newConversationOpen,
      newMessageDisabled,
      emptyInboxDescription,
      input,
      stagedFiles,
      sending,
      deleteTargetId,
      deletingMessage,
      attachmentDiscardDialogOpen,
      attachmentRouteLeaveDialogOpen,
      admin: adminGarden
        ? {
            listItems: listItems.flatMap((item): AdminConversationListItem[] =>
              item.type === "section" || item.type === "thread" ? [item] : [],
            ),
            composeBanner: adminComposeState.banner,
            composeDisabled: adminComposeState.disabled && !readOnly,
            openBroadcast: () => {
              void handleOpenBroadcast();
            },
            broadcastDisabled: readOnly || contactsBusyOrEmpty,
            createGroup: handleCreateGroup,
            creatingGroup,
          }
        : undefined,
      actions: {
        selectThread: handleSelect,
        setSearch: setInboxSearch,
        openNewConversation: () => {
          void handleOpenNewConversation();
        },
        closeNewConversation: () => setNewConversationOpen(false),
        selectNewConversationContact: handleNewConversationSelect,
        setInput,
        setStagedFiles,
        send: () => {
          void handleSend();
        },
        backToList: () =>
          requestComposerNavigation(() => {
            setMobileView("list");
          }),
        editMessage: readOnly ? undefined : handleEditMessage,
        requestDelete: readOnly ? undefined : handleRequestDelete,
        confirmDelete: () => {
          void handleConfirmDelete();
        },
        cancelDelete: () => {
          if (!deletingMessage) setDeleteTargetId(null);
        },
        confirmDiscardAttachments,
        cancelDiscardAttachments,
        confirmRouteLeave: () => {
          setStagedFiles([]);
          confirmAttachmentRouteLeave();
        },
        cancelRouteLeave: cancelAttachmentRouteLeave,
        dismissError: () => setError(null),
        retry: () => {
          void loadInbox();
          if (activeThreadId && !isMudKitchenSupportPlaceholder(activeThreadId)) {
            void loadThread(activeThreadId);
          }
        },
        notify: emitFeedback,
        // Only when the thread carries student details, so a name is never a dead link.
        openStudent:
          api.viewer === "teacher" &&
          teacherStaffMemberId &&
          (activeThread?.subtitleStudentSummaries?.length ?? 0) > 0
            ? handleStudentClick
            : undefined,
      },
    };

    return (
      <>
        <ParentGardenMessagesView model={gardenModel} theme={theme} C={C} />
        {adminGarden ? (
          <AdminMessagesBroadcastModal
            open={broadcastOpen}
            onClose={() => setBroadcastOpen(false)}
            onSent={() => {
              void loadInbox({ silent: true });
            }}
            organizationId={api.organizationId}
            organizationSlug={api.organizationSlug}
            schoolName={api.schoolName}
            contacts={contacts}
            loadingContacts={loadingContacts}
            C={C}
            theme={theme}
          />
        ) : null}
        {selectedStudent && teacherPortal && teacherStaffMemberId ? (
          <TeacherStudentDetailPanel
            key={selectedStudent.id}
            student={selectedStudent}
            organizationId={teacherPortal.organizationId}
            staffMemberId={teacherStaffMemberId}
            branding={teacherPortal.branding}
            schoolSlug={teacherPortal.organizationSlug}
            detailAccess="messageableFamily"
            readOnly={readOnly}
            onClose={() => setSelectedStudent(null)}
          />
        ) : null}
      </>
    );
  }

  if (loadingInbox) {
    if (splitPane) {
      return (
        <div
          className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
          data-testid={
            variant === "parent-story" ? "parent-messages-inbox-layout" : undefined
          }
          style={{
            backgroundColor: storyVariant ? theme?.white ?? C.bg : C.bg,
          }}
        >
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <div
              className={`flex w-full flex-shrink-0 flex-col border-r ${
                storyVariant ? "md:w-[340px]" : "md:w-80 lg:w-96"
              }`}
              style={{
                borderColor: storyVariant ? theme?.line ?? C.border : C.border,
                backgroundColor: storyVariant ? theme?.white ?? C.bg : C.bg,
              }}
            >
              {storyVariant ? (
                <div className="border-b px-4 py-4" style={{ borderColor: theme?.line ?? C.border }}>
                  <div
                    className="mb-3 h-3 w-28 animate-pulse rounded"
                    style={{ backgroundColor: theme?.line ?? C.border }}
                  />
                  <div
                    className="mb-2 h-6 w-32 animate-pulse rounded"
                    style={{ backgroundColor: theme?.line ?? C.border }}
                  />
                  <div
                    className="h-4 w-full animate-pulse rounded"
                    style={{ backgroundColor: theme?.line ?? C.border }}
                  />
                </div>
              ) : (
                <div
                  className="flex items-center justify-between border-b px-4 py-3.5"
                  style={{ borderColor: C.border }}
                >
                  <SkeletonBlock C={C} className="h-5 w-24" />
                  <SkeletonBlock C={C} className="h-8 w-16 rounded-full" />
                </div>
              )}
              <MessagesConversationListSkeleton C={C} embedded={splitPane} />
            </div>
            <div
              className="hidden flex-1 md:block"
              style={{
                backgroundColor: storyVariant
                  ? "#EFF5F0"
                  : C.bg,
              }}
            />
          </div>
        </div>
      );
    }

    return (
      <div
        className={`flex overflow-hidden ${
          embedded ? "flex-1 min-h-0" : "flex-1 min-h-[480px] h-[calc(100vh-220px)] max-h-[720px] border rounded-xl"
        }`}
        style={{
          borderColor: embedded ? undefined : C.border,
          backgroundColor: C.bg,
        }}
      >
        <div
          className="flex w-72 flex-shrink-0 flex-col border-r"
          style={{ borderColor: C.border }}
        >
          <div className="border-b p-3" style={{ borderColor: C.border }}>
            <SkeletonBlock C={C} className="h-4 w-20" />
          </div>
          <MessagesConversationListSkeleton C={C} />
        </div>
        <div className="flex-1" style={{ backgroundColor: C.bg }} />
      </div>
    );
  }

  if (
    !loadingInbox &&
    api.viewer !== "parent" &&
    api.viewer !== "teacher" &&
    threads.length === 0 &&
    contacts.length === 0 &&
    !initialInbox?.threadsDeferred &&
    !deferContactsLoad
  ) {
    return (
      <MessagesEmptyState
        title="No messages yet"
        description={emptyInboxDescription}
        C={C}
        theme={theme}
        variant={variant}
      />
    );
  }

  return (
    <div
      className={`flex flex-col overflow-hidden ${
        fillHeight || splitPane
          ? "h-full min-h-0 flex-1"
          : "flex-1 min-h-[480px] h-[calc(100vh-220px)] max-h-[720px] border rounded-xl"
      }`}
      data-testid={
        variant === "parent-story" ? "parent-messages-inbox-layout" : undefined
      }
      style={
        storyVariant && theme
          ? {
              backgroundColor: theme.white,
            }
          : {
              borderColor: splitPane || fillHeight ? undefined : C.border,
              backgroundColor: C.bg,
              border: splitPane || fillHeight ? undefined : `1px solid ${C.border}`,
            }
      }
    >
      {error && (
        <div
          className="border-b px-4 py-2 text-sm"
          style={
            storyVariant && theme
              ? {
                  color: theme.warning,
                  borderColor: theme.line,
                  backgroundColor: theme.warningBg,
                }
              : { color: "#b45309", borderColor: C.border, backgroundColor: "#fffbeb" }
          }
        >
          {error}
        </div>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div
          className={`border-r flex flex-col flex-shrink-0 ${
            mobileView === "chat" ? "hidden md:flex" : "flex"
          } w-full ${
            storyVariant ? "md:w-[340px]" : splitPane ? "md:w-80 lg:w-96" : "md:w-72"
          }`}
          style={{
            borderColor: theme?.line ?? C.border,
            backgroundColor: storyVariant ? theme?.white ?? C.bg : C.bg,
          }}
        >
          {variant === "parent-story" && theme ? (
            <ParentMessagesInboxHeader
              theme={theme}
              searchQuery={inboxSearch}
              onSearchChange={setInboxSearch}
              onNewMessage={() => {
                void handleOpenNewConversation();
              }}
              newMessageDisabled={newMessageDisabled}
              readOnly={readOnly}
            />
          ) : adminStory && theme ? (
            <AdminMessagesInboxHeader
              theme={theme}
              searchQuery={inboxSearch}
              onSearchChange={setInboxSearch}
              onNewMessage={() => {
                void handleOpenNewConversation();
              }}
              onMessageGroup={() => {
                void handleOpenBroadcast();
              }}
              newMessageDisabled={deferContactsLoad ? loadingContacts : contacts.length === 0}
              messageGroupDisabled={deferContactsLoad ? loadingContacts : contacts.length === 0}
            />
          ) : splitPane ? (
            <div
              className="flex items-center justify-between border-b px-4 py-3.5"
              style={{ borderColor: C.border }}
            >
              <p className="text-base font-semibold" style={{ color: C.textPrimary }}>
                Messages
              </p>
              <motion.button
                type="button"
                onClick={() => {
                  void handleOpenNewConversation();
                }}
                disabled={deferContactsLoad ? loadingContacts : contacts.length === 0}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium cursor-pointer transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: C.accent, color: "#ffffff" }}
                aria-label="Start a new conversation"
                whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              >
                <Plus className="h-4 w-4" />
                New
              </motion.button>
            </div>
          ) : (
            <div className="border-b px-4 py-4" style={{ borderColor: C.border }}>
              <p className="text-base font-semibold" style={{ color: C.textPrimary }}>
                Messages
              </p>
            </div>
          )}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {isRefetchingInbox ? (
              <div
                className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center bg-white/60 pt-6"
                aria-hidden="true"
              >
                <Loader2 className="h-5 w-5 animate-spin" style={{ color: C.textSecondary }} />
              </div>
            ) : null}
            <MessagesConversationList
              items={listItems}
              activeKey={activeKey}
              onSelect={handleSelect}
              C={C}
              theme={theme}
              showContactsHeader={!splitPane}
              variant={variant}
              hideStudentSubtitle={api.viewer === "teacher" && (embedded || storyVariant)}
            />
          </div>
        </div>

        <motion.div
          className={`flex w-full flex-col flex-1 min-w-0 min-h-0 ${
            mobileView === "list" ? "hidden md:flex" : "flex"
          }`}
          key={storyVariant ? (activeThreadId ?? "empty") : undefined}
          {...(storyVariant
            ? {
                initial: parentMessagesViewTransition.initial,
                animate: parentMessagesViewTransition.animate,
                transition: parentMessagesViewTransition.transition,
              }
            : {})}
        >
          {!splitPane ? (
            <div className="md:hidden border-b px-3 py-2" style={{ borderColor: C.border }}>
              <button
                type="button"
                onClick={() =>
                  requestComposerNavigation(() => {
                    setMobileView("list");
                  })
                }
                className="inline-flex items-center gap-1 text-sm cursor-pointer"
                style={{ color: C.textSecondary }}
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            </div>
          ) : null}

          <MessagesThreadView
            thread={activeThread}
            input={input}
            onInputChange={setInput}
            files={stagedFiles}
            onFilesChange={setStagedFiles}
            onSend={handleSend}
            sending={sending}
            readOnly={readOnly || adminComposeState.disabled}
            composeBanner={adminComposeState.banner}
            C={C}
            theme={theme}
            variant={variant}
            schoolName={api.schoolName}
            onBack={
              splitPane
                ? () =>
                    requestComposerNavigation(() => {
                      setMobileView("list");
                    })
                : undefined
            }
            loadingMessages={loadingMessages}
            onStudentClick={
              api.viewer === "teacher" && teacherStaffMemberId
                ? handleStudentClick
                : undefined
            }
            onEditMessage={readOnly ? undefined : handleEditMessage}
            onRequestDelete={readOnly ? undefined : handleRequestDelete}
          />
        </motion.div>
      </div>

      <ConfirmDialog
        C={C}
        open={deleteTargetId !== null}
        title="Delete message?"
        description="This message will be removed for everyone in the conversation. This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="destructive"
        loading={deletingMessage}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => {
          if (!deletingMessage) setDeleteTargetId(null);
        }}
      />

      <ConfirmDialog
        C={C}
        open={attachmentDiscardDialogOpen}
        title="Discard unsent attachments?"
        description="Your message text is saved for this conversation. Unsent file attachments will be lost if you continue."
        confirmLabel="Continue"
        cancelLabel="Stay"
        variant="destructive"
        onConfirm={confirmDiscardAttachments}
        onClose={cancelDiscardAttachments}
      />

      <ConfirmDialog
        C={C}
        open={attachmentRouteLeaveDialogOpen}
        title="Discard unsent attachments?"
        description="Unsent file attachments will be lost if you leave this page."
        confirmLabel="Leave"
        cancelLabel="Stay"
        variant="destructive"
        onConfirm={() => {
          setStagedFiles([]);
          confirmAttachmentRouteLeave();
        }}
        onClose={cancelAttachmentRouteLeave}
      />

      {splitPane ? (
        <MessagesNewConversationModal
          open={newConversationOpen}
          contacts={contacts}
          loadingContacts={loadingContacts}
          onClose={() => setNewConversationOpen(false)}
          onSelect={handleNewConversationSelect}
          C={C}
          theme={theme}
          variant={variant}
        />
      ) : null}

      {adminStory && theme ? (
        <AdminMessagesBroadcastModal
          open={broadcastOpen}
          onClose={() => setBroadcastOpen(false)}
          onSent={() => {
            void loadInbox({ silent: true });
          }}
          organizationId={api.organizationId}
          organizationSlug={api.organizationSlug}
          schoolName={api.schoolName}
          contacts={contacts}
          loadingContacts={loadingContacts}
          C={C}
          theme={theme}
        />
      ) : null}

      <AnimatePresence>
        {selectedStudent && teacherPortal && teacherStaffMemberId ? (
          <TeacherStudentDetailPanel
            key={selectedStudent.id}
            student={selectedStudent}
            organizationId={teacherPortal.organizationId}
            staffMemberId={teacherStaffMemberId}
            branding={teacherPortal.branding}
            schoolSlug={teacherPortal.organizationSlug}
            detailAccess="messageableFamily"
            onClose={() => setSelectedStudent(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
