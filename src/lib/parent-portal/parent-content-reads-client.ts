"use client";

import { useMemo, useSyncExternalStore } from "react";
import type {
  NewForYouItem,
  ParentContentType,
  ParentNewForYou,
} from "@/lib/parent-portal/parent-new-for-you";

/**
 * Browser side of "New for you": items opened on this page load are hidden at once (strip,
 * bulletin tile, sidebar) while the read is recorded on the server. Mirrors the mobile
 * `parent-content-reads` module.
 *
 * Marks stay in this module for the life of the tab (`router.refresh` / `router.replace` do not
 * reload it), so each signed-in parent has their own set. A missing user id applies no marks:
 * preview and demos must not inherit whoever last used the tab.
 */

export function contentTypeForKind(kind: NewForYouItem["kind"]): ParentContentType {
  return kind === "bulletin" ? "bulletin_post" : "newsletter_edition";
}

const key = (contentType: ParentContentType, contentId: string) => `${contentType}:${contentId}`;

const readsByUser = new Map<string, ReadonlySet<string>>();
const listeners = new Set<() => void>();
const EMPTY: ReadonlySet<string> = new Set();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function keysFor(userId: string | null | undefined): ReadonlySet<string> {
  if (!userId) return EMPTY;
  return readsByUser.get(userId) ?? EMPTY;
}

function filterUnread(items: readonly NewForYouItem[], keys: ReadonlySet<string>): NewForYouItem[] {
  if (keys.size === 0) return [...items];
  return items.filter((item) => !keys.has(key(contentTypeForKind(item.kind), item.id)));
}

/** Unread items for this parent, minus anything they opened in this tab. No user id hides nothing. */
export function selectUnreadNewForYou(
  newForYou: ParentNewForYou | null | undefined,
  userId: string | null | undefined,
): NewForYouItem[] {
  return filterUnread(newForYou?.items ?? [], keysFor(userId));
}

export function useUnreadNewForYou(
  newForYou: ParentNewForYou | null | undefined,
  userId?: string | null,
): NewForYouItem[] {
  const keys = useSyncExternalStore(
    subscribe,
    () => keysFor(userId),
    () => EMPTY,
  );
  return useMemo(
    () => filterUnread(newForYou?.items ?? [], keys),
    [keys, newForYou],
  );
}

/**
 * Hides the item now for this parent and records the read (once per user per page load).
 * Without a user id, nothing is stored locally. Never throws.
 */
export function markParentContentRead(
  organizationId: string | undefined,
  contentType: ParentContentType,
  contentId: string,
  userId?: string | null,
): void {
  if (userId) {
    const k = key(contentType, contentId);
    const current = keysFor(userId);
    if (current.has(k)) return;
    readsByUser.set(userId, new Set([...current, k]));
    listeners.forEach((listener) => listener());
  }
  if (!organizationId) return;

  void fetch("/api/parent-portal/content-reads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ organizationId, contentType, contentId }),
  }).catch(() => {
    // Best effort: the item shows as new again on the next visit.
  });
}

/** "Today", "Yesterday", "3 days ago", then "Nov 14". */
export function formatNewForYouWhen(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}
