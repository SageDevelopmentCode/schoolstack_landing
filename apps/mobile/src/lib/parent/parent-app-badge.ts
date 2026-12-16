import { fetchParentApiSoft } from '@/lib/parent/parent-portal-api';

/**
 * The number on the app icon for a parent: unread messages plus the bulletin posts and
 * newsletters they haven't opened. Each parent push carries it; the app re-reads it from the
 * server when it comes to the foreground and after the parent reads something, so it clears.
 */
export async function fetchParentBadgeCount(organizationId: string, slug: string): Promise<number> {
  const query = new URLSearchParams({ organizationId, slug }).toString();
  const payload = await fetchParentApiSoft<{ badgeCount?: number }>(
    `/api/parent-portal/badge-count?${query}`,
  );
  const count = Number(payload.badgeCount ?? 0);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

export type ParentAppBadgeSyncOptions = {
  fetchCount: () => Promise<number>;
  setBadge: (count: number) => Promise<unknown>;
  onError?: (error: unknown) => void;
  /** Skip a non-forced refresh this soon after the last one. */
  throttleMs?: number;
  /** Wait after a read so the server has recorded it before we ask. */
  debounceMs?: number;
  now?: () => number;
};

export type ParentAppBadgeSync = {
  /** Foreground, mount, push received. Throttled unless forced. */
  refresh: (options?: { force?: boolean }) => Promise<void>;
  /** After the parent read something: forced, but debounced. */
  refreshSoon: () => void;
  dispose: () => void;
};

export const PARENT_APP_BADGE_THROTTLE_MS = 30_000;
export const PARENT_APP_BADGE_DEBOUNCE_MS = 1_500;

export function createParentAppBadgeSync(options: ParentAppBadgeSyncOptions): ParentAppBadgeSync {
  const throttleMs = options.throttleMs ?? PARENT_APP_BADGE_THROTTLE_MS;
  const debounceMs = options.debounceMs ?? PARENT_APP_BADGE_DEBOUNCE_MS;
  const now = options.now ?? Date.now;
  let lastFetchAt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let requestId = 0;

  async function refresh(refreshOptions?: { force?: boolean }): Promise<void> {
    if (disposed) return;
    if (!refreshOptions?.force && lastFetchAt > 0 && now() - lastFetchAt < throttleMs) return;
    lastFetchAt = now();
    const id = ++requestId;
    try {
      const count = await options.fetchCount();
      // A newer refresh may have started while this one was in flight. Writing this count
      // would put unread items back on the icon after the parent already read them.
      if (disposed || id !== requestId) return;
      await options.setBadge(count);
    } catch (error) {
      // Keep the last badge on failures. A superseded request is not the current failure.
      if (disposed || id !== requestId) return;
      options.onError?.(error);
    }
  }

  function refreshSoon(): void {
    if (disposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void refresh({ force: true });
    }, debounceMs);
  }

  function dispose(): void {
    disposed = true;
    if (timer) clearTimeout(timer);
    timer = null;
  }

  return { refresh, refreshSoon, dispose };
}
