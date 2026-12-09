import AsyncStorage from '@react-native-async-storage/async-storage';

import { reportMobileGlobalOperationalError } from '@/lib/mobile-global-error-reporting';

export const DEFAULT_PORTAL_CACHE_TTL_MS = 2 * 60 * 1000;

const DISK_WRITE_FAILURE_REPORT_WINDOW_MS = 10 * 60 * 1000;

const STORAGE_FULL_PATTERNS = [
  /no space left on device/i,
  /isn.t enough space/i,
  /NSCocoaErrorDomain Code=640\b/,
  /NSPOSIXErrorDomain Code=28\b/,
  /\bENOSPC\b/,
  /database or disk is full/i,
  /SQLITE_FULL/,
];

/**
 * Shared by every portal cache: once the device reports it is out of space, further disk
 * writes this launch would only fail again, so they're skipped and reported once.
 */
let diskWritesDisabled = false;

/** True when a storage error means the device itself is out of space (iOS 640 / ENOSPC, SQLite full). */
export function isStorageFullError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return STORAGE_FULL_PATTERNS.some((pattern) => pattern.test(message));
}

/** Test helper. */
export function resetPortalCacheDiskStateForTests(): void {
  diskWritesDisabled = false;
}

type DiskCacheEntry<T> = {
  cachedAt: number;
  data: T;
};

type MemoryCacheEntry<T> = {
  cachedAt: number;
  data: T;
};

const memoryClearHandlers = new Set<() => void>();

export function isStale(cachedAt: number | undefined, ttlMs: number): boolean {
  if (cachedAt === undefined) return true;
  return Date.now() - cachedAt > ttlMs;
}

export function registerPortalMemoryClear(handler: () => void): void {
  memoryClearHandlers.add(handler);
}

export function unregisterPortalMemoryClear(handler: () => void): void {
  memoryClearHandlers.delete(handler);
}

export async function clearAllPersistedPortalCaches(): Promise<void> {
  for (const handler of memoryClearHandlers) {
    handler();
  }

  const keys = await AsyncStorage.getAllKeys();
  const portalKeys = keys.filter(
    (key) =>
      key.startsWith('parent_') ||
      key.startsWith('school_admin_') ||
      key.startsWith('teacher_'),
  );
  if (portalKeys.length > 0) {
    await AsyncStorage.multiRemove(portalKeys);
  }
}

export type PortalFetchOptions = {
  refresh?: boolean;
  revalidate?: boolean;
};

export type PortalCache<T> = {
  get: (key: string) => T | null;
  getCachedAt: (key: string) => number | undefined;
  has: (key: string) => boolean;
  isStale: (key: string, ttlMs?: number) => boolean;
  hydrateFromDisk: (key: string) => Promise<T | null>;
  /**
   * Returns the memory copy when there is one (however old), else fetches.
   * `{ refresh: true }` always fetches (a new request). `{ revalidate: true }` always
   * fetches but joins a request already in flight (see `revalidate`).
   */
  fetchAndCache: (
    key: string,
    fetcher: () => Promise<T>,
    options?: PortalFetchOptions,
  ) => Promise<T>;
  /**
   * Always fetches, but joins a request already in flight for the key. Use for
   * stale-while-revalidate: show the cached copy, then call this.
   */
  revalidate: (key: string, fetcher: () => Promise<T>) => Promise<T>;
  prefetch: (key: string, fetcher: () => Promise<T>) => Promise<void>;
  /**
   * Writes a value (memory + disk) without fetching. `keepCachedAt` keeps the entry's age, for
   * local patches that shouldn't postpone the next revalidation.
   */
  set: (key: string, data: T, options?: { keepCachedAt?: boolean }) => void;
  /** Called whenever the key gets new data (fetch, revalidate, prefetch, set). */
  subscribe: (key: string, listener: () => void) => () => void;
  clearMemory: () => void;
};

