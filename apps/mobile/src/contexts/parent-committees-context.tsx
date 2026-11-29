import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import type { ParentCommitteesData } from '@/lib/parent/parent-committees-types';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import {
  fetchParentCommitteesBrowse,
  fetchParentCommitteesMine,
} from '@/lib/parent/parent-portal-api';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentCommitteesContextValue = {
  browseCommittees: ParentCommitteesData['browseCommittees'];
  myCommittees: ParentCommitteesData['myCommittees'];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  getBrowseCommittee: (committeeId: string) => ParentCommitteesData['browseCommittees'][number] | null;
};

const ParentCommitteesContext = createContext<ParentCommitteesContextValue | null>(null);

const committeesCache = createParentPortalCache<ParentCommitteesData>('parent_committees:');

const EMPTY_BROWSE: ParentCommitteesData['browseCommittees'] = [];
const EMPTY_MINE: ParentCommitteesData['myCommittees'] = [];

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

async function fetchParentCommitteesData(organizationId: string): Promise<ParentCommitteesData> {
  const [browseCommittees, myCommittees] = await Promise.all([
    fetchParentCommitteesBrowse(organizationId),
    fetchParentCommitteesMine(organizationId),
  ]);
  return { browseCommittees, myCommittees };
}

type ParentCommitteesProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

/**
 * Committees load the first time a committees screen calls `ensureLoaded()` (not when the
 * portal opens), so schools without committees never request them.
 */
export function ParentCommitteesProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentCommitteesProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: committeesCache,
    key: cacheKey(organizationId, slug),
    fetcher: () => fetchParentCommitteesData(organizationId),
    ready: authReady,
    eager: false,
    onError: (loadError) => {
      reportError('committees.load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load committees.';
    },
  });

  const browseCommittees = resource.data?.browseCommittees ?? EMPTY_BROWSE;
  const myCommittees = resource.data?.myCommittees ?? EMPTY_MINE;

  const { refresh: refreshResource } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const getBrowseCommittee = useCallback(
    (committeeId: string) =>
      browseCommittees.find((committee) => committee.id === committeeId) ?? null,
    [browseCommittees],
  );

  const value = useMemo(
    () => ({
      browseCommittees,
      myCommittees,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      getBrowseCommittee,
    }),
    [
      browseCommittees,
      getBrowseCommittee,
      myCommittees,
      refresh,
      resource.ensureLoaded,
      resource.error,
      resource.hasLoaded,
      resource.isLoading,
      resource.isRefreshing,
    ],
  );

  return (
    <ParentCommitteesContext.Provider value={value}>{children}</ParentCommitteesContext.Provider>
  );
}

export function useParentCommittees(): ParentCommitteesContextValue {
  const context = useContext(ParentCommitteesContext);
  if (!context) {
    throw new Error('useParentCommittees must be used within ParentCommitteesProvider');
  }
  return context;
}
