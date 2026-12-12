import { buildAdminSectionedListItems, getAdminThreadSection } from '@/lib/messages/admin-thread-sections';
import { isGroupThread } from '@/lib/messages/group-threads';
import { contactKeyForThread } from '@/lib/messages/participants-from-contact';
import type { MessageThreadParticipant, MessageThreadSummary } from '@/lib/messages/types';

function participant(kind: MessageThreadParticipant['kind'], id?: string): MessageThreadParticipant {
  return {
    id: `p-${kind}-${id ?? 'x'}`,
    kind,
    familyId: null,
    guardianId: kind === 'guardian' ? (id ?? null) : null,
    staffMemberId: kind === 'staff_member' ? (id ?? null) : null,
  };
}

const group = [
  participant('school_office'),
  participant('guardian', 'g-ana'),
  participant('guardian', 'g-ben'),
  participant('staff_member', 's-lee'),
];
const privateOffice = [participant('school_office'), participant('guardian', 'g-ana')];

function thread(id: string, participants: MessageThreadParticipant[]): MessageThreadSummary {
  return {
    id,
    subject: null,
    title: id,
    color: '#000',
    lastMessagePreview: null,
    lastMessageAt: '2026-12-10T00:00:00Z',
    lastMessageTimeLabel: null,
    unreadCount: 0,
    participants,
  };
}

describe('group threads (mobile)', () => {
  it('detects groups only for office + 2 or more people', () => {
    expect(isGroupThread(group)).toBe(true);
    expect(isGroupThread(privateOffice)).toBe(false);
    expect(isGroupThread([participant('guardian', 'a'), participant('staff_member', 'b')])).toBe(false);
  });

  it('never maps a group to a single contact', () => {
    expect(contactKeyForThread(group, 'parent', { guardianId: 'g-ana' })).toBeNull();
    expect(contactKeyForThread(group, 'teacher', { staffMemberId: 's-lee' })).toBeNull();
    expect(contactKeyForThread(group, 'admin', {})).toBeNull();
    expect(contactKeyForThread(privateOffice, 'parent', { guardianId: 'g-ana' })).toBe('school_office');
  });

  it('puts groups in their own admin section', () => {
    expect(getAdminThreadSection(thread('group', group))).toBe('group');
    const items = buildAdminSectionedListItems([thread('group', group), thread('office', privateOffice)]);
    expect(items.map((item) => (item.type === 'section' ? item.key : item.thread.id))).toEqual([
      'office',
      'section-group',
      'group',
    ]);
  });
});
