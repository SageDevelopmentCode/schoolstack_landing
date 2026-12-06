import type { SupabaseClient } from "@supabase/supabase-js";
import {
  reportOperationalError,
  type ReportOperationalErrorInput,
} from "@/lib/operational-errors";
import {
  deleteBulletinAttachmentFiles,
  insertBulletinAttachments,
  MAX_BULLETIN_ATTACHMENTS,
  uploadBulletinAttachment,
  validateBulletinAttachmentFile,
  type BulletinAttachmentMeta,
} from "./attachment-storage";
import { resolveBulletinSubmissionAudiences } from "./bulletin-audience";
import type { BulletinSubmissionAuthor } from "./bulletin-author";
import { BulletinError } from "./bulletin-errors";
import {
  BULLETIN_POST_SELECT,
  mapAdminBulletinPostRow,
  mapBulletinAttachmentRow,
  type BulletinAttachmentRow,
  type BulletinPostRow,
} from "./mappers";
import {
  afterBulletinPublished,
  getBulletinPostForAdmin,
  validateAudiencesPrograms,
  validatePublishableContent,
} from "./posts";
import {
  bulletinSubmissionsOpenFor,
  type BulletinSubmissionGate,
} from "./submission-settings";
import type {
  AdminBulletinPost,
  BulletinAudience,
  BulletinSubmissionAudience,
  BulletinSubmitterKind,
  MyBulletinSubmission,
} from "./types";

export const BULLETIN_SUBMISSION_LIMITS = {
  maxPendingPerAuthor: 3,
  maxPerAuthorPerDay: 5,
  titleMax: 120,
  bodyMax: 4000,
  declineReasonMax: 500,
  maxAttachments: MAX_BULLETIN_ATTACHMENTS,
} as const;

/** Community posts expire after this many days unless the admin sets a date in review. */
export const COMMUNITY_POST_DEFAULT_EXPIRY_DAYS = 14;

/** How long a declined post stays in its author's "Your posts" list. */
export const MY_SUBMISSIONS_DECLINED_WINDOW_DAYS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

export type SubmitBulletinPostInput = {
  organizationId: string;
  gate: BulletinSubmissionGate;
  author: BulletinSubmissionAuthor;
  title: string;
  body: string;
  audience: BulletinSubmissionAudience;
  /** Program portal the family is posting from (targets that program's families). */
  programId?: string | null;
  files: File[];
};

export type BulletinSubmissionDeps = {
  now?: () => Date;
  upload?: typeof uploadBulletinAttachment;
  removeFiles?: typeof deleteBulletinAttachmentFiles;
  insertAttachments?: typeof insertBulletinAttachments;
  reportError?: (input: ReportOperationalErrorInput) => Promise<void>;
};

export function validateSubmissionContent(input: {
  title: string;
  body: string;
  fileCount: number;
}): { title: string; body: string } {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title) {
    throw new BulletinError("Add a title for your post.", "invalid_title", 400);
  }
  if (title.length > BULLETIN_SUBMISSION_LIMITS.titleMax) {
    throw new BulletinError(
      `Keep the title under ${BULLETIN_SUBMISSION_LIMITS.titleMax} characters.`,
      "invalid_title",
      400,
    );
  }
  if (body.length > BULLETIN_SUBMISSION_LIMITS.bodyMax) {
    throw new BulletinError(
      `Keep the message under ${BULLETIN_SUBMISSION_LIMITS.bodyMax.toLocaleString("en-US")} characters.`,
      "invalid_content",
      400,
    );
  }
  if (!body && input.fileCount === 0) {
    throw new BulletinError(
      "Add a message or at least one attachment.",
      "invalid_content",
      400,
    );
  }
  if (input.fileCount > BULLETIN_SUBMISSION_LIMITS.maxAttachments) {
    throw new BulletinError(
      `Each post supports up to ${BULLETIN_SUBMISSION_LIMITS.maxAttachments} attachments.`,
      "too_many_attachments",
      400,
    );
  }
  return { title, body };
}

