import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  HOT_INTERACTION_MS,
  formatAgo,
  interactionBadge,
  matchesTraits,
  parseTraitsParam,
  schoolInteractions,
  schoolTraits,
} from "@/components/admin/research/research-ui";
import type { DemoOutreachTouch } from "@/lib/admin-crm/demo-outreach-types";
import type { OutreachPageView } from "@/lib/admin-crm/research-types";

const withEverything = { school: { demo_slug: "athena" }, plan: { snapshot: {}, letter: {} } };
const demoOnly = { school: { demo_slug: "ascend" }, plan: { snapshot: {} } };
const nothing = { school: { demo_slug: null }, plan: null };
const doNotEmail = { school: { demo_slug: "lab" }, plan: { snapshot: {}, letter: {}, doNotEmail: { reason: "paused" } } };

describe("schoolTraits", () => {
  it("reads demo, snapshot and letter from the school and its plan", () => {
    assert.deepEqual([...schoolTraits(withEverything)].sort(), ["demo", "letter", "snapshot"]);
    assert.deepEqual([...schoolTraits(demoOnly)].sort(), ["demo", "snapshot"]);
    assert.deepEqual([...schoolTraits(nothing)], []);
  });

  it("counts a school as engaged once it has any interaction", () => {
    assert.ok(schoolTraits({ ...demoOnly, interactions: [{}] }).has("engaged"));
    assert.ok(!schoolTraits({ ...demoOnly, interactions: [] }).has("engaged"));
    assert.ok(!schoolTraits(demoOnly).has("engaged"));
  });

  it("doesn't count a do-not-email plan's snapshot or letter", () => {
    assert.deepEqual([...schoolTraits(doNotEmail)], ["demo"]);
  });
});

describe("matchesTraits", () => {
  it("matches everything when no trait is chosen", () => {
    assert.ok(matchesTraits(nothing, []));
  });

  it("needs every chosen trait (AND)", () => {
    assert.ok(matchesTraits(withEverything, ["demo", "letter"]));
    assert.ok(!matchesTraits(demoOnly, ["demo", "letter"]));
    assert.ok(matchesTraits(demoOnly, ["demo"]));
    assert.ok(!matchesTraits(nothing, ["demo"]));
  });
});

describe("parseTraitsParam", () => {
  it("keeps known traits once, in order", () => {
    assert.deepEqual(parseTraitsParam("letter,demo,letter,bogus"), ["letter", "demo"]);
    assert.deepEqual(parseTraitsParam(null), []);
  });
});

// Local-time dates so the day maths holds in any timezone.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

const views: OutreachPageView[] = [
  { id: "1", kind: "snapshot_opened", via: "letter", occurredAt: at(8, 11, 42) },
  { id: "2", kind: "demo_opened", via: "letter", occurredAt: at(8, 11, 44) },
  { id: "3", kind: "snapshot_opened", via: null, occurredAt: at(6, 9) },
  { id: "4", kind: "demo_opened", via: "snapshot", occurredAt: at(6, 9, 5) },
  { id: "5", kind: "demo_opened", via: "direct", occurredAt: at(5, 9) },
];
const touches: DemoOutreachTouch[] = [
  { id: "r", channel: "email", direction: "inbound", note: "Can we talk Friday?", occurredAt: at(9, 16) },
  { id: "o", channel: "mail", direction: "outbound", note: "", occurredAt: at(1, 10) },
];

describe("schoolInteractions", () => {
  const list = schoolInteractions(views, touches);

  it("merges opens and replies newest first, leaving out our own outreach", () => {
    assert.deepEqual(
      list.map((i) => i.kind),
      ["replied", "demo_opened", "letter_scan", "demo_opened", "snapshot_opened", "demo_opened"],
    );
  });

  it("names each kind and where they came from", () => {
    assert.deepEqual(
      list.map((i) => [i.short, i.title, i.detail]),
      [
        ["Replied", "Replied · Email", "Can we talk Friday?"],
        ["Opened demo", "Opened their demo", "From the letter QR → snapshot"],
        ["Scanned QR", "Scanned the letter QR", "Opened their snapshot from the handwritten letter"],
        ["Opened demo", "Opened their demo", "From their snapshot"],
        ["Opened snapshot", "Opened their snapshot", "From the link in an email"],
        ["Opened demo", "Opened their demo", "From a direct link"],
      ],
    );
  });

  it("is empty with no opens and no replies", () => {
    assert.deepEqual(schoolInteractions([], [touches[1]]), []);
  });

  it("names taps, bookings and how far they got in the demo", () => {
    const events: OutreachPageView[] = [
      { id: "a", kind: "book_opened", via: "snapshot", occurredAt: at(10, 9, 3) },
      { id: "b", kind: "text_tapped", via: "demo", occurredAt: at(10, 9, 2) },
      { id: "c", kind: "booked", via: "snapshot", occurredAt: at(10, 9, 4) },
      { id: "d", kind: "demo_step_reached", via: "demo", occurredAt: at(10, 9, 1), step: 4, stepCount: 9 },
      { id: "e", kind: "demo_step_reached", via: "demo", occurredAt: at(9, 9), step: 9, stepCount: 9 },
    ];
    assert.deepEqual(
      schoolInteractions(events, []).map((i) => [i.kind, i.short, i.title, i.detail]),
      [
        ["booked", "Booked", "Booked a walkthrough", "On their snapshot"],
        ["book_opened", "Tapped Book", "Tapped Book a walkthrough", "On their snapshot"],
        ["text_tapped", "Tapped Text", "Tapped Text Julius", "In their demo"],
        ["demo_step_reached", "Demo step 4/9", "Got to step 4 of 9 in the demo", "Furthest step on that visit"],
        ["demo_step_reached", "Demo step 9/9", "Clicked through all 9 demo steps", "Furthest step on that visit"],
      ],
    );
  });
});

describe("formatAgo", () => {
  const now = new Date(2026, 11, 10, 12, 0);
  it("counts minutes, hours, then days", () => {
    assert.equal(formatAgo(new Date(2026, 11, 10, 11, 59, 40).toISOString(), now), "just now");
    assert.equal(formatAgo(at(10, 11, 48), now), "12m ago");
    assert.equal(formatAgo(at(10, 9), now), "3h ago");
    assert.equal(formatAgo(at(9, 18, 27), now), "yesterday");
    assert.equal(formatAgo(at(7, 15, 25), now), "3d ago");
    assert.equal(formatAgo(at(1, 15), now), "Dec 1");
  });
});

describe("interactionBadge", () => {
  const [last] = schoolInteractions([views[1]], []);
  it("is green while the interaction is under 48 hours old", () => {
    const opened = Date.parse(last.at);
    assert.equal(interactionBadge(last, new Date(opened + HOT_INTERACTION_MS - 1)).tone, "success");
    assert.equal(interactionBadge(last, new Date(opened + HOT_INTERACTION_MS)).tone, "neutral");
  });

  it("says what they did and when", () => {
    const badge = interactionBadge(last, new Date(2026, 11, 8, 14, 44));
    assert.equal(badge.label, "Opened demo · 3h ago");
    assert.match(badge.title, /^Last interacted: Opened their demo · Dec 8 · 11:44\sAM$/);
  });
});
