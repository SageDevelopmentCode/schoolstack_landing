import type {
  AdminBulletinPost,
  BulletinAttachment,
  BulletinAudience,
  BulletinAuthorKind,
  BulletinPost,
  BulletinPostAuthor,
  BulletinPostStatus,
  BulletinSubmissionMeta,
} from "./types";

/**
 * Full post select for service-role reads only (admin, submissions, notifications).
 * Reader sessions (parents, staff) are not granted the author id / review columns:
 * use BULLETIN_VIEWER_POST_SELECT with a user-scoped client.
 */
export const BULLETIN_POST_SELECT = `
  id,
  organization_id,
  title,
  body,
  status,
  audiences,
  program_ids,
  published_at,
  expires_at,
  created_by,
  created_at,
  updated_at,
  author_kind,
  author_user_id,
  author_guardian_id,
  author_family_id,
  author_staff_member_id,
  author_display_name,
  author_role_label,
  submitted_at,
  reviewed_at,
  reviewed_by_user_id,
  decline_reason
`;

/**
 * Public columns parents and staff may read with their own session. Must match the
 * column grant in supabase/migrations/20261183_bulletin_private_author_columns.sql:
 * selecting any other column (or `*`) as a reader fails with "permission denied".
 */
export const BULLETIN_VIEWER_POST_SELECT = `
  id,
  organization_id,
  title,
  body,
  status,
  audiences,
  program_ids,
  published_at,
  expires_at,
  created_by,
  created_at,
  updated_at,
  author_kind,
  author_display_name,
  author_role_label
`;

export type BulletinPostRow = {
  id: string;
  organization_id: string;
  title: string;
  body: string;
  status: BulletinPostStatus;
  audiences: BulletinAudience[] | null;
  program_ids: string[] | null;
  published_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /** Optional so rows from older selects / fixtures still map (treated as admin). */
  author_kind?: BulletinAuthorKind | null;
  author_user_id?: string | null;
  author_guardian_id?: string | null;
  author_family_id?: string | null;
  author_staff_member_id?: string | null;
  author_display_name?: string | null;
  author_role_label?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by_user_id?: string | null;
  decline_reason?: string | null;
};

export type BulletinAttachmentRow = {
  id: string;
  post_id: string;
  organization_id: string;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

const VALID_AUDIENCES: BulletinAudience[] = [
  "school_wide",
  "parents",
  "teachers",
  "program",
];

export function normalizeBulletinAudiences(
  audiences: BulletinAudience[] | null | undefined,
): BulletinAudience[] {
  if (!audiences?.length) return ["school_wide"];
  const unique = [...new Set(audiences.filter((value) => VALID_AUDIENCES.includes(value)))];
  return unique.length > 0 ? unique : ["school_wide"];
}

export function normalizeBulletinProgramIds(
  programIds: string[] | null | undefined,
): string[] {
  if (!programIds?.length) return [];
  return [...new Set(programIds.map((id) => String(id)).filter(Boolean))];
}

export function mapBulletinAttachmentRow(row: BulletinAttachmentRow): BulletinAttachment {
  return {
    id: String(row.id),
    fileName: String(row.file_name),
    storagePath: String(row.storage_path),
    mimeType: typeof row.mime_type === "string" ? row.mime_type : null,
    sizeBytes: row.size_bytes != null ? Number(row.size_bytes) : null,
  };
}

export function mapBulletinPostRow(
  row: BulletinPostRow,
  attachments: BulletinAttachment[] = [],
  programNames: string[] = [],
): BulletinPost {
  const programIds = normalizeBulletinProgramIds(row.program_ids);

  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    title: String(row.title),
    body: String(row.body ?? ""),
    status: row.status,
    audiences: normalizeBulletinAudiences(row.audiences),
    programIds,
    programNames: programNames.length > 0 ? programNames : undefined,
    publishedAt: row.published_at ?? undefined,
    expiresAt: row.expires_at ?? undefined,
    createdBy: row.created_by ? String(row.created_by) : undefined,
    author: mapBulletinPostAuthor(row),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    attachments,
  };
}

export function isCommunityBulletinRow(
  row: Pick<BulletinPostRow, "author_kind">,
): boolean {
  return row.author_kind === "family" || row.author_kind === "staff";
}

/** Public byline only: ids (user, guardian, family, staff) never leave the server. */
export function mapBulletinPostAuthor(
  row: Pick<BulletinPostRow, "author_kind" | "author_display_name" | "author_role_label">,
): BulletinPostAuthor | undefined {
  if (row.author_kind !== "family" && row.author_kind !== "staff") return undefined;
  const name = row.author_display_name?.trim();
  if (!name) return undefined;
  const roleLabel =
    row.author_role_label?.trim() || (row.author_kind === "family" ? "Parent" : "Staff");
  return { kind: row.author_kind, name, roleLabel };
}

export function mapBulletinSubmissionMeta(
  row: Pick<BulletinPostRow, "author_kind" | "submitted_at" | "reviewed_at" | "decline_reason" | "created_at">,
): BulletinSubmissionMeta | undefined {
  if (!isCommunityBulletinRow(row)) return undefined;
  return {
    submittedAt: String(row.submitted_at ?? row.created_at),
    reviewedAt: row.reviewed_at ?? undefined,
    declineReason: row.decline_reason?.trim() || undefined,
  };
}

export function mapAdminBulletinPostRow(
  row: BulletinPostRow,
  attachments: BulletinAttachment[] = [],
  programNames: string[] = [],
): AdminBulletinPost {
  const post = mapBulletinPostRow(row, attachments, programNames);
  const submission = mapBulletinSubmissionMeta(row);
  return submission ? { ...post, submission } : post;
}
