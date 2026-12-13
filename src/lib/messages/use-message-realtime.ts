"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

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
 * one with that topic is registered, so two subscribers for the same school at once got the
 * first one's joined channel and `.on("postgres_changes")` threw (seen on mobile).
 * The topic name is arbitrary for postgres_changes; the filter does the routing.
 */
function messageRealtimeTopic(organizationId: string): string {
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
  useEffect(() => {
    if (!enabled || !organizationId) return undefined;

    const supabase = createClient();
    const channel = supabase
      .channel(messageRealtimeTopic(organizationId))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "portal_messages",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload: { new: { thread_id?: string } }) => {
          const threadId = String(
            (payload.new as { thread_id?: string }).thread_id ?? "",
          );
          if (!threadId) return;
          onInboxChange();
          onThreadMessage(threadId);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "portal_messages",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload: { new: { thread_id?: string } }) => {
          const threadId = String(
            (payload.new as { thread_id?: string }).thread_id ?? "",
          );
          if (!threadId) return;
          onInboxChange();
          onThreadMessage(threadId);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "message_threads",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          onInboxChange();
        },
      )
      .subscribe((status: string) => {
        if (!onConnectionChange) return;
        if (status === "SUBSCRIBED") {
          onConnectionChange(true);
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          onConnectionChange(false);
        }
      });

    return () => {
      onConnectionChange?.(false);
      void supabase.removeChannel(channel);
    };
  }, [enabled, onConnectionChange, onInboxChange, onThreadMessage, organizationId]);
}
