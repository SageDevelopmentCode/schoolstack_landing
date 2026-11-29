jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@/lib/mobile-global-error-reporting', () => ({
  reportMobileGlobalOperationalError: jest.fn(),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { createPortalCache, type PortalCache } from '@/lib/portal-cache';
import {
  usePortalResource,
  type PortalResource,
  type PortalResourceOptions,
} from '@/lib/use-portal-resource';

type Payload = { value: string };

let latest: PortalResource<Payload> | null = null;

// `key` is reserved by React, so the probe takes it as `cacheKey`.
type ProbeProps = Omit<PortalResourceOptions<Payload>, 'key'> & {
  cacheKey: string;
  onValue: (value: PortalResource<Payload>) => void;
};

function Probe({ cacheKey, onValue, ...rest }: ProbeProps) {
  const resource = usePortalResource({ ...rest, key: cacheKey });
  useEffect(() => {
    onValue(resource);
  });
  return null;
}

function probe(props: PortalResourceOptions<Payload>) {
  const { key, ...rest } = props;
  return (
    <Probe
      {...rest}
      cacheKey={key}
      onValue={(value) => {
        latest = value;
      }}
    />
  );
}

async function flush() {
  await act(async () => {
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
  });
}

let prefixCounter = 0;
function freshCache(): PortalCache<Payload> {
  prefixCounter += 1;
  return createPortalCache<Payload>(`test_resource_${prefixCounter}:`);
}

let renderer: ReactTestRenderer | null = null;

async function mount(props: PortalResourceOptions<Payload>) {
  await act(async () => {
    renderer = create(probe(props));
  });
  await flush();
}

