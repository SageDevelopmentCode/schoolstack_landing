import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useParentHome } from '@/contexts/parent-home-context';
import { createParentPortalErrorReporter } from '@/lib/mobile-error-reporter';
import type {
  ParentFridayBranchClassDetailBundle,
  ParentFridayBranchPageBundle,
} from '@/lib/parent/parent-friday-branch-types';
import { applyFridayBranchClassDetailToBundle } from '@/lib/parent/parent-friday-branch-utils';
import { isParentFridayBranchScheduleLoadEnabled } from '@/lib/parent/parent-features';
import { createParentPortalCache } from '@/lib/parent/parent-portal-cache';
import {
  fetchParentFridayBranchSchedule,
  isFridayBranchParentPortalPausedError,
} from '@/lib/parent/parent-portal-api';
import { usePortalResource } from '@/lib/use-portal-resource';

const FRIDAY_BRANCH_PAUSED_MESSAGE = 'Friday Branch signup is paused.';

type ParentFridayBranchContextValue = {
  bundle: ParentFridayBranchPageBundle | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  ensureLoaded: () => void;
  refresh: () => Promise<void>;
  applyClassDetailUpdate: (classId: string, detail: ParentFridayBranchClassDetailBundle) => void;
  setBundle: (bundle: ParentFridayBranchPageBundle) => void;
};

const ParentFridayBranchContext = createContext<ParentFridayBranchContextValue | null>(null);

const fridayBranchCache = createParentPortalCache<ParentFridayBranchPageBundle>(
  'parent_friday_branch:v1:',
);

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

type ParentFridayBranchProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
  authReady?: boolean;
};

/**
 * Friday Branch schedule. Loads with the portal only when Home says the school has Friday
 * Branch on and signup isn't paused; otherwise it never requests anything.
 */
export function ParentFridayBranchProvider({
  children,
  organizationId,
  slug,
  authReady = true,
}: ParentFridayBranchProviderProps) {
  const { data: homeData, hasLoaded: homeHasLoaded } = useParentHome();
  const scheduleLoadEnabled = isParentFridayBranchScheduleLoadEnabled(homeData, homeHasLoaded);
  const homePaused = Boolean(homeData?.fridayBranchParentPortalPaused);
  const key = cacheKey(organizationId, slug);

  // Set when the schedule request itself says signup is paused (Home may be older).
  const [pausedByServer, setPausedByServer] = useState(false);

  const reportError = useMemo(
    () => createParentPortalErrorReporter(organizationId),
    [organizationId],
  );

  const resource = usePortalResource({
    cache: fridayBranchCache,
    key,
    fetcher: async () => {
      const bundle = await fetchParentFridayBranchSchedule(organizationId);
      setPausedByServer(false);
      return bundle;
    },
    ready: authReady && scheduleLoadEnabled,
    eager: true,
    onError: (loadError) => {
      if (isFridayBranchParentPortalPausedError(loadError)) {
        setPausedByServer(true);
        return FRIDAY_BRANCH_PAUSED_MESSAGE;
      }
      reportError('friday_branch.load', loadError);
      return loadError instanceof Error ? loadError.message : 'Failed to load Friday Branch.';
    },
  });

  const { refresh: refreshResource, mutate, ensureLoaded } = resource;

  const refresh = useCallback(async () => {
    await refreshResource();
  }, [refreshResource]);

  const applyClassDetailUpdate = useCallback(
    (classId: string, detail: ParentFridayBranchClassDetailBundle) => {
      mutate((current) => applyFridayBranchClassDetailToBundle(current, classId, detail));
    },
    [mutate],
  );

  const setBundle = useCallback(
    (nextBundle: ParentFridayBranchPageBundle) => {
      fridayBranchCache.set(key, nextBundle, { keepCachedAt: true });
    },
    [key],
  );

  const state = useMemo(() => {
    if (!scheduleLoadEnabled) {
      if (!homeHasLoaded) {
        // Home decides whether Friday Branch is on; show any cached copy until then.
        return {
          bundle: resource.data,
          isLoading: resource.data == null,
          isRefreshing: false,
          error: null,
          hasLoaded: resource.data != null,
        };
      }
      return {
        bundle: null,
        isLoading: false,
        isRefreshing: false,
        error: homePaused ? FRIDAY_BRANCH_PAUSED_MESSAGE : null,
        hasLoaded: true,
      };
    }
    if (pausedByServer) {
      return {
        bundle: null,
        isLoading: false,
        isRefreshing: resource.isRefreshing,
        error: FRIDAY_BRANCH_PAUSED_MESSAGE,
        hasLoaded: resource.hasLoaded,
      };
    }
    return {
      bundle: resource.data,
      isLoading: resource.isLoading,
      isRefreshing: resource.isRefreshing,
      error: resource.error,
      hasLoaded: resource.hasLoaded,
    };
  }, [
    homeHasLoaded,
    homePaused,
    pausedByServer,
    resource.data,
    resource.error,
    resource.hasLoaded,
    resource.isLoading,
    resource.isRefreshing,
    scheduleLoadEnabled,
  ]);

  const value = useMemo(
    () => ({
      ...state,
      ensureLoaded,
      refresh,
      applyClassDetailUpdate,
      setBundle,
    }),
    [applyClassDetailUpdate, ensureLoaded, refresh, setBundle, state],
  );

  return (
    <ParentFridayBranchContext.Provider value={value}>
      {children}
    </ParentFridayBranchContext.Provider>
  );
}

export function useParentFridayBranch(): ParentFridayBranchContextValue {
  const context = useContext(ParentFridayBranchContext);
  if (!context) {
    throw new Error('useParentFridayBranch must be used within ParentFridayBranchProvider');
  }
  return context;
}
