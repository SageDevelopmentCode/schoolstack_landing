import {
  audiencesIncludeProgramTargeting,
  dateFromDateTimeLocalValue,
  programSelectionRequired,
} from "@/lib/school-bulletin/bulletin-audience";
import type {
  AdminBulletinPost,
  BulletinAudience,
  BulletinReviewEdits,
} from "@/lib/school-bulletin/types";

/*
 * Review rules for a community post (mirror of web `BulletinReviewSheet`):
 * what the admin may change before approving, the checks, and the edits sent
 * (only fields that changed). Pure so it can be tested.
 */

export const REVIEW_TITLE_MAX = 120;
export const REVIEW_BODY_MAX = 4000;
export const REVIEW_REASON_MAX = 500;
export const COMMUNITY_POST_DEFAULT_EXPIRY_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export type BulletinReviewDraft = {
  title: string;
  body: string;
  audiences: BulletinAudience[];
  programIds: string[];
  scheduleOn: boolean;
  /** `YYYY-MM-DDTHH:mm` local, '' when not picked. */
  publishAt: string;
  expiryOn: boolean;
  /** '' = the default (14 days after it goes out). */
  expiresAt: string;
};

export function initialReviewDraft(
  post: AdminBulletinPost,
): BulletinReviewDraft {
  return {
    title: post.title,
    body: post.body,
    audiences: post.audiences,
    programIds: post.programIds,
    scheduleOn: false,
    publishAt: "",
    expiryOn: true,
    expiresAt: "",
  };
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((value) => set.has(value));
}

export type BulletinReviewEvaluation = {
  publishDate: Date | null;
  /** When it would come down (`null` = stays until archived). */
  expiryDate: Date | null;
  usesDefaultExpiry: boolean;
  errors: {
    title: string | null;
    body: string | null;
    schedule: string | null;
    expiry: string | null;
    programs: string | null;
  };
  /** First problem, or `null` when it can be approved. */
  formError: string | null;
  contentChanged: boolean;
  /** Anything to lose on close (edits, timing or a decline note). */
  dirty: boolean;
  edits: BulletinReviewEdits;
  approveLabel: "Approve & publish" | "Approve & schedule";
};

export function evaluateReviewDraft(
  post: AdminBulletinPost,
  draft: BulletinReviewDraft,
  now: number,
  declineReason = "",
): BulletinReviewEvaluation {
  const publishDate = draft.scheduleOn
    ? dateFromDateTimeLocalValue(draft.publishAt)
    : null;
  const effectivePublish = publishDate ?? new Date(now);
  const defaultExpiry = new Date(
    effectivePublish.getTime() + COMMUNITY_POST_DEFAULT_EXPIRY_DAYS * DAY_MS,
  );
  const pickedExpiry = draft.expiryOn
    ? dateFromDateTimeLocalValue(draft.expiresAt)
    : null;
  const expiryDate = draft.expiryOn ? (pickedExpiry ?? defaultExpiry) : null;

  const title = draft.title.trim();
  const errors = {
    title: !title
      ? "Add a title."
      : title.length > REVIEW_TITLE_MAX
        ? `Keep it under ${REVIEW_TITLE_MAX} characters.`
        : null,
    body:
      draft.body.length > REVIEW_BODY_MAX
        ? `Keep it under ${REVIEW_BODY_MAX.toLocaleString("en-US")} characters.`
        : null,
    schedule:
      draft.scheduleOn && !publishDate
        ? "Pick when it should go out."
        : publishDate && publishDate.getTime() <= now
          ? "Pick a time in the future."
          : null,
    expiry:
      expiryDate && expiryDate <= effectivePublish
        ? "The expiry has to be after it goes out."
        : null,
    programs:
      programSelectionRequired(draft.audiences) && draft.programIds.length === 0
        ? "Choose at least one program."
        : null,
  };
  const formError =
    errors.title ??
    errors.body ??
    errors.schedule ??
    errors.expiry ??
    errors.programs;

  const audiencesChanged =
    !sameSet(draft.audiences, post.audiences) ||
    !sameSet(draft.programIds, post.programIds);
  const contentChanged =
    title !== post.title.trim() ||
    draft.body.trim() !== post.body.trim() ||
    audiencesChanged;
  const timingChanged =
    draft.scheduleOn || !draft.expiryOn || Boolean(draft.expiresAt);

  const edits: BulletinReviewEdits = {};
  if (title !== post.title.trim()) edits.title = title;
  if (draft.body.trim() !== post.body.trim()) edits.body = draft.body.trim();
  if (audiencesChanged) {
    edits.audiences = draft.audiences;
    edits.programIds = audiencesIncludeProgramTargeting(draft.audiences)
      ? draft.programIds
      : [];
  }
  if (publishDate) edits.publishedAt = publishDate.toISOString();
  if (!draft.expiryOn) edits.expiresAt = null;
  else if (pickedExpiry) edits.expiresAt = pickedExpiry.toISOString();

  return {
    publishDate,
    expiryDate,
    usesDefaultExpiry: draft.expiryOn && !pickedExpiry,
    errors,
    formError,
    contentChanged,
    dirty: contentChanged || timingChanged || declineReason.trim().length > 0,
    edits,
    approveLabel: publishDate ? "Approve & schedule" : "Approve & publish",
  };
}

/** Adds or removes an audience; never leaves none. Drops programs when nothing targets them. */
export function toggleReviewAudience(
  draft: BulletinReviewDraft,
  audience: BulletinAudience,
): BulletinReviewDraft {
  const has = draft.audiences.includes(audience);
  if (has && draft.audiences.length === 1) return draft;
  const audiences = has
    ? draft.audiences.filter((value) => value !== audience)
    : [...draft.audiences, audience];
  return {
    ...draft,
    audiences,
    programIds: audiencesIncludeProgramTargeting(audiences)
      ? draft.programIds
      : [],
  };
}

/** Header status line, built only from data: "3 live · 2 waiting for review". */
export function bulletinStatusLine(livePosts: number, pending: number): string {
  const parts = [livePosts === 1 ? "1 post live" : `${livePosts} posts live`];
  if (pending > 0) parts.push(`${pending} waiting for review`);
  return parts.join(" · ");
}
