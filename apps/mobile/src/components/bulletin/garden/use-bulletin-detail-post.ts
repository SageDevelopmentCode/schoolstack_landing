import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  isCommitteeWorkspaceLoadTimeoutError,
  withCommitteeWorkspaceLoadTimeout,
} from '@/lib/school-admin/committees/committee-workspace-load';
import { fetchAllBulletinPosts } from '@/lib/school-bulletin/bulletin-submissions-api';
import { findBulletinPostAcrossScopes } from '@/lib/school-bulletin/find-bulletin-post';
import type { BulletinPost, BulletinSubmitterKind } from '@/lib/school-bulletin/types';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';

export type BulletinDetailStatus = 'found' | 'loading' | 'missing' | 'error';

/**
 * The post a bulletin detail screen shows. Home carries only the latest few, so
 * a post from a push, an email link or "Your posts" may need the full list.
 * `homePosts` is null while Home is still loading. A program (co-op) portal
 * passes `programId` so program-only posts are found. Without one, families
 * pass their programs as `fallbackProgramIds` (null while those are still
 * loading) so a push or link to a program-only post still opens. Preview never
 * fetches.
 */
export function useBulletinDetailPost({
  postId,
  homePosts,
  kind,
  organizationId,
  programId = null,
  fallbackProgramIds = [],
  previewMode,
}: {
  postId: string;
  homePosts: BulletinPost[] | null;
  kind: BulletinSubmitterKind;
  organizationId: string | null | undefined;
  programId?: string | null;
  fallbackProgramIds?: readonly string[] | null;
  previewMode: boolean;
}): { post: BulletinPost | null; status: BulletinDetailStatus; retry: () => void } {
  const { reportError } = useMobileErrorReporter(organizationId);
  const fromHome = homePosts?.find((item) => item.id === postId) ?? null;
  const scopesReady = fallbackProgramIds !== null;
  const needsFetch =
    !fromHome && homePosts !== null && scopesReady && Boolean(organizationId) && !previewMode;
  // A stable key so a new array with the same programs doesn't refetch.
  const fallbackKey = (fallbackProgramIds ?? []).join(',');
  const fallbacks = useMemo(() => (fallbackKey ? fallbackKey.split(',') : []), [fallbackKey]);

  const [fetched, setFetched] = useState<{
    postId: string;
    programId: string | null;
    post: BulletinPost | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) return;
    setError(null);
    try {
      const post = await withCommitteeWorkspaceLoadTimeout(
        findBulletinPostAcrossScopes({
          postId,
          viewer: { kind, organizationId, programId },
          fallbackProgramIds: fallbacks,
          fetchPosts: fetchAllBulletinPosts,
        }),
      );
      setFetched({ postId, programId, post });
    } catch (err) {
      const timedOut = isCommitteeWorkspaceLoadTimeoutError(err);
      const operation =
        kind === 'family' ? 'parent_bulletin_detail_load' : 'teacher_bulletin_detail_load';
      reportError(timedOut ? `${operation}_timeout` : operation, err, {
        entityType: 'school_bulletin_post',
        entityId: postId,
      });
      setError(
        timedOut
          ? 'Loading this post is taking longer than expected. Check your connection and try again.'
          : err instanceof Error && err.message
            ? err.message
            : 'Couldn’t load this post.',
      );
    }
  }, [fallbacks, kind, organizationId, postId, programId, reportError]);

  useEffect(() => {
    if (!needsFetch) return;
    queueMicrotask(() => {
      void load();
    });
  }, [load, needsFetch]);

  const fetchedPost =
    fetched?.postId === postId && fetched.programId === programId ? fetched : null;
  const post = fromHome ?? fetchedPost?.post ?? null;
  const status: BulletinDetailStatus = post
    ? 'found'
    : homePosts === null ||
        (!fromHome && !scopesReady && !previewMode) ||
        (needsFetch && !fetchedPost && !error)
      ? 'loading'
      : needsFetch && error
        ? 'error'
        : 'missing';

  return { post, status, retry: () => void load() };
}
