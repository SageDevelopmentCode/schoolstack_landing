/**
 * `pending` and `declined` only exist for community posts (families / staff)
 * waiting for, or turned down in, admin review. Readers only ever see `published`.
 */
export type BulletinPostStatus =
  | "draft"
  | "pending"
  | "published"
  | "declined"
  | "archived";

export type BulletinAuthorKind = "admin" | "family" | "staff";

/** Byline for community posts ("By Sarah M. · Parent"). Admin posts have none. */
export type BulletinPostAuthor = {
  kind: "family" | "staff";
  name: string;
  roleLabel: string;
};

export type BulletinAudience = "school_wide" | "parents" | "teachers" | "program";

export type BulletinAttachment = {
  id: string;
  fileName: string;
  storagePath: string;
  mimeType: string | null;
  sizeBytes: number | null;
  downloadUrl?: string;
};

export type BulletinPost = {
  id: string;
  organizationId: string;
  title: string;
  body: string;
  status: BulletinPostStatus;
  audiences: BulletinAudience[];
  programIds: string[];
  programNames?: string[];
  publishedAt?: string;
  expiresAt?: string;
  createdBy?: string;
  /** Present only on community posts; built from name snapshots, never ids. */
  author?: BulletinPostAuthor;
  createdAt: string;
  updatedAt: string;
  attachments: BulletinAttachment[];
};

/** Review bookkeeping for a community post (admin and author views only). */
export type BulletinSubmissionMeta = {
  submittedAt: string;
  reviewedAt?: string;
  declineReason?: string;
};

export type AdminBulletinPost = BulletinPost & {
  submission?: BulletinSubmissionMeta;
};

export type BulletinSubmissionsSnapshot = {
  pending: AdminBulletinPost[];
  /** Community posts reviewed in the last 30 days (published or declined). */
  recent: AdminBulletinPost[];
};

export type BulletinSubmissionSettings = {
  familySubmissions: boolean;
  staffSubmissions: boolean;
};

/** A post as its own author sees it in "Your posts". */
export type MyBulletinSubmission = BulletinPost & {
  submission: BulletinSubmissionMeta;
};

export type BulletinSubmitterKind = "family" | "staff";

/** GET …/bulletin-submissions: "Your posts" plus whether this person can send one. */
export type BulletinSubmissionsPayload = {
  enabled: boolean;
  canSubmit: boolean;
  posts: MyBulletinSubmission[];
  limits: {
    maxPending: number;
    pending: number;
    maxAttachments: number;
    maxBytes: number;
    titleMax: number;
    bodyMax: number;
  };
};

/**
 * What a submitter picks. Families: `families` | `everyone`.
 * Staff: `everyone` | `families` | `staff`.
 */
export type BulletinSubmissionAudience = "families" | "everyone" | "staff";

export type BulletinPostDisplayStatus =
  | "pending"
  | "declined"
  | "draft"
  | "scheduled"
  | "active"
  | "expired"
  | "archived";

export type CreateBulletinPostInput = {
  organizationId: string;
  title: string;
  body?: string;
  audiences: BulletinAudience[];
  programIds?: string[];
  status?: BulletinPostStatus;
  publishedAt?: string | null;
  expiresAt?: string | null;
  createdBy?: string | null;
  /** Auth user id of the admin, for the activity log. */
  actorUserId?: string | null;
};

export type UpdateBulletinPostInput = {
  organizationId: string;
  postId: string;
  title?: string;
  body?: string;
  audiences?: BulletinAudience[];
  programIds?: string[];
  status?: BulletinPostStatus;
  publishedAt?: string | null;
  expiresAt?: string | null;
  /** Auth user id of the admin, for the activity log. */
  actorUserId?: string | null;
};

export type ProgramOption = {
  id: string;
  name: string;
};
