import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect } from 'react';
import { AppState, Linking, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import {
  NOTIFICATION_NUDGE_DISMISSED_AT_KEY,
  NOTIFICATION_NUDGE_SNOOZE_MS,
  useNotificationPermissionNudge,
  type NotificationPermissionNudge,
} from '@/components/parent/home/use-notification-permission-nudge';

const mockGetPermissionsAsync = jest.fn();
const mockSyncPushNotificationsForSession = jest.fn();
const mockIsPushSupportedEnvironment = jest.fn();

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: () => mockGetPermissionsAsync(),
}));

jest.mock('@/lib/push-notifications', () => ({
  isPushSupportedEnvironment: () => mockIsPushSupportedEnvironment(),
  syncPushNotificationsForSession: () => mockSyncPushNotificationsForSession(),
}));

const probe: { current: NotificationPermissionNudge | null } = { current: null };
let appStateListener: ((state: string) => void) | null = null;
const reportError = jest.fn();
const onEnabled = jest.fn();
const onEnableFailed = jest.fn();

function Probe({ enabled = true }: { enabled?: boolean }) {
  const nudge = useNotificationPermissionNudge({
    enabled,
    reportError,
    onEnabled,
    onEnableFailed,
  });
  useEffect(() => {
    probe.current = nudge;
  });
  return <Text>{nudge.visible ? nudge.mode : 'hidden'}</Text>;
}

/** The hook's latest render. */
function latest(): NotificationPermissionNudge {
  if (!probe.current) throw new Error('Probe not mounted');
  return probe.current;
}

async function mount(props: { enabled?: boolean } = {}): Promise<ReactTestRenderer> {
  let tree: ReactTestRenderer;
  await act(async () => {
    tree = create(<Probe {...props} />);
  });
  return tree!;
}

function permission(status: 'granted' | 'denied' | 'undetermined') {
  mockGetPermissionsAsync.mockResolvedValue({ status });
}

async function foreground() {
  await act(async () => {
    appStateListener?.('active');
  });
}

