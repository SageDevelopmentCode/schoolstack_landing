import type { GChipTone } from "@/components/school-parent/garden/ui";
import { OUTREACH_CHANNEL_LABEL, type DemoOutreachTouch } from "@/lib/admin-crm/demo-outreach-types";
import { FUNNEL_STAGE_LABEL, type OutreachJourney } from "@/lib/admin-crm/outreach-journey";
import type { OutreachPageView } from "@/lib/admin-crm/research-types";

const OUTCOME_TONE: Partial<Record<OutreachJourney["stage"], GChipTone>> = {
  replied: "info",
  call_booked: "info",
  proposal: "warning",
  won: "success",
  not_interested: "neutral",
  nurturing: "neutral",
  do_not_email: "neutral",
  finished: "neutral",
  needs_plan: "warning",
  needs_demo: "neutral",
  not_started: "neutral",
};

/** "today", "tomorrow", "Thu", or "Dec 4". */
export function formatDue(iso: string, now = new Date()): string {
  const due = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(due) - startOf(now)) / 86_400_000);
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} overdue`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 7) return due.toLocaleDateString("en-US", { weekday: "short" });
  return due.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "due today", "due Thu", or "2 days overdue". */
export function dueText(iso: string, now = new Date()): string {
  const when = formatDue(iso, now);
  return when.endsWith("overdue") ? when : `due ${when}`;
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Stage chip for a list row or header. */
export function journeyChip(journey: OutreachJourney): { tone: GChipTone; label: string } {
  if (journey.stage === "letter") {
    return journey.letter?.readyAt ? { tone: "info", label: "Ready to mail" } : { tone: "alert", label: "Letter to mail" };
  }
  if (journey.next) {
    const label = `${journey.next.number} · ${journey.next.label}`;
    return { tone: journey.actionable ? "alert" : "info", label };
  }
  return { tone: OUTCOME_TONE[journey.stage] ?? "neutral", label: FUNNEL_STAGE_LABEL[journey.stage] };
}

/** One line for what happens next, from data only. */
export function journeyNextLine(journey: OutreachJourney, now = new Date()): string | null {
  const next = journey.next;
  if (!next) return null;
  if (journey.stage === "letter") return "Write and mail the letter · first email follows";
  const verb = next.kind === "social" ? "Log" : "Send";
  if (!next.dueAt) return `${verb} ${next.label.toLowerCase()} · ready`;
  return `${verb} ${next.label.toLowerCase()} · ${dueText(next.dueAt, now)}`;
}

// ── Interactions (what the school did: opens, scans, replies) ─────────────────

export type InteractionKind =
  | "letter_scan"
  | "snapshot_opened"
  | "demo_opened"
  | "demo_step_reached"
  | "book_opened"
  | "text_tapped"
  | "booked"
  | "replied";

export type SchoolInteraction = {
  id: string;
  kind: InteractionKind;
  at: string;
  /** "Scanned the letter QR" */
  title: string;
  /** "Scanned QR", for the badge. */
  short: string;
  /** "From the letter QR → snapshot", a reply's note, or "". */
  detail: string;
};

const DEMO_VIA_DETAIL: Record<NonNullable<OutreachPageView["via"]>, string> = {
  letter: "From the letter QR → snapshot",
  snapshot: "From their snapshot",
  direct: "From a direct link",
  demo: "From a direct link",
};

/** Where a tap or booking happened. */
const CTA_PAGE_DETAIL = (via: OutreachPageView["via"]) => (via === "demo" ? "In their demo" : "On their snapshot");

function pageViewInteraction(view: OutreachPageView): SchoolInteraction {
  const base = { id: `v-${view.id}`, at: view.occurredAt };
  if (view.kind === "booked") {
    return { ...base, kind: "booked", title: "Booked a walkthrough", short: "Booked", detail: CTA_PAGE_DETAIL(view.via) };
  }
  if (view.kind === "book_opened") {
    return { ...base, kind: "book_opened", title: "Tapped Book a walkthrough", short: "Tapped Book", detail: CTA_PAGE_DETAIL(view.via) };
  }
  if (view.kind === "text_tapped") {
    return { ...base, kind: "text_tapped", title: "Tapped Text Julius", short: "Tapped Text", detail: CTA_PAGE_DETAIL(view.via) };
  }
  if (view.kind === "demo_step_reached") {
    const step = view.step ?? 1;
    const of = view.stepCount ?? step;
    return {
      ...base,
      kind: "demo_step_reached",
      title: step >= of ? `Clicked through all ${of} demo steps` : `Got to step ${step} of ${of} in the demo`,
      short: `Demo step ${step}/${of}`,
      detail: "Furthest step on that visit",
    };
  }
  if (view.kind === "demo_opened") {
    return {
      id: `v-${view.id}`,
      kind: "demo_opened",
      at: view.occurredAt,
      title: "Opened their demo",
      short: "Opened demo",
      detail: DEMO_VIA_DETAIL[view.via ?? "direct"],
    };
  }
  if (view.via === "letter") {
    return {
      id: `v-${view.id}`,
      kind: "letter_scan",
      at: view.occurredAt,
      title: "Scanned the letter QR",
      short: "Scanned QR",
      detail: "Opened their snapshot from the handwritten letter",
    };
  }
  return {
    id: `v-${view.id}`,
    kind: "snapshot_opened",
    at: view.occurredAt,
    title: "Opened their snapshot",
    short: "Opened snapshot",
    detail: "From the link in an email",
  };
}

/** Everything the school did (opens, QR scans, logged replies), newest first. */
export function schoolInteractions(
  pageViews: readonly OutreachPageView[],
  touches: readonly DemoOutreachTouch[],
): SchoolInteraction[] {
  const replies: SchoolInteraction[] = touches
    .filter((t) => t.direction === "inbound")
    .map((t) => ({
      id: `t-${t.id}`,
      kind: "replied" as const,
      at: t.occurredAt,
      title: `Replied · ${OUTREACH_CHANNEL_LABEL[t.channel]}`,
      short: "Replied",
      detail: t.note,
    }));
  return [...pageViews.map(pageViewInteraction), ...replies].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** "just now", "12m ago", "3h ago", "yesterday", "3d ago", then "Dec 4". */
export function formatAgo(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(at)) / 86_400_000);
  if (days === 0) return `${Math.floor(minutes / 60)}h ago`;
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  return formatDay(iso);
}

/** "Dec 8 · 11:44 AM" in the viewer's timezone. */
export function formatDayTime(iso: string): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${formatDay(iso)} · ${time}`;
}

