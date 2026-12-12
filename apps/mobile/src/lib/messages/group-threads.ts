import type { MessageThreadParticipant } from './types';

/**
 * Mirror of the web `src/lib/messages/group-threads.ts`. A group thread is the school
 * office plus two or more people (parents and/or staff); admins create them from
 * "New conversation" and everyone in the group sees and can reply to every message.
 */
export function isGroupThread(participants: readonly Pick<MessageThreadParticipant, 'kind'>[]): boolean {
  let office = 0;
  let people = 0;
  for (const participant of participants) {
    switch (participant.kind) {
      case 'school_office':
        office += 1;
        break;
      case 'guardian':
      case 'staff_member':
        people += 1;
        break;
      default:
        return false;
    }
  }
  return office === 1 && people >= 2;
}

/** Fewest and most people (not counting the school office) in one group. */
export const GROUP_MIN_MEMBERS = 2;
export const GROUP_MAX_MEMBERS = 25;
export const GROUP_NAME_MAX_LENGTH = 80;
