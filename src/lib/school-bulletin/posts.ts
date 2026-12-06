import type { SupabaseClient } from "@supabase/supabase-js";
import {
  deleteBulletinAttachmentFiles,
  getBulletinAttachmentSignedUrl,
  MAX_BULLETIN_ATTACHMENTS,
} from "./attachment-storage";
import {
  logBulletinPostPublished,
  shouldLogBulletinPostPublished,
} from "./bulletin-activity";
import {
  mapAdminBulletinPostRow,
  mapBulletinAttachmentRow,
  normalizeBulletinAudiences,
  normalizeBulletinProgramIds,
  type BulletinAttachmentRow,
  BULLETIN_POST_SELECT,
  type BulletinPostRow,
} from "./mappers";
import type {
  AdminBulletinPost,
  BulletinAudience,
  BulletinPost,
  BulletinPostStatus,
  BulletinSubmissionsSnapshot,
  CreateBulletinPostInput,
  ProgramOption,
  UpdateBulletinPostInput,
} from "./types";
import { BulletinError } from "./bulletin-errors";

export { BulletinError } from "./bulletin-errors";

const POST_SELECT = BULLETIN_POST_SELECT;

export async function validateAudiencesPrograms(
  supabase: SupabaseClient,
  organizationId: string,
  audiences: BulletinAudience[],
  programIds: string[],
): Promise<{ audiences: BulletinAudience[]; programIds: string[] }> {
  const normalizedAudiences = normalizeBulletinAudiences(audiences);
  const normalizedProgramIds = normalizeBulletinProgramIds(programIds);

  if (normalizedAudiences.includes("program") && normalizedProgramIds.length === 0) {
    throw new BulletinError(
      "Choose at least one program for program-targeted bulletins.",
      "invalid_program",
      400,
    );
  }

  const schoolWideTeachersOnly = normalizedAudiences.every(
    (audience) => audience === "school_wide" || audience === "teachers",
  );
  if (schoolWideTeachersOnly && normalizedProgramIds.length > 0) {
    throw new BulletinError(
      "Programs can only be set for parent- or program-targeted bulletins.",
      "invalid_program",
      400,
    );
  }

  if (normalizedProgramIds.length > 0) {
    const { data, error } = await supabase
      .from("programs")
      .select("id")
      .eq("organization_id", organizationId)
      .in("id", normalizedProgramIds);

    if (error) throw new BulletinError(error.message, "load_failed", 500);

    const validIds = new Set((data ?? []).map((row) => String(row.id)));
    if (normalizedProgramIds.some((id) => !validIds.has(id))) {
      throw new BulletinError(
        "One or more selected programs are invalid.",
        "invalid_program",
        400,
      );
    }
  }

  return {
    audiences: normalizedAudiences,
    programIds: normalizedProgramIds,
  };
}

export function validatePublishableContent(title: string, body: string, attachmentCount: number): void {
  if (!title.trim()) {
    throw new BulletinError("Title is required.", "invalid_title", 400);
  }
  if (!body.trim() && attachmentCount === 0) {
    throw new BulletinError(
      "Add a message or at least one attachment before publishing.",
      "invalid_content",
      400,
    );
  }
}

async function loadAttachmentsByPostIds(
  supabase: SupabaseClient,
  postIds: string[],
): Promise<Map<string, ReturnType<typeof mapBulletinAttachmentRow>[]>> {
  const map = new Map<string, ReturnType<typeof mapBulletinAttachmentRow>[]>();
  if (postIds.length === 0) return map;

  const { data, error } = await supabase
    .from("school_bulletin_attachments")
    .select("*")
    .in("post_id", postIds)
    .order("created_at", { ascending: true });

  if (error) throw new BulletinError(error.message, "load_failed", 500);

  for (const row of (data ?? []) as BulletinAttachmentRow[]) {
    const postId = String(row.post_id);
    const list = map.get(postId) ?? [];
    list.push(mapBulletinAttachmentRow(row));
    map.set(postId, list);
  }

  return map;
}

