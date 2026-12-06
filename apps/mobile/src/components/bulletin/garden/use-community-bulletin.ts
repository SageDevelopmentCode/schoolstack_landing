import { useCallback, useEffect, useMemo, useState } from 'react';

import { confirmDestructive } from '@/components/parent/garden/feedback';
import { haptic } from '@/lib/haptics';
import {
  fetchAllBulletinPosts,
  fetchMyBulletinSubmissions,
  isBulletinConflictError,
  submitBulletinPost,
  withdrawMyBulletinPost,
  type BulletinPortalViewer,
  type SubmitBulletinPostInput,
} from '@/lib/school-bulletin/bulletin-submissions-api';
import {
  bulletinComposerBlockedReason,
  withRemovedPost,
  withSubmittedPost,
} from '@/lib/school-bulletin/bulletin-submissions';
import type {
  BulletinPost,
  BulletinSubmissionsPayload,
  BulletinSubmitterKind,
  MyBulletinSubmission,
} from '@/lib/school-bulletin/types';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';

export type CommunityBulletinTab = 'posts' | 'mine';

export type CommunityBulletinNotice = {
  tone: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string | null;
  retry?: () => void;
};

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/*
 * Parent / teacher bulletin sheet view-model (mobile twin of the web
 * useBulletinPanelModel). Home carries the latest few posts; opening the sheet
 * fetches the full list (Home posts stay on screen until it arrives) and the
 * viewer's own posts. Status shows inside the sheet: toasts render behind it.
 * Preview never fetches or writes.
 */