export function createPortalCache<T>(diskCachePrefix: string): PortalCache<T> {
  const memoryCache = new Map<string, MemoryCacheEntry<T>>();
  const fetchPromises = new Map<string, Promise<T>>();
  const listeners = new Map<string, Set<() => void>>();
  let lastDiskWriteFailureReportAt = 0;
  /** Bumped by `clearMemory`; fetches started before a clear don't store their result. */
  let generation = 0;

  function diskKey(key: string): string {
    return `${diskCachePrefix}${key}`;
  }

  function notify(key: string): void {
    const keyListeners = listeners.get(key);
    if (!keyListeners) return;
    for (const listener of [...keyListeners]) {
      listener();
    }
  }

  async function readDisk(key: string): Promise<MemoryCacheEntry<T> | null> {
    try {
      const raw = await AsyncStorage.getItem(diskKey(key));
      if (!raw) return null;

      const entry = JSON.parse(raw) as DiskCacheEntry<T>;
      if (!entry?.data) return null;

      return { data: entry.data, cachedAt: entry.cachedAt };
    } catch {
      return null;
    }
  }

  function reportDiskWriteFailure(err: unknown): void {
    if (isStorageFullError(err)) {
      // Not our bug and not actionable per cache: the phone is full. Stop writing for this
      // launch (memory caching still works) and report once across all caches.
      if (diskWritesDisabled) return;
      diskWritesDisabled = true;
      reportMobileGlobalOperationalError('device_storage_full', err, {
        metadata: { cache: diskCachePrefix },
      });
      return;
    }

    const now = Date.now();
    if (now - lastDiskWriteFailureReportAt < DISK_WRITE_FAILURE_REPORT_WINDOW_MS) return;
    lastDiskWriteFailureReportAt = now;
    reportMobileGlobalOperationalError('portal_cache_disk_write_failed', err, {
      metadata: { cache: diskCachePrefix },
    });
  }

  /**
   * Disk is only a warm-start copy: a failed write (full storage, quota) must never fail
   * the fetch that already got fresh data. Reported at most once per window per cache.
   */
  function writeDisk(key: string, data: T, cachedAt: number): void {
    if (diskWritesDisabled) return;
    let serialized: string;
    try {
      serialized = JSON.stringify({ cachedAt, data } satisfies DiskCacheEntry<T>);
    } catch (err) {
      reportDiskWriteFailure(err);
      return;
    }
    AsyncStorage.setItem(diskKey(key), serialized).catch(reportDiskWriteFailure);
  }

  function store(key: string, data: T, cachedAt = Date.now()): void {
    memoryCache.set(key, { data, cachedAt });
    writeDisk(key, data, cachedAt);
    notify(key);
  }

  function runFetch(key: string, fetcher: () => Promise<T>, track: boolean): Promise<T> {
    const startedGeneration = generation;
    const promise: Promise<T> = fetcher().then(
      (data) => {
        if (fetchPromises.get(key) === promise) fetchPromises.delete(key);
        // A response for a session that was cleared meanwhile (sign-out, preview switch to
        // another family) must not land in the new session's cache.
        if (generation === startedGeneration) {
          store(key, data);
        }
        return data;
      },
      (error: unknown) => {
        if (fetchPromises.get(key) === promise) fetchPromises.delete(key);
        throw error;
      },
    );
    if (track) {
      fetchPromises.set(key, promise);
    }
    return promise;
  }

  const clearMemory = () => {
    generation += 1;
    const clearedKeys = [...memoryCache.keys()];
    memoryCache.clear();
    fetchPromises.clear();
    // Mounted hooks re-read (now empty) and load again for the new session or preview.
    for (const key of clearedKeys) notify(key);
  };

  registerPortalMemoryClear(clearMemory);

  const cache: PortalCache<T> = {
    get(key: string): T | null {
      return memoryCache.get(key)?.data ?? null;
    },

    getCachedAt(key: string): number | undefined {
      return memoryCache.get(key)?.cachedAt;
    },

    has(key: string): boolean {
      return memoryCache.has(key);
    },

    isStale(key: string, ttlMs = DEFAULT_PORTAL_CACHE_TTL_MS): boolean {
      return isStale(memoryCache.get(key)?.cachedAt, ttlMs);
    },

    async hydrateFromDisk(key: string): Promise<T | null> {
      const memoryCached = memoryCache.get(key);
      if (memoryCached) return memoryCached.data;

      const diskCached = await readDisk(key);
      // A fetch may have landed while the disk read was pending; never overwrite it.
      const landed = memoryCache.get(key);
      if (landed) return landed.data;
      if (diskCached) {
        memoryCache.set(key, diskCached);
        notify(key);
      }
      return diskCached?.data ?? null;
    },

    async fetchAndCache(
      key: string,
      fetcher: () => Promise<T>,
      options?: PortalFetchOptions,
    ): Promise<T> {
      const isRefresh = options?.refresh ?? false;

      if (options?.revalidate && !isRefresh) {
        return cache.revalidate(key, fetcher);
      }

      if (!isRefresh) {
        const memoryCached = memoryCache.get(key);
        if (memoryCached) return memoryCached.data;

        const inFlight = fetchPromises.get(key);
        if (inFlight) return inFlight;
      }

      return runFetch(key, fetcher, !isRefresh);
    },

    revalidate(key: string, fetcher: () => Promise<T>): Promise<T> {
      const inFlight = fetchPromises.get(key);
      if (inFlight) return inFlight;
      return runFetch(key, fetcher, true);
    },

    prefetch(key: string, fetcher: () => Promise<T>): Promise<void> {
      return cache.fetchAndCache(key, fetcher).then(
        () => undefined,
        () => undefined,
      );
    },

    set(key: string, data: T, options?: { keepCachedAt?: boolean }): void {
      const previous = options?.keepCachedAt ? memoryCache.get(key)?.cachedAt : undefined;
      store(key, data, previous);
    },

    subscribe(key: string, listener: () => void): () => void {
      let keyListeners = listeners.get(key);
      if (!keyListeners) {
        keyListeners = new Set();
        listeners.set(key, keyListeners);
      }
      keyListeners.add(listener);
      return () => {
        const current = listeners.get(key);
        if (!current) return;
        current.delete(listener);
        if (current.size === 0) listeners.delete(key);
      };
    },

    clearMemory,
  };

  return cache;
}

export type PortalProviderInitResult<T> = {
  data: T | null;
  hasLoaded: boolean;
  isLoading: boolean;
  shouldBackgroundRefresh: boolean;
};

export async function resolvePortalProviderInit<T>(
  key: string,
  cache: PortalCache<T>,
  hydrateFromDisk: () => Promise<T | null>,
  ttlMs = DEFAULT_PORTAL_CACHE_TTL_MS,
): Promise<PortalProviderInitResult<T>> {
  const memoryCached = cache.get(key);
  if (memoryCached) {
    return {
      data: memoryCached,
      hasLoaded: true,
      isLoading: false,
      shouldBackgroundRefresh: cache.isStale(key, ttlMs),
    };
  }

  const diskCached = await hydrateFromDisk();
  if (diskCached) {
    return {
      data: diskCached,
      hasLoaded: true,
      isLoading: false,
      shouldBackgroundRefresh: cache.isStale(key, ttlMs),
    };
  }

  return {
    data: null,
    hasLoaded: false,
    isLoading: true,
    shouldBackgroundRefresh: true,
  };
}
