import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuidShaped, recordBelongsToOrganization } from "@/lib/school-admin/org-owned-records";

const ORG_ID = "8adbfe08-b25b-4626-b3ac-23424a1a0a3b";
// Imported ids with a non-RFC 4122 variant (c / d). Postgres stores them as uuid just fine.
const NON_RFC_GUARDIAN_ID = "c2d3e4f5-a6b7-4890-c123-456789abcdef";
const NON_RFC_FAMILY_ID = "c1d2e3f4-a5b6-4789-c123-456789abcde0";

function fakeAdmin(row: { id: string } | null) {
  const calls: { table: string; filters: [string, string][] }[] = [];
  const admin = {
    from(table: string) {
      const call = { table, filters: [] as [string, string][] };
      calls.push(call);
      const query = {
        select: () => query,
        eq: (column: string, value: string) => {
          call.filters.push([column, value]);
          return query;
        },
        maybeSingle: async () => ({ data: row, error: null }),
      };
      return query;
    },
  } as unknown as SupabaseClient;
  return { admin, calls };
}

describe("isUuidShaped", () => {
  it("accepts RFC v4 ids and imported ids with non-RFC variants", () => {
    assert.equal(isUuidShaped(ORG_ID), true);
    assert.equal(isUuidShaped(NON_RFC_GUARDIAN_ID), true);
    assert.equal(isUuidShaped(NON_RFC_FAMILY_ID), true);
    assert.equal(isUuidShaped("D2E3F4A5-B6C7-4890-D234-56789ABCDEF1"), true);
  });

  it("rejects malformed values", () => {
    assert.equal(isUuidShaped(""), false);
    assert.equal(isUuidShaped("abc"), false);
    assert.equal(isUuidShaped(`${ORG_ID}x`), false);
    assert.equal(isUuidShaped(` ${ORG_ID}`), false);
    assert.equal(isUuidShaped("8adbfe08-b25b-4626-b3ac-23424a1a0a3"), false);
    assert.equal(isUuidShaped("8adbfe08b25b4626b3ac23424a1a0a3b"), false);
    assert.equal(isUuidShaped("gadbfe08-b25b-4626-b3ac-23424a1a0a3b"), false);
  });
});

describe("recordBelongsToOrganization", () => {
  it("looks up non-RFC ids instead of rejecting them", async () => {
    const { admin, calls } = fakeAdmin({ id: NON_RFC_GUARDIAN_ID });
    assert.equal(
      await recordBelongsToOrganization(admin, "guardians", NON_RFC_GUARDIAN_ID, ORG_ID),
      true,
    );
    assert.deepEqual(calls, [
      {
        table: "guardians",
        filters: [
          ["id", NON_RFC_GUARDIAN_ID],
          ["organization_id", ORG_ID],
        ],
      },
    ]);
  });

  it("is false when the row is not in this school", async () => {
    const { admin } = fakeAdmin(null);
    assert.equal(
      await recordBelongsToOrganization(admin, "families", NON_RFC_FAMILY_ID, ORG_ID),
      false,
    );
  });

  it("never queries for malformed ids", async () => {
    const { admin, calls } = fakeAdmin({ id: "x" });
    assert.equal(await recordBelongsToOrganization(admin, "guardians", "not-a-uuid", ORG_ID), false);
    assert.equal(await recordBelongsToOrganization(admin, "guardians", null, ORG_ID), false);
    assert.equal(await recordBelongsToOrganization(admin, "guardians", NON_RFC_GUARDIAN_ID, "bad"), false);
    assert.equal(calls.length, 0);
  });
});