export function useCommunityBulletin({
  open,
  initialTab = 'posts',
  kind,
  organizationId,
  programId,
  homePosts,
  previewMode,
  submissionsEnabled,
}: {
  open: boolean;
  initialTab?: CommunityBulletinTab;
  kind: BulletinSubmitterKind;
  organizationId: string;
  programId?: string | null;
  homePosts: BulletinPost[];
  previewMode: boolean;
  /** From the Home payload, so "Write a post" shows before "Your posts" loads. */
  submissionsEnabled: boolean;
}) {
  const { reportError } = useMobileErrorReporter(organizationId);
  const viewer = useMemo<BulletinPortalViewer>(
    () => ({ kind, organizationId, programId: programId ?? null }),
    [kind, organizationId, programId],
  );
  const live = !previewMode && Boolean(organizationId);
  const opPrefix = kind === 'family' ? 'parent_bulletin' : 'teacher_bulletin';

  const [tab, setTab] = useState<CommunityBulletinTab>(initialTab);
  const [nextTab, setNextTab] = useState<CommunityBulletinTab | null>(null);
  const [allPosts, setAllPosts] = useState<BulletinPost[] | null>(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [mine, setMine] = useState<BulletinSubmissionsPayload | null>(null);
  const [mineLoading, setMineLoading] = useState(false);
  const [mineError, setMineError] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<CommunityBulletinNotice | null>(null);

  // Each time the sheet opens: the requested tab, no stale status line.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setTab(nextTab ?? initialTab);
      setNextTab(null);
      setNotice(null);
    }
  }

  const loadPosts = useCallback(async () => {
    if (!live) return;
    setPostsLoading(true);
    setPostsError(null);
    try {
      setAllPosts(await fetchAllBulletinPosts(viewer));
    } catch (err) {
      reportError(`${opPrefix}_load_all`, err);
      setPostsError(messageOf(err, 'Couldn’t load the bulletin.'));
    } finally {
      setPostsLoading(false);
    }
  }, [live, opPrefix, reportError, viewer]);

  const loadMine = useCallback(async () => {
    if (!live) return;
    setMineLoading(true);
    setMineError(null);
    try {
      setMine(await fetchMyBulletinSubmissions(viewer));
    } catch (err) {
      reportError(`${opPrefix}_load_mine`, err);
      setMineError(messageOf(err, 'Couldn’t load your posts.'));
    } finally {
      setMineLoading(false);
    }
  }, [live, opPrefix, reportError, viewer]);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      void loadPosts();
      void loadMine();
    });
  }, [loadMine, loadPosts, open]);

  const submit = useCallback(
    async (input: SubmitBulletinPostInput) => {
      if (!live) throw new Error('Posting is turned off while previewing.');
      try {
        const post = await submitBulletinPost(viewer, input);
        setMine((current) => withSubmittedPost(current, post));
        if (!mine) void loadMine();
      } catch (err) {
        reportError(`${opPrefix}_submit`, err);
        throw err;
      }
    },
    [live, loadMine, mine, opPrefix, reportError, viewer],
  );

  const withdraw = useCallback(
    async (post: MyBulletinSubmission, confirmed = false) => {
      if (!live || withdrawingId) return;
      const pending = post.status === 'pending';
      if (!confirmed) {
        const ok = await confirmDestructive({
          title: pending ? 'Withdraw this post?' : 'Take this post down?',
          message: pending
            ? 'The school won’t see it. You can write a new one any time.'
            : 'It comes off the bulletin for everyone. This can’t be undone.',
          confirmLabel: pending ? 'Withdraw' : 'Take down',
          cancelLabel: pending ? 'Keep it' : 'Leave it up',
        });
        if (!ok) return;
      }
      setWithdrawingId(post.id);
      setNotice(null);
      try {
        const outcome = await withdrawMyBulletinPost(viewer, post.id);
        setMine((current) => withRemovedPost(current, post.id, outcome));
        if (outcome === 'taken_down') {
          setAllPosts((current) => current?.filter((entry) => entry.id !== post.id) ?? current);
        }
        haptic.success();
        setNotice({
          tone: 'success',
          title: outcome === 'withdrawn' ? 'Post withdrawn.' : 'Post taken down.',
          description:
            outcome === 'withdrawn'
              ? `“${post.title}” won’t go to the school for review.`
              : `“${post.title}” is no longer on the bulletin.`,
        });
      } catch (err) {
        reportError(`${opPrefix}_withdraw`, err, {
          entityType: 'school_bulletin_post',
          entityId: post.id,
        });
        haptic.error();
        if (isBulletinConflictError(err)) {
          setNotice({
            tone: 'info',
            title: 'That post already changed.',
            description: pending
              ? 'The school reviewed it in the meantime. Your list is up to date now.'
              : 'The school changed it in the meantime. Your list is up to date now.',
          });
          void loadMine();
        } else {
          setNotice({
            tone: 'error',
            title: 'Couldn’t remove your post.',
            description: `${messageOf(err, '')} It’s still where it was.`.trim(),
            retry: () => void withdraw(post, true),
          });
        }
      } finally {
        setWithdrawingId(null);
      }
    },
    [live, loadMine, opPrefix, reportError, viewer, withdrawingId],
  );

  const enabled = mine?.enabled ?? submissionsEnabled;
  const mineCount = mine?.posts.length ?? 0;

  return {
    live,
    previewMode,
    tab,
    setTab,
    /** Next time the sheet opens, start on this tab (e.g. after sending a post). */
    openOnTab: setNextTab,
    posts: allPosts ?? homePosts,
    // A refresh keeps the last lists on screen (no spinner over them) but still
    // reports a failure so the sheet can warn and offer Try again.
    postsLoading: postsLoading && allPosts === null,
    postsError,
    retryPosts: loadPosts,
    mine: mine?.posts ?? null,
    mineLoading: mineLoading && mine === null,
    mineError,
    retryMine: loadMine,
    mineCount,
    enabled,
    showTabs: enabled || mineCount > 0,
    blockedReason: bulletinComposerBlockedReason({ previewMode, payload: mine }),
    submit,
    withdraw,
    withdrawingId,
    notice,
    dismissNotice: () => setNotice(null),
  };
}

export type CommunityBulletinModel = ReturnType<typeof useCommunityBulletin>;
