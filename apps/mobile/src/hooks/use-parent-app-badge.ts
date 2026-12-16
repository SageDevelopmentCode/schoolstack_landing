import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  createParentAppBadgeSync,
  fetchParentBadgeCount,
  type ParentAppBadgeSync,
} from '@/lib/parent/parent-app-badge';
import { useLocallyReadContentKeys } from '@/lib/parent/parent-content-reads';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';

/**
 * Keeps the app icon badge in step with what the parent has left to read: on open, whenever the
 * app comes back to the foreground, when a push arrives, and shortly after they read a message,
 * bulletin post or newsletter. Off in portal preview (it is not this device's parent).
 */
export function useParentAppBadge(input: {
  organizationId: string | null | undefined;
  slug: string | null | undefined;
  messagesUnreadCount: number;
  enabled: boolean;
}): void {
  const { organizationId, slug, messagesUnreadCount, enabled } = input;
  const { reportError } = useMobileErrorReporter(organizationId ?? null);
  const reportErrorRef = useRef(reportError);
  reportErrorRef.current = reportError;
  const syncRef = useRef<ParentAppBadgeSync | null>(null);
  const readKeys = useLocallyReadContentKeys();

  useEffect(() => {
    if (!enabled || !organizationId || !slug) return;

    const sync = createParentAppBadgeSync({
      fetchCount: () => fetchParentBadgeCount(organizationId, slug),
      setBadge: (count) => Notifications.setBadgeCountAsync(count),
      onError: (error) => {
        reportErrorRef.current('parent_app_badge_refresh', error, {
          metadata: { slug },
        });
      },
    });
    syncRef.current = sync;
    void sync.refresh({ force: true });

    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync.refresh();
    });
    const receivedSubscription = Notifications.addNotificationReceivedListener(() => {
      sync.refreshSoon();
    });

    return () => {
      sync.dispose();
      if (syncRef.current === sync) syncRef.current = null;
      appStateSubscription.remove();
      receivedSubscription.remove();
    };
  }, [enabled, organizationId, slug]);

  // A thread read lowers the messages count; opening a post or newsletter adds a read key.
  const isFirstChangeRef = useRef(true);
  useEffect(() => {
    if (isFirstChangeRef.current) {
      isFirstChangeRef.current = false;
      return;
    }
    syncRef.current?.refreshSoon();
  }, [messagesUnreadCount, readKeys]);
}
