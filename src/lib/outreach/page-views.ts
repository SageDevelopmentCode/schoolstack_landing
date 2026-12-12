import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  OutreachPageView,
  OutreachPageViewKind,
  OutreachPageViewVia,
} from "@/lib/admin-crm/research-types";
import { reportOperationalError } from "@/lib/operational-errors";
import { fetchAllPostgrestRows } from "@/lib/supabase/fetch-all-rows";

const TABLE = "outreach_page_views";

/** A repeat beacon for the same page within this window is the same visit (or someone spamming the route). */
export const PAGE_VIEW_REPEAT_WINDOW_MS = 60 * 1000;

export const OUTREACH_PAGE_VIEW_KINDS: readonly OutreachPageViewKind[] = [
  "snapshot_opened",
  "demo_opened",
  "book_opened",
  "text_tapped",
  "booked",
  "demo_step_reached",
];
const KINDS = new Set<string>(OUTREACH_PAGE_VIEW_KINDS);
const VIAS = new Set<string>(["letter", "snapshot", "direct", "demo"]);

type PageViewRow = {
  id: string;
  demo_slug: string;
  kind: string;
  via: string | null;
  occurred_at: string;
  step?: number | null;
  step_count?: number | null;
};

/**
 * Saves that a school opened its snapshot or demo, or tapped Book / Text, or booked, for the
 * /admin/research interaction history. Skips a repeat of the same slug + kind within a minute.
 * Throws on a database error; callers log it and carry on (the Discord alert must not depend on this).
 */
export async function recordOutreachPageView(
  supabase: SupabaseClient,
  view: { slug: string; kind: Exclude<OutreachPageViewKind, "demo_step_reached">; via: OutreachPageViewVia | null },
  now = new Date(),
): Promise<"recorded" | "repeat"> {
  const since = new Date(now.getTime() - PAGE_VIEW_REPEAT_WINDOW_MS).toISOString();
  const recent = await supabase
    .from(TABLE)
    .select("id")
    .eq("demo_slug", view.slug)
    .eq("kind", view.kind)
    .gte("occurred_at", since)
    .limit(1);
  if (recent.error) throw new Error(recent.error.message);
  if ((recent.data ?? []).length > 0) return "repeat";

  const { error } = await supabase.from(TABLE).insert({
    demo_slug: view.slug,
    kind: view.kind,
    via: view.via,
    occurred_at: now.toISOString(),
  });
  if (error) throw new Error(error.message);
  return "recorded";
}

type DemoVisitRow = { id: string; step: number | null };

type DemoStepView = { slug: string; step: number; stepCount: number; visitId: string };

/**
 * Saves how far one demo walkthrough got. `visitId` is one tab's visit: a further step
 * moves that row on and refreshes its time; a different id is a new row, even for the same school.
 * An earlier step for the same visit is ignored.
 */
export async function recordDemoStepReached(
  supabase: SupabaseClient,
  view: DemoStepView,
  now = new Date(),
): Promise<"recorded" | "advanced" | "unchanged"> {
  const last = await loadDemoVisit(supabase, view);
  if (last) return advanceDemoVisit(supabase, last, view, now);

  const { error } = await supabase.from(TABLE).insert({
    demo_slug: view.slug,
    kind: "demo_step_reached",
    via: "demo",
    visit_id: view.visitId,
    step: view.step,
    step_count: view.stepCount,
    occurred_at: now.toISOString(),
  });
  if (!error) return "recorded";
  // Two beacons for a new visit can both miss the row and insert. The unique visit id keeps one row.
  if (error.code !== "23505") throw new Error(error.message);

  const raced = await loadDemoVisit(supabase, view);
  if (!raced) throw new Error(error.message);
  return advanceDemoVisit(supabase, raced, view, now);
}

async function loadDemoVisit(supabase: SupabaseClient, view: DemoStepView): Promise<DemoVisitRow | undefined> {
  const recent = await supabase
    .from(TABLE)
    .select("id, step")
    .eq("visit_id", view.visitId)
    .eq("demo_slug", view.slug)
    .eq("kind", "demo_step_reached")
    .limit(1);
  if (recent.error) throw new Error(recent.error.message);
  return (recent.data ?? [])[0] as DemoVisitRow | undefined;
}

async function advanceDemoVisit(
  supabase: SupabaseClient,
  last: DemoVisitRow,
  view: DemoStepView,
  now: Date,
): Promise<"advanced" | "unchanged"> {
  if ((last.step ?? 0) >= view.step) return "unchanged";
  const { error } = await supabase
    .from(TABLE)
    .update({ step: view.step, step_count: view.stepCount, occurred_at: now.toISOString() })
    .eq("id", last.id);
  if (error) throw new Error(error.message);
  return "advanced";
}

/** Every saved event, grouped by demo slug (newest first). Unknown kinds / vias are dropped. */
export function groupPageViews(rows: PageViewRow[]): Record<string, OutreachPageView[]> {
  const result: Record<string, OutreachPageView[]> = {};
  for (const row of rows) {
    if (!row.demo_slug || !KINDS.has(row.kind)) continue;
    const view: OutreachPageView = {
      id: row.id,
      kind: row.kind as OutreachPageViewKind,
      via: row.via && VIAS.has(row.via) ? (row.via as OutreachPageViewVia) : null,
      occurredAt: row.occurred_at,
    };
    if (row.kind === "demo_step_reached") {
      if (!row.step || !row.step_count) continue;
      view.step = row.step;
      view.stepCount = row.step_count;
    }
    (result[row.demo_slug] ??= []).push(view);
  }
  for (const views of Object.values(result)) {
    views.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  }
  return result;
}

/**
 * Snapshot / demo events for /admin/research. The workspace still loads if the table is missing
 * (migration not applied yet) or both reads fail: the final failure is reported and the history
 * comes back empty. Before 20261187_outreach_cta_events.sql the step columns don't exist, so it
 * retries without them. That first miss stays quiet; only a failure of both reads is reported.
 */
export async function listOutreachPageViews(supabase: SupabaseClient): Promise<Record<string, OutreachPageView[]>> {
  const read = (withSteps: boolean) =>
    fetchAllPostgrestRows<PageViewRow>(async (from, to) => {
      const { data, error } = await supabase
        .from(TABLE)
        .select(withSteps ? "id, demo_slug, kind, via, occurred_at, step, step_count" : "id, demo_slug, kind, via, occurred_at")
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to);
      return { data: data as PageViewRow[] | null, error };
    });
  try {
    let rows: PageViewRow[];
    try {
      rows = await read(true);
    } catch {
      rows = await read(false);
    }
    return groupPageViews(rows);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Couldn't load outreach page views";
    try {
      await reportOperationalError({
        supabase,
        surface: "platform_admin",
        operation: "admin.research.list_outreach_page_views",
        error: message,
        actor: { type: "system" },
        cause: error,
      });
    } catch {
      // Reporting must not turn a soft history miss into a workspace failure.
    }
    return {};
  }
}
