import { resolveBulletinDisplayStatus } from '@/lib/school-bulletin/bulletin-audience';
import { MAX_BULLETIN_ATTACHMENTS } from '@/lib/school-bulletin/constants';
import type {
  BulletinPostDisplayStatus,
  BulletinSubmissionAudience,
  BulletinSubmissionsPayload,
  BulletinSubmitterKind,
  MyBulletinSubmission,
} from '@/lib/school-bulletin/types';

/*
 * Community bulletin posts on mobile (families and staff). Same options, limits
 * and copy as the web composer and "Your posts" list
 * (src/components/bulletin/garden/*, src/lib/school-bulletin/bulletin-audience.ts).
 */

export const BULLETIN_SUBMISSION_TITLE_MAX = 120;
export const BULLETIN_SUBMISSION_BODY_MAX = 4000;

export type BulletinSubmissionAudienceOption = {
  value: BulletinSubmissionAudience;
  label: string;
  description: string;
};

const AUDIENCE_OPTIONS: Record<BulletinSubmitterKind, BulletinSubmissionAudienceOption[]> = {
  family: [
    { value: 'families', label: 'Families', description: 'Other families at the school' },
    { value: 'everyone', label: 'Families and staff', description: 'Families, teachers and staff' },
  ],
  staff: [
    { value: 'everyone', label: 'Everyone', description: 'Families, teachers and staff' },
    { value: 'families', label: 'Families', description: 'Families only' },
    { value: 'staff', label: 'Staff only', description: 'Teachers and staff' },
  ],
};

/** Who-sees-it choices. From a program portal, family posts go to that program. */
export function bulletinSubmissionAudienceOptions(
  kind: BulletinSubmitterKind,
  programLabel?: string | null,
): BulletinSubmissionAudienceOption[] {
  const options = AUDIENCE_OPTIONS[kind];
  if (kind !== 'family' || !programLabel) return options;
  return options.map((option) => ({
    ...option,
    description:
      option.value === 'families'
        ? `Families in ${programLabel}`
        : `Families in ${programLabel} and staff`,
  }));
}

export function defaultBulletinSubmissionAudience(
  kind: BulletinSubmitterKind,
): BulletinSubmissionAudience {
  return kind === 'family' ? 'families' : 'everyone';
}

export type BulletinComposerErrors = {
  title: string | null;
  body: string | null;
};

/** Field errors for the composer. Title/empty errors only show after a send attempt. */
export function validateBulletinComposer(input: {
  title: string;
  body: string;
  fileCount: number;
  triedSend: boolean;
}): BulletinComposerErrors & { canSend: boolean } {
  const title = input.title.trim();
  const titleError = !input.triedSend
    ? null
    : !title
      ? 'Add a title for your post.'
      : title.length > BULLETIN_SUBMISSION_TITLE_MAX
        ? `Keep the title under ${BULLETIN_SUBMISSION_TITLE_MAX} characters.`
        : null;
  const bodyError =
    input.body.length > BULLETIN_SUBMISSION_BODY_MAX
      ? `Keep the message under ${BULLETIN_SUBMISSION_BODY_MAX.toLocaleString('en-US')} characters.`
      : input.triedSend && !input.body.trim() && input.fileCount === 0
        ? 'Add a message or attach a file.'
        : null;
  const canSend =
    Boolean(title) &&
    title.length <= BULLETIN_SUBMISSION_TITLE_MAX &&
    input.body.length <= BULLETIN_SUBMISSION_BODY_MAX &&
    (Boolean(input.body.trim()) || input.fileCount > 0) &&
    input.fileCount <= MAX_BULLETIN_ATTACHMENTS;
  return { title: titleError, body: bodyError, canSend };
}

export type MyBulletinStatusCopy = {
  label: string;
  tone: 'success' | 'warning' | 'alert' | 'info' | 'neutral';
};

const MY_STATUS: Record<BulletinPostDisplayStatus, MyBulletinStatusCopy> = {
  pending: { label: 'Waiting for review', tone: 'warning' },
  active: { label: 'On the bulletin', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  declined: { label: 'Declined', tone: 'alert' },
  expired: { label: 'Ended', tone: 'neutral' },
  archived: { label: 'Taken down', tone: 'neutral' },
  draft: { label: 'Draft', tone: 'neutral' },
};

/** Status chip for a post in "Your posts", plus which actions it allows. */
export function myBulletinPostState(post: MyBulletinSubmission, now = new Date()) {
  const status = resolveBulletinDisplayStatus(post, now);
  return {
    status,
    copy: MY_STATUS[status],
    canWithdraw: status === 'pending',
    canTakeDown: status === 'active' || status === 'scheduled',
    canView: status === 'active',
  };
}

/** Puts a just-sent post at the top of "Your posts". */
export function withSubmittedPost(
  payload: BulletinSubmissionsPayload | null,
  post: MyBulletinSubmission,
): BulletinSubmissionsPayload | null {
  if (!payload) return payload;
  const pending = payload.limits.pending + 1;
  return {
    ...payload,
    posts: [post, ...payload.posts.filter((entry) => entry.id !== post.id)],
    limits: { ...payload.limits, pending },
    canSubmit: payload.enabled && pending < payload.limits.maxPending,
  };
}

/** A withdrawn post disappears; a taken-down post stays as "Taken down". */
export function withRemovedPost(
  payload: BulletinSubmissionsPayload | null,
  postId: string,
  outcome: 'withdrawn' | 'taken_down',
): BulletinSubmissionsPayload | null {
  if (!payload) return payload;
  if (outcome === 'taken_down') {
    return {
      ...payload,
      posts: payload.posts.map((entry) =>
        entry.id === postId ? { ...entry, status: 'archived' as const } : entry,
      ),
    };
  }
  const removed = payload.posts.find((entry) => entry.id === postId);
  const pending =
    removed?.status === 'pending' ? Math.max(0, payload.limits.pending - 1) : payload.limits.pending;
  return {
    ...payload,
    posts: payload.posts.filter((entry) => entry.id !== postId),
    limits: { ...payload.limits, pending },
    canSubmit: payload.enabled && pending < payload.limits.maxPending,
  };
}

/** Why "Write a post" is off right now, or null when it can be used. */
export function bulletinComposerBlockedReason(input: {
  previewMode: boolean;
  payload: BulletinSubmissionsPayload | null;
}): string | null {
  if (input.previewMode) return 'Posting is turned off while previewing.';
  const payload = input.payload;
  if (payload && !payload.enabled) return 'The school isn’t taking new posts right now.';
  if (payload && payload.limits.pending >= payload.limits.maxPending) {
    return `You have ${payload.limits.pending} posts waiting for review. Send another once the school reviews one.`;
  }
  return null;
}
