import {
  fetchParentApi,
  fetchParentApiFormData,
} from '@/lib/parent/parent-portal-api';
import {
  fetchTeacherApi,
  fetchTeacherApiFormData,
} from '@/lib/teacher/teacher-portal-api';
import { appendLocalFileToFormData } from '@/lib/upload/append-local-file-to-form-data';
import type {
  BulletinPost,
  BulletinSubmissionAudience,
  BulletinSubmissionsPayload,
  BulletinSubmitterKind,
  MyBulletinSubmission,
  StagedBulletinFile,
} from '@/lib/school-bulletin/types';

/**
 * Who is reading the bulletin, and which portal's routes to call. Parents pass
 * `programId` from a program (co-op) portal; staff never do.
 */
export type BulletinPortalViewer = {
  kind: BulletinSubmitterKind;
  organizationId: string;
  programId?: string | null;
};

function base(viewer: BulletinPortalViewer): string {
  return viewer.kind === 'family' ? '/api/parent-portal' : '/api/teacher-portal';
}

function scopeQuery(viewer: BulletinPortalViewer): string {
  const params = new URLSearchParams({ organizationId: viewer.organizationId });
  if (viewer.kind === 'family' && viewer.programId) params.set('programId', viewer.programId);
  return params.toString();
}

function getJson<T>(viewer: BulletinPortalViewer, path: string, method: 'GET' | 'DELETE' = 'GET') {
  return viewer.kind === 'family'
    ? fetchParentApi<T>(path, { method })
    : fetchTeacherApi<T>(path, { method });
}

/** True when the server said the post already changed (reviewed, withdrawn…). */
export function isBulletinConflictError(err: unknown): boolean {
  return Boolean(err && typeof err === 'object' && (err as { status?: unknown }).status === 409);
}

/** Every active post this person can see (Home only carries the latest few). */
export async function fetchAllBulletinPosts(viewer: BulletinPortalViewer): Promise<BulletinPost[]> {
  const data = await getJson<{ posts?: BulletinPost[] }>(
    viewer,
    `${base(viewer)}/bulletin?${scopeQuery(viewer)}`,
  );
  return data.posts ?? [];
}

/** "Your posts" plus whether this person can send one. */
export function fetchMyBulletinSubmissions(
  viewer: BulletinPortalViewer,
): Promise<BulletinSubmissionsPayload> {
  return getJson<BulletinSubmissionsPayload>(
    viewer,
    `${base(viewer)}/bulletin-submissions?${scopeQuery(viewer)}`,
  );
}

export type SubmitBulletinPostInput = {
  title: string;
  body: string;
  audience: BulletinSubmissionAudience;
  files: StagedBulletinFile[];
};

/** Sends a post for admin review (multipart, files included). */
export async function submitBulletinPost(
  viewer: BulletinPortalViewer,
  input: SubmitBulletinPostInput,
): Promise<MyBulletinSubmission> {
  const form = new FormData();
  form.append('organizationId', viewer.organizationId);
  if (viewer.kind === 'family' && viewer.programId) form.append('programId', viewer.programId);
  form.append('title', input.title);
  form.append('body', input.body);
  form.append('audience', input.audience);
  for (const file of input.files) {
    await appendLocalFileToFormData(form, 'files', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    });
  }
  const path = `${base(viewer)}/bulletin-submissions`;
  const data =
    viewer.kind === 'family'
      ? await fetchParentApiFormData<{ post: MyBulletinSubmission }>(path, form)
      : await fetchTeacherApiFormData<{ post: MyBulletinSubmission }>(path, form);
  return data.post;
}

/** Withdraws a pending post, or takes down your own live post. */
export async function withdrawMyBulletinPost(
  viewer: BulletinPortalViewer,
  postId: string,
): Promise<'withdrawn' | 'taken_down'> {
  const data = await getJson<{ outcome: 'withdrawn' | 'taken_down' }>(
    viewer,
    `${base(viewer)}/bulletin-submissions/${encodeURIComponent(postId)}?${scopeQuery(viewer)}`,
    'DELETE',
  );
  return data.outcome;
}