afterEach(async () => {
  await act(async () => {
    renderer?.unmount();
  });
  renderer = null;
  latest = null;
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

const onError = (error: unknown) => (error instanceof Error ? error.message : 'Failed');

describe('usePortalResource', () => {
  it('loads on mount when eager and shows the data', async () => {
    const cache = freshCache();
    const fetcher = jest.fn(async () => ({ value: 'fresh' }));
    await mount({ cache, key: 'k', fetcher, onError });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.data).toEqual({ value: 'fresh' });
    expect(latest?.isLoading).toBe(false);
    expect(latest?.hasLoaded).toBe(true);
  });

  it('shows a stale disk copy at once, then revalidates it without isRefreshing', async () => {
    const cache = freshCache();
    await AsyncStorage.setItem(
      `test_resource_${prefixCounter}:k`,
      JSON.stringify({ cachedAt: Date.now() - 60 * 60 * 1000, data: { value: 'old' } }),
    );
    let resolveFetch!: (value: Payload) => void;
    const fetcher = jest.fn(
      () =>
        new Promise<Payload>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    await mount({ cache, key: 'k', fetcher, onError });
    expect(latest?.data).toEqual({ value: 'old' });
    expect(latest?.isLoading).toBe(false);
    expect(latest?.isRefreshing).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFetch({ value: 'new' });
    });
    await flush();
    expect(latest?.data).toEqual({ value: 'new' });
  });

  it('does not refetch a fresh copy', async () => {
    const cache = freshCache();
    cache.set('k', { value: 'warm' });
    const fetcher = jest.fn(async () => ({ value: 'never' }));
    await mount({ cache, key: 'k', fetcher, onError });

    expect(fetcher).not.toHaveBeenCalled();
    expect(latest?.data).toEqual({ value: 'warm' });
  });

  it('waits for ready before requesting', async () => {
    const cache = freshCache();
    const fetcher = jest.fn(async () => ({ value: 'x' }));
    await mount({ cache, key: 'k', fetcher, onError, ready: false });
    expect(fetcher).not.toHaveBeenCalled();
    expect(latest?.isLoading).toBe(true);

    await act(async () => {
      renderer?.update(probe({ cache, key: 'k', fetcher, onError, ready: true }));
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('lazy resources load only after ensureLoaded', async () => {
    const cache = freshCache();
    const fetcher = jest.fn(async () => ({ value: 'lazy' }));
    await mount({ cache, key: 'k', fetcher, onError, eager: false });
    expect(fetcher).not.toHaveBeenCalled();

    await act(async () => {
      latest?.ensureLoaded();
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.data).toEqual({ value: 'lazy' });
  });

  it('lazy resources revalidate stale cached data once ensureLoaded is called', async () => {
    const cache = freshCache();
    cache.set('k', { value: 'prefetched' });
    const fetcher = jest.fn(async () => ({ value: 'current' }));
    await mount({ cache, key: 'k', fetcher, onError, eager: false, ttlMs: -1 });
    expect(fetcher).not.toHaveBeenCalled();

    await act(async () => {
      latest?.ensureLoaded();
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.data).toEqual({ value: 'current' });
  });

  it('lazy resources with fresh cached data revalidate on foreground after ensureLoaded', async () => {
    let appStateListener: ((state: string) => void) | null = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void,
    ) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    }) as unknown as typeof AppState.addEventListener);

    const cache = freshCache();
    cache.set('k', { value: 'morning' });
    const fetcher = jest.fn(async () => ({ value: 'afternoon' }));
    await mount({ cache, key: 'k', fetcher, onError, eager: false, ttlMs: 60_000 });

    await act(async () => {
      latest?.ensureLoaded();
    });
    await flush();
    expect(fetcher).not.toHaveBeenCalled();

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 2 * 60_000);
    await act(async () => {
      appStateListener?.('active');
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.data).toEqual({ value: 'afternoon' });
  });

  it('shows an error when nothing is cached, and ensureLoaded retries once per call', async () => {
    const cache = freshCache();
    const fetcher = jest
      .fn<Promise<Payload>, []>()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({ value: 'back' });
    await mount({ cache, key: 'k', fetcher, onError });

    expect(latest?.error).toBe('Network down');
    expect(latest?.isLoading).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      latest?.ensureLoaded();
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(latest?.error).toBeNull();
    expect(latest?.data).toEqual({ value: 'back' });
  });

  it('keeps background failures quiet when data is shown, but surfaces refresh failures', async () => {
    const cache = freshCache();
    cache.set('k', { value: 'shown' });
    const fetcher = jest.fn(async (): Promise<Payload> => {
      throw new Error('Offline');
    });
    await mount({ cache, key: 'k', fetcher, onError, ttlMs: -1 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.error).toBeNull();

    let result: Payload | null | undefined;
    await act(async () => {
      result = await latest?.refresh();
    });
    expect(result).toBeNull();
    expect(latest?.error).toBe('Offline');
    expect(latest?.isRefreshing).toBe(false);
    expect(latest?.data).toEqual({ value: 'shown' });
  });

  it('follows the cache: a prefetch or mutate elsewhere reaches the provider', async () => {
    const cache = freshCache();
    cache.set('k', { value: 'a' });
    await mount({ cache, key: 'k', fetcher: async () => ({ value: 'unused' }), onError });

    await act(async () => {
      cache.set('k', { value: 'from-elsewhere' });
    });
    expect(latest?.data).toEqual({ value: 'from-elsewhere' });

    await act(async () => {
      latest?.mutate((current) => ({ value: `${current.value}+patched` }));
    });
    expect(latest?.data).toEqual({ value: 'from-elsewhere+patched' });
  });

  it('reloads after the cache is cleared (sign-out, preview switch)', async () => {
    const cache = freshCache();
    const fetcher = jest
      .fn<Promise<Payload>, []>()
      .mockResolvedValueOnce({ value: 'family-a' })
      .mockResolvedValueOnce({ value: 'family-b' });
    await mount({ cache, key: 'k', fetcher, onError });
    expect(latest?.data).toEqual({ value: 'family-a' });

    await act(async () => {
      cache.clearMemory();
      await AsyncStorage.clear();
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(latest?.data).toEqual({ value: 'family-b' });
  });

  it('revalidates stale data when the app returns to the foreground', async () => {
    let appStateListener: ((state: string) => void) | null = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void,
    ) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    }) as unknown as typeof AppState.addEventListener);

    const cache = freshCache();
    cache.set('k', { value: 'morning' });
    const fetcher = jest.fn(async () => ({ value: 'afternoon' }));
    await mount({ cache, key: 'k', fetcher, onError, ttlMs: 60_000 });
    expect(fetcher).not.toHaveBeenCalled();

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 2 * 60_000);
    await act(async () => {
      appStateListener?.('active');
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(latest?.data).toEqual({ value: 'afternoon' });
  });

  it('clears a pull-to-refresh error after a later background load succeeds', async () => {
    let appStateListener: ((state: string) => void) | null = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void,
    ) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    }) as unknown as typeof AppState.addEventListener);

    const cache = freshCache();
    cache.set('k', { value: 'shown' });
    const fetcher = jest
      .fn<Promise<Payload>, []>()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce({ value: 'recovered' });
    await mount({ cache, key: 'k', fetcher, onError, ttlMs: 60_000 });
    expect(fetcher).not.toHaveBeenCalled();

    await act(async () => {
      await latest?.refresh();
    });
    expect(latest?.error).toBe('Offline');
    expect(latest?.data).toEqual({ value: 'shown' });

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 2 * 60_000);
    await act(async () => {
      appStateListener?.('active');
    });
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(latest?.data).toEqual({ value: 'recovered' });
    expect(latest?.error).toBeNull();
  });
});
