import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS } from "./constants";
import type { MessageParticipantInput } from "./types";

function participantToken(participant: MessageParticipantInput): string {
  switch (participant.kind) {
    case "family":
      return `family:${participant.familyId}`;
    case "guardian":
      return `guardian:${participant.guardianId}`;
    case "staff_member":
      return `staff:${participant.staffMemberId}`;
    case "school_office":
      return "school_office";
    case "platform_support":
      return "platform_support";
  }
}

export function buildParticipantSignature(
  participants: MessageParticipantInput[],
  options?: { groupId?: string | null },
): string {
  const tokens = [...participants].map(participantToken).sort();
  // Each group is its own thread, even with the same members: the group token keeps
  // the (organization_id, participant_signature) unique index from merging them.
  if (options?.groupId) tokens.push(`group:${options.groupId}`);
  return tokens.join("|");
}

/** School office + 2..GROUP_MAX_MEMBERS parents and/or staff, nothing else. */
function validateGroupParticipantSet(participants: MessageParticipantInput[]): void {
  const officeCount = participants.filter((p) => p.kind === "school_office").length;
  const people = participants.filter(
    (p) => p.kind === "guardian" || p.kind === "staff_member",
  );
  const otherCount = participants.length - officeCount - people.length;

  if (officeCount !== 1 || otherCount > 0) {
    throw new Error("Invalid participant combination.");
  }
  if (people.length < GROUP_MIN_MEMBERS) {
    throw new Error(`A group needs at least ${GROUP_MIN_MEMBERS} people.`);
  }
  if (people.length > GROUP_MAX_MEMBERS) {
    throw new Error(`A group can have at most ${GROUP_MAX_MEMBERS} people.`);
  }
  const tokens = new Set(people.map(participantToken));
  if (tokens.size !== people.length) {
    throw new Error("A group can't include the same person twice.");
  }
}

export function validateParticipantSet(
  participants: MessageParticipantInput[],
  options?: { group?: boolean },
): void {
  if (options?.group) {
    validateGroupParticipantSet(participants);
    return;
  }

  if (participants.length < 2) {
    throw new Error("A thread requires at least two participants.");
  }

  const kinds = participants.map((p) => p.kind);
  const familyCount = kinds.filter((k) => k === "family").length;
  const guardianCount = kinds.filter((k) => k === "guardian").length;
  const staffCount = kinds.filter((k) => k === "staff_member").length;
  const officeCount = kinds.filter((k) => k === "school_office").length;
  const supportCount = kinds.filter((k) => k === "platform_support").length;
  const parentSideCount = familyCount + guardianCount;

  if (parentSideCount > 2 || staffCount > 2 || officeCount > 1 || supportCount > 1) {
    throw new Error("Invalid participant combination.");
  }

  if (supportCount === 1) {
    if (
      guardianCount === 1 &&
      familyCount === 0 &&
      staffCount === 0 &&
      officeCount === 0
    ) {
      return;
    }
    if (
      staffCount === 1 &&
      guardianCount === 0 &&
      familyCount === 0 &&
      officeCount === 0
    ) {
      return;
    }
    throw new Error("Invalid participant combination.");
  }

  if (
    parentSideCount > 1 &&
    !(guardianCount === 2 && familyCount === 0 && officeCount === 0 && staffCount === 0)
  ) {
    throw new Error("Invalid participant combination.");
  }

  if (officeCount === 1 && parentSideCount === 1 && staffCount === 1) {
    throw new Error("School office threads cannot include both a parent and staff.");
  }

  if (officeCount === 1 && staffCount === 1 && parentSideCount === 0) {
    return;
  }

  if (parentSideCount === 1 && staffCount === 1 && officeCount === 0) {
    return;
  }

  if (parentSideCount === 1 && officeCount === 1 && staffCount === 0) {
    return;
  }

  if (parentSideCount === 0 && staffCount === 2 && officeCount === 0) {
    return;
  }

  if (guardianCount === 2 && familyCount === 0 && officeCount === 0 && staffCount === 0) {
    return;
  }

  throw new Error("Unsupported participant combination.");
}
