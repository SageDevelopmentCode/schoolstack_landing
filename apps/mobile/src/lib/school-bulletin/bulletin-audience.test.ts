import {
  displayStatusLabel,
  formatBulletinAudiencesLabel,
  formatBulletinByline,
  isCommunityBulletinPost,
  resolveBulletinDisplayStatus,
} from '@/lib/school-bulletin/bulletin-audience';
import type { BulletinPost } from '@/lib/school-bulletin/types';

function makePost(
  overrides: Partial<BulletinPost> = {},
): Pick<BulletinPost, 'status' | 'publishedAt' | 'expiresAt'> {
  return {
    status: 'published',
    ...overrides,
  };
}

describe('resolveBulletinDisplayStatus', () => {
  const now = new Date('2026-09-14T12:00:00.000Z');

  it('returns draft and archived statuses directly', () => {
    expect(resolveBulletinDisplayStatus(makePost({ status: 'draft' }), now)).toBe('draft');
    expect(resolveBulletinDisplayStatus(makePost({ status: 'archived' }), now)).toBe('archived');
  });

  it('returns scheduled when publish time is in the future', () => {
    expect(
      resolveBulletinDisplayStatus(
        makePost({ publishedAt: '2026-09-15T12:00:00.000Z' }),
        now,
      ),
    ).toBe('scheduled');
  });

  it('returns expired when expiry is in the past', () => {
    expect(
      resolveBulletinDisplayStatus(
        makePost({ expiresAt: '2026-09-13T12:00:00.000Z' }),
        now,
      ),
    ).toBe('expired');
  });

  it('returns active for published posts that are live', () => {
    expect(
      resolveBulletinDisplayStatus(
        makePost({ publishedAt: '2026-09-13T12:00:00.000Z' }),
        now,
      ),
    ).toBe('active');
  });
});

describe('formatBulletinAudiencesLabel', () => {
  const programNameById = new Map([
    ['prog-1', 'Kindergarten Co-op'],
    ['prog-2', 'Grade School'],
  ]);

  it('formats school-wide audience', () => {
    expect(formatBulletinAudiencesLabel(['school_wide'], programNameById)).toBe('School-wide');
  });

  it('formats program-scoped parent audience', () => {
    expect(
      formatBulletinAudiencesLabel(['parents'], programNameById, ['prog-1']),
    ).toBe('Kindergarten Co-op families');
  });

  it('joins multiple audience labels', () => {
    expect(
      formatBulletinAudiencesLabel(['school_wide', 'teachers'], programNameById),
    ).toBe('School-wide · Teachers only');
  });
});

describe('community submissions', () => {
  const now = new Date('2026-09-14T12:00:00.000Z');

  it('returns pending and declined before date checks', () => {
    expect(
      resolveBulletinDisplayStatus(
        makePost({ status: 'pending', publishedAt: '2026-09-01T12:00:00.000Z' }),
        now,
      ),
    ).toBe('pending');
    expect(resolveBulletinDisplayStatus(makePost({ status: 'declined' }), now)).toBe('declined');
    expect(displayStatusLabel('pending')).toBe('Waiting for review');
  });

  it('formats the byline only for community posts', () => {
    expect(formatBulletinByline({ kind: 'family', name: 'Sarah M.', roleLabel: 'Parent' })).toBe(
      'By Sarah M. · Parent',
    );
    expect(formatBulletinByline(undefined)).toBe('');
    expect(isCommunityBulletinPost({})).toBe(false);
    expect(
      isCommunityBulletinPost({ author: { kind: 'staff', name: 'Maria R.', roleLabel: 'Teacher' } }),
    ).toBe(true);
  });
});