describe('useNotificationPermissionNudge', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    appStateListener = null;
    probe.current = null;
    mockIsPushSupportedEnvironment.mockReturnValue(true);
    mockSyncPushNotificationsForSession.mockResolvedValue(undefined);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void,
    ) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    }) as unknown as typeof AppState.addEventListener);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('shown or hidden by permission status', () => {
    it('shows the Settings card when notifications were declined', async () => {
      permission('denied');
      await mount();
      expect(latest().visible).toBe(true);
      expect(latest().mode).toBe('settings');
    });

    it('shows the request card when never asked on a real device', async () => {
      permission('undetermined');
      await mount();
      expect(latest().visible).toBe(true);
      expect(latest().mode).toBe('request');
    });

    it('hides when never asked on a simulator or in Expo Go', async () => {
      permission('undetermined');
      mockIsPushSupportedEnvironment.mockReturnValue(false);
      await mount();
      expect(latest().visible).toBe(false);
    });

    it('hides when notifications are already on', async () => {
      permission('granted');
      await mount();
      expect(latest().visible).toBe(false);
    });

    it('hides and does not check when disabled (staff preview)', async () => {
      permission('denied');
      await mount({ enabled: false });
      expect(latest().visible).toBe(false);
      expect(mockGetPermissionsAsync).not.toHaveBeenCalled();
    });

    it('hides and reports when the permission check fails', async () => {
      mockGetPermissionsAsync.mockRejectedValue(new Error('native module missing'));
      await mount();
      expect(latest().visible).toBe(false);
      expect(reportError).toHaveBeenCalledWith(
        'parent_notification_permission_check',
        expect.any(Error),
      );
    });
  });

  describe('dismissal', () => {
    it('hides for 30 days and stores when it was dismissed', async () => {
      permission('denied');
      await mount();
      expect(latest().visible).toBe(true);

      await act(async () => {
        await latest().dismiss();
      });

      expect(latest().visible).toBe(false);
      const stored = await AsyncStorage.getItem(NOTIFICATION_NUDGE_DISMISSED_AT_KEY);
      expect(Number(stored)).toBeGreaterThan(Date.now() - 5_000);
    });

    it('stays hidden while a dismissal is less than 30 days old', async () => {
      await AsyncStorage.setItem(
        NOTIFICATION_NUDGE_DISMISSED_AT_KEY,
        String(Date.now() - NOTIFICATION_NUDGE_SNOOZE_MS + 60_000),
      );
      permission('denied');
      await mount();
      expect(latest().visible).toBe(false);
    });

    it('comes back once the dismissal is 30 days old', async () => {
      await AsyncStorage.setItem(
        NOTIFICATION_NUDGE_DISMISSED_AT_KEY,
        String(Date.now() - NOTIFICATION_NUDGE_SNOOZE_MS - 60_000),
      );
      permission('denied');
      await mount();
      expect(latest().visible).toBe(true);
    });
  });

  describe('foreground re-check', () => {
    it('hides after the parent turns notifications on in Settings', async () => {
      const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
      permission('denied');
      await mount();
      expect(latest().mode).toBe('settings');

      await act(async () => {
        expect(await latest().enable()).toBe(true);
      });
      expect(openSettings).toHaveBeenCalledTimes(1);
      expect(latest().visible).toBe(true);

      permission('granted');
      await foreground();

      expect(latest().visible).toBe(false);
      expect(mockSyncPushNotificationsForSession).toHaveBeenCalledTimes(1);
      expect(onEnabled).toHaveBeenCalledTimes(1);
      expect(mockSyncPushNotificationsForSession.mock.invocationCallOrder[0]).toBeLessThan(
        onEnabled.mock.invocationCallOrder[0],
      );
      expect(onEnableFailed).not.toHaveBeenCalled();
    });

    it('reports when the token cannot be saved after Settings', async () => {
      jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
      mockSyncPushNotificationsForSession.mockRejectedValue(new Error('Failed to save push token.'));
      permission('denied');
      await mount();

      await act(async () => {
        await latest().enable();
      });
      permission('granted');
      await foreground();

      expect(reportError).toHaveBeenCalledWith(
        'parent_notification_settings_token_save',
        expect.any(Error),
      );
      expect(onEnableFailed).toHaveBeenCalledTimes(1);
      expect(onEnabled).not.toHaveBeenCalled();
      expect(latest().visible).toBe(false);
    });

    it('saves the token when turned on in Settings without pressing the button', async () => {
      permission('denied');
      await mount();

      permission('granted');
      await foreground();

      expect(mockSyncPushNotificationsForSession).toHaveBeenCalledTimes(1);
      expect(onEnabled).not.toHaveBeenCalled();
      expect(onEnableFailed).not.toHaveBeenCalled();
      expect(latest().visible).toBe(false);
    });

    it('saves the token once across repeated foreground events', async () => {
      permission('denied');
      await mount();

      permission('granted');
      await act(async () => {
        appStateListener?.('active');
        appStateListener?.('active');
      });
      await foreground();

      expect(mockSyncPushNotificationsForSession).toHaveBeenCalledTimes(1);
    });

    it('does not save a token when the phone already had notifications on', async () => {
      permission('granted');
      await mount();
      await foreground();

      expect(mockSyncPushNotificationsForSession).not.toHaveBeenCalled();
    });

    it('stays when the parent comes back without turning them on', async () => {
      permission('denied');
      await mount();
      await foreground();
      expect(latest().visible).toBe(true);
      expect(mockGetPermissionsAsync).toHaveBeenCalledTimes(2);
      expect(onEnabled).not.toHaveBeenCalled();
    });

    it('reports when Settings cannot be opened', async () => {
      jest.spyOn(Linking, 'openSettings').mockRejectedValue(new Error('no settings'));
      permission('denied');
      await mount();

      let ok = true;
      await act(async () => {
        ok = await latest().enable();
      });

      expect(ok).toBe(false);
      expect(reportError).toHaveBeenCalledWith(
        'parent_notification_open_settings',
        expect.any(Error),
      );
    });
  });

  describe('request', () => {
    it('shows the system prompt, then hides once granted', async () => {
      permission('undetermined');
      await mount();
      mockSyncPushNotificationsForSession.mockImplementation(async () => {
        permission('granted');
      });

      await act(async () => {
        expect(await latest().enable()).toBe(true);
      });

      expect(mockSyncPushNotificationsForSession).toHaveBeenCalledTimes(1);
      expect(latest().visible).toBe(false);
      expect(onEnabled).toHaveBeenCalledTimes(1);
    });

    it('switches to the Settings card when the prompt is declined', async () => {
      permission('undetermined');
      await mount();
      mockSyncPushNotificationsForSession.mockImplementation(async () => {
        permission('denied');
      });

      await act(async () => {
        await latest().enable();
      });

      expect(latest().mode).toBe('settings');
      expect(latest().visible).toBe(true);
      expect(onEnabled).not.toHaveBeenCalled();
    });

    it('reports a failed token save and still re-checks the permission', async () => {
      permission('undetermined');
      await mount();
      mockSyncPushNotificationsForSession.mockImplementation(async () => {
        permission('granted');
        throw new Error('Failed to save push token.');
      });

      let ok = true;
      await act(async () => {
        ok = await latest().enable();
      });

      expect(ok).toBe(false);
      expect(reportError).toHaveBeenCalledWith(
        'parent_notification_permission_request',
        expect.any(Error),
      );
      expect(latest().visible).toBe(false);
    });
  });
});
