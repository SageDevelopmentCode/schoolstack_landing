"use client";

import type {
  BulletinPost,
  BulletinSubmissionAudience,
  BulletinSubmissionsPayload,
  BulletinSubmitterKind,
  MyBulletinSubmission,
} from "@/lib/school-bulletin/types";

/**
 * Who is reading the bulletin on the web, and where their routes live. Parents
 * pass `programId` from a program portal; teachers never do.
 */
export type BulletinViewer = {
  kind: BulletinSubmitterKind;
  organizationId: string;
  programId?: string | null;
};

export class BulletinPortalRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
  ) {
    super(message);
  }
}

function base(viewer: BulletinViewer): string {
  return viewer.kind === "family" ? "/api/parent-portal" : "/api/teacher-portal";
}

function scopeQuery(viewer: BulletinViewer): string {
  const params = new URLSearchParams({ organizationId: viewer.organizationId });
  if (viewer.kind === "family" && viewer.programId) params.set("programId", viewer.programId);
  return params.toString();
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!response.ok) {
    throw new BulletinPortalRequestError(data.error ?? fallback, response.status, data.code ?? null);
  }
  return data;
}

/** Every active post this person can see (Home only carries the latest few). */
export async function fetchAllBulletinPosts(viewer: BulletinViewer): Promise<BulletinPost[]> {
  const response = await fetch(`${base(viewer)}/bulletin?${scopeQuery(viewer)}`, {
    cache: "no-store",
  });
  const data = await readJson<{ posts?: BulletinPost[] }>(response, "Couldn't load the bulletin.");
  return data.posts ?? [];
}

export async function fetchMyBulletinSubmissions(
  viewer: BulletinViewer,
): Promise<BulletinSubmissionsPayload> {
  const response = await fetch(`${base(viewer)}/bulletin-submissions?${scopeQuery(viewer)}`, {
    cache: "no-store",
  });
  return readJson<BulletinSubmissionsPayload>(response, "Couldn't load your posts.");
}

export async function submitBulletinPost(
  viewer: BulletinViewer,
  input: { title: string; body: string; audience: BulletinSubmissionAudience; files: File[] },
): Promise<MyBulletinSubmission> {
  const form = new FormData();
  form.set("organizationId", viewer.organizationId);
  if (viewer.kind === "family" && viewer.programId) form.set("programId", viewer.programId);
  form.set("title", input.title);
  form.set("body", input.body);
  form.set("audience", input.audience);
  for (const file of input.files) form.append("files", file);
  const response = await fetch(`${base(viewer)}/bulletin-submissions`, { method: "POST", body: form });
  const data = await readJson<{ post: MyBulletinSubmission }>(
    response,
    "Your post wasn't sent. Please try again.",
  );
  return data.post;
}

export async function withdrawMyBulletinPost(
  viewer: BulletinViewer,
  postId: string,
): Promise<"withdrawn" | "taken_down"> {
  const response = await fetch(
    `${base(viewer)}/bulletin-submissions/${encodeURIComponent(postId)}?${scopeQuery(viewer)}`,
    { method: "DELETE" },
  );
  const data = await readJson<{ outcome: "withdrawn" | "taken_down" }>(
    response,
    "Couldn't remove your post. Please try again.",
  );
  return data.outcome;
}
