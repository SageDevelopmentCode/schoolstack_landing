import type { BulletinPortalViewer } from '@/lib/school-bulletin/bulletin-submissions-api';
import type { BulletinPost } from '@/lib/school-bulletin/types';

/**
 * Finds one post by ID for a detail screen. With `programId` only that program
 * is searched. Without it the main bulletin is searched first, then each of
 * `fallbackProgramIds` (a family's co-op programs), so a post only shared with a
 * program still opens from a push or link that doesn't say which program.
 *
 * Returns null when no scope has the post. Throws when it wasn't found and any
 * scope failed to load, so the screen offers a retry instead of "not found".
 */
export async function findBulletinPostAcrossScopes({
  postId,
  viewer,
  fallbackProgramIds = [],
  fetchPosts,
}: {
  postId: string;
  viewer: BulletinPortalViewer;
  fallbackProgramIds?: readonly string[];
  fetchPosts: (viewer: BulletinPortalViewer) => Promise<BulletinPost[]>;
}): Promise<BulletinPost | null> {
  const pick = (posts: BulletinPost[]) => posts.find((item) => item.id === postId) ?? null;

  if (viewer.programId) return pick(await fetchPosts(viewer));

  let failure: unknown = null;
  try {
    const found = pick(await fetchPosts(viewer));
    if (found) return found;
  } catch (err) {
    failure = err;
  }

  const programIds =
    viewer.kind === 'family'
      ? [...new Set(fallbackProgramIds.filter(Boolean))]
      : [];
  if (programIds.length > 0) {
    const results = await Promise.allSettled(
      programIds.map((programId) => fetchPosts({ ...viewer, programId })),
    );
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const found = pick(result.value);
        if (found) return found;
      } else {
        failure ??= result.reason;
      }
    }
  }

  if (failure) throw failure;
  return null;
}

/**
 * Posts a parent bulletin detail screen can show without fetching. On the main
 * portal that's the main Home's posts (null while Home loads). From a program
 * Home it's that program Home's posts plus the main Home's, so a post either
 * Home showed opens at once, including in preview, which never fetches.
 */
export function parentBulletinDetailLoadedPosts({
  programId,
  mainHomePosts,
  programHomePosts,
}: {
  programId: string | null;
  mainHomePosts: BulletinPost[] | null;
  programHomePosts: BulletinPost[] | null;
}): BulletinPost[] | null {
  if (!programId) return mainHomePosts;
  return [...(programHomePosts ?? []), ...(mainHomePosts ?? [])];
}
