import { useCallback, useEffect, useState } from 'react';

import { fetchAllBulletinPosts } from '@/lib/school-bulletin/bulletin-submissions-api';
import type { BulletinPost, BulletinSubmitterKind } from '@/lib/school-bulletin/types';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';

export type BulletinDetailStatus = 'found' | 'loading' | 'missing' | 'error';

/**
 * The post a bulletin detail screen shows. Home carries only the latest few, so
 * a post from a push, an email link or "Your posts" may need the full list.
 * `homePosts` is null while Home is still loading. Preview never fetches.
 */
export function useBulletinDetailPost({
  postId,
  homePosts,
  kind,
  organizationId,
  previewMode,
}: {
  postId: string;
  homePosts: BulletinPost[] | null;
  kind: BulletinSubmitterKind;
  organizationId: string | null | undefined;
  previewMode: boolean;
}): { post: BulletinPost | null; status: BulletinDetailStatus; retry: () => void } {
  const { reportError } = useMobileErrorReporter(organizationId);
  const fromHome = homePosts?.find((item) => item.id === postId) ?? null;
  const needsFetch = !fromHome && homePosts !== null && Boolean(organizationId) && !previewMode;

  const [fetched, setFetched] = useState<{ postId: string; post: BulletinPost | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) return;
    setError(null);
    try {
      const posts = await fetchAllBulletinPosts({ kind, organizationId });
      setFetched({ postId, post: posts.find((item) => item.id === postId) ?? null });
    } catch (err) {
      reportError(kind === 'family' ? 'parent_bulletin_detail_load' : 'teacher_bulletin_detail_load', err, {
        entityType: 'school_bulletin_post',
        entityId: postId,
      });
      setError(err instanceof Error && err.message ? err.message : 'Couldn’t load this post.');
    }
  }, [kind, organizationId, postId, reportError]);

  useEffect(() => {
    if (!needsFetch) return;
    queueMicrotask(() => {
      void load();
    });
  }, [load, needsFetch]);

  const fetchedPost = fetched?.postId === postId ? fetched : null;
  const post = fromHome ?? fetchedPost?.post ?? null;
  const status: BulletinDetailStatus = post
    ? 'found'
    : homePosts === null || (needsFetch && !fetchedPost && !error)
      ? 'loading'
      : needsFetch && error
        ? 'error'
        : 'missing';

  return { post, status, retry: () => void load() };
}
