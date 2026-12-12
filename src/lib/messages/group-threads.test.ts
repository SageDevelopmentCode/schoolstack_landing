import assert from "node:assert/strict";
import test from "node:test";
import { buildAdminSectionedListItems, getAdminThreadSection } from "./admin-thread-sections";
import { GROUP_MAX_MEMBERS } from "./constants";
import { groupSenderLabel } from "./group-thread-label";
import { isGroupThread } from "./group-threads";
import {
  formatGroupFallbackTitle,
  mapThreadSummary,
  resolveThreadTitle,
  type ParticipantDisplayContext,
} from "./mappers";
import { buildParticipantSignature, validateParticipantSet } from "./participant-signature";
import { contactKeyForThread } from "./participants-from-contact";
import type {
  MessageParticipantInput,
  MessageThreadParticipant,
  MessageThreadSummary,
} from "./types";

function participant(
  kind: MessageThreadParticipant["kind"],
  id?: string,
): MessageThreadParticipant {
  return {
    id: `p-${kind}-${id ?? "x"}`,
    kind,
    familyId: kind === "family" ? (id ?? null) : null,
    guardianId: kind === "guardian" ? (id ?? null) : null,
    staffMemberId: kind === "staff_member" ? (id ?? null) : null,
  };
}

const groupParticipants: MessageThreadParticipant[] = [
  participant("school_office"),
  participant("guardian", "g-ana"),
  participant("guardian", "g-ben"),
  participant("guardian", "g-cara"),
  participant("staff_member", "s-lee"),
];

function buildContext(overrides: Partial<ParticipantDisplayContext> = {}): ParticipantDisplayContext {
  return {
    families: new Map(),
    staffMembers: new Map([["s-lee", { firstName: "Dana", lastName: "Lee" }]]),
    guardians: new Map([
      ["g-ana", { firstName: "Ana", lastName: "Ruiz", familyId: "f-1" }],
      ["g-ben", { firstName: "Ben", lastName: "Okafor", familyId: "f-2" }],
      ["g-cara", { firstName: "Cara", lastName: "Smith", familyId: "f-3" }],
    ]),
    familyPrimaryGuardianIds: new Map(),
    familyFirstGuardianIds: new Map(),
    familyEnrolledStudents: new Map(),
    schoolOfficeLabel: "Rooted Office",
    currentUserId: "user-admin",
    ...overrides,
  };
}

const office: MessageParticipantInput = { kind: "school_office" };
const guardian = (guardianId: string): MessageParticipantInput => ({ kind: "guardian", guardianId });
const staff = (staffMemberId: string): MessageParticipantInput => ({
  kind: "staff_member",
  staffMemberId,
});

test("isGroupThread: office plus two or more parents/staff", () => {
  assert.equal(isGroupThread(groupParticipants), true);
  assert.equal(
    isGroupThread([participant("school_office"), participant("guardian", "a"), participant("staff_member", "b")]),
    true,
  );
  // Existing 1:1 shapes are never groups.
  assert.equal(isGroupThread([participant("school_office"), participant("guardian", "a")]), false);
  assert.equal(isGroupThread([participant("guardian", "a"), participant("guardian", "b")]), false);
  assert.equal(isGroupThread([participant("guardian", "a"), participant("staff_member", "b")]), false);
  assert.equal(
    isGroupThread([participant("platform_support"), participant("guardian", "a"), participant("school_office")]),
    false,
  );
});

test("validateParticipantSet: groups accepted only with the group flag", () => {
  const set = [office, guardian("a"), guardian("b"), staff("c")];
  assert.doesNotThrow(() => validateParticipantSet(set, { group: true }));
  // Without the flag the 1:1 rules still apply unchanged.
  assert.throws(() => validateParticipantSet(set));
  assert.doesNotThrow(() => validateParticipantSet([office, guardian("a")]));
  assert.doesNotThrow(() => validateParticipantSet([guardian("a"), staff("b")]));
});

test("validateParticipantSet: rejects bad groups", () => {
  assert.throws(() => validateParticipantSet([office, guardian("a")], { group: true }), /at least 2/);
  assert.throws(() => validateParticipantSet([guardian("a"), guardian("b")], { group: true }));
  assert.throws(() =>
    validateParticipantSet([office, guardian("a"), { kind: "family", familyId: "f" }], { group: true }),
  );
  assert.throws(() =>
    validateParticipantSet([office, guardian("a"), staff("b"), { kind: "platform_support" }], {
      group: true,
    }),
  );
  assert.throws(() => validateParticipantSet([office, guardian("a"), guardian("a")], { group: true }));
  const tooMany = Array.from({ length: GROUP_MAX_MEMBERS + 1 }, (_, i) => guardian(`g${i}`));
  assert.throws(() => validateParticipantSet([office, ...tooMany], { group: true }), /at most/);
  assert.doesNotThrow(() =>
    validateParticipantSet([office, ...tooMany.slice(0, GROUP_MAX_MEMBERS)], { group: true }),
  );
});

