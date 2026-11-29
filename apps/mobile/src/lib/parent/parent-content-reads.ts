import { useMemo, useSyncExternalStore } from 'react';

import { fetchParentApi } from '@/lib/parent/parent-portal-api';
import { registerPortalMemoryClear } from '@/lib/portal-cache';
import type { MobileErrorReporter } from '@/lib/mobile-error-reporter';

/**
 * Read state for the Home "New for you" strip (bulletin posts and newsletter editions).
 * The server is the source of truth (`parent_content_reads`, returned as `newForYou` in the Home
 * payload). Opening an item also records it here so every screen that shows the strip, the
 * bulletin widget or the More dots drops it at once, without refetching the Home.
 */

export type ParentContentType = 'bulletin_post' | 'newsletter_edition';

export type NewForYouItem = {
  kind: 'bulletin' | 'newsletter';
  id: string;
  title: string;
  excerpt: string | null;
  week?: string;
  weekEnd?: string;
  publishedAt: string;
};

export type ParentNewForYou = {
  items: NewForYouItem[];
};

export const EMPTY_PARENT_NEW_FOR_YOU: ParentNewForYou = { items: [] };

export function contentTypeForKind(kind: NewForYouItem['kind']): ParentContentType {
  return kind === 'bulletin' ? 'bulletin_post' : 'newsletter_edition';
}

function key(contentType: ParentContentType, contentId: string): string {
  return `${contentType}:${contentId}`;
}

let readKeys: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ReadonlySet<string> {
  return readKeys;
}

/** Current snapshot, for non-React callers and tests. */
export function getLocallyReadContentKeys(): ReadonlySet<string> {
  return readKeys;
}

/** Items opened in this app session (cleared on sign-out via {@link resetLocalContentReads}). */
export function useLocallyReadContentKeys(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function isLocallyRead(
  keys: ReadonlySet<string>,
  contentType: ParentContentType,
  contentId: string,
): boolean {
  return keys.has(key(contentType, contentId));
}

/** Drops items the parent opened in this session. */
export function filterUnreadNewForYou(
  items: readonly NewForYouItem[],
  keys: ReadonlySet<string>,
): NewForYouItem[] {
  if (keys.size === 0) return [...items];
  return items.filter((item) => !keys.has(key(contentTypeForKind(item.kind), item.id)));
}

/** The Home payload's unread items minus anything opened in this session. */
export function useUnreadNewForYou(newForYou: ParentNewForYou | null | undefined): NewForYouItem[] {
  const keys = useLocallyReadContentKeys();
  return useMemo(() => filterUnreadNewForYou(newForYou?.items ?? [], keys), [keys, newForYou]);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "Today", "Yesterday", "3 days ago", then "Nov 14". */
export function formatNewForYouWhen(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function parseIsoDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** "Week of Nov 17" / "Nov 17 – Nov 21" (same shape as the web newsletter `weekLabel`). */
export function formatNewsletterWeek(week?: string, weekEnd?: string): string | null {
  if (!week) return null;
  const start = parseIsoDay(week);
  if (!start) return week;
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const end = weekEnd && weekEnd !== week ? parseIsoDay(weekEnd) : null;
  return end ? `${fmt(start)} – ${fmt(end)}` : `Week of ${fmt(start)}`;
}

/** Returns false when it was already marked in this session. */
export function rememberContentRead(contentType: ParentContentType, contentId: string): boolean {
  const k = key(contentType, contentId);
  if (readKeys.has(k)) return false;
  readKeys = new Set([...readKeys, k]);
  listeners.forEach((listener) => listener());
  return true;
}

export function resetLocalContentReads(): void {
  if (readKeys.size === 0) return;
  readKeys = new Set();
  listeners.forEach((listener) => listener());
}

// Sign-out clears every portal cache; drop this session's marks with them.
registerPortalMemoryClear(resetLocalContentReads);

export async function postParentContentRead(
  organizationId: string,
  contentType: ParentContentType,
  contentId: string,
): Promise<void> {
  await fetchParentApi('/api/parent-portal/content-reads', {
    method: 'POST',
    body: { organizationId, contentType, contentId },
  });
}

/**
 * Marks an item opened: hides it everywhere right away, then records it on the server (once per
 * session, so the strip tap and the detail screen don't both post). Never throws; failures go to
 * `reportError` (the item comes back on a later app launch).
 */
export function markParentContentRead(
  organizationId: string | null | undefined,
  contentType: ParentContentType,
  contentId: string,
  reportError?: MobileErrorReporter,
): void {
  const isNewThisSession = rememberContentRead(contentType, contentId);
  if (!isNewThisSession || !organizationId) return;
  void postParentContentRead(organizationId, contentType, contentId).catch((error: unknown) => {
    reportError?.('parent_content_read_failed', error, {
      entityType: contentType,
      entityId: contentId,
    });
  });
}
