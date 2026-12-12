import type { OutreachCtaKind } from "@/lib/admin-crm/research-types";

/** What a snapshot or demo page may send to /api/outreach/event. */
export type OutreachEventInput =
  | { slug: string; kind: OutreachCtaKind; via: "snapshot" | "demo" }
  | { slug: string; kind: "demo_step_reached"; step: number; stepCount: number; visitId: string };

const CTA_KINDS = new Set<string>(["book_opened", "text_tapped", "booked"]);
const SLUG = /^[a-z0-9-]{1,120}$/;
/** One demo tab's visit. The page generates it; the server uses it to find that visit's row. */
const VISIT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Demos have about ten steps; anything far past that is not a real visit. */
const MAX_STEPS = 50;

const isStep = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= MAX_STEPS;

export function isOutreachVisitId(value: unknown): value is string {
  return typeof value === "string" && VISIT_ID.test(value);
}

/** Validates a beacon body; null for anything malformed. */
export function parseOutreachEvent(body: unknown): OutreachEventInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.slug !== "string" || !SLUG.test(b.slug)) return null;

  if (b.kind === "demo_step_reached") {
    if (!isStep(b.step) || !isStep(b.stepCount) || b.step > b.stepCount) return null;
    if (!isOutreachVisitId(b.visitId)) return null;
    return { slug: b.slug, kind: "demo_step_reached", step: b.step, stepCount: b.stepCount, visitId: b.visitId };
  }
  if (typeof b.kind === "string" && CTA_KINDS.has(b.kind) && (b.via === "snapshot" || b.via === "demo")) {
    return { slug: b.slug, kind: b.kind as OutreachCtaKind, via: b.via };
  }
  return null;
}
