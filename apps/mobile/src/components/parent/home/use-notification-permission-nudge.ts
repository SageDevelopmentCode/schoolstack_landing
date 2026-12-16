import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import {
  isPushSupportedEnvironment,
  syncPushNotificationsForSession,
} from '@/lib/push-notifications';
import type { MobileErrorReporter } from '@/lib/use-mobile-error-reporter';

/** Per device: notification permission belongs to the phone, not to a school. */
export const NOTIFICATION_NUDGE_DISMISSED_AT_KEY = 'parent_notification_nudge_dismissed_at';
export const NOTIFICATION_NUDGE_SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * `request`: never asked on this phone, so the button shows the system prompt.
 * `settings`: the parent said no before, so only the phone's Settings can turn it on.
 */
export type NotificationNudgeMode = 'request' | 'settings';

export function notificationNudgeModeForStatus(
  status: Notifications.PermissionStatus | string,
  pushSupported: boolean,
): NotificationNudgeMode | null {
  if (status === 'denied') return 'settings';
  if (status === 'undetermined' && pushSupported) return 'request';
  return null;
}

export function isNotificationNudgeSnoozed(dismissedAt: string | null, now: number): boolean {
  if (!dismissedAt) return false;
  const at = Number(dismissedAt);
  if (!Number.isFinite(at)) return false;
  return now - at < NOTIFICATION_NUDGE_SNOOZE_MS;
}

export type NotificationPermissionNudge = {
  /** Show the card. */
  visible: boolean;
  mode: NotificationNudgeMode | null;
  /** The system prompt or Settings is in flight. */
  busy: boolean;
  /**
   * Request mode: show the system prompt and save the token. Settings mode: open Settings.
   * Resolves false when something failed (already reported).
   */
  enable: () => Promise<boolean>;
  /** Hide the card on this phone for 30 days. */
  dismiss: () => Promise<void>;
};

/**
 * Nudges parents who have push notifications off (declined, or never asked) to turn
 * them on. Re-checks the permission whenever the app comes back to the foreground, so
 * the card disappears after the parent flips the switch in Settings.
 */
export function useNotificationPermissionNudge({
  enabled,
  reportError,
  onEnabled,
  onEnableFailed,
}: {
  /** False in staff previews of a family: their phone isn't the parent's. */
  enabled: boolean;
  reportError: MobileErrorReporter;
  /** Called once notifications are on and this phone's token is saved, after the parent pressed the button. */
  onEnabled?: () => void;
  /**
   * Called when the parent pressed the button and turned notifications on in Settings,
   * but this phone's token couldn't be saved (already reported).
   */
  onEnableFailed?: () => void;
}): NotificationPermissionNudge {
  const [mode, setModeState] = useState<NotificationNudgeMode | null>(null);
  const [snoozed, setSnoozed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  const awaitingEnable = useRef(false);
  /** The last mode seen, so `check` can tell when a denied permission was turned on. */
  const modeRef = useRef<NotificationNudgeMode | null>(null);
  const onEnabledRef = useRef(onEnabled);
  onEnabledRef.current = onEnabled;
  const onEnableFailedRef = useRef(onEnableFailed);
  onEnableFailedRef.current = onEnableFailed;

  const setMode = useCallback((next: NotificationNudgeMode | null) => {
    modeRef.current = next;
    setModeState(next);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const check = useCallback(async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      if (!mounted.current) return;
      const turnedOnInSettings = status === 'granted' && modeRef.current === 'settings';
      const next = notificationNudgeModeForStatus(status, isPushSupportedEnvironment());
      // Set before saving the token so a second foreground event doesn't save it twice.
      setMode(next);

      if (turnedOnInSettings) {
        // Settings only grants the permission: this phone's token still needs saving, or
        // the school's notifications can't reach it until the next sign-in.
        let saved = true;
        try {
          await syncPushNotificationsForSession();
        } catch (err) {
          saved = false;
          reportError('parent_notification_settings_token_save', err);
        }
        if (!mounted.current || !awaitingEnable.current) return;
        awaitingEnable.current = false;
        if (saved) onEnabledRef.current?.();
        else onEnableFailedRef.current?.();
        return;
      }

      if (status === 'granted' && awaitingEnable.current) {
        awaitingEnable.current = false;
        onEnabledRef.current?.();
      }
    } catch (err) {
      if (mounted.current) setMode(null);
      reportError('parent_notification_permission_check', err);
    }
  }, [reportError, setMode]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    void (async () => {
      let dismissedAt: string | null = null;
      try {
        dismissedAt = await AsyncStorage.getItem(NOTIFICATION_NUDGE_DISMISSED_AT_KEY);
      } catch (err) {
        reportError('parent_notification_nudge_read_dismissal', err);
      }
      if (cancelled) return;
      setSnoozed(isNotificationNudgeSnoozed(dismissedAt, Date.now()));
    })();
    void check();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [check, enabled, reportError]);

  const enable = useCallback(async (): Promise<boolean> => {
    if (!mode || busy) return true;
    setBusy(true);
    awaitingEnable.current = true;
    let ok = true;
    if (mode === 'request') {
      try {
        await syncPushNotificationsForSession();
      } catch (err) {
        // Permission may still be granted (the token save failed): the re-check decides.
        ok = false;
        reportError('parent_notification_permission_request', err);
      }
      await check();
    } else {
      // The card hides on the next foreground check once Settings has it on.
      try {
        await Linking.openSettings();
      } catch (err) {
        ok = false;
        awaitingEnable.current = false;
        reportError('parent_notification_open_settings', err);
      }
    }
    if (mounted.current) setBusy(false);
    return ok;
  }, [busy, check, mode, reportError]);

  const dismiss = useCallback(async () => {
    setSnoozed(true);
    try {
      await AsyncStorage.setItem(NOTIFICATION_NUDGE_DISMISSED_AT_KEY, String(Date.now()));
    } catch (err) {
      reportError('parent_notification_nudge_save_dismissal', err);
    }
  }, [reportError]);

  return {
    visible: enabled && snoozed === false && mode !== null,
    mode,
    busy,
    enable,
    dismiss,
  };
}
