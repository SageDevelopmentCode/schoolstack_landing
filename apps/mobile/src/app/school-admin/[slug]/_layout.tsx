import { useObserve } from '@/lib/mobile-observe';
import { Slot, useIsFocused, useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { AnimatedTabContent } from '@/components/animated-tab-content';
import { GardenToastProvider } from '@/components/parent/garden/toast';
import { Garden } from '@/components/parent/garden/tokens';
import { PortalPreviewBanner } from '@/components/platform-admin/portal-preview-banner';
import { MoreMenuSheet } from '@/components/school-admin/more-menu-sheet';
import {
  FLOATING_TAB_BAR_HEIGHT,
  SchoolAdminFloatingTabBar,
  type SchoolAdminTab,
} from '@/components/school-admin/school-admin-floating-tab-bar';
import { MessagesRealtimeProvider, useMessagesRealtime } from '@/contexts/messages-realtime-context';
import { MessagesUnreadProvider, useMessagesUnread } from '@/contexts/messages-unread-context';
import {
  SchoolAdminMessagesInboxProvider,
  useSchoolAdminMessagesInbox,
} from '@/contexts/school-admin-messages-inbox-context';
import { SchoolAdminCommitteesProvider } from '@/contexts/school-admin-committees-context';
import { SchoolAdminFeaturesProvider } from '@/contexts/school-admin-features-context';
import { SchoolAdminFridayBranchProvider } from '@/contexts/school-admin-friday-branch-context';
import { SchoolAdminStudentsProvider } from '@/contexts/school-admin-students-context';
import { SchoolAdminSubmissionsProvider } from '@/contexts/school-admin-submissions-context';
import { SchoolAdminThemeProvider, useAdminTheme } from '@/contexts/admin-theme-context';
import { ParentThemeProvider } from '@/contexts/parent-theme-context';
import { useAuth } from '@/contexts/auth-context';
import {
  useCompletePortalTransitionOnMount,
  useReleaseAccountPortalSwitchOnBlur,
} from '@/contexts/portal-transition-context';
import { prefetchSchoolPortalOptions } from '@/lib/auth/use-school-portal-options';
import { useEnsureSchoolAdminPortalAccess } from '@/lib/auth/use-ensure-school-admin-portal';
import { useRecoverableAuthRedirect } from '@/lib/auth/use-recoverable-auth-redirect';
import { fetchMessagesUnreadCount } from '@/lib/messages/api';
import { usePortalOrganization } from '@/hooks/use-portal-organization';
import { fetchOrganizationBySlug } from '@/lib/school-admin/fetch-organization';
import { toOrganizationBranding } from '@/lib/organizations';
import { isPortalSessionAllowed } from '@/lib/platform-admin/portal-preview-layout';
import { useExitPortalPreviewNavigation, usePortalPreview } from '@/lib/portal-preview-gating';
import { useMobileFeatureVisitTracking } from '@/hooks/use-mobile-feature-visit-tracking';

/** Routes on the Garden kit: the shell paints cream behind the status bar. */
const GARDEN_SURFACE_PATH =
  /\/(dashboard|admissions|students|messages|more\/(staff|classrooms|staff-hours|schedule|transactions|photos|attendance|committees|bulletin))(\/|$)/;

function getActiveTab(pathname: string): SchoolAdminTab | null {
  if (/\/submissions\/[^/]+$/.test(pathname)) return null;
  if (/\/students\/[^/]+$/.test(pathname)) return null;
  if (/\/messages\/[^/]+$/.test(pathname)) return null;
  if (/\/more\/staff\/[^/]+$/.test(pathname)) return null;
  if (/\/more\/classrooms\/[^/]+$/.test(pathname)) return null;
  if (/\/more\/committees\/[^/]+$/.test(pathname)) return null;
  if (pathname.includes('/more')) return 'more';
  if (pathname.includes('/messages')) return 'messages';
  if (pathname.includes('/students')) return 'students';
  if (pathname.includes('/admissions/submissions')) return 'admissions';
  if (pathname.includes('/dashboard')) return 'dashboard';
  return null;
}

function SchoolAdminMessagesInboxRealtimeBridge() {
  const { refresh } = useSchoolAdminMessagesInbox();
  const { subscribeMessagesUpdated } = useMessagesRealtime();

  useEffect(() => {
    return subscribeMessagesUpdated(() => {
      void refresh({ silent: true });
    });
  }, [refresh, subscribeMessagesUpdated]);

  return null;
}

function SchoolAdminLayoutContent() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const pathname = usePathname();
  const theme = useAdminTheme();
  const { unreadCount, refreshUnreadCount } = useMessagesUnread();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const {
    user,
    selectedSchool,
    portalType,
    isPlatformAdminSession,
    previewSession,
    isLoading,
    enterSchoolAsPlatformAdmin,
    accountPortalSwitchInProgress,
  } = useAuth();
  const { isPreview } = usePortalPreview();
  const exitPreview = useExitPortalPreviewNavigation();

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const organizationId =
    selectedSchool?.slug === slug ? (selectedSchool?.id ?? '') : '';
  const { markInteractive } = useObserve();

  const organization = useMemo(() => {
    if (selectedSchool?.slug === slug) return selectedSchool;
    return null;
  }, [selectedSchool, slug]);

  useMobileFeatureVisitTracking({
    surface: 'school_admin',
    organizationId,
    enabled: Boolean(organizationId && slug && user),
  });

  useCompletePortalTransitionOnMount('school_admin');
  useReleaseAccountPortalSwitchOnBlur();
  useEnsureSchoolAdminPortalAccess(slug);

  useEffect(() => {
    if (selectedSchool?.id && slug) {
      void prefetchSchoolPortalOptions(selectedSchool.id, slug);
    }
  }, [selectedSchool?.id, slug]);

  const pathTab = getActiveTab(pathname);
  const activeTab = moreSheetOpen ? 'more' : pathTab;
  const showTabBar = pathTab !== null;

  useRecoverableAuthRedirect(Boolean(slug) && !user, isLoading || !slug);

  useEffect(() => {
    void refreshUnreadCount();
  }, [pathname, refreshUnreadCount]);

  useEffect(() => {
    if (!isFocused || isLoading || !slug || !user || accountPortalSwitchInProgress) return;

    if (
      isPortalSessionAllowed(
        portalType,
        selectedSchool?.slug,
        'school_admin',
        slug,
        previewSession,
      )
    ) {
      return;
    }

    let cancelled = false;

    void (async () => {
      const orgFromSlug = await fetchOrganizationBySlug(slug);
      if (cancelled) return;

      if (!orgFromSlug) {
        router.replace(
          previewSession ? '/platform-admin/impersonate' : '/platform-admin/organizations',
        );
        return;
      }

      if (previewSession) {
        router.replace('/platform-admin/impersonate');
        return;
      }

      if (cancelled) return;

      if (isPlatformAdminSession) {
        await enterSchoolAsPlatformAdmin(orgFromSlug);
        return;
      }

      if (!cancelled) {
        router.replace('/portal');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    accountPortalSwitchInProgress,
    enterSchoolAsPlatformAdmin,
    isFocused,
    isLoading,
    isPlatformAdminSession,
    portalType,
    previewSession,
    router,
    selectedSchool?.slug,
    slug,
    user,
  ]);

  useEffect(() => {
    if (isLoading || !organization) return;
    markInteractive();
  }, [isLoading, markInteractive, organization]);

  const handleTabChange = (tab: SchoolAdminTab) => {
    if (!slug) return;
    if (tab === 'more') {
      setMoreSheetOpen((open) => !open);
      return;
    }

    setMoreSheetOpen(false);
    if (tab === 'dashboard') {
      router.replace(`/school-admin/${slug}/dashboard`);
      return;
    }
    if (tab === 'students') {
      router.replace(`/school-admin/${slug}/students`);
      return;
    }
    if (tab === 'messages') {
      router.replace(`/school-admin/${slug}/messages`);
      return;
    }
    router.replace(`/school-admin/${slug}/admissions/submissions`);
  };

  const handleSelectMoreItem = (
    itemId:
      | 'transactions'
      | 'schedule'
      | 'staff'
      | 'classrooms'
      | 'bulletin'
      | 'attendance'
      | 'staff-hours'
      | 'committees'
      | 'friday-branch'
      | 'photos',
  ) => {
    setMoreSheetOpen(false);
    if (!slug) return;

    const routes = {
      transactions: `/school-admin/${slug}/more/transactions`,
      schedule: `/school-admin/${slug}/more/schedule`,
      staff: `/school-admin/${slug}/more/staff`,
      classrooms: `/school-admin/${slug}/more/classrooms`,
      bulletin: `/school-admin/${slug}/more/bulletin`,
      attendance: `/school-admin/${slug}/more/attendance`,
      'staff-hours': `/school-admin/${slug}/more/staff-hours`,
      committees: `/school-admin/${slug}/more/committees`,
      'friday-branch': `/school-admin/${slug}/more/friday-branch`,
      photos: `/school-admin/${slug}/more/photos`,
    } as const;

    const target = routes[itemId];
    const pathSegment =
      itemId === 'staff' || itemId === 'classrooms' ? `/more/${itemId}` : `/more/${itemId}`;

    if (!pathname.includes(pathSegment)) {
      const isMainTab = pathTab !== null && pathTab !== 'more';
      if (isMainTab) {
        router.replace(target);
      } else {
        router.push(target);
      }
    }
  };

  if (isLoading || !organization) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.container,
        // Garden sections paint cream under the status bar (stack screens can't bleed past the Stack).
        { backgroundColor: GARDEN_SURFACE_PATH.test(pathname) ? Garden.cream : theme.bg },
      ]}>
      <StatusBar style="dark" />
      {/* Gestures + Garden toasts wrap the shell so the tab bar, More sheet and screens can toast. */}
      <GestureHandlerRootView style={styles.content}>
        <GardenToastProvider bottomOffset={showTabBar ? FLOATING_TAB_BAR_HEIGHT + 10 : 12}>
          {isPreview ? <PortalPreviewBanner onExit={() => void exitPreview()} /> : null}
          <View
            style={[
              styles.content,
              showTabBar ? { paddingBottom: FLOATING_TAB_BAR_HEIGHT } : null,
            ]}>
            <AnimatedTabContent transitionKey={showTabBar ? pathTab : null}>
              <Slot />
            </AnimatedTabContent>
          </View>
          {showTabBar && activeTab ? (
            <SchoolAdminFloatingTabBar
              activeTab={activeTab}
              moreSheetOpen={moreSheetOpen}
              onChange={handleTabChange}
              messagesUnreadCount={unreadCount}
            />
          ) : null}
          <MoreMenuSheet
            visible={moreSheetOpen}
            onClose={() => setMoreSheetOpen(false)}
            onSelect={handleSelectMoreItem}
          />
        </GardenToastProvider>
      </GestureHandlerRootView>
    </SafeAreaView>
  );
}

