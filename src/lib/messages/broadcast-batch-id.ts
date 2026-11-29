import { createHash } from "node:crypto";
import { isUuid } from "@/lib/school-events/event-payload";

const MAX_LEGACY_BATCH_ID_LENGTH = 128;

/**
 * Broadcast batch ids are stored in uuid columns and make retries idempotent.
 * Older mobile builds (Hermes, no `crypto.randomUUID`) send ids like
 * `batch-<ms>-<rand>`; map those to a deterministic UUID so the same retry
 * still lands on the same batch. Returns null when the id is unusable.
 */
export function normalizeBroadcastBatchId(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.length > MAX_LEGACY_BATCH_ID_LENGTH) return null;
  if (isUuid(value)) return value.toLowerCase();

  const bytes = createHash("sha256").update(`broadcast-batch:${value}`).digest().subarray(0, 16);
  // Name-based (v5-style) version + RFC 4122 variant bits.
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