/**
 * Pending posts waiting for review, across both portals. The "Your posts" list
 * is per portal, but this cap is per person: parent and staff posts share it.
 */
export async function countPendingBulletinSubmissions(
  admin: SupabaseClient,
  input: { organizationId: string; linkedUserIds: string[] },
): Promise<number> {
  if (input.linkedUserIds.length === 0) return 0;
  const { count, error } = await admin
    .from("school_bulletin_posts")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", input.organizationId)
    .eq("status", "pending")
    .in("author_user_id", input.linkedUserIds);
  if (error) throw new BulletinError(error.message, "load_failed", 500);
  return count ?? 0;
}

async function assertWithinRateLimits(
  admin: SupabaseClient,
  organizationId: string,
  linkedUserIds: string[],
  now: Date,
): Promise<void> {
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const [pending, dailyResult] = await Promise.all([
    countPendingBulletinSubmissions(admin, { organizationId, linkedUserIds }),
    admin
      .from("school_bulletin_submission_attempts")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .in("author_user_id", linkedUserIds)
      .gte("submitted_at", since),
  ]);
  if (dailyResult.error) {
    throw new BulletinError(dailyResult.error.message, "load_failed", 500);
  }

  if (pending >= BULLETIN_SUBMISSION_LIMITS.maxPendingPerAuthor) {
    throw new BulletinError(
      `You already have ${BULLETIN_SUBMISSION_LIMITS.maxPendingPerAuthor} posts waiting for review. You can send another once the school reviews one.`,
      "too_many_pending",
      429,
    );
  }
  if ((dailyResult.count ?? 0) >= BULLETIN_SUBMISSION_LIMITS.maxPerAuthorPerDay) {
    throw new BulletinError(
      `You can send up to ${BULLETIN_SUBMISSION_LIMITS.maxPerAuthorPerDay} posts a day. Try again tomorrow.`,
      "daily_limit",
      429,
    );
  }
}

function toMySubmission(post: AdminBulletinPost): MyBulletinSubmission {
  return {
    ...post,
    submission: post.submission ?? { submittedAt: post.createdAt },
  };
}

/**
 * Creates a pending community post. Files are validated before anything is
 * written, then stored before the post row exists, so the post reaches the admin
 * queue with its files already saved. If saving fails, the row and its files are
 * removed while it is still pending; a post an admin already reviewed keeps both.
 */
