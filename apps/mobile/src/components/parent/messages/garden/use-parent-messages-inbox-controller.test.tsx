import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { useParentMessagesInboxController } from '@/components/parent/messages/garden/use-parent-messages-inbox-controller';
import type { MessageThreadSummary } from '@/lib/messages/types';

/** Focus state for the mocked `useFocusEffect` (true = Messages tab on screen). */
const mockFocus = { context: null as React.Context<boolean> | null };
function mockFocusContext(): React.Context<boolean> {
  if (!mockFocus.context) mockFocus.context = React.createContext(true);
  return mockFocus.context;
}

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => ({ push: jest.fn() }),
    // Like the real hook: runs while focused, re-runs when the callback changes, cleans up on blur.
    useFocusEffect: (callback: () => void | (() => void)) => {
      const focused = React.useContext(mockFocusContext());
      React.useEffect(() => {
        if (!focused) return undefined;
        const cleanup = callback();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, [callback, focused]);
    },
  };
});

const mockRefresh = jest.fn(async () => {});
const mockRefreshUnreadCount = jest.fn(async () => {});
const mockInbox = {
  threads: [] as MessageThreadSummary[],
  hasLoaded: true,
  stale: false,
};
const mockBadge = { unreadCount: 0 };

jest.mock('@/contexts/parent-messages-inbox-context', () => ({
  useParentMessagesInbox: () => ({
    threads: mockInbox.threads,
    contacts: [],
    guardianId: 'guardian-1',
    isLoading: false,
    isRefreshing: false,
    error: null,
    hasLoaded: mockInbox.hasLoaded,
    refresh: mockRefresh,
    isStale: () => mockInbox.stale,
  }),
}));

jest.mock('@/contexts/messages-unread-context', () => ({
  useOptionalMessagesUnread: () => ({
    unreadCount: mockBadge.unreadCount,
    refreshUnreadCount: mockRefreshUnreadCount,
  }),
}));

jest.mock('@/contexts/messages-realtime-context', () => ({
  useMessagesRealtime: () => ({ registerInboxConsumer: () => () => {} }),
}));

jest.mock('@/contexts/parent-portal-context', () => ({
  useParentPortalContext: () => ({ activeProgramSlug: null }),
}));

jest.mock('@/lib/messages/message-thread-cache', () => ({
  prefetchParentMessageThread: jest.fn(),
  prefetchRecentParentMessageThreads: jest.fn(),
}));

jest.mock('@/lib/messages/parent-api', () => ({ createParentMessageThread: jest.fn() }));
jest.mock('@/lib/messages/platform-support', () => ({
  isMudKitchenSupportPlaceholder: () => false,
  prepareMobileInboxThreads: (threads: MessageThreadSummary[]) => threads,
}));
jest.mock('@/lib/parent/parent-nav', () => ({ parentProgramMessageThreadRoute: jest.fn() }));
jest.mock('@/lib/parent/use-parent-portal-program-id', () => ({
  useParentPortalProgramId: () => undefined,
}));
jest.mock('@/lib/use-mobile-error-reporter', () => ({
  useMobileErrorReporter: () => ({ reportError: jest.fn() }),
}));

function thread(id: string, unreadCount: number): MessageThreadSummary {
  return {
    id,
    subject: null,
    title: id,
    color: '#000',
    lastMessagePreview: null,
    lastMessageAt: null,
    lastMessageTimeLabel: null,
    unreadCount,
    participants: [],
  };
}

function Harness() {
  useParentMessagesInboxController({
    organizationId: 'org-1',
    organizationSlug: 'rooted-meadows',
    schoolName: 'Rooted Meadows',
  });
  return null;
}

function tree(focused: boolean) {
  const Focus = mockFocusContext();
  return (
    <Focus.Provider value={focused}>
      <Harness />
    </Focus.Provider>
  );
}

async function render(focused = true): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(tree(focused));
  });
  return renderer;
}

async function rerender(renderer: ReactTestRenderer, focused = true) {
  await act(async () => {
    renderer.update(tree(focused));
  });
}

beforeEach(() => {
  mockRefresh.mockClear();
  mockRefreshUnreadCount.mockClear();
  mockInbox.threads = [thread('office', 0)];
  mockInbox.hasLoaded = true;
  mockInbox.stale = false;
  mockBadge.unreadCount = 0;
});

describe('useParentMessagesInboxController refresh on focus', () => {
  it('re-fetches when the badge counts unread messages the saved list does not show', async () => {
    // The reported case: Home says 3 new messages, the saved inbox shows none.
    mockBadge.unreadCount = 3;
    await render();

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledWith({ silent: true });
    expect(mockRefreshUnreadCount).toHaveBeenCalledWith({ force: true });
  });

  it('re-fetches a stale saved copy', async () => {
    mockInbox.stale = true;
    await render();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('leaves a fresh list that matches the badge alone', async () => {
    mockBadge.unreadCount = 1;
    mockInbox.threads = [thread('office', 1)];
    await render();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('refreshes at most once per visit when the mismatch persists', async () => {
    // The badge also counts program threads the main inbox hides, so this can stay mismatched.
    mockBadge.unreadCount = 3;
    const renderer = await render();
    mockInbox.threads = [thread('office', 0), thread('teacher', 0)];
    await rerender(renderer);
    await rerender(renderer);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('checks again on the next visit to the tab', async () => {
    mockBadge.unreadCount = 3;
    const renderer = await render();
    await rerender(renderer, false);
    await rerender(renderer, true);
    expect(mockRefresh).toHaveBeenCalledTimes(2);
  });

  it('waits for the first load instead of starting a second request', async () => {
    mockInbox.hasLoaded = false;
    mockInbox.stale = true;
    mockInbox.threads = [];
    const renderer = await render();
    expect(mockRefresh).not.toHaveBeenCalled();

    // The provider's load lands with current data.
    mockInbox.hasLoaded = true;
    mockInbox.stale = false;
    mockInbox.threads = [thread('office', 0)];
    await rerender(renderer);
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