async function loadProgramNameMap(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<Map<string, string>> {
  const programs = await listProgramsForBulletinPicker(supabase, organizationId);
  return new Map(programs.map((program) => [program.id, program.name]));
}

function resolveProgramNames(
  programIds: string[],
  programNameById: ReadonlyMap<string, string>,
): string[] {
  return programIds
    .map((programId) => programNameById.get(programId))
    .filter((name): name is string => Boolean(name));
}

async function mapPostsWithAttachments(
  supabase: SupabaseClient,
  rows: BulletinPostRow[],
  programNameById?: ReadonlyMap<string, string>,
): Promise<AdminBulletinPost[]> {
  const attachmentsByPostId = await loadAttachmentsByPostIds(
    supabase,
    rows.map((row) => String(row.id)),
  );

  return rows.map((row) => {
    const programIds = normalizeBulletinProgramIds(row.program_ids);
    const programNames = programNameById
      ? resolveProgramNames(programIds, programNameById)
      : [];

    return mapAdminBulletinPostRow(
      row,
      attachmentsByPostId.get(String(row.id)) ?? [],
      programNames,
    );
  });
}

export async function listProgramsForBulletinPicker(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<ProgramOption[]> {
  const { data, error } = await supabase
    .from("programs")
    .select("id, name")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true });

  if (error) throw new BulletinError(error.message, "load_failed", 500);

  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
  }));
}

async function withSignedUrls(
  supabase: SupabaseClient,
  posts: AdminBulletinPost[],
): Promise<AdminBulletinPost[]> {
  return Promise.all(
    posts.map(async (post) => ({
      ...post,
      attachments: await Promise.all(
        post.attachments.map(async (attachment) => ({
          ...attachment,
          downloadUrl: await getBulletinAttachmentSignedUrl(
            supabase,
            attachment.storagePath,
          ).catch(() => undefined),
        })),
      ),
    })),
  );
}

/** Statuses that only exist while a community post is in (or was turned down in) review. */
export const BULLETIN_REVIEW_STATUSES: readonly BulletinPostStatus[] = ["pending", "declined"];

export function isBulletinReviewStatus(status: BulletinPostStatus): boolean {
  return BULLETIN_REVIEW_STATUSES.includes(status);
}

/**
 * Every post the admin manages on the Posts tab. Pending and declined community
 * posts are left out (they live in `listBulletinSubmissionsForAdmin`), which also
 * keeps older mobile admin builds from showing them as drafts.
 */
export async function listBulletinPostsForAdmin(
  supabase: SupabaseClient,
  organizationId: string,
  programNameById?: ReadonlyMap<string, string>,
): Promise<AdminBulletinPost[]> {
  const { data, error } = await supabase
    .from("school_bulletin_posts")
    .select(POST_SELECT)
    .eq("organization_id", organizationId)
    .not("status", "in", "(pending,declined)")
    .order("created_at", { ascending: false });

  if (error) throw new BulletinError(error.message, "load_failed", 500);

  const names = programNameById ?? (await loadProgramNameMap(supabase, organizationId));
  const posts = await mapPostsWithAttachments(
    supabase,
    (data ?? []) as BulletinPostRow[],
    names,
  );
  return withSignedUrls(supabase, posts);
}

export const BULLETIN_RECENTLY_REVIEWED_DAYS = 30;