export async function submitBulletinPost(
  admin: SupabaseClient,
  input: SubmitBulletinPostInput,
  deps: BulletinSubmissionDeps = {},
): Promise<MyBulletinSubmission> {
  const now = deps.now?.() ?? new Date();
  const upload = deps.upload ?? uploadBulletinAttachment;
  const removeFiles = deps.removeFiles ?? deleteBulletinAttachmentFiles;
  const insertAttachments = deps.insertAttachments ?? insertBulletinAttachments;
  const reportError = deps.reportError ?? reportOperationalError;

  if (!bulletinSubmissionsOpenFor(input.gate, input.author.kind)) {
    throw new BulletinError(
      "This school isn't taking bulletin posts right now.",
      "submissions_disabled",
      403,
    );
  }

  const { title, body } = validateSubmissionContent({
    title: input.title,
    body: input.body,
    fileCount: input.files.length,
  });
  const files = input.files.map((file) => {
    try {
      return validateBulletinAttachmentFile(file);
    } catch (err) {
      throw new BulletinError(
        err instanceof Error ? `${file.name}: ${err.message}` : `${file.name} can't be attached.`,
        "invalid_attachment",
        400,
      );
    }
  });

  await assertWithinRateLimits(admin, input.organizationId, input.author.linkedUserIds, now);

  const { audiences, programIds } = resolveBulletinSubmissionAudiences({
    kind: input.author.kind,
    audience: input.audience,
    programId: input.author.kind === "family" ? input.programId : null,
  });

  // Every file is stored before the post row exists, so the post only enters the
  // pending queue once its files are saved and no admin can review it half-made.
  const postId = crypto.randomUUID();
  const uploaded: BulletinAttachmentMeta[] = [];
  const removeUploaded = () =>
    removeFiles(
      admin,
      uploaded.map((file) => file.storagePath),
    ).catch(() => undefined);
  const uploadFailed = (err: unknown) =>
    new BulletinError(
      err instanceof Error
        ? `Your post wasn't sent: ${err.message}`
        : "Your post wasn't sent because an attachment didn't upload.",
      "upload_failed",
      500,
    );

  try {
    for (const file of files) {
      uploaded.push(await upload(admin, input.organizationId, postId, file));
    }
  } catch (err) {
    await removeUploaded();
    throw uploadFailed(err);
  }

  const { data, error } = await admin
    .from("school_bulletin_posts")
    .insert({
      id: postId,
      organization_id: input.organizationId,
      title,
      body,
      status: "pending",
      audiences,
      program_ids: programIds,
      author_kind: input.author.kind,
      author_user_id: input.author.userId,
      author_guardian_id: input.author.guardianId,
      author_family_id: input.author.familyId,
      author_staff_member_id: input.author.staffMemberId,
      author_display_name: input.author.displayName,
      author_role_label: input.author.roleLabel,
      submitted_at: now.toISOString(),
    })
    .select(BULLETIN_POST_SELECT)
    .single();

  if (error || !data) {
    await removeUploaded();
    throw new BulletinError(error?.message ?? "Could not save your post.", "create_failed", 500);
  }

  const row = data as BulletinPostRow;

  // Only a post nobody reviewed yet is removed, and its files go only with it. An
  // admin can approve the post as soon as the row exists; that post keeps its
  // files, since its attachment rows may already point at them. A delete error is
  // returned so the caller can report it; the files stay either way.
  const rollbackPendingPost = async (): Promise<{
    removed: boolean;
    deleteError: { message: string } | null;
  }> => {
    const { data: deleted, error: deleteError } = await admin
      .from("school_bulletin_posts")
      .delete()
      .eq("organization_id", input.organizationId)
      .eq("id", postId)
      .eq("status", "pending")
      .select("id");
    if (deleteError || (deleted?.length ?? 0) === 0) {
      return { removed: false, deleteError };
    }
    await removeUploaded();
    return { removed: true, deleteError: null };
  };

  const reportSubmissionFailure = (failure: { operation: string; error: string; cause: unknown }) =>
    reportError({
      supabase: admin,
      surface: input.author.kind === "family" ? "parent_portal" : "teacher_portal",
      organizationId: input.organizationId,
      operation: failure.operation,
      error: failure.error,
      entityType: "school_bulletin_post",
      entityId: postId,
      actor: {
        type: input.author.kind === "family" ? "parent" : "teacher",
        userId: input.author.userId,
        email: input.author.email,
      },
      cause: failure.cause,
    });

  try {
    await insertAttachments(admin, input.organizationId, postId, uploaded);
  } catch (err) {
    await rollbackPendingPost();
    throw uploadFailed(err);
  }

  // After the post is fully saved, so a failed upload does not use a daily slot.
  // Withdraw deletes the post and sets post_id null; this row stays and keeps the cap.
  const { error: attemptError } = await admin
    .from("school_bulletin_submission_attempts")
    .insert({
      organization_id: input.organizationId,
      author_user_id: input.author.userId,
      post_id: postId,
      submitted_at: now.toISOString(),
    });
  // A still-pending post is removed and the author sees an error (the route reports
  // that 500). If an admin already reviewed it, or the delete fails, the post and
  // its files stay and the author gets success. Those failures are reported here;
  // only this one submit goes uncounted toward the daily cap.
  if (attemptError) {
    const rollback = await rollbackPendingPost();
    if (rollback.removed) {
      throw new BulletinError(attemptError.message, "create_failed", 500);
    }
    await reportSubmissionFailure({
      operation: "bulletin_submission_record_attempt",
      error: attemptError.message,
      cause: attemptError,
    });
    if (rollback.deleteError) {
      await reportSubmissionFailure({
        operation: "bulletin_submission_rollback_delete",
        error: rollback.deleteError.message,
        cause: rollback.deleteError,
      });
    }
  }

  const attachments = uploaded.map((file) =>
    mapBulletinAttachmentRow({
      id: file.id,
      post_id: postId,
      organization_id: input.organizationId,
      file_name: file.fileName,
      storage_path: file.storagePath,
      mime_type: file.mimeType,
      size_bytes: file.sizeBytes,
      created_at: now.toISOString(),
    }),
  );

  return toMySubmission(mapAdminBulletinPostRow(row, attachments));
}