export default function SchoolAdminLayout() {
  const { user, isLoading } = useAuth();
  const { isPreview } = usePortalPreview();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { organization, status: orgLoadState } = usePortalOrganization(slug);

  useRecoverableAuthRedirect(!user, isLoading);

  if (!isLoading && !user) {
    return null;
  }

  const orgReady =
    organization && organization.slug === slug && orgLoadState === 'ready';

  if (!orgReady) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator color="#2E4A3C" />
      </SafeAreaView>
    );
  }

  const branding = toOrganizationBranding(organization.branding);

  return (
    <SchoolAdminThemeProvider branding={branding}>
      <ParentThemeProvider branding={branding}>
        <MessagesRealtimeProvider organizationId={organization.id} enabled={!isPreview}>
          <SchoolAdminSubmissionsProvider organizationId={organization.id}>
            <SchoolAdminStudentsProvider organizationId={organization.id}>
              <SchoolAdminFeaturesProvider
                organizationId={organization.id}
                slug={organization.slug}>
                <SchoolAdminCommitteesProvider organizationId={organization.id}>
                  <SchoolAdminFridayBranchProvider organizationId={organization.id}>
              <SchoolAdminMessagesInboxProvider
                organizationId={organization.id}
                schoolName={organization.name}>
                <MessagesUnreadProvider
                  organizationId={organization.id}
                  schoolName={organization.name}
                  fetchUnreadCount={fetchMessagesUnreadCount}>
                  <SchoolAdminMessagesInboxRealtimeBridge />
                  <SchoolAdminLayoutContent />
                </MessagesUnreadProvider>
              </SchoolAdminMessagesInboxProvider>
                  </SchoolAdminFridayBranchProvider>
                </SchoolAdminCommitteesProvider>
              </SchoolAdminFeaturesProvider>
            </SchoolAdminStudentsProvider>
          </SchoolAdminSubmissionsProvider>
        </MessagesRealtimeProvider>
      </ParentThemeProvider>
    </SchoolAdminThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
  },
});
