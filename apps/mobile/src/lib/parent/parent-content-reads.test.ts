import { fetchParentApi } from '@/lib/parent/parent-portal-api';
import {
  filterUnreadNewForYou,
  formatNewForYouWhen,
  formatNewsletterWeek,
  getLocallyReadContentKeys as currentKeys,
  markParentContentRead,
  resetLocalContentReads,
  type NewForYouItem,
} from '@/lib/parent/parent-content-reads';
import { clearAllPersistedPortalCaches } from '@/lib/portal-cache';

jest.mock('@/lib/parent/parent-portal-api', () => ({
  fetchParentApi: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getAllKeys: jest.fn(async () => []),
  multiRemove: jest.fn(async () => undefined),
}));

const items: NewForYouItem[] = [
  { kind: 'bulletin', id: 'b1', title: 'Field trip', excerpt: null, publishedAt: '2026-11-27T10:00:00Z' },
  {
    kind: 'newsletter',
    id: 'n1',
    title: 'Week 12',
    excerpt: null,
    week: '2026-11-23',
    publishedAt: '2026-11-26T10:00:00Z',
  },
];

describe('parent content reads', () => {
  beforeEach(() => {
    resetLocalContentReads();
    jest.mocked(fetchParentApi).mockReset();
    jest.mocked(fetchParentApi).mockResolvedValue({});
  });

  it('hides an opened item and posts the read once', () => {
    markParentContentRead('org-1', 'bulletin_post', 'b1');
    markParentContentRead('org-1', 'bulletin_post', 'b1');

    expect(filterUnreadNewForYou(items, currentKeys()).map((item) => item.id)).toEqual(['n1']);
    expect(fetchParentApi).toHaveBeenCalledTimes(1);
    expect(fetchParentApi).toHaveBeenCalledWith('/api/parent-portal/content-reads', {
      method: 'POST',
      body: { organizationId: 'org-1', contentType: 'bulletin_post', contentId: 'b1' },
    });
  });

  it('reports a failed post without throwing', async () => {
    const error = new Error('offline');
    jest.mocked(fetchParentApi).mockRejectedValue(error);
    const reportError = jest.fn();

    markParentContentRead('org-1', 'newsletter_edition', 'n1', reportError);
    await new Promise((resolve) => setImmediate(resolve));

    expect(reportError).toHaveBeenCalledWith('parent_content_read_failed', error, {
      entityType: 'newsletter_edition',
      entityId: 'n1',
    });
  });

  it('forgets local reads when portal caches are cleared (sign-out)', async () => {
    markParentContentRead('org-1', 'bulletin_post', 'b1');
    await clearAllPersistedPortalCaches();
    expect(filterUnreadNewForYou(items, currentKeys())).toHaveLength(2);
  });
});

describe('labels', () => {
  const now = new Date(2026, 10, 28, 15, 0);

  it('formats when an item was posted', () => {
    expect(formatNewForYouWhen(new Date(2026, 10, 28, 8, 0).toISOString(), now)).toBe('Today');
    expect(formatNewForYouWhen(new Date(2026, 10, 27, 22, 0).toISOString(), now)).toBe('Yesterday');
    expect(formatNewForYouWhen(new Date(2026, 10, 25, 9, 0).toISOString(), now)).toBe('3 days ago');
    expect(formatNewForYouWhen('not a date', now)).toBe('');
  });

  it('formats the newsletter week', () => {
    expect(formatNewsletterWeek('2026-11-23')).toMatch(/^Week of /);
    expect(formatNewsletterWeek('2026-11-23', '2026-11-27')).toContain('–');
    expect(formatNewsletterWeek(undefined)).toBeNull();
  });
});