/** Pending queue (oldest first) + community posts reviewed in the last 30 days. */
export async function listBulletinSubmissionsForAdmin(
  supabase: SupabaseClient,
  organizationId: string,
  programNameById?: ReadonlyMap<string, string>,
  now = new Date(),
): Promise<BulletinSubmissionsSnapshot> {
  const since = new Date(
    now.getTime() - BULLETIN_RECENTLY_REVIEWED_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const [pendingResult, recentResult] = await Promise.all([
    supabase
      .from("school_bulletin_posts")
      .select(POST_SELECT)
      .eq("organization_id", organizationId)
      .eq("status", "pending")
      .order("submitted_at", { ascending: true }),
    supabase
      .from("school_bulletin_posts")
      .select(POST_SELECT)
      .eq("organization_id", organizationId)
      .in("author_kind", ["family", "staff"])
      .in("status", ["published", "declined", "archived"])
      .gte("reviewed_at", since)
      .order("reviewed_at", { ascending: false })
      .limit(25),
  ]);

  if (pendingResult.error) {
    throw new BulletinError(pendingResult.error.message, "load_failed", 500);
  }
  if (recentResult.error) {
    throw new BulletinError(recentResult.error.message, "load_failed", 500);
  }

  const names = programNameById ?? (await loadProgramNameMap(supabase, organizationId));
  const [pending, recent] = await Promise.all([
    mapPostsWithAttachments(supabase, (pendingResult.data ?? []) as BulletinPostRow[], names),
    mapPostsWithAttachments(supabase, (recentResult.data ?? []) as BulletinPostRow[], names),
  ]);

  return {
    pending: await withSignedUrls(supabase, pending),
    recent: await withSignedUrls(supabase, recent),
  };
}

export async function getBulletinPostForAdmin(
  supabase: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<AdminBulletinPost | null> {
  const { data, error } = await supabase
    .from("school_bulletin_posts")
    .select(POST_SELECT)
    .eq("organization_id", organizationId)
    .eq("id", postId)
    .maybeSingle();

  if (error) throw new BulletinError(error.message, "load_failed", 500);
  if (!data) return null;

  const programNameById = await loadProgramNameMap(supabase, organizationId);
  const [post] = await mapPostsWithAttachments(
    supabase,
    [data as BulletinPostRow],
    programNameById,
  );
  const [signed] = await withSignedUrls(supabase, [post]);
  return signed;
}

/**
 * Everything that happens when a post goes live (or is scheduled): the activity
 * event and the family/staff email + push fan-out (which waits for `published_at`
 * when scheduled; the tuition cron sends it later). Used by create, update and
 * community review so the paths can't drift.
 */
export async function afterBulletinPublished(
  supabase: SupabaseClient,
  input: {
    organizationId: string;
    post: BulletinPost;
    previousStatus: BulletinPostStatus | undefined;
    actorUserId?: string | null;
    actorName?: string | null;
    publisherStaffId?: string | null;
  },
): Promise<void> {
  if (!shouldLogBulletinPostPublished(input.previousStatus, input.post.status)) return;

  void logBulletinPostPublished(supabase, {
    organizationId: input.organizationId,
    postId: input.post.id,
    title: input.post.title,
    audiences: input.post.audiences,
    programIds: input.post.programIds,
    actorUserId: input.actorUserId ?? null,
    actorName: input.actorName ?? null,
  });
  const {
    fireBulletinPublishedEmailNotifications,
    maybeSendBulletinEmailsOnPublish,
  } = await import("./bulletin-notifications");
  fireBulletinPublishedEmailNotifications(
    supabase,
    maybeSendBulletinEmailsOnPublish(supabase, {
      organizationId: input.organizationId,
      post: input.post,
      publisherStaffId: input.publisherStaffId ?? input.post.createdBy,
    }),
    { organizationId: input.organizationId, postId: input.post.id },
  );
}

function assertAdminWritableStatus(status: BulletinPostStatus | undefined): void {
  if (status && isBulletinReviewStatus(status)) {
    throw new BulletinError(
      "Only families and staff can send posts for review.",
      "invalid_status",
      400,
    );
  }
}

export async function createBulletinPost(
  supabase: SupabaseClient,
  input: CreateBulletinPostInput,
): Promise<BulletinPost> {
  const { audiences, programIds } = await validateAudiencesPrograms(
    supabase,
    input.organizationId,
    input.audiences,
    input.programIds ?? [],
  );

  assertAdminWritableStatus(input.status);
  const status: BulletinPostStatus = input.status ?? "draft";
  if (status === "published") {
    validatePublishableContent(input.title, input.body ?? "", 0);
  }

  const { data, error } = await supabase
    .from("school_bulletin_posts")
    .insert({
      organization_id: input.organizationId,
      title: input.title.trim(),
      body: input.body?.trim() ?? "",
      status,
      audiences,
      program_ids: programIds,
      published_at:
        status === "published"
          ? input.publishedAt ?? new Date().toISOString()
          : input.publishedAt ?? null,
      expires_at: input.expiresAt ?? null,
      created_by: input.createdBy ?? null,
    })
    .select(POST_SELECT)
    .single();

  if (error) throw new BulletinError(error.message, "create_failed", 500);

  const programNameById = await loadProgramNameMap(supabase, input.organizationId);
  const [post] = await mapPostsWithAttachments(
    supabase,
    [data as BulletinPostRow],
    programNameById,
  );

  await afterBulletinPublished(supabase, {
    organizationId: input.organizationId,
    post,
    previousStatus: undefined,
    // Was `input.createdBy` (a staff_members id), which never matched an auth user.
    actorUserId: input.actorUserId ?? null,
    publisherStaffId: input.createdBy ?? post.createdBy,
  });

  return post;
}

export async function updateBulletinPost(
  supabase: SupabaseClient,
  input: UpdateBulletinPostInput,
): Promise<AdminBulletinPost> {
  const existing = await getBulletinPostForAdmin(
    supabase,
    input.organizationId,
    input.postId,
  );
  if (!existing) {
    throw new BulletinError("Bulletin post not found.", "not_found", 404);
  }

  const { audiences, programIds } = await validateAudiencesPrograms(
    supabase,
    input.organizationId,
    input.audiences ?? existing.audiences,
    input.programIds ?? existing.programIds,
  );

  if (
    isBulletinReviewStatus(existing.status) &&
    input.status !== undefined &&
    input.status !== existing.status
  ) {
    // Publishing or archiving a community post goes through review so the
    // author is told and the review is recorded.
    throw new BulletinError(
      "Approve or decline this post from the Pending tab.",
      "use_review",
      409,
    );
  }
  if (!isBulletinReviewStatus(existing.status)) {
    assertAdminWritableStatus(input.status);
  }

  const nextStatus = input.status ?? existing.status;
  const nextTitle = input.title?.trim() ?? existing.title;
  const nextBody = input.body !== undefined ? input.body.trim() : existing.body;

  if (nextStatus === "published") {
    validatePublishableContent(nextTitle, nextBody, existing.attachments.length);
  }

  const patch: Record<string, unknown> = {
    title: nextTitle,
    body: nextBody,
    status: nextStatus,
    audiences,
    program_ids: programIds,
  };

  if (input.publishedAt !== undefined) {
    patch.published_at = input.publishedAt;
  } else if (nextStatus === "published" && existing.status !== "published") {
    patch.published_at = new Date().toISOString();
  }

  if (input.expiresAt !== undefined) {
    patch.expires_at = input.expiresAt;
  }

  // Guarded on the status read above: the patch writes `status` back, so without
  // this an edit that raced a review (or another status change) would undo it.
  const { data, error } = await supabase
    .from("school_bulletin_posts")
    .update(patch)
    .eq("organization_id", input.organizationId)
    .eq("id", input.postId)
    .eq("status", existing.status)
    .select(POST_SELECT)
    .maybeSingle();

  if (error) throw new BulletinError(error.message, "update_failed", 500);
  if (!data) {
    const current = await getBulletinPostForAdmin(
      supabase,
      input.organizationId,
      input.postId,
    );
    if (!current) {
      throw new BulletinError("Bulletin post not found.", "not_found", 404);
    }
    if (existing.status === "pending") {
      throw new BulletinError(
        "Someone already reviewed this post, so your edits weren't saved.",
        "already_reviewed",
        409,
      );
    }
    throw new BulletinError(
      "This post changed while you were editing. Reload it and try again.",
      "post_changed",
      409,
    );
  }

  const programNameById = await loadProgramNameMap(supabase, input.organizationId);
  const [post] = await mapPostsWithAttachments(
    supabase,
    [data as BulletinPostRow],
    programNameById,
  );

  await afterBulletinPublished(supabase, {
    organizationId: input.organizationId,
    post,
    previousStatus: existing.status,
    actorUserId: input.actorUserId ?? null,
    publisherStaffId: post.createdBy,
  });

  return post;
}

export async function deleteBulletinPost(
  supabase: SupabaseClient,
  organizationId: string,
  postId: string,
): Promise<void> {
  const existing = await getBulletinPostForAdmin(supabase, organizationId, postId);
  if (!existing) {
    throw new BulletinError("Bulletin post not found.", "not_found", 404);
  }

  if (existing.attachments.length > 0) {
    await deleteBulletinAttachmentFiles(
      supabase,
      existing.attachments.map((attachment) => attachment.storagePath),
    );
  }

  const { error } = await supabase
    .from("school_bulletin_posts")
    .delete()
    .eq("organization_id", organizationId)
    .eq("id", postId);

  if (error) throw new BulletinError(error.message, "delete_failed", 500);
}

export async function deleteBulletinAttachment(
  supabase: SupabaseClient,
  organizationId: string,
  postId: string,
  attachmentId: string,
): Promise<AdminBulletinPost> {
  const { data, error } = await supabase
    .from("school_bulletin_attachments")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("post_id", postId)
    .eq("id", attachmentId)
    .maybeSingle();

  if (error) throw new BulletinError(error.message, "load_failed", 500);
  if (!data) {
    throw new BulletinError("Attachment not found.", "not_found", 404);
  }

  await deleteBulletinAttachmentFiles(supabase, [String(data.storage_path)]);

  const { error: deleteError } = await supabase
    .from("school_bulletin_attachments")
    .delete()
    .eq("id", attachmentId);

  if (deleteError) throw new BulletinError(deleteError.message, "delete_failed", 500);

  const post = await getBulletinPostForAdmin(supabase, organizationId, postId);
  if (!post) {
    throw new BulletinError("Bulletin post not found.", "not_found", 404);
  }
  return post;
}

export async function assertAttachmentCapacity(
  supabase: SupabaseClient,
  organizationId: string,
  postId: string,
  incomingCount: number,
): Promise<void> {
  const post = await getBulletinPostForAdmin(supabase, organizationId, postId);
  if (!post) {
    throw new BulletinError("Bulletin post not found.", "not_found", 404);
  }

  if (post.attachments.length + incomingCount > MAX_BULLETIN_ATTACHMENTS) {
    throw new BulletinError(
      `Each bulletin supports up to ${MAX_BULLETIN_ATTACHMENTS} attachments.`,
      "too_many_attachments",
      400,
    );
  }
}
