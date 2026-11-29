import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import type { ParentFormDetail } from '@/lib/parent/parent-forms-documents-types';
import { patchParentHomeAfterFormSigned } from '@/lib/parent/parent-forms-documents-utils';
import {
  fetchParentProgramHomeData,
  normalizeParentProgramHomeData,
  type ParentProgramHomeData,
} from '@/lib/parent/parent-portal-api';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentProgramHomeContextValue = {
  data: ParentProgramHomeData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  applySignedForm: (detail: ParentFormDetail) => void;
};

const ParentProgramHomeContext = createContext<ParentProgramHomeContextValue | null>(null);

const programHomeCache = createParentPortalCache<ParentProgramHomeData>('parent_program_home:');

function cacheKey(organizationId: string, slug: string, programSlug: string): string {
  return `${organizationId}:${slug}:p:${programSlug}`;
}

type ParentProgramHomeProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  programSlug: string;
  authReady?: boolean;
};

export function ParentProgramHomeProvider({
  children,
  organizationId,
  slug,
  programSlug,
  authReady = true,
}: ParentProgramHomeProviderProps) {
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: programHomeCache,
    key: cacheKey(organizationId, slug, programSlug),
    fetcher: () => fetchParentProgramHomeData(organizationId, slug, programSlug),
    ready: authReady,
    onError: (loadError) => {
      reportError('parent_program_home_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load home.';
    },
  });

  // Fetches are normalized already; this covers copies written to disk by older app versions.
  const data = useMemo(
    () => (resource.data ? normalizeParentProgramHomeData(resource.data) : null),
    [resource.data],
  );

  const { refresh: refreshResource, mutate } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const applySignedForm = useCallback(
    (detail: ParentFormDetail) => {
      mutate((current) => ({ ...current, ...patchParentHomeAfterFormSigned(current, detail) }));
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

  return (
    <ParentProgramHomeContext.Provider value={value}>{children}</ParentProgramHomeContext.Provider>
  );
}

export function useParentProgramHome(): ParentProgramHomeContextValue {
  const context = useContext(ParentProgramHomeContext);
  if (!context) {
    throw new Error('useParentProgramHome must be used within ParentProgramHomeProvider');
  }
  return context;
}
