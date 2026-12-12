"use client";

import type { OutreachEventInput } from "@/lib/outreach/outreach-event-input";
import { isAutomatedBrowser } from "@/lib/outreach/view-beacon";

const ENDPOINT = "/api/outreach/event";

/**
 * Saves a tap, booking or demo step for /admin/research. Same rules as the view beacons: never
 * for `?preview` (Julius checking a page) or automated browsers. Uses sendBeacon so it survives
 * the page changing (an `sms:` link, closing the tab).
 */
export function sendOutreachEvent(event: OutreachEventInput) {
  if (typeof window === "undefined") return;
  if (new URLSearchParams(window.location.search).has("preview") || isAutomatedBrowser()) return;
  const payload = JSON.stringify(event);
  const sent =
    typeof navigator.sendBeacon === "function" &&
    navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: "application/json" }));
  if (!sent) {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}
