import type { MessageParticipantInput, MessageThreadParticipant } from "./types";

type ParticipantLike = Pick<MessageThreadParticipant, "kind"> | MessageParticipantInput;

/**
 * A group thread is the school office plus two or more people (parents and/or staff).
 * No other valid thread shape has the office with more than one other person, so the
 * shape alone identifies a group (no DB column needed). Admins create these from
 * "+ New"; everyone in the group sees and can reply to every message.
 */
export function isGroupThread(participants: readonly ParticipantLike[]): boolean {
  let office = 0;
  let people = 0;
  for (const participant of participants) {
    switch (participant.kind) {
      case "school_office":
        office += 1;
        break;
      case "guardian":
      case "staff_member":
        people += 1;
        break;
      default:
        return false;
    }
  }
  return office === 1 && people >= 2;
}

/** People in a group, excluding the school office. */
export function groupMemberCount(participants: readonly ParticipantLike[]): number {
  return participants.filter(
    (participant) => participant.kind === "guardian" || participant.kind === "staff_member",
  ).length;
}
