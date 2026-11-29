import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useMessageRealtime } from '@/lib/messages/use-message-realtime';

/** Change events closer together than this are delivered as one update. */
export const REALTIME_COALESCE_MS = 300;

type MessagesInboxRealtimeConsumer = {
  activeThreadId: string | null;
  onInboxChange: () => void;
  onThreadMessage: (threadId: string) => void;
};

type MessagesRealtimeContextValue = {
  notifyMessagesUpdated: () => void;
  subscribeMessagesUpdated: (listener: () => void) => () => void;
  registerInboxConsumer: (consumer: MessagesInboxRealtimeConsumer) => () => void;
  realtimeConnected: boolean;
};

const MessagesRealtimeContext = createContext<MessagesRealtimeContextValue | null>(null);

export function MessagesRealtimeProvider({
  organizationId,
  enabled = true,
  children,
}: {
  organizationId: string;
  enabled?: boolean;
  children: ReactNode;
}) {
  const listenersRef = useRef(new Set<() => void>());
  const inboxConsumerRef = useRef<MessagesInboxRealtimeConsumer | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const notifyMessagesUpdated = useCallback(() => {
    for (const listener of listenersRef.current) {
      listener();
    }
  }, []);

  const subscribeMessagesUpdated = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);
    return () => listenersRef.current.delete(listener);
  }, []);

  const registerInboxConsumer = useCallback((consumer: MessagesInboxRealtimeConsumer) => {
    inboxConsumerRef.current = consumer;
    return () => {
      if (inboxConsumerRef.current === consumer) {
        inboxConsumerRef.current = null;
      }
    };
  }, []);

  // One message usually arrives as several change events (message INSERT, thread UPDATE,
  // edits, read receipts). Coalesce a burst into one dispatch so listeners refetch once.
  const pendingInboxRef = useRef(false);
  const pendingThreadIdsRef = useRef(new Set<string>());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    flushTimerRef.current = null;
    const inboxChanged = pendingInboxRef.current;
    const threadIds = [...pendingThreadIdsRef.current];
    pendingInboxRef.current = false;
    pendingThreadIdsRef.current.clear();

    if (inboxChanged) {
      notifyMessagesUpdated();
      inboxConsumerRef.current?.onInboxChange();
    }

    const consumer = inboxConsumerRef.current;
    if (consumer?.activeThreadId && threadIds.includes(consumer.activeThreadId)) {
      consumer.onThreadMessage(consumer.activeThreadId);
    }
  }, [notifyMessagesUpdated]);

  const scheduleFlush = useCallback(() => {
    if (flushTimerRef.current) return;
    flushTimerRef.current = setTimeout(flush, REALTIME_COALESCE_MS);
  }, [flush]);

  useEffect(
    () => () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    },
    [],
  );

  const onInboxChange = useCallback(() => {
    pendingInboxRef.current = true;
    scheduleFlush();
  }, [scheduleFlush]);

  const onThreadMessage = useCallback(
    (threadId: string) => {
      pendingThreadIdsRef.current.add(threadId);
      scheduleFlush();
    },
    [scheduleFlush],
  );

  useMessageRealtime({
    organizationId,
    enabled,
    onInboxChange,
    onThreadMessage,
    onConnectionChange: setRealtimeConnected,
  });

  const value = useMemo(
    () => ({
      notifyMessagesUpdated,
      subscribeMessagesUpdated,
      registerInboxConsumer,
      realtimeConnected,
    }),
    [
      notifyMessagesUpdated,
      registerInboxConsumer,
      realtimeConnected,
      subscribeMessagesUpdated,
    ],
  );

  return (
    <MessagesRealtimeContext.Provider value={value}>
      {children}
    </MessagesRealtimeContext.Provider>
  );
}

export function useMessagesRealtime(): MessagesRealtimeContextValue {
  const context = useContext(MessagesRealtimeContext);
  if (!context) {
    throw new Error('useMessagesRealtime must be used within MessagesRealtimeProvider');
  }
  return context;
}
