import { useEffect, useRef } from 'react';

import { getSupabaseClient } from '@/lib/supabase';

type UseMessageRealtimeOptions = {
  organizationId: string;
  enabled?: boolean;
  onThreadMessage: (threadId: string) => void;
  onInboxChange: () => void;
  onConnectionChange?: (connected: boolean) => void;
};

let topicSeq = 0;

/**
 * A fresh topic per subscription. `supabase.channel(topic)` returns the existing channel when
 * one with that topic is registered, so two providers for the same school mounted at once
 * (Android Stripe return: `stripe-checkout` replaces itself with a second `parent/[slug]`
 * layout above the first) got the first one's joined channel and `.on('postgres_changes')`
 * threw. A shared channel would also be torn down by whichever provider unmounts first.
 * The topic name is arbitrary for postgres_changes; the filter does the routing.
 */
export function messageRealtimeTopic(organizationId: string): string {
  topicSeq += 1;
  return `portal-messages:${organizationId}:${topicSeq}`;
}

export function useMessageRealtime({
  organizationId,
  enabled = true,
  onThreadMessage,
  onInboxChange,
  onConnectionChange,
}: UseMessageRealtimeOptions) {
  const onInboxChangeRef = useRef(onInboxChange);
  const onThreadMessageRef = useRef(onThreadMessage);
  const onConnectionChangeRef = useRef(onConnectionChange);

  onInboxChangeRef.current = onInboxChange;
  onThreadMessageRef.current = onThreadMessage;
  onConnectionChangeRef.current = onConnectionChange;

  useEffect(() => {
    if (!enabled || !organizationId) return undefined;

    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(messageRealtimeTopic(organizationId))
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'portal_messages',
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload: { new: { thread_id?: string } }) => {
          const threadId = String((payload.new as { thread_id?: string }).thread_id ?? '');
          if (!threadId) return;
          onInboxChangeRef.current();
          onThreadMessageRef.current(threadId);
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'portal_messages',
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload: { new: { thread_id?: string } }) => {
          const threadId = String((payload.new as { thread_id?: string }).thread_id ?? '');
          if (!threadId) return;
          onInboxChangeRef.current();
          onThreadMessageRef.current(threadId);
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'message_threads',
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          onInboxChangeRef.current();
        },
      )
      .subscribe((status: string) => {
        const onConnection = onConnectionChangeRef.current;
        if (!onConnection) return;
        if (status === 'SUBSCRIBED') {
          onConnection(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onConnection(false);
        }
      });

    return () => {
      onConnectionChangeRef.current?.(false);
      void supabase.removeChannel(channel);
    };
  }, [enabled, organizationId]);
}
