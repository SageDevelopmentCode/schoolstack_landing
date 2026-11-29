import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { DEFAULT_PORTAL_CACHE_TTL_MS, type PortalCache } from '@/lib/portal-cache';

export type PortalResourceOptions<T> = {
  cache: PortalCache<T>;
  key: string;
  fetcher: () => Promise<T>;
  /** No requests until true (e.g. auth not ready yet). Cached data still shows. */
  ready?: boolean;
  /**
   * `true`: load as soon as the provider mounts (tabs, Home).
   * `false`: load the first time a screen calls `ensureLoaded()` (More-menu features).
   */
  eager?: boolean;
  ttlMs?: number;
  /**
   * Report a failed load and return the message to show. The hook only shows it when there is
   * nothing cached, or when the user asked for the refresh; background failures stay quiet.
   */
  onError: (error: unknown) => string;
  /** Re-check stale data when the app comes back to the foreground. Default true. */
  revalidateOnForeground?: boolean;
};

export type PortalResource<T> = {
  data: T | null;
  /** Nothing to show yet and a load is pending or in progress. */
  isLoading: boolean;
  /** An explicit `refresh()` (pull to refresh) is running. Background checks never set this. */
  isRefreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  /** Loads once when nothing is cached; retries after a failed load. Stable identity. */
  ensureLoaded: () => void;
  /**
   * Always fetches (no-op until `ready`). `silent` skips `isRefreshing` (e.g. realtime).
   * Resolves null on failure.
   */
  refresh: (options?: { silent?: boolean }) => Promise<T | null>;
  /** Patches the cached value (memory + disk) after a local change; no-op when nothing loaded. */
  mutate: (updater: (current: T) => T) => void;
};

type RunMode = 'background' | 'refresh' | 'silent';

/**
 * Stale-while-revalidate data for a portal provider, backed by `createPortalCache`.
 *
 * - Shows the memory or disk copy at once, then re-fetches it in the background when it is
 *   older than `ttlMs` (and again when the app returns to the foreground).
 * - State follows the cache, so a prefetch, another screen's refresh or a cache clear (sign-out,
 *   preview switch) reaches every provider using the same key.
 * - Joins requests already in flight for the key, so mounting never duplicates a prefetch.
 */
export function usePortalResource<T>(options: PortalResourceOptions<T>): PortalResource<T> {
  const {
    cache,
    key,
    ready = true,
    eager = true,
    ttlMs = DEFAULT_PORTAL_CACHE_TTL_MS,
    revalidateOnForeground = true,
  } = options;

  const fetcherRef = useRef(options.fetcher);
  fetcherRef.current = options.fetcher;
  const onErrorRef = useRef(options.onError);
  onErrorRef.current = options.onError;
  const keyRef = useRef(key);
  keyRef.current = key;
  const readyRef = useRef(ready);
  readyRef.current = ready;

  const subscribe = useCallback(
    (listener: () => void) => cache.subscribe(key, listener),
    [cache, key],
  );
  const getSnapshot = useCallback(() => cache.get(key), [cache, key]);
  const data = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const [requestedKey, setRequestedKey] = useState<string | null>(null);
  const [fetchingKey, setFetchingKey] = useState<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null);

  // Refs mirror the state above so the callbacks keep a stable identity: screens call
  // `ensureLoaded` from effects, and a changing identity would retry in a loop on failure.
  const fetchingKeyRef = useRef<string | null>(null);
  const settledKeyRef = useRef<string | null>(null);

  const wanted = eager || requestedKey === key;
  const active = ready && wanted;

  const run = useCallback(
    async (mode: RunMode): Promise<T | null> => {
      const runKey = key;
      const hadData = cache.get(runKey) != null;
      const isCurrent = () => keyRef.current === runKey;

      if (mode === 'refresh') setRefreshCount((count) => count + 1);
      if (mode === 'refresh' || !hadData) setErrorState(null);
      if (!hadData) {
        fetchingKeyRef.current = runKey;
        setFetchingKey(runKey);
      }

      try {
        // Background loads join a request in flight (a prefetch, another provider); explicit
        // and realtime refreshes always start a new one so they never get an older answer.
        const result =
          mode === 'background'
            ? await cache.revalidate(runKey, () => fetcherRef.current())
            : await cache.fetchAndCache(runKey, () => fetcherRef.current(), { refresh: true });
        // A failed pull-to-refresh leaves an error up even when cached data is showing.
        // A later success (foreground revalidation, silent refresh) has current data, so
        // drop that message. A failure that settles afterward can still set its own.
        setErrorState((current) => (current?.key === runKey ? null : current));
        return result;
      } catch (error) {
        const message = onErrorRef.current(error);
        if (isCurrent() && (mode === 'refresh' || cache.get(runKey) == null)) {
          setErrorState({ key: runKey, message });
        }
        return null;
      } finally {
        if (mode === 'refresh') setRefreshCount((count) => Math.max(0, count - 1));
        if (isCurrent()) {
          settledKeyRef.current = runKey;
          setSettledKey(runKey);
          if (fetchingKeyRef.current === runKey) {
            fetchingKeyRef.current = null;
            setFetchingKey(null);
          }
        }
      }
    },
    [cache, key],
  );

  const dataMissing = data == null;

  // Initial load, key changes, and reloading after the cache was cleared under us.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    void (async () => {
      if (cache.get(key) == null) {
        await cache.hydrateFromDisk(key);
      }
      if (cancelled) return;

      if (cache.get(key) != null && !cache.isStale(key, ttlMs)) {
        settledKeyRef.current = key;
        setSettledKey(key);
        return;
      }
      await run('background');
    })();

    return () => {
      cancelled = true;
    };
  }, [active, cache, dataMissing, key, run, ttlMs]);

  useEffect(() => {
    if (!active || !revalidateOnForeground) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (cache.get(key) != null && cache.isStale(key, ttlMs)) {
        void run('background');
      }
    });
    return () => subscription.remove();
  }, [active, cache, key, revalidateOnForeground, run, ttlMs]);

  const ensureLoaded = useCallback(() => {
    const currentKey = keyRef.current;
    // Activate a lazy resource even when data is cached, so the stale and foreground checks run.
    if (!eager) {
      setRequestedKey((current) => (current === currentKey ? current : currentKey));
    }
    if (cache.get(currentKey) != null) return;
    // A previous attempt for this key failed: try again.
    if (
      readyRef.current &&
      settledKeyRef.current === currentKey &&
      fetchingKeyRef.current !== currentKey
    ) {
      void run('background');
    }
  }, [cache, eager, run]);

  const refresh = useCallback(
    (refreshOptions?: { silent?: boolean }) => {
      if (!readyRef.current) {
        return Promise.resolve(cache.get(keyRef.current));
      }
      if (!eager) {
        setRequestedKey((current) => (current === keyRef.current ? current : keyRef.current));
      }
      return run(refreshOptions?.silent ? 'silent' : 'refresh');
    },
    [cache, eager, run],
  );

  const mutate = useCallback(
    (updater: (current: T) => T) => {
      const currentKey = keyRef.current;
      const current = cache.get(currentKey);
      if (current == null) return;
      cache.set(currentKey, updater(current), { keepCachedAt: true });
    },
    [cache],
  );

  const error = errorState?.key === key ? errorState.message : null;
  const isLoading =
    data == null && (fetchingKey === key || (settledKey !== key && error === null));

  return {
    data,
    isLoading,
    isRefreshing: refreshCount > 0,
    error,
    hasLoaded: data != null,
    ensureLoaded,
    refresh,
    mutate,
  };
}
