import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { useIsParentTabFeature, useParentPortalContext } from '@/contexts/parent-portal-context';
import {
  fetchParentCalendarData,
  type ParentCalendarData,
} from '@/lib/parent/parent-portal-api';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import { usePortalResource } from '@/lib/use-portal-resource';

type ParentCalendarContextValue = {
  data: ParentCalendarData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
};

const ParentCalendarContext = createContext<ParentCalendarContextValue | null>(null);

const calendarCache = createParentPortalCache<ParentCalendarData>('parent_calendar:');

function cacheKey(organizationId: string, slug: string, programId?: string): string {
  if (programId) {
    return `${organizationId}:${slug}:p:${programId}`;
  }
  return `${organizationId}:${slug}`;
}

export function prefetchParentCalendar(organizationId: string, slug: string): Promise<void> {
  const key = cacheKey(organizationId, slug);
  return calendarCache.prefetch(key, () => fetchParentCalendarData(organizationId, slug));
}

type ParentCalendarProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

export function ParentCalendarProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentCalendarProviderProps) {
  const { activeProgramSlug, programsByPortalSlug } = useParentPortalContext();
  const programId = activeProgramSlug
    ? programsByPortalSlug[activeProgramSlug]?.programId
    : undefined;
  const isTab = useIsParentTabFeature('calendar');
  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: calendarCache,
    key: cacheKey(organizationId, slug, programId),
    fetcher: () => fetchParentCalendarData(organizationId, slug, programId),
    ready: authReady,
    eager: isTab,
    onError: (loadError) => {
      reportError('parent_calendar_load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load calendar.';
    },
  });

  const { refresh: refreshResource } = resource;
  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const value = useMemo(
    () => ({
      data: resource.data,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
      ensureLoaded: resource.ensureLoaded,
      refresh,
    }),
    [
      refresh,
      resource.data,
      resource.ensureLoaded,
      resource.error,
      resource.hasLoaded,
      resource.isLoading,
      resource.isRefreshing,
    ],
  );

  return (
    <ParentCalendarContext.Provider value={value}>{children}</ParentCalendarContext.Provider>
  );
}

export function useParentCalendar(): ParentCalendarContextValue {
  const context = useContext(ParentCalendarContext);
  if (!context) {
    throw new Error('useParentCalendar must be used within ParentCalendarProvider');
  }
  return context;
}
