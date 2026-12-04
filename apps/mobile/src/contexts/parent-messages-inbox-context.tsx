import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { useParentPortalContext } from '@/contexts/parent-portal-context';
import { loadParentMessagesInbox } from '@/lib/messages/parent-api';
import type { MessageContact, MessageThreadSummary } from '@/lib/messages/types';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import { getActivePreviewSession } from '@/lib/platform-admin/preview-session-store';
import { usePortalResource } from '@/lib/use-portal-resource';

export type ParentMessagesInboxData = {
  threads: MessageThreadSummary[];
  contacts: MessageContact[];
  guardianId: string | null;
};

type ParentMessagesInboxContextValue = {
  threads: MessageThreadSummary[];
  contacts: MessageContact[];
  guardianId: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  /** `silent` (realtime) refetches without showing the pull-to-refresh state. */
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  /** True when the copy on screen is older than the cache TTL (or missing). */
  isStale: () => boolean;
};

const ParentMessagesInboxContext = createContext<ParentMessagesInboxContextValue | null>(null);

const messagesInboxCache = createParentPortalCache<ParentMessagesInboxData>('parent_messages:');

const EMPTY_THREADS: MessageThreadSummary[] = [];
const EMPTY_CONTACTS: MessageContact[] = [];

function cacheKey(organizationId: string, schoolName: string, programId?: string): string {
  const session = getActivePreviewSession();
  const previewGuardianSuffix =
    session?.portal === 'parent' && session.guardianId ? `:g:${session.guardianId}` : '';
  if (programId) {
    return `${organizationId}:${schoolName}:p:${programId}${previewGuardianSuffix}`;
  }
  return `${organizationId}:${schoolName}${previewGuardianSuffix}`;
}

async function fetchParentMessagesInboxData(
  organizationId: string,
  schoolName: string,
  programId?: string,
): Promise<ParentMessagesInboxData> {
  const inbox = await loadParentMessagesInbox(organizationId, schoolName, programId);
  return {
    threads: inbox.threads,
    contacts: inbox.contacts,
    guardianId: inbox.guardianId ?? null,
  };
}

export function prefetchParentMessagesInbox(
  organizationId: string,
  schoolName: string,
): Promise<void> {
  const key = cacheKey(organizationId, schoolName);
  return messagesInboxCache.prefetch(key, () =>
    fetchParentMessagesInboxData(organizationId, schoolName),
  );
}

type ParentMessagesInboxProviderProps = {
  children: ReactNode;
  organizationId: string;
  schoolName: string;
  authReady?: boolean;
};

export function ParentMessagesInboxProvider({
  children,
  organizationId,
  schoolName,
  authReady = true,
}: ParentMessagesInboxProviderProps) {
  const { activeProgramSlug, programsByPortalSlug } = useParentPortalContext();
  const programId = activeProgramSlug
    ? programsByPortalSlug[activeProgramSlug]?.programId
    : undefined;
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const key = cacheKey(organizationId, schoolName, programId);
  const resource = usePortalResource({
    cache: messagesInboxCache,
    key,
    fetcher: () => fetchParentMessagesInboxData(organizationId, schoolName, programId),
    ready: authReady,
    onError: (loadError) => {
      reportError('parent_messages_inbox_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load messages.';
    },
  });

  const { refresh: refreshResource } = resource;
  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      await refreshResource(options);
    },
    [refreshResource],
  );
  const isStale = useCallback(() => messagesInboxCache.isStale(key), [key]);

  const value = useMemo(
    () => ({
      threads: resource.data?.threads ?? EMPTY_THREADS,
      contacts: resource.data?.contacts ?? EMPTY_CONTACTS,
      guardianId: resource.data?.guardianId ?? null,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      refresh,
      isStale,
    }),
    [
      isStale,
      refresh,
      resource.data,
      resource.error,
      resource.hasLoaded,
      resource.isLoading,
      resource.isRefreshing,
    ],
  );

  return (
    <ParentMessagesInboxContext.Provider value={value}>{children}</ParentMessagesInboxContext.Provider>
  );
}

export function useParentMessagesInbox(): ParentMessagesInboxContextValue {
  const context = useContext(ParentMessagesInboxContext);
  if (!context) {
    throw new Error('useParentMessagesInbox must be used within ParentMessagesInboxProvider');
  }
  return context;
}
