import {
  findBulletinPostAcrossScopes,
  parentBulletinDetailLoadedPosts,
} from '@/lib/school-bulletin/find-bulletin-post';
import type { BulletinPortalViewer } from '@/lib/school-bulletin/bulletin-submissions-api';
import type { BulletinPost } from '@/lib/school-bulletin/types';

const post = (id: string) => ({ id }) as BulletinPost;
const family: BulletinPortalViewer = { kind: 'family', organizationId: 'org' };

/** A fake bulletin API: posts (or an error) per scope; `main` is no program. */
function api(scopes: Record<string, BulletinPost[] | Error>) {
  const calls: (string | null)[] = [];
  const fetchPosts = jest.fn(async (viewer: BulletinPortalViewer) => {
    const scope = viewer.programId ?? null;
    calls.push(scope);
    const result = scopes[scope ?? 'main'] ?? [];
    if (result instanceof Error) throw result;
    return result;
  });
  return { fetchPosts, calls };
}

describe('findBulletinPostAcrossScopes', () => {
  it('finds a main-portal post without asking any program', async () => {
    const { fetchPosts, calls } = api({ main: [post('p1')], a: [post('p1')] });
    await expect(
      findBulletinPostAcrossScopes({ postId: 'p1', viewer: family, fallbackProgramIds: ['a'], fetchPosts }),
    ).resolves.toEqual(post('p1'));
    expect(calls).toEqual([null]);
  });

  it('falls back to the family’s programs for a program-only post', async () => {
    const { fetchPosts, calls } = api({ main: [], a: [post('x')], b: [post('p1')] });
    await expect(
      findBulletinPostAcrossScopes({
        postId: 'p1',
        viewer: family,
        fallbackProgramIds: ['a', 'b', 'a'],
        fetchPosts,
      }),
    ).resolves.toEqual(post('p1'));
    expect(calls).toEqual([null, 'a', 'b']);
  });

  it('only searches the given program when one is set', async () => {
    const { fetchPosts, calls } = api({ main: [post('p1')], a: [] });
    await expect(
      findBulletinPostAcrossScopes({
        postId: 'p1',
        viewer: { ...family, programId: 'a' },
        fallbackProgramIds: ['b'],
        fetchPosts,
      }),
    ).resolves.toBeNull();
    expect(calls).toEqual(['a']);
  });

  it('never falls back to programs for staff', async () => {
    const { fetchPosts, calls } = api({ main: [] });
    await expect(
      findBulletinPostAcrossScopes({
        postId: 'p1',
        viewer: { kind: 'staff', organizationId: 'org' },
        fallbackProgramIds: ['a'],
        fetchPosts,
      }),
    ).resolves.toBeNull();
    expect(calls).toEqual([null]);
  });

  it('still finds the post in a program when the main list fails', async () => {
    const { fetchPosts } = api({ main: new Error('down'), a: [post('p1')] });
    await expect(
      findBulletinPostAcrossScopes({ postId: 'p1', viewer: family, fallbackProgramIds: ['a'], fetchPosts }),
    ).resolves.toEqual(post('p1'));
  });

  it('throws instead of "not found" when a scope failed and none had it', async () => {
    const { fetchPosts } = api({ main: [], a: new Error('offline') });
    await expect(
      findBulletinPostAcrossScopes({ postId: 'p1', viewer: family, fallbackProgramIds: ['a'], fetchPosts }),
    ).rejects.toThrow('offline');
  });

  it('returns null when no scope has the post', async () => {
    const { fetchPosts } = api({ main: [], a: [] });
    await expect(
      findBulletinPostAcrossScopes({ postId: 'p1', viewer: family, fallbackProgramIds: ['a'], fetchPosts }),
    ).resolves.toBeNull();
  });
});

describe('parentBulletinDetailLoadedPosts', () => {
  it('uses the main Home posts on the main portal, null while Home loads', () => {
    expect(
      parentBulletinDetailLoadedPosts({ programId: null, mainHomePosts: null, programHomePosts: [post('a')] }),
    ).toBeNull();
    expect(
      parentBulletinDetailLoadedPosts({ programId: null, mainHomePosts: [post('m')], programHomePosts: [post('a')] }),
    ).toEqual([post('m')]);
  });

  it('keeps the program Home’s posts and the main Home’s when opened from a program', () => {
    expect(
      parentBulletinDetailLoadedPosts({
        programId: 'prog',
        mainHomePosts: [post('m')],
        programHomePosts: [post('p')],
      }),
    ).toEqual([post('p'), post('m')]);
  });

  it('never waits on a Home a program-only session may not load', () => {
    expect(
      parentBulletinDetailLoadedPosts({ programId: 'prog', mainHomePosts: null, programHomePosts: null }),
    ).toEqual([]);
  });
});
