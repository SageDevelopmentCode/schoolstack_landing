import {
  bulletinComposerBlockedReason,
  bulletinSubmissionAudienceOptions,
  defaultBulletinSubmissionAudience,
  myBulletinPostState,
  validateBulletinComposer,
  withRemovedPost,
  withSubmittedPost,
} from '@/lib/school-bulletin/bulletin-submissions';
import type {
  BulletinSubmissionsPayload,
  MyBulletinSubmission,
} from '@/lib/school-bulletin/types';

const NOW = new Date('2026-12-05T15:00:00Z');

function mine(overrides: Partial<MyBulletinSubmission> = {}): MyBulletinSubmission {
  return {
    id: 'p1',
    organizationId: 'org',
    title: 'Lost jacket',
    body: 'Blue',
    status: 'pending',
    audiences: ['parents'],
    programIds: [],
    createdAt: '2026-12-04T10:00:00Z',
    updatedAt: '2026-12-04T10:00:00Z',
    attachments: [],
    submission: { submittedAt: '2026-12-04T10:00:00Z' },
    ...overrides,
  };
}

function payload(posts: MyBulletinSubmission[], pending = 1): BulletinSubmissionsPayload {
  return {
    enabled: true,
    canSubmit: pending < 3,
    posts,
    limits: { maxPending: 3, pending, maxAttachments: 5, maxBytes: 1, titleMax: 120, bodyMax: 4000 },
  };
}

describe('audience options', () => {
  it('matches the web choices and defaults', () => {
    expect(bulletinSubmissionAudienceOptions('family').map((o) => o.value)).toEqual([
      'families',
      'everyone',
    ]);
    expect(bulletinSubmissionAudienceOptions('staff').map((o) => o.value)).toEqual([
      'everyone',
      'families',
      'staff',
    ]);
    expect(defaultBulletinSubmissionAudience('family')).toBe('families');
    expect(defaultBulletinSubmissionAudience('staff')).toBe('everyone');
  });

  it('names the program from a program portal', () => {
    const [families, everyone] = bulletinSubmissionAudienceOptions('family', 'Forest K');
    expect(families.description).toBe('Families in Forest K');
    expect(everyone.description).toBe('Families in Forest K and staff');
  });
});

describe('validateBulletinComposer', () => {
  it('hides required-field errors until a send attempt', () => {
    const quiet = validateBulletinComposer({ title: '', body: '', fileCount: 0, triedSend: false });
    expect(quiet).toEqual({ title: null, body: null, canSend: false });
    const tried = validateBulletinComposer({ title: ' ', body: '', fileCount: 0, triedSend: true });
    expect(tried.title).toBe('Add a title for your post.');
    expect(tried.body).toBe('Add a message or attach a file.');
  });

  it('accepts a title with only a file, and caps lengths', () => {
    expect(
      validateBulletinComposer({ title: 'Flyer', body: '', fileCount: 1, triedSend: true }).canSend,
    ).toBe(true);
    const long = validateBulletinComposer({
      title: 'x'.repeat(121),
      body: 'y'.repeat(4001),
      fileCount: 0,
      triedSend: true,
    });
    expect(long.title).toBe('Keep the title under 120 characters.');
    expect(long.body).toBe('Keep the message under 4,000 characters.');
    expect(long.canSend).toBe(false);
  });
});

describe('myBulletinPostState', () => {
  it('maps statuses to chips and actions', () => {
    expect(myBulletinPostState(mine(), NOW)).toMatchObject({
      copy: { label: 'Waiting for review' },
      canWithdraw: true,
      canTakeDown: false,
    });
    const live = myBulletinPostState(
      mine({ status: 'published', publishedAt: '2026-12-05T10:00:00Z' }),
      NOW,
    );
    expect(live).toMatchObject({ copy: { label: 'On the bulletin' }, canTakeDown: true, canView: true });
    expect(myBulletinPostState(mine({ status: 'declined' }), NOW).copy.label).toBe('Declined');
    expect(myBulletinPostState(mine({ status: 'archived' }), NOW).copy.label).toBe('Taken down');
  });
});

describe('payload updates', () => {
  it('adds a sent post and closes the composer at the limit', () => {
    const next = withSubmittedPost(payload([mine()], 2), mine({ id: 'p2' }));
    expect(next?.posts.map((p) => p.id)).toEqual(['p2', 'p1']);
    expect(next?.limits.pending).toBe(3);
    expect(next?.canSubmit).toBe(false);
  });

  it('drops a withdrawn post and keeps a taken-down one as archived', () => {
    const withdrawn = withRemovedPost(payload([mine()], 1), 'p1', 'withdrawn');
    expect(withdrawn?.posts).toEqual([]);
    expect(withdrawn?.limits.pending).toBe(0);
    const takenDown = withRemovedPost(
      payload([mine({ status: 'published' })], 0),
      'p1',
      'taken_down',
    );
    expect(takenDown?.posts[0].status).toBe('archived');
  });
});

describe('bulletinComposerBlockedReason', () => {
  it('explains preview, closed and full queues', () => {
    expect(bulletinComposerBlockedReason({ previewMode: true, payload: null })).toMatch(/previewing/);
    expect(
      bulletinComposerBlockedReason({ previewMode: false, payload: { ...payload([]), enabled: false } }),
    ).toMatch(/isn’t taking/);
    expect(bulletinComposerBlockedReason({ previewMode: false, payload: payload([], 3) })).toMatch(
      /3 posts waiting/,
    );
    expect(bulletinComposerBlockedReason({ previewMode: false, payload: payload([], 1) })).toBeNull();
  });
});
