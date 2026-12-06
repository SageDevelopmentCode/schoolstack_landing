import { pushNotificationRoute } from '@/hooks/use-push-notification-routing';
import { resolveParentWebParentHrefToMobileRoute } from '@/lib/parent/parent-nav';
import type { BulletinPushNotificationData } from '@/lib/push-notifications';
import { resolveTeacherFocusHref } from '@/lib/teacher/teacher-nav';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }));

function bulletin(overrides: Partial<BulletinPushNotificationData>): BulletinPushNotificationData {
  return {
    kind: 'bulletin',
    portal: 'parent',
    organizationSlug: 'rooted',
    postId: 'p1',
    ...overrides,
  } as BulletinPushNotificationData;
}

describe('bulletin push routes', () => {
  it('opens a published post, and Your posts for declined or scheduled ones', () => {
    expect(pushNotificationRoute(bulletin({}))).toBe('/parent/rooted/bulletin/p1');
    expect(pushNotificationRoute(bulletin({ intent: 'mine', outcome: 'published' }))).toBe(
      '/parent/rooted/bulletin/p1',
    );
    expect(pushNotificationRoute(bulletin({ intent: 'mine', outcome: 'declined' }))).toBe(
      '/parent/rooted/home?bulletin=mine',
    );
    expect(
      pushNotificationRoute(bulletin({ portal: 'teacher', intent: 'mine', outcome: 'scheduled' })),
    ).toBe('/teacher/rooted/home?bulletin=mine');
    expect(pushNotificationRoute(bulletin({ portal: 'teacher' }))).toBe('/teacher/rooted/bulletin/p1');
  });
});

describe('reviewed-post activity links', () => {
  it('opens Home on Your posts from the web hrefs', () => {
    expect(
      resolveParentWebParentHrefToMobileRoute('rooted', '/school/rooted/parent/portal?bulletin=mine'),
    ).toBe('/parent/rooted/home?bulletin=mine');
    expect(
      resolveParentWebParentHrefToMobileRoute('rooted', '/school/rooted/parent/p/forest/portal?bulletin=mine'),
    ).toBe('/parent/rooted/p/forest/home?bulletin=mine');
    expect(resolveTeacherFocusHref('rooted', '/school/rooted/teacher/dashboard?bulletin=mine')).toBe(
      '/teacher/rooted/home?bulletin=mine',
    );
  });
});
