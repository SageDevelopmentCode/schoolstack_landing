import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SnapshotObservation } from "@/data/outreach/types";
import { SNAPSHOT_COPY } from "./snapshot-copy";
import { orderSnapshotObservations, smsWithBody } from "./snapshot-layout";

const obs = (gap: string, area: SnapshotObservation["area"], label: "in_demo" | "set_up", featured?: boolean): SnapshotObservation => ({
  area,
  gap,
  saw: "",
  impact: "",
  source: "",
  url: "https://example.com",
  readOn: "2026-12-01",
  fix: { label, capabilities: [], text: "" },
  ...(featured ? { featured } : {}),
});

describe("orderSnapshotObservations", () => {
  it("shows demo-clickable fixes on phones first, each group in journey order", () => {
    const { ordered, phoneCount } = orderSnapshotObservations(
      [
        obs("website", "website", "in_demo"),
        obs("find", "find", "set_up"),
        obs("pay", "pay", "in_demo"),
        obs("enroll", "enroll", "set_up"),
        obs("tour", "tour", "in_demo"),
      ],
      3,
    );
    assert.equal(phoneCount, 3);
    assert.deepEqual(ordered.map((o) => o.gap), ["tour", "pay", "website", "find", "enroll"]);
  });

  it("puts featured ones first", () => {
    const { ordered } = orderSnapshotObservations(
      [obs("pay", "pay", "in_demo"), obs("find", "find", "set_up", true), obs("tour", "tour", "in_demo"), obs("web", "website", "in_demo")],
      3,
    );
    assert.deepEqual(ordered.map((o) => o.gap), ["find", "tour", "pay", "web"]);
  });

  it("shows them all when there are fewer than the phone count", () => {
    const { ordered, phoneCount } = orderSnapshotObservations([obs("pay", "pay", "set_up"), obs("find", "find", "set_up")], 3);
    assert.equal(phoneCount, 2);
    assert.deepEqual(ordered.map((o) => o.gap), ["find", "pay"]);
  });
});

describe("smsWithBody", () => {
  it("types the first line for them", () => {
    assert.equal(
      smsWithBody("sms:+15623324687", SNAPSHOT_COPY.textBody("Angela", "Bright Minds")),
      "sms:+15623324687?&body=Hi%20Julius%2C%20it's%20Angela%20from%20Bright%20Minds.%20",
    );
  });
});
