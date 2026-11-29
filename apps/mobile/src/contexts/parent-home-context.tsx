import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import type { ParentFormDetail } from '@/lib/parent/parent-forms-documents-types';
import { patchParentHomeAfterFormSigned } from '@/lib/parent/parent-forms-documents-utils';
import {
  fetchParentHomeData,
  normalizeParentHomeData,
  type ParentHomeData,
} from '@/lib/parent/parent-portal-api';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentHomeContextValue = {
  data: ParentHomeData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  applySignedForm: (detail: ParentFormDetail) => void;
};

const ParentHomeContext = createContext<ParentHomeContextValue | null>(null);

const homeCache = createParentPortalCache<ParentHomeData>('parent_home:');

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

export function prefetchParentHome(organizationId: string, slug: string): Promise<void> {
  const key = cacheKey(organizationId, slug);
  return homeCache.prefetch(key, () => fetchParentHomeData(organizationId, slug));
}

export async function hydrateParentHomeFromDisk(
  organizationId: string,
  slug: string,
): Promise<ParentHomeData | null> {
  const data = await homeCache.hydrateFromDisk(cacheKey(organizationId, slug));
  return data ? normalizeParentHomeData(data) : null;
}

export async function clearPersistedParentHomeCache(): Promise<void> {
  homeCache.clearMemory();
}

type ParentHomeProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

export function ParentHomeProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentHomeProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: homeCache,
    key: cacheKey(organizationId, slug),
    fetcher: () => fetchParentHomeData(organizationId, slug),
    ready: authReady,
    onError: (loadError) => {
      reportError('parent_home_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load home.';
    },
  });

  // Fetches are normalized already; this covers copies written to disk by older app versions.
  const data = useMemo(
    () => (resource.data ? normalizeParentHomeData(resource.data) : null),
    [resource.data],
  );

  const { refresh: refreshResource, mutate } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const applySignedForm = useCallback(
    (detail: ParentFormDetail) => {
      mutate((current) => patchParentHomeAfterFormSigned(current, detail));
    },
    [mutate],
  );

  const value = useMemo(
    () => ({
      data,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      applySignedForm,
    }),
    [
      applySignedForm,
      data,
      refresh,
      resource.ensureLoaded,
      resource.error,
      resource.hasLoaded,
      resource.isLoading,
      resource.isRefreshing,
    ],
  );

  return <ParentHomeContext.Provider value={value}>{children}</ParentHomeContext.Provider>;
}

export function useParentHome(): ParentHomeContextValue {
  const context = useContext(ParentHomeContext);
  if (!context) {
    throw new Error('useParentHome must be used within ParentHomeProvider');
  }
  return context;
}
