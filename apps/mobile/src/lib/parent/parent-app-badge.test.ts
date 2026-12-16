import { createParentAppBadgeSync } from '@/lib/parent/parent-app-badge';

jest.mock('@/lib/parent/parent-portal-api', () => ({ fetchParentApiSoft: jest.fn() }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(counts: number[], clock = { t: 1_000 }) {
  const setBadge = jest.fn(async () => undefined);
  const onError = jest.fn();
  const fetchCount = jest.fn(async () => {
    const next = counts.shift();
    if (next === undefined) throw new Error('offline');
    return next;
  });
  const sync = createParentAppBadgeSync({
    fetchCount,
    setBadge,
    onError,
    throttleMs: 30_000,
    debounceMs: 1_500,
    now: () => clock.t,
  });
  return { sync, setBadge, fetchCount, onError, clock };
}

describe('createParentAppBadgeSync', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('sets the icon badge and throttles foreground refreshes', async () => {
    const { sync, setBadge, fetchCount, clock } = setup([4, 2]);
    await sync.refresh({ force: true });
    expect(setBadge).toHaveBeenLastCalledWith(4);

    clock.t += 10_000;
    await sync.refresh();
    expect(fetchCount).toHaveBeenCalledTimes(1);

    clock.t += 30_000;
    await sync.refresh();
    expect(setBadge).toHaveBeenLastCalledWith(2);
  });

  it('refreshes shortly after a read, once for a burst', async () => {
    jest.useFakeTimers();
    const { sync, setBadge, fetchCount } = setup([3, 1]);
    await sync.refresh({ force: true });

    sync.refreshSoon();
    sync.refreshSoon();
    expect(fetchCount).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1_500);
    expect(fetchCount).toHaveBeenCalledTimes(2);
    expect(setBadge).toHaveBeenLastCalledWith(1);
  });

  it('keeps the last badge and reports when the count fails', async () => {
    const { sync, setBadge, onError } = setup([5]);
    await sync.refresh({ force: true });
    await sync.refresh({ force: true });
    expect(setBadge).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('ignores an older refresh that finishes after a newer one', async () => {
    const first = deferred<number>();
    const second = deferred<number>();
    const fetches = [first, second];
    const setBadge = jest.fn(async () => undefined);
    const sync = createParentAppBadgeSync({
      fetchCount: () => {
        const next = fetches.shift();
        if (!next) throw new Error('unexpected fetch');
        return next.promise;
      },
      setBadge,
      throttleMs: 30_000,
      debounceMs: 1_500,
      now: () => 1_000,
    });

    const older = sync.refresh({ force: true });
    const newer = sync.refresh({ force: true });
    second.resolve(0);
    await newer;
    expect(setBadge).toHaveBeenCalledTimes(1);
    expect(setBadge).toHaveBeenCalledWith(0);

    first.resolve(4);
    await older;
    expect(setBadge).toHaveBeenCalledTimes(1);
    expect(setBadge).toHaveBeenLastCalledWith(0);
  });

  it('does not report a failure from a refresh that a newer one replaced', async () => {
    const first = deferred<number>();
    const second = deferred<number>();
    const fetches = [first, second];
    const setBadge = jest.fn(async () => undefined);
    const onError = jest.fn();
    const sync = createParentAppBadgeSync({
      fetchCount: () => {
        const next = fetches.shift();
        if (!next) throw new Error('unexpected fetch');
        return next.promise;
      },
      setBadge,
      onError,
      throttleMs: 30_000,
      debounceMs: 1_500,
      now: () => 1_000,
    });

    const older = sync.refresh({ force: true });
    const newer = sync.refresh({ force: true });
    second.resolve(1);
    await newer;
    first.reject(new Error('offline'));
    await older;
    expect(onError).not.toHaveBeenCalled();
    expect(setBadge).toHaveBeenCalledTimes(1);
    expect(setBadge).toHaveBeenCalledWith(1);
  });

  it('does nothing after dispose', async () => {
    jest.useFakeTimers();
    const { sync, fetchCount } = setup([1]);
    sync.refreshSoon();
    sync.dispose();
    await jest.advanceTimersByTimeAsync(2_000);
    await sync.refresh({ force: true });
    expect(fetchCount).not.toHaveBeenCalled();
  });
});
