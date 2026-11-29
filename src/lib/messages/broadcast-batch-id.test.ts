import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isUuid } from "@/lib/school-events/event-payload";
import { normalizeBroadcastBatchId } from "./broadcast-batch-id";

describe("normalizeBroadcastBatchId", () => {
  it("passes a UUID through (lowercased)", () => {
    assert.equal(
      normalizeBroadcastBatchId("8ADBFE08-B25B-4626-B3AC-23424A1A0A3B"),
      "8adbfe08-b25b-4626-b3ac-23424a1a0a3b",
    );
  });

  it("maps a legacy mobile batch id to a stable UUID", () => {
    const legacy = "batch-1795923587658-xx8erbrkvn9";
    const first = normalizeBroadcastBatchId(legacy);
    assert.ok(first && isUuid(first));
    assert.equal(normalizeBroadcastBatchId(legacy), first);
    assert.equal(normalizeBroadcastBatchId(` ${legacy} `), first);
    assert.notEqual(normalizeBroadcastBatchId("batch-1795923587658-other"), first);
  });

  it("rejects empty or oversized ids", () => {
    assert.equal(normalizeBroadcastBatchId(""), null);
    assert.equal(normalizeBroadcastBatchId("   "), null);
    assert.equal(normalizeBroadcastBatchId("x".repeat(129)), null);
  });
});
