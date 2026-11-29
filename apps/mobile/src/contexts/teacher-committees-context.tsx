import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import type { CommitteesContextValue } from '@/lib/committees/committees-portal-config';
import { createTeacherPortalErrorReporter } from '@/lib/mobile-error-reporter';
import type { ParentCommitteesData } from '@/lib/parent/parent-committees-types';
import {
  createTeacherPortalCache,
  resolveTeacherPortalProviderInit,
  type PortalFetchOptions,
} from '@/lib/teacher/teacher-portal-cache';
import {
  fetchTeacherCommitteesBrowse,
  fetchTeacherCommitteesMine,
} from '@/lib/teacher/teacher-portal-api';

const TeacherCommitteesContext = createContext<CommitteesContextValue | null>(null);

const committeesCache = createTeacherPortalCache<ParentCommitteesData>('teacher_committees:');

function cacheKey(organizationId: string, slug: string): string {
  return `${organizationId}:${slug}`;
}

async function fetchAndCacheTeacherCommittees(
  organizationId: string,
  slug: string,
  options?: PortalFetchOptions,
): Promise<ParentCommitteesData> {
  const key = cacheKey(organizationId, slug);
  return committeesCache.fetchAndCache(
    key,
    async () => {
      const [browseCommittees, myCommittees] = await Promise.all([
        fetchTeacherCommitteesBrowse(organizationId),
        fetchTeacherCommitteesMine(organizationId),
      ]);
      return { browseCommittees, myCommittees };
    },
    options,
  );
}

export function prefetchTeacherCommittees(organizationId: string, slug: string): Promise<void> {
  const key = cacheKey(organizationId, slug);
  return committeesCache.prefetch(key, () => fetchAndCacheTeacherCommittees(organizationId, slug));
}

export async function hydrateTeacherCommitteesFromDisk(
  organizationId: string,
  slug: string,
): Promise<ParentCommitteesData | null> {
  return committeesCache.hydrateFromDisk(cacheKey(organizationId, slug));
}

type TeacherCommitteesProviderProps = {
  children: ReactNode;
  organizationId: string;
  slug: string;
};

export function TeacherCommitteesProvider({
  children,
  organizationId,
  slug,
}: TeacherCommitteesProviderProps) {
  const key = cacheKey(organizationId, slug);
  const cached = committeesCache.get(key);

  const [browseCommittees, setBrowseCommittees] = useState(cached?.browseCommittees ?? []);
  const [myCommittees, setMyCommittees] = useState(cached?.myCommittees ?? []);
  const [isLoading, setIsLoading] = useState(!cached);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(Boolean(cached));
  const fetchPromiseRef = useRef<Promise<void> | null>(null);
  const reportError = useMemo(
    () => createTeacherPortalErrorReporter(organizationId),
    [organizationId],
  );

  const applyData = useCallback((data: ParentCommitteesData | null | undefined) => {
    setBrowseCommittees(data?.browseCommittees ?? []);
    setMyCommittees(data?.myCommittees ?? []);
  }, []);

  const load = useCallback(
    async (options?: { refresh?: boolean }) => {
      const isRefresh = options?.refresh ?? false;

      if (fetchPromiseRef.current && !isRefresh) {
        await fetchPromiseRef.current;
        return;
      }

      const run = async () => {
        const hasCachedData = Boolean(committeesCache.get(key));
        if (isRefresh) {
          setIsRefreshing(true);
        } else if (!hasCachedData) {
          setIsLoading(true);
        }
        setError(null);

        try {
          const nextData = await fetchAndCacheTeacherCommittees(organizationId, slug, {
            refresh: isRefresh,
          });
          applyData(nextData);
          setHasLoaded(true);
        } catch (loadError) {
          reportError('committees.load', loadError);
          setError(loadError instanceof Error ? loadError.message : 'Failed to load committees.');
        } finally {
          setIsLoading(false);
          setIsRefreshing(false);
          fetchPromiseRef.current = null;
        }
      };

      const promise = run();
      if (!isRefresh) {
        fetchPromiseRef.current = promise;
      }
      await promise;
    },
    [applyData, key, organizationId, reportError, slug],
  );

  const ensureLoaded = useCallback(() => {
    if (hasLoaded || fetchPromiseRef.current) return;
    void load();
  }, [hasLoaded, load]);

  const refresh = useCallback(async () => {
    await load({ refresh: true });
  }, [load]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const resolved = await resolveTeacherPortalProviderInit(key, committeesCache, () =>
        hydrateTeacherCommitteesFromDisk(organizationId, slug),
      );
      if (cancelled) return;

      applyData(resolved.data);
      setHasLoaded(resolved.hasLoaded);
      setIsLoading(resolved.isLoading);
      setError(null);

      if (!resolved.shouldBackgroundRefresh) {
        return;
      }

      if (resolved.data) {
        setIsRefreshing(true);
      }

      try {
        await fetchAndCacheTeacherCommittees(organizationId, slug, { revalidate: true });
        if (cancelled) return;

        applyData(committeesCache.get(key));
        setHasLoaded(Boolean(committeesCache.get(key)));
        setError(null);
      } catch (loadError) {
        reportError('committees.load', loadError);
        if (!cancelled && !committeesCache.get(key)) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load committees.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
    };
  }, [applyData, key, organizationId, reportError, slug]);

  const getBrowseCommittee = useCallback(
    (committeeId: string) =>
      browseCommittees.find((committee) => committee.id === committeeId) ?? null,
    [browseCommittees],
  );

  const value = useMemo(
    (): CommitteesContextValue => ({
      browseCommittees,
      myCommittees,
      isLoading,
      isRefreshing,
      error,
      hasLoaded,
      ensureLoaded,
      refresh,
      getBrowseCommittee,
    }),
    [
      browseCommittees,
      ensureLoaded,
      error,
      getBrowseCommittee,
      hasLoaded,
      isLoading,
      isRefreshing,
      myCommittees,
      refresh,
    ],
  );

  return (
    <TeacherCommitteesContext.Provider value={value}>{children}</TeacherCommitteesContext.Provider>
  );
}

export function useTeacherCommittees(): CommitteesContextValue {
  const context = useContext(TeacherCommitteesContext);
  if (!context) {
    throw new Error('useTeacherCommittees must be used within TeacherCommitteesProvider');
  }
  return context;
}
