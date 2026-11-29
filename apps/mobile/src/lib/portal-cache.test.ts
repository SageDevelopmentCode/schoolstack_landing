jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockReportGlobal = jest.fn();
jest.mock('@/lib/mobile-global-error-reporting', () => ({
  reportMobileGlobalOperationalError: (...args: unknown[]) => mockReportGlobal(...args),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

import { createPortalCache, resolvePortalProviderInit } from '@/lib/portal-cache';

type Payload = { value: string };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  await AsyncStorage.clear();
  mockReportGlobal.mockClear();
  jest.restoreAllMocks();
});

describe('portal cache stale-while-revalidate', () => {
  it('revalidates a stale disk entry instead of returning it again', async () => {
    const cache = createPortalCache<Payload>('test_swr:');
    await AsyncStorage.setItem(
      'test_swr:k',
      JSON.stringify({ cachedAt: Date.now() - 60 * 60 * 1000, data: { value: 'old' } }),
    );

    const init = await resolvePortalProviderInit('k', cache, () => cache.hydrateFromDisk('k'));
    expect(init.data).toEqual({ value: 'old' });
    expect(init.shouldBackgroundRefresh).toBe(true);

    // The old behaviour: a plain fetchAndCache returns the hydrated copy without fetching.
    const fetcher = jest.fn(async () => ({ value: 'fresh' }));
    await expect(cache.fetchAndCache('k', fetcher)).resolves.toEqual({ value: 'old' });
    expect(fetcher).not.toHaveBeenCalled();

    await expect(cache.revalidate('k', fetcher)).resolves.toEqual({ value: 'fresh' });
    await expect(cache.fetchAndCache('k', fetcher, { revalidate: true })).resolves.toEqual({
      value: 'fresh',
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(cache.get('k')).toEqual({ value: 'fresh' });
  });

  it('joins a request already in flight (e.g. a prefetch) instead of starting another', async () => {
    const cache = createPortalCache<Payload>('test_join:');
    const gate = deferred<Payload>();
    const fetcher = jest.fn(() => gate.promise);

    const prefetch = cache.prefetch('k', fetcher);
    const revalidated = cache.revalidate('k', fetcher);
    gate.resolve({ value: 'once' });

    await prefetch;
    await expect(revalidated).resolves.toEqual({ value: 'once' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('does not let a slow disk read overwrite data that a fetch already stored', async () => {
    const cache = createPortalCache<Payload>('test_race:');
    await AsyncStorage.setItem(
      'test_race:k',
      JSON.stringify({ cachedAt: Date.now() - 1000, data: { value: 'disk' } }),
    );

    const hydrating = cache.hydrateFromDisk('k');
    await cache.fetchAndCache('k', async () => ({ value: 'network' }));

    await expect(hydrating).resolves.toEqual({ value: 'network' });
    expect(cache.get('k')).toEqual({ value: 'network' });
  });
});

describe('portal cache clears', () => {
  it('drops a response that arrives after the cache was cleared (sign-out, preview switch)', async () => {
    const cache = createPortalCache<Payload>('test_clear:');
    const gate = deferred<Payload>();
    const pending = cache.fetchAndCache('k', () => gate.promise);

    cache.clearMemory();
    gate.resolve({ value: 'previous-family' });

    await expect(pending).resolves.toEqual({ value: 'previous-family' });
    expect(cache.get('k')).toBeNull();
    await expect(AsyncStorage.getItem('test_clear:k')).resolves.toBeNull();
  });
});

describe('portal cache subscriptions', () => {
  it('notifies subscribers of the key on fetch, revalidate and set', async () => {
    const cache = createPortalCache<Payload>('test_sub:');
    const listener = jest.fn();
    const other = jest.fn();
    const unsubscribe = cache.subscribe('k', listener);
    cache.subscribe('other', other);

    await cache.fetchAndCache('k', async () => ({ value: 'a' }));
    await cache.revalidate('k', async () => ({ value: 'b' }));
    cache.set('k', { value: 'c' });
    expect(listener).toHaveBeenCalledTimes(3);
    expect(other).not.toHaveBeenCalled();

    unsubscribe();
    cache.set('k', { value: 'd' });
    expect(listener).toHaveBeenCalledTimes(3);
  });
});

describe('portal cache disk failures', () => {
  it('still resolves fresh data when the disk write fails, and reports it once', async () => {
    const cache = createPortalCache<Payload>('test_disk:');
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValue(new Error('database or disk is full'));

    await expect(cache.fetchAndCache('a', async () => ({ value: '1' }))).resolves.toEqual({
      value: '1',
    });
    await expect(cache.fetchAndCache('b', async () => ({ value: '2' }))).resolves.toEqual({
      value: '2',
    });
    expect(cache.get('a')).toEqual({ value: '1' });

    // Let the fire-and-forget write rejections settle.
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockReportGlobal).toHaveBeenCalledTimes(1);
    expect(mockReportGlobal).toHaveBeenCalledWith(
      'portal_cache_disk_write_failed',
      expect.any(Error),
      { metadata: { cache: 'test_disk:' } },
    );
  });
});
