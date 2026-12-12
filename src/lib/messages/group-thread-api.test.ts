import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PortalRouteError } from "@/lib/api/portal-route-errors";
import { normalizeGroupName, resolveGroupParticipants } from "./api-helpers";
import { loadGroupThreadLabel } from "./group-thread-label";
import { shouldEmailWholeFamily } from "./message-notifications";

type Row = Record<string, unknown>;

/** Minimal PostgREST stand-in: select / eq / in / maybeSingle over in-memory rows. */
function fakeAdmin(tables: Record<string, Row[]>): SupabaseClient {
  return {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      const builder = {
        select: () => builder,
        eq(column: string, value: unknown) {
          rows = rows.filter((row) => row[column] === value);
          return builder;
        },
        in(column: string, values: unknown[]) {
          rows = rows.filter((row) => values.includes(row[column]));
          return builder;
        },
        maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
        then(resolve: (value: { data: Row[]; error: null }) => unknown) {
          return Promise.resolve({ data: rows, error: null }).then(resolve);
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
}

const ORG = "org-rooted";
const admin = fakeAdmin({
  guardians: [
    { id: "g-ana", organization_id: ORG, first_name: "Ana" },
    { id: "g-ben", organization_id: ORG, first_name: "Ben" },
    { id: "g-other", organization_id: "org-other", first_name: "Zed" },
  ],
  staff_members: [{ id: "s-lee", organization_id: ORG, first_name: "Dana" }],
  message_threads: [
    { id: "t-named", organization_id: ORG, subject: "Field trip" },
    { id: "t-unnamed", organization_id: ORG, subject: null },
    { id: "t-office", organization_id: ORG, subject: null },
  ],
  message_thread_participants: [
    ...["t-named", "t-unnamed"].flatMap((thread_id) => [
      { thread_id, organization_id: ORG, participant_kind: "school_office", guardian_id: null, staff_member_id: null },
      { thread_id, organization_id: ORG, participant_kind: "guardian", guardian_id: "g-ana", staff_member_id: null },
      { thread_id, organization_id: ORG, participant_kind: "guardian", guardian_id: "g-ben", staff_member_id: null },
      { thread_id, organization_id: ORG, participant_kind: "staff_member", guardian_id: null, staff_member_id: "s-lee" },
    ]),
    { thread_id: "t-office", organization_id: ORG, participant_kind: "school_office", guardian_id: null, staff_member_id: null },
    { thread_id: "t-office", organization_id: ORG, participant_kind: "guardian", guardian_id: "g-ana", staff_member_id: null },
  ],
});

test("resolveGroupParticipants: office + deduped parents and staff", async () => {
  const participants = await resolveGroupParticipants(admin, ORG, [
    { kind: "guardian", guardianId: "g-ana" },
    { kind: "guardian", guardianId: "g-ana" },
    { kind: "guardian", guardianId: "g-ben" },
    { kind: "staff_member", staffMemberId: "s-lee" },
  ]);
  assert.deepEqual(participants, [
    { kind: "school_office" },
    { kind: "guardian", guardianId: "g-ana" },
    { kind: "guardian", guardianId: "g-ben" },
    { kind: "staff_member", staffMemberId: "s-lee" },
  ]);
});

test("resolveGroupParticipants: needs two different people", async () => {
  await assert.rejects(
    resolveGroupParticipants(admin, ORG, [
      { kind: "guardian", guardianId: "g-ana" },
      { kind: "guardian", guardianId: "g-ana" },
    ]),
    (err: unknown) => err instanceof PortalRouteError && err.status === 400,
  );
  await assert.rejects(resolveGroupParticipants(admin, ORG, "nope"), PortalRouteError);
});

test("resolveGroupParticipants: rejects other kinds and other schools' people", async () => {
  await assert.rejects(
    resolveGroupParticipants(admin, ORG, [
      { kind: "guardian", guardianId: "g-ana" },
      { kind: "school_office" },
    ]),
    (err: unknown) => err instanceof PortalRouteError && err.status === 400,
  );
  await assert.rejects(
    resolveGroupParticipants(admin, ORG, [
      { kind: "guardian", guardianId: "g-ana" },
      { kind: "guardian", guardianId: "g-other" },
    ]),
    (err: unknown) => err instanceof PortalRouteError && err.status === 404,
  );
});

test("normalizeGroupName", () => {
  assert.equal(normalizeGroupName("  Field   trip  "), "Field trip");
  assert.equal(normalizeGroupName("   "), null);
  assert.equal(normalizeGroupName(42), null);
  assert.equal(normalizeGroupName("x".repeat(200))?.length, 80);
});

test("loadGroupThreadLabel: name, fallback names, or null for 1:1", async () => {
  assert.equal(await loadGroupThreadLabel(admin, ORG, "t-named"), "Field trip");
  assert.equal(await loadGroupThreadLabel(admin, ORG, "t-unnamed"), "Ana, Ben, Dana");
  assert.equal(await loadGroupThreadLabel(admin, ORG, "t-office"), null);
});

test("shouldEmailWholeFamily: groups email only the parents in them", () => {
  assert.equal(shouldEmailWholeFamily({ portal: "parent", familyId: "f-1" }, false), true);
  assert.equal(shouldEmailWholeFamily({ portal: "parent", familyId: "f-1" }, true), false);
  assert.equal(shouldEmailWholeFamily({ portal: "teacher" }, false), false);
});
