export type BulletinPostStatus = 'draft' | 'pending' | 'published' | 'declined' | 'archived';

/** Community byline; only on posts a family or staff member wrote. */
export type BulletinPostAuthor = {
  kind: 'family' | 'staff';
  name: string;
  roleLabel: string;
};

export type BulletinAudience = 'school_wide' | 'parents' | 'teachers' | 'program';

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
  createdAt: string;
  updatedAt: string;
  attachments: BulletinAttachment[];
  author?: BulletinPostAuthor;
};

export type BulletinPostDisplayStatus =
  | 'draft'
  | 'pending'
  | 'declined'
  | 'scheduled'
  | 'active'
  | 'expired'
  | 'archived';

export type ProgramOption = {
  id: string;
  name: string;
};

export type SaveBulletinPostInput = {
  title: string;
  body: string;
  audiences: BulletinAudience[];
  programIds: string[];
  status: BulletinPostStatus;
  publishedAt: string | null;
  expiresAt: string | null;
};

export type StagedBulletinFile = {
  uri: string;
  name: string;
  mimeType: string | null;
  size: number | null;
};

/** When a community post was sent and reviewed (admin views). */
export type BulletinSubmissionMeta = {
  submittedAt: string;
  reviewedAt?: string;
  declineReason?: string;
};

export type AdminBulletinPost = BulletinPost & {
  submission?: BulletinSubmissionMeta;
};

/** Community posts for review: waiting now, and reviewed in the last 30 days. */
export type BulletinSubmissionsSnapshot = {
  pending: AdminBulletinPost[];
  recent: AdminBulletinPost[];
};

/** Who can send bulletin posts for review. */
export type BulletinSubmissionSettings = {
  familySubmissions: boolean;
  staffSubmissions: boolean;
};

export type BulletinSubmissionSettingKey = keyof BulletinSubmissionSettings;

/** Changes an admin makes while approving (only the fields that changed). */
export type BulletinReviewEdits = Partial<{
  title: string;
  body: string;
  audiences: BulletinAudience[];
  programIds: string[];
  publishedAt: string | null;
  expiresAt: string | null;
}>;

/** Who is sending a community post. */
export type BulletinSubmitterKind = 'family' | 'staff';

/**
 * What a submitter picks. Families: `families` | `everyone`.
 * Staff: `everyone` | `families` | `staff`.
 */
export type BulletinSubmissionAudience = 'families' | 'everyone' | 'staff';

/** A post as its own author sees it in "Your posts". */
export type MyBulletinSubmission = BulletinPost & {
  submission: BulletinSubmissionMeta;
};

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
