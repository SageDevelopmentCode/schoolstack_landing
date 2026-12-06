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
import type { BulletinPost } from '@/lib/school-bulletin/types';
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

/**
 * A program Home's bulletin posts if that Home is already in memory, else null.
 * The bulletin detail route sits outside the program's routes, so the provider
 * has no program data there; this lets it open a post the program Home showed.
 */
export function peekParentProgramHomeBulletinPosts(
  organizationId: string,
  slug: string,
  programSlug: string,
): BulletinPost[] | null {
  return programHomeCache.get(cacheKey(organizationId, slug, programSlug))?.bulletinPosts ?? null;
}

type ParentProgramHomeProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  /**
   * Null on the main portal. The provider stays mounted either way so switching
   * into a program does not remount the shell.
   */
  programSlug: string | null;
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

  const hasProgram = Boolean(programSlug);
  const resource = usePortalResource({
    cache: programHomeCache,
    key: programSlug
      ? cacheKey(organizationId, slug, programSlug)
      : `idle:${organizationId}:${slug}`,
    fetcher: () => fetchParentProgramHomeData(organizationId, slug, programSlug ?? ''),
    ready: authReady && hasProgram,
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
      data: hasProgram ? data : null,
      isLoading: hasProgram ? resource.isLoading : false,
      isRefreshing: hasProgram ? resource.isRefreshing : false,
      error: hasProgram ? resource.error : null,
      hasLoaded: hasProgram ? resource.hasLoaded : false,
      ensureLoaded: resource.ensureLoaded,
      refresh,
      applySignedForm,
    }),
    [
      applySignedForm,
      data,
      hasProgram,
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

/** Null outside the parent portal. On the main portal, `data` stays null. */
export function useOptionalParentProgramHome(): ParentProgramHomeContextValue | null {
  return useContext(ParentProgramHomeContext);
}