test("buildParticipantSignature: group id keeps groups with the same people apart", () => {
  const set = [office, guardian("a"), staff("b")];
  const one = buildParticipantSignature(set, { groupId: "1" });
  const two = buildParticipantSignature(set, { groupId: "2" });
  assert.notEqual(one, two);
  assert.notEqual(one, buildParticipantSignature(set));
  assert.equal(buildParticipantSignature(set), "guardian:a|school_office|staff:b");
});

test("contactKeyForThread: a group never stands in for one contact", () => {
  for (const viewer of ["parent", "teacher", "admin"] as const) {
    assert.equal(
      contactKeyForThread(groupParticipants, viewer, { guardianId: "g-ana", staffMemberId: "s-lee" }),
      null,
    );
  }
  // The private office thread still maps to its contact.
  assert.equal(
    contactKeyForThread([participant("school_office"), participant("guardian", "g-ana")], "parent", {
      guardianId: "g-ana",
    }),
    "school_office",
  );
});

test("formatGroupFallbackTitle", () => {
  assert.equal(formatGroupFallbackTitle(["Ana Ruiz", "Ben Okafor"]), "Ana, Ben");
  assert.equal(
    formatGroupFallbackTitle(["Ana Ruiz", "Ben Okafor", "Cara Smith", "Dana Lee", "Eli Ng"]),
    "Ana, Ben, Cara +2",
  );
  assert.equal(formatGroupFallbackTitle([]), "Group");
});

test("resolveThreadTitle: named group, same for every viewer", () => {
  for (const viewer of ["parent", "teacher", "admin"] as const) {
    const display = resolveThreadTitle(groupParticipants, buildContext(), viewer, null, null, {
      subject: "Field trip drivers",
      threadId: "t-1",
    });
    assert.equal(display.title, "Field trip drivers");
    assert.equal(display.subtitle, "Group · 4 people");
    assert.equal(display.listAvatars?.length, 2);
  }
});

test("resolveThreadTitle: unnamed group lists first names, leaving out the viewing parent", () => {
  const admin = resolveThreadTitle(groupParticipants, buildContext(), "admin");
  assert.equal(admin.title, "Ana, Ben, Cara +1");
  const parent = resolveThreadTitle(
    groupParticipants,
    buildContext({ viewerGuardianId: "g-ana" }),
    "parent",
  );
  assert.equal(parent.title, "Ben, Cara, Dana");
  // Not mistaken for the parent's private office thread.
  assert.notEqual(parent.title, "Rooted Office");
});

test("mapThreadSummary: groups carry isGroup and every member", () => {
  const summary = mapThreadSummary(
    {
      id: "t-1",
      organization_id: "org",
      program_id: null,
      subject: null,
      participant_signature: "x",
      last_message_at: null,
      created_at: "2026-12-11T00:00:00Z",
      updated_at: "2026-12-11T00:00:00Z",
    },
    groupParticipants,
    buildContext(),
    "teacher",
    null,
    0,
  );
  assert.equal(summary.isGroup, true);
  assert.deepEqual(
    summary.groupMembers?.map((member) => `${member.kind}:${member.name}`),
    ["guardian:Ana Ruiz", "guardian:Ben Okafor", "guardian:Cara Smith", "staff_member:Dana Lee"],
  );

  const oneToOne = mapThreadSummary(
    {
      id: "t-2",
      organization_id: "org",
      program_id: null,
      subject: null,
      participant_signature: "y",
      last_message_at: null,
      created_at: "2026-12-11T00:00:00Z",
      updated_at: "2026-12-11T00:00:00Z",
    },
    [participant("school_office"), participant("guardian", "g-ana")],
    buildContext(),
    "admin",
    null,
    0,
  );
  assert.equal(oneToOne.isGroup, undefined);
  assert.equal(oneToOne.groupMembers, undefined);
});

test("admin sections: groups get their own section", () => {
  const base: Omit<MessageThreadSummary, "id" | "participants"> = {
    subject: null,
    title: "x",
    color: "#000",
    lastMessagePreview: null,
    lastMessageAt: "2026-12-10T00:00:00Z",
    lastMessageTimeLabel: null,
    unreadCount: 0,
  };
  const group = { ...base, id: "group", participants: groupParticipants };
  const office1 = {
    ...base,
    id: "office",
    participants: [participant("school_office"), participant("guardian", "g-ana")],
  };
  assert.equal(getAdminThreadSection(group), "group");
  assert.equal(getAdminThreadSection(office1), "guardian_office");
  const items = buildAdminSectionedListItems([group, office1]);
  assert.deepEqual(
    items.map((item) => (item.type === "section" ? item.key : item.thread.id)),
    ["office", "section-group", "group"],
  );
});

test("groupSenderLabel", () => {
  assert.equal(groupSenderLabel("Ana Ruiz", "Field trip"), "Ana Ruiz in Field trip");
  assert.equal(groupSenderLabel("Ana Ruiz", null), "Ana Ruiz");
});