/** The author's own posts: pending, live/scheduled/expired, taken down, and recent declines. */
export async function listMyBulletinSubmissions(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    /** Only this portal's posts: someone who is a parent and staff sees each in its own portal. */
    authorKind: BulletinSubmitterKind;
    linkedUserIds: string[];
    now?: Date;
  },
): Promise<MyBulletinSubmission[]> {
  if (input.linkedUserIds.length === 0) return [];
  const now = input.now ?? new Date();
  const declinedSince = new Date(
    now.getTime() - MY_SUBMISSIONS_DECLINED_WINDOW_DAYS * DAY_MS,
  ).toISOString();

  const { data, error } = await admin
    .from("school_bulletin_posts")
    .select(BULLETIN_POST_SELECT)
    .eq("organization_id", input.organizationId)
    .eq("author_kind", input.authorKind)
    .in("author_user_id", input.linkedUserIds)
    .or(`status.neq.declined,reviewed_at.gte.${declinedSince}`)
    .order("submitted_at", { ascending: false })
    .limit(30);

  if (error) throw new BulletinError(error.message, "load_failed", 500);

  const rows = (data ?? []) as BulletinPostRow[];
  const attachmentsByPostId = await loadAttachments(admin, rows.map((row) => String(row.id)));
  const { getBulletinAttachmentSignedUrl } = await import("./attachment-storage");

  return Promise.all(
    rows.map(async (row) => {
      const attachments = await Promise.all(
        (attachmentsByPostId.get(String(row.id)) ?? []).map(async (attachment) => ({
          ...attachment,
          downloadUrl: await getBulletinAttachmentSignedUrl(admin, attachment.storagePath).catch(
            () => undefined,
          ),
        })),
      );
      return toMySubmission(mapAdminBulletinPostRow(row, attachments));
    }),
  );
}

async function loadAttachments(
  admin: SupabaseClient,
  postIds: string[],
): Promise<Map<string, ReturnType<typeof mapBulletinAttachmentRow>[]>> {
  const map = new Map<string, ReturnType<typeof mapBulletinAttachmentRow>[]>();
  if (postIds.length === 0) return map;
  const { data, error } = await admin
    .from("school_bulletin_attachments")
    .select("*")
    .in("post_id", postIds)
    .order("created_at", { ascending: true });
  if (error) throw new BulletinError(error.message, "load_failed", 500);
  for (const row of (data ?? []) as BulletinAttachmentRow[]) {
    const list = map.get(String(row.post_id)) ?? [];
    list.push(mapBulletinAttachmentRow(row));
    map.set(String(row.post_id), list);
  }
  return map;
}

export type WithdrawBulletinSubmissionResult = {
  outcome: "withdrawn" | "taken_down";
  postId: string;
  title: string;
};

/**
 * Pending: the post (never public) is deleted with its files. The daily cap
 * counts school_bulletin_submission_attempts, which keeps its row (post_id set
 * null) so withdrawing does not reset the limit.
 * Published: it is archived ("taken down") so it leaves every feed.
 * Ownership: the post's author login must be one of the caller's linked logins.
 */
