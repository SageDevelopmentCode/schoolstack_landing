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
 */

export function contentTypeForKind(kind: NewForYouItem["kind"]): ParentContentType {
  return kind === "bulletin" ? "bulletin_post" : "newsletter_edition";
}

const key = (contentType: ParentContentType, contentId: string) => `${contentType}:${contentId}`;

let readKeys: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const EMPTY: ReadonlySet<string> = new Set();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUnreadNewForYou(newForYou: ParentNewForYou | null | undefined): NewForYouItem[] {
  const keys = useSyncExternalStore(
    subscribe,
    () => readKeys,
    () => EMPTY,
  );
  return useMemo(
    () =>
      (newForYou?.items ?? []).filter(
        (item) => !keys.has(key(contentTypeForKind(item.kind), item.id)),
      ),
    [keys, newForYou],
  );
}

/** Hides the item now and records the read (once per page load). Never throws. */
export function markParentContentRead(
  organizationId: string | undefined,
  contentType: ParentContentType,
  contentId: string,
): void {
  const k = key(contentType, contentId);
  if (readKeys.has(k)) return;
  readKeys = new Set([...readKeys, k]);
  listeners.forEach((listener) => listener());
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
