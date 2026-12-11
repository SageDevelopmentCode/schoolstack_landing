import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEMO_VISIT_WINDOW_MS,
  PAGE_VIEW_REPEAT_WINDOW_MS,
  groupPageViews,
  listOutreachPageViews,
  recordDemoStepReached,
  recordOutreachPageView,
} from "@/lib/outreach/page-views";

type Call = { op: string; args: unknown[] };

/** Minimal PostgREST stand-in: records calls; `recent` rows answer the repeat check. */
function fakeClient(opts: { recent?: unknown[]; selectError?: string; insertError?: string; rows?: unknown[] }) {
  const calls: Call[] = [];
  const chain = (result: unknown) => {
    const q: Record<string, unknown> = {};
    for (const op of ["select", "eq", "gte", "order", "range"]) {
      q[op] = (...args: unknown[]) => {
        calls.push({ op, args });
        return q;
      };
    }
    q.limit = (...args: unknown[]) => {
      calls.push({ op: "limit", args });
      return Promise.resolve(result);
    };
    q.then = (resolve: (v: unknown) => unknown) => resolve(result);
    return q;
  };
  const client = {
    from: (table: string) => {
      calls.push({ op: "from", args: [table] });
      return {
        ...chain(
          opts.selectError
            ? { data: null, error: { message: opts.selectError } }
            : { data: opts.rows ?? opts.recent ?? [], error: null },
        ),
        insert: (row: unknown) => {
          calls.push({ op: "insert", args: [row] });
          return Promise.resolve({ error: opts.insertError ? { message: opts.insertError } : null });
        },
        update: (row: unknown) => {
          calls.push({ op: "update", args: [row] });
          return {
            eq: (...args: unknown[]) => {
              calls.push({ op: "update.eq", args });
              return Promise.resolve({ error: null });
            },
          };
        },
      };
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe("recordOutreachPageView", () => {
  const now = new Date("2026-12-10T18:00:00Z");

  it("saves the open with its kind, via and time", async () => {
    const { client, calls } = fakeClient({});
    const result = await recordOutreachPageView(client, { slug: "coastal-sage-montessori", kind: "demo_opened", via: "letter" }, now);
    assert.equal(result, "recorded");
    assert.deepEqual(calls.find((c) => c.op === "insert")?.args[0], {
      demo_slug: "coastal-sage-montessori",
      kind: "demo_opened",
      via: "letter",
      occurred_at: now.toISOString(),
    });
    const since = calls.find((c) => c.op === "gte")?.args[1];
    assert.equal(since, new Date(now.getTime() - PAGE_VIEW_REPEAT_WINDOW_MS).toISOString());
  });

  it("skips a repeat of the same page within a minute", async () => {
    const { client, calls } = fakeClient({ recent: [{ id: "x" }] });
    const result = await recordOutreachPageView(client, { slug: "a", kind: "snapshot_opened", via: null }, now);
    assert.equal(result, "repeat");
    assert.ok(!calls.some((c) => c.op === "insert"));
  });

  it("throws a database error so the route can log it", async () => {
    const { client } = fakeClient({ insertError: 'relation "outreach_page_views" does not exist' });
    await assert.rejects(recordOutreachPageView(client, { slug: "a", kind: "snapshot_opened", via: null }, now), /does not exist/);
  });
});

describe("recordDemoStepReached", () => {
  const now = new Date("2026-12-10T18:00:00Z");

  it("starts a row for a new visit", async () => {
    const { client, calls } = fakeClient({});
    assert.equal(await recordDemoStepReached(client, { slug: "a", step: 3, stepCount: 9 }, now), "recorded");
    assert.deepEqual(calls.find((c) => c.op === "insert")?.args[0], {
      demo_slug: "a",
      kind: "demo_step_reached",
      via: "demo",
      step: 3,
      step_count: 9,
      occurred_at: now.toISOString(),
    });
    assert.equal(
      calls.find((c) => c.op === "gte")?.args[1],
      new Date(now.getTime() - DEMO_VISIT_WINDOW_MS).toISOString(),
    );
  });

  it("moves the same visit's row on to a further step", async () => {
    const { client, calls } = fakeClient({ recent: [{ id: "row-1", step: 2 }] });
    assert.equal(await recordDemoStepReached(client, { slug: "a", step: 5, stepCount: 9 }, now), "advanced");
    assert.deepEqual(calls.find((c) => c.op === "update")?.args[0], {
      step: 5,
      step_count: 9,
      occurred_at: now.toISOString(),
    });
    assert.deepEqual(calls.find((c) => c.op === "update.eq")?.args, ["id", "row-1"]);
    assert.ok(!calls.some((c) => c.op === "insert"));
  });

  it("ignores an earlier step in the same visit", async () => {
    const { client, calls } = fakeClient({ recent: [{ id: "row-1", step: 6 }] });
    assert.equal(await recordDemoStepReached(client, { slug: "a", step: 4, stepCount: 9 }, now), "unchanged");
    assert.ok(!calls.some((c) => c.op === "insert" || c.op === "update"));
  });
});

describe("groupPageViews", () => {
  it("groups by slug newest first and drops unknown kinds and vias", () => {
    const grouped = groupPageViews([
      { id: "1", demo_slug: "a", kind: "snapshot_opened", via: "letter", occurred_at: "2026-12-07T21:25:00Z" },
      { id: "2", demo_slug: "a", kind: "demo_opened", via: "weird", occurred_at: "2026-12-07T21:25:30Z" },
      { id: "3", demo_slug: "b", kind: "clicked", via: null, occurred_at: "2026-12-08T00:00:00Z" },
    ]);
    assert.deepEqual(Object.keys(grouped), ["a"]);
    assert.deepEqual(
      grouped.a.map((v) => [v.id, v.via]),
      [
        ["2", null],
        ["1", "letter"],
      ],
    );
  });
});

describe("groupPageViews steps", () => {
  it("keeps the step on demo_step_reached and drops one without it", () => {
    const grouped = groupPageViews([
      { id: "1", demo_slug: "a", kind: "demo_step_reached", via: "demo", occurred_at: "2026-12-10T00:00:00Z", step: 4, step_count: 9 },
      { id: "2", demo_slug: "a", kind: "demo_step_reached", via: "demo", occurred_at: "2026-12-09T00:00:00Z", step: null, step_count: null },
      { id: "3", demo_slug: "a", kind: "booked", via: "snapshot", occurred_at: "2026-12-08T00:00:00Z" },
    ]);
    assert.deepEqual(
      grouped.a.map((v) => [v.id, v.kind, v.via, v.step, v.stepCount]),
      [
        ["1", "demo_step_reached", "demo", 4, 9],
        ["3", "booked", "snapshot", undefined, undefined],
      ],
    );
  });
});

describe("listOutreachPageViews", () => {
  it("returns no history instead of failing the workspace when the read fails", async () => {
    const { client } = fakeClient({ selectError: 'relation "outreach_page_views" does not exist' });
    const original = console.error;
    console.error = () => {};
    try {
      assert.deepEqual(await listOutreachPageViews(client), {});
    } finally {
      console.error = original;
    }
  });
});