/** Under this, the last interaction is fresh: a good moment to follow up. */
export const HOT_INTERACTION_MS = 48 * 60 * 60 * 1000;

/** "Opened demo · 3h ago", green while it's under 48 hours old. */
export function interactionBadge(last: SchoolInteraction, now = new Date()): { tone: GChipTone; label: string; title: string } {
  const fresh = now.getTime() - Date.parse(last.at) < HOT_INTERACTION_MS;
  return {
    tone: fresh ? "success" : "neutral",
    label: `${last.short} · ${formatAgo(last.at, now)}`,
    title: `Last interacted: ${last.title} · ${formatDayTime(last.at)}`,
  };
}

// ── "Has" filters (multi-select, AND) ─────────────────────────────────────────

export const SCHOOL_TRAITS = ["demo", "snapshot", "letter", "engaged"] as const;
export type SchoolTrait = (typeof SCHOOL_TRAITS)[number];

export const SCHOOL_TRAIT_LABEL: Record<SchoolTrait, string> = {
  demo: "Demo",
  snapshot: "Snapshot",
  letter: "Letter",
  engaged: "Engaged",
};

type TraitSource = {
  school: { demo_slug: string | null };
  plan: { snapshot?: unknown; letter?: unknown; doNotEmail?: unknown } | null;
  /** Opens, QR scans and replies; any at all makes the school "engaged". */
  interactions?: readonly unknown[];
};

export function isSchoolTrait(value: string): value is SchoolTrait {
  return (SCHOOL_TRAITS as readonly string[]).includes(value);
}

/** What a school has: a linked demo, a snapshot page, a handwritten letter, any interaction from them. */
export function schoolTraits(row: TraitSource): Set<SchoolTrait> {
  const traits = new Set<SchoolTrait>();
  if (row.school.demo_slug) traits.add("demo");
  if (row.plan?.snapshot && !row.plan.doNotEmail) traits.add("snapshot");
  if (row.plan?.letter && !row.plan.doNotEmail) traits.add("letter");
  if (row.interactions && row.interactions.length > 0) traits.add("engaged");
  return traits;
}

/** True when the school has every wanted trait (no traits wanted = everything matches). */
export function matchesTraits(row: TraitSource, wanted: readonly SchoolTrait[]): boolean {
  if (wanted.length === 0) return true;
  const has = schoolTraits(row);
  return wanted.every((trait) => has.has(trait));
}

/** `?has=demo,letter` → ["demo", "letter"] (unknown values dropped, order kept, no repeats). */
export function parseTraitsParam(value: string | null): SchoolTrait[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((v) => v.trim()).filter(isSchoolTrait))];
}
