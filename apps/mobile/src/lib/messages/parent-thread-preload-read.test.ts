import {
  fetchAndCacheParentMessageThread,
  prefetchParentMessageThread,
} from '@/lib/messages/message-thread-cache';
import { loadParentMessageThread } from '@/lib/messages/parent-api';
import { buildParentMessageThreadQuery } from '@/lib/messages/parent-messages-inbox-query';
import type { MessageThreadDetail } from '@/lib/messages/types';

jest.mock('@/lib/messages/parent-api', () => ({
  loadParentMessageThread: jest.fn(),
}));
jest.mock('@/lib/messages/teacher-api', () => ({ loadTeacherMessageThread: jest.fn() }));
jest.mock('@/lib/messages/api', () => ({ loadMessageThread: jest.fn() }));

const mockLoad = loadParentMessageThread as jest.MockedFunction<typeof loadParentMessageThread>;

function detail(id: string): MessageThreadDetail {
  return { id, messages: [] } as unknown as MessageThreadDetail;
}

describe('buildParentMessageThreadQuery', () => {
  it('asks the server not to mark read for a pre-load', () => {
    const params = new URLSearchParams(
      buildParentMessageThreadQuery('org-1', 'Rooted Meadows', { markRead: false }),
    );
    expect(params.get('organizationId')).toBe('org-1');
    expect(params.get('schoolName')).toBe('Rooted Meadows');
    expect(params.get('markRead')).toBe('0');
  });

  it('leaves the default (mark read) when the parent opens the thread', () => {
    expect(new URLSearchParams(buildParentMessageThreadQuery('org-1', 'S')).get('markRead')).toBeNull();
    expect(
      new URLSearchParams(buildParentMessageThreadQuery('org-1', 'S', { markRead: true })).get(
        'markRead',
      ),
    ).toBeNull();
  });
});

describe('parent thread cache', () => {
  beforeEach(() => {
    mockLoad.mockReset();
    mockLoad.mockImplementation(async (threadId) => detail(threadId));
  });

  it('pre-loads without marking the thread read', async () => {
    await prefetchParentMessageThread('org-1', 'School', 'thread-preload');
    expect(mockLoad).toHaveBeenCalledWith('thread-preload', 'org-1', 'School', { preload: true });
  });

  it('marks read when the thread screen fetches it, even after a pre-load', async () => {
    await prefetchParentMessageThread('org-1', 'School', 'thread-open');
    mockLoad.mockClear();

    await fetchAndCacheParentMessageThread('org-1', 'School', 'thread-open', { refresh: true });
    expect(mockLoad).toHaveBeenCalledTimes(1);
    expect(mockLoad.mock.calls[0]?.[3]).toBeUndefined();
  });
});