export async function withdrawBulletinSubmission(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    postId: string;
    authorKind: BulletinSubmitterKind;
    linkedUserIds: string[];
  },
  deps: Pick<BulletinSubmissionDeps, "removeFiles"> = {},
): Promise<WithdrawBulletinSubmissionResult> {
  const removeFiles = deps.removeFiles ?? deleteBulletinAttachmentFiles;
  const { data, error } = await admin
    .from("school_bulletin_posts")
    .select("id, title, status, author_kind, author_user_id")
    .eq("organization_id", input.organizationId)
    .eq("id", input.postId)
    .maybeSingle();
  if (error) throw new BulletinError(error.message, "load_failed", 500);

  const row = data as
    | {
        id: string;
        title: string;
        status: string;
        author_kind: string | null;
        author_user_id: string | null;
      }
    | null;
  if (
    !row ||
    row.author_kind !== input.authorKind ||
    !row.author_user_id ||
    !input.linkedUserIds.includes(row.author_user_id)
  ) {
    throw new BulletinError("Post not found.", "not_found", 404);
  }

  if (row.status === "pending") {
    const { data: attachments } = await admin
      .from("school_bulletin_attachments")
      .select("storage_path")
      .eq("post_id", input.postId);
    const { data: deleted, error: deleteError } = await admin
      .from("school_bulletin_posts")
      .delete()
      .eq("organization_id", input.organizationId)
      .eq("id", input.postId)
      .eq("status", "pending")
      .select("id");
    if (deleteError) throw new BulletinError(deleteError.message, "delete_failed", 500);
    if ((deleted?.length ?? 0) === 0) {
      throw new BulletinError(
        "The school already reviewed this post.",
        "already_reviewed",
        409,
      );
    }
    await removeFiles(
      admin,
      (attachments ?? []).map((attachment) => String(attachment.storage_path)),
    ).catch(() => undefined);
    return { outcome: "withdrawn", postId: input.postId, title: row.title };
  }

  if (row.status === "published") {
    const { error: archiveError } = await admin
      .from("school_bulletin_posts")
      .update({ status: "archived" })
      .eq("organization_id", input.organizationId)
      .eq("id", input.postId)
      .eq("status", "published");
    if (archiveError) throw new BulletinError(archiveError.message, "update_failed", 500);
    return { outcome: "taken_down", postId: input.postId, title: row.title };
  }

  throw new BulletinError(
    row.status === "declined"
      ? "This post was declined, so it isn't on the bulletin."
      : "This post is no longer on the bulletin.",
    "not_withdrawable",
    409,
  );
}

export type BulletinReviewEdits = {
  title?: string;
  body?: string;
  audiences?: BulletinAudience[];
  programIds?: string[];
  publishedAt?: string | null;
  expiresAt?: string | null;
};

export type ReviewBulletinSubmissionInput = {
  organizationId: string;
  postId: string;
  decision: "approve" | "decline";
  declineReason?: string | null;
  edits?: BulletinReviewEdits;
  reviewerUserId: string;
  reviewerName?: string | null;
  reviewerStaffId?: string | null;
};

export function defaultCommunityExpiry(publishAt: Date): string {
  return new Date(publishAt.getTime() + COMMUNITY_POST_DEFAULT_EXPIRY_DAYS * DAY_MS).toISOString();
}

/**
 * Approve (publish or schedule) or decline a pending community post. Any edits
 * and the status flip are one conditional update (`… and status = 'pending'`), so
 * when two admins review at once, or the author withdraws first, exactly one wins
 * and the other gets 409 without changing the post.
 */
