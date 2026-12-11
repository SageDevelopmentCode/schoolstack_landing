import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseOutreachEvent } from "@/lib/outreach/outreach-event-input";

describe("parseOutreachEvent", () => {
  it("accepts a tap or booking on the snapshot or demo", () => {
    assert.deepEqual(parseOutreachEvent({ slug: "bright-minds-future-leaders", kind: "book_opened", via: "snapshot" }), {
      slug: "bright-minds-future-leaders",
      kind: "book_opened",
      via: "snapshot",
    });
    assert.deepEqual(parseOutreachEvent({ slug: "a", kind: "booked", via: "demo", extra: 1 }), { slug: "a", kind: "booked", via: "demo" });
  });

  it("accepts a demo step within its step count", () => {
    assert.deepEqual(parseOutreachEvent({ slug: "a", kind: "demo_step_reached", step: 4, stepCount: 9 }), {
      slug: "a",
      kind: "demo_step_reached",
      step: 4,
      stepCount: 9,
    });
  });

  it("rejects anything else", () => {
    for (const body of [
      null,
      "x",
      { slug: "a", kind: "snapshot_opened", via: "snapshot" },
      { slug: "a", kind: "book_opened", via: "letter" },
      { slug: "A B", kind: "booked", via: "demo" },
      { slug: "a", kind: "demo_step_reached", step: 10, stepCount: 9 },
      { slug: "a", kind: "demo_step_reached", step: 0, stepCount: 9 },
      { slug: "a", kind: "demo_step_reached", step: 2.5, stepCount: 9 },
      { slug: "a", kind: "demo_step_reached", step: 2, stepCount: 500 },
    ]) {
      assert.equal(parseOutreachEvent(body), null, JSON.stringify(body));
    }
  });
});
