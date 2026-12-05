import {
  fetchSchoolAdminApi,
  fetchSchoolAdminApiFormData,
  SchoolAdminApiError,
} from '@/lib/school-admin-api';
import { appendLocalFileToFormData } from '@/lib/upload/append-local-file-to-form-data';
import type {
  AdminBulletinPost,
  BulletinPost,
  BulletinReviewEdits,
  BulletinSubmissionSettings,
  BulletinSubmissionsSnapshot,
  ProgramOption,
  SaveBulletinPostInput,
  StagedBulletinFile,
} from '@/lib/school-bulletin/types';

export type BulletinAdminPageData = {
  posts: BulletinPost[];
  programs: ProgramOption[];
  submissions: BulletinSubmissionsSnapshot;
  settings: BulletinSubmissionSettings;
};

export async function fetchBulletinPosts(slug: string): Promise<BulletinAdminPageData> {
  const payload = await fetchSchoolAdminApi<{
    posts?: BulletinPost[];
    programs?: ProgramOption[];
    submissions?: Partial<BulletinSubmissionsSnapshot>;
    settings?: Partial<BulletinSubmissionSettings>;
  }>(`/api/school/${slug}/bulletin`);
  return {
    posts: payload.posts ?? [],
    programs: payload.programs ?? [],
    submissions: {
      pending: payload.submissions?.pending ?? [],
      recent: payload.submissions?.recent ?? [],
    },
    settings: {
      familySubmissions: payload.settings?.familySubmissions === true,
      staffSubmissions: payload.settings?.staffSubmissions === true,
    },
  };
}

/** Approve (publish or schedule) or decline a community post. 409 when someone got there first. */
export async function reviewBulletinSubmission(
  slug: string,
  postId: string,
  input:
    | { decision: 'approve'; edits?: BulletinReviewEdits }
    | { decision: 'decline'; declineReason?: string | null },
): Promise<AdminBulletinPost> {
  const payload = await fetchSchoolAdminApi<{ post?: AdminBulletinPost }>(
    `/api/school/${slug}/bulletin/${encodeURIComponent(postId)}/review`,
    { method: 'POST', body: input },
  );
  if (!payload.post) {
    throw new Error('Could not review this post.');
  }
  return payload.post;
}

export async function patchBulletinSubmissionSettings(
  slug: string,
  patch: Partial<BulletinSubmissionSettings>,
): Promise<BulletinSubmissionSettings> {
  const payload = await fetchSchoolAdminApi<{ settings?: BulletinSubmissionSettings }>(
    `/api/school/${slug}/bulletin/settings`,
    { method: 'PATCH', body: patch },
  );
  if (!payload.settings) {
    throw new Error('Could not save bulletin settings.');
  }
  return payload.settings;
}

/** A review lost the race: someone else reviewed it, or the author withdrew it. */
export function bulletinReviewConflict(error: unknown): 'already_reviewed' | 'withdrawn' | null {
  if (!(error instanceof SchoolAdminApiError) || error.status !== 409) return null;
  return error.code === 'withdrawn' ? 'withdrawn' : 'already_reviewed';
}

export async function createBulletinPost(
  slug: string,
  input: SaveBulletinPostInput,
): Promise<BulletinPost> {
  const payload = await fetchSchoolAdminApi<{ post?: BulletinPost }>(
    `/api/school/${slug}/bulletin`,
    {
      method: 'POST',
      body: input,
    },
  );
  if (!payload.post) {
    throw new Error('Could not create bulletin post.');
  }
  return payload.post;
}

export async function updateBulletinPost(
  slug: string,
  postId: string,
  input: Partial<SaveBulletinPostInput>,
): Promise<BulletinPost> {
  const payload = await fetchSchoolAdminApi<{ post?: BulletinPost }>(
    `/api/school/${slug}/bulletin/${postId}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
  if (!payload.post) {
    throw new Error('Could not update bulletin post.');
  }
  return payload.post;
}

export async function deleteBulletinPost(slug: string, postId: string): Promise<void> {
  await fetchSchoolAdminApi(`/api/school/${slug}/bulletin/${postId}`, {
    method: 'DELETE',
  });
}

export async function uploadBulletinAttachments(
  slug: string,
  postId: string,
  files: StagedBulletinFile[],
): Promise<BulletinPost> {
  const formData = new FormData();
  for (const file of files) {
    await appendLocalFileToFormData(formData, 'files', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    });
  }

  const payload = await fetchSchoolAdminApiFormData<{ post?: BulletinPost }>(
    `/api/school/${slug}/bulletin/${postId}/attachments`,
    formData,
  );
  if (!payload.post) {
    throw new Error('Could not upload attachments.');
  }
  return payload.post;
}

export async function removeBulletinAttachment(
  slug: string,
  postId: string,
  attachmentId: string,
): Promise<BulletinPost> {
  const payload = await fetchSchoolAdminApi<{ post?: BulletinPost }>(
    `/api/school/${slug}/bulletin/${postId}/attachments?attachmentId=${encodeURIComponent(attachmentId)}`,
    { method: 'DELETE' },
  );
  if (!payload.post) {
    throw new Error('Could not remove attachment.');
  }
  return payload.post;
}

export function formatBulletinApiError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