export async function reviewBulletinSubmission(
  admin: SupabaseClient,
  input: ReviewBulletinSubmissionInput,
  deps: { now?: () => Date } = {},
): Promise<AdminBulletinPost> {
  const now = deps.now?.() ?? new Date();
  const existing = await getBulletinPostForAdmin(admin, input.organizationId, input.postId);
  if (!existing) {
    throw new BulletinError(
      "This post was withdrawn by its author.",
      "withdrawn",
      409,
    );
  }
  if (existing.status !== "pending") {
    throw new BulletinError(
      "Someone already reviewed this post.",
      "already_reviewed",
      409,
    );
  }

  if (input.decision === "decline") {
    const reason = input.declineReason?.trim() || null;
    if (reason && reason.length > BULLETIN_SUBMISSION_LIMITS.declineReasonMax) {
      throw new BulletinError(
        `Keep the reason under ${BULLETIN_SUBMISSION_LIMITS.declineReasonMax} characters.`,
        "invalid_reason",
        400,
      );
    }
    return flipPendingStatus(admin, input, {
      status: "declined",
      reviewed_at: now.toISOString(),
      reviewed_by_user_id: input.reviewerUserId,
      decline_reason: reason,
    });
  }

  const edits = input.edits ?? {};
  // Validate every edit before writing anything: the edits are saved in the same
  // guarded update as the decision, so a losing reviewer changes nothing.
  const nextTitle = edits.title?.trim() ?? existing.title;
  const nextBody = edits.body !== undefined ? edits.body.trim() : existing.body;
  validatePublishableContent(nextTitle, nextBody, existing.attachments.length);

  const contentPatch: Record<string, unknown> = { title: nextTitle, body: nextBody };
  if (edits.audiences !== undefined || edits.programIds !== undefined) {
    const { audiences, programIds } = await validateAudiencesPrograms(
      admin,
      input.organizationId,
      edits.audiences ?? existing.audiences,
      edits.programIds ?? existing.programIds,
    );
    contentPatch.audiences = audiences;
    contentPatch.program_ids = programIds;
  }

  const publishAt = edits.publishedAt ? new Date(edits.publishedAt) : now;
  if (Number.isNaN(publishAt.getTime())) {
    throw new BulletinError("Choose a valid publish date.", "invalid_date", 400);
  }
  const expiresAt =
    edits.expiresAt === undefined ? defaultCommunityExpiry(publishAt) : edits.expiresAt;
  if (expiresAt && new Date(expiresAt) <= publishAt) {
    throw new BulletinError(
      "The expiry date has to be after the publish date.",
      "invalid_date",
      400,
    );
  }

  const post = await flipPendingStatus(admin, input, {
    ...contentPatch,
    status: "published",
    published_at: publishAt.toISOString(),
    expires_at: expiresAt,
    reviewed_at: now.toISOString(),
    reviewed_by_user_id: input.reviewerUserId,
    decline_reason: null,
  });

  await afterBulletinPublished(admin, {
    organizationId: input.organizationId,
    post,
    previousStatus: "pending",
    actorUserId: input.reviewerUserId,
    actorName: input.reviewerName ?? null,
    publisherStaffId: input.reviewerStaffId ?? null,
  });

  return post;
}

async function flipPendingStatus(
  admin: SupabaseClient,
  input: Pick<ReviewBulletinSubmissionInput, "organizationId" | "postId">,
  patch: Record<string, unknown>,
): Promise<AdminBulletinPost> {
  const { data, error } = await admin
    .from("school_bulletin_posts")
    .update(patch)
    .eq("organization_id", input.organizationId)
    .eq("id", input.postId)
    .eq("status", "pending")
    .select("id");
  if (error) throw new BulletinError(error.message, "update_failed", 500);
  if ((data?.length ?? 0) === 0) {
    const current = await getBulletinPostForAdmin(admin, input.organizationId, input.postId);
    throw current
      ? new BulletinError("Someone already reviewed this post.", "already_reviewed", 409)
      : new BulletinError("This post was withdrawn by its author.", "withdrawn", 409);
  }
  const post = await getBulletinPostForAdmin(admin, input.organizationId, input.postId);
  if (!post) throw new BulletinError("Bulletin post not found.", "not_found", 404);
  return post;
}
