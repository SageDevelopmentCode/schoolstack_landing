import type {
  BulletinAudience,
  BulletinPost,
  BulletinPostAuthor,
  BulletinSubmissionAudience,
  BulletinSubmitterKind,
} from "./types";
import { normalizeBulletinAudiences, normalizeBulletinProgramIds } from "./mappers";

export type BulletinViewerScope =
  | { viewer: "parent"; mode: "main_portal" }
  | { viewer: "parent"; mode: "program_portal"; programId: string }
  | { viewer: "teacher" };

export function isBulletinPostActive(post: Pick<BulletinPost, "status" | "publishedAt" | "expiresAt">, now = new Date()): boolean {
  if (post.status !== "published") return false;

  if (post.publishedAt) {
    const publishedAt = new Date(post.publishedAt);
    if (publishedAt > now) return false;
  }

  if (post.expiresAt) {
    const expiresAt = new Date(post.expiresAt);
    if (expiresAt <= now) return false;
  }

  return true;
}

function hasAudience(
  audiences: BulletinAudience[],
  audience: BulletinAudience,
): boolean {
  return audiences.includes(audience);
}

export function postVisibleToViewer(
  post: Pick<BulletinPost, "audiences" | "programIds">,
  scope: BulletinViewerScope,
): boolean {
  const audiences = normalizeBulletinAudiences(post.audiences);
  const programIds = normalizeBulletinProgramIds(post.programIds);

  if (scope.viewer === "teacher") {
    return hasAudience(audiences, "school_wide") || hasAudience(audiences, "teachers");
  }

  if (hasAudience(audiences, "school_wide")) return true;

  if (hasAudience(audiences, "parents")) {
    if (programIds.length === 0) {
      if (scope.mode === "main_portal") return true;
    } else if (
      scope.mode === "program_portal" &&
      programIds.includes(scope.programId)
    ) {
      return true;
    }
  }

  if (
    hasAudience(audiences, "program") &&
    scope.mode === "program_portal" &&
    programIds.length > 0 &&
    programIds.includes(scope.programId)
  ) {
    return true;
  }

  return false;
}

export function filterBulletinPostsForViewer(
  posts: BulletinPost[],
  scope: BulletinViewerScope,
  now = new Date(),
): BulletinPost[] {
  return posts.filter(
    (post) => isBulletinPostActive(post, now) && postVisibleToViewer(post, scope),
  );
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** PostgREST `or` filter matching {@link postVisibleToViewer} (for published-post queries). */
export function bulletinViewerAudienceOrFilter(scope: BulletinViewerScope): string {
  if (scope.viewer === "teacher") {
    return "audiences.cs.{school_wide},audiences.cs.{teachers}";
  }

  if (scope.mode === "main_portal") {
    return "audiences.cs.{school_wide},and(audiences.cs.{parents},program_ids.eq.{})";
  }

  const programId = scope.programId.trim();
  if (!UUID_PATTERN.test(programId)) {
    throw new Error("Invalid program id for bulletin audience filter.");
  }

  return [
    "audiences.cs.{school_wide}",
    `and(audiences.cs.{parents},program_ids.cs.{${programId}})`,
    `and(audiences.cs.{program},program_ids.cs.{${programId}})`,
  ].join(",");
}

export function applyBulletinViewerAudienceFilters<
  T extends {
    or(filter: string): T;
  },
>(query: T, scope: BulletinViewerScope): T {
  return query.or(bulletinViewerAudienceOrFilter(scope));
}

export function parentMainPortalBulletinScope(): BulletinViewerScope {
  return { viewer: "parent", mode: "main_portal" };
}

export function parentProgramPortalBulletinScope(programId: string): BulletinViewerScope {
  return { viewer: "parent", mode: "program_portal", programId };
}

export function teacherBulletinScope(): BulletinViewerScope {
  return { viewer: "teacher" };
}

const AUDIENCE_LABELS: Record<BulletinAudience, string> = {
  school_wide: "School-wide",
  parents: "All families",
  teachers: "Teachers only",
  program: "Program families",
};

export function formatBulletinAudiencesLabel(
  audiences: BulletinAudience[],
  programNameById: ReadonlyMap<string, string>,
  programIds: string[] = [],
): string {
  const normalizedAudiences = normalizeBulletinAudiences(audiences);
  const normalizedProgramIds = normalizeBulletinProgramIds(programIds);
  const parts: string[] = [];

  for (const audience of normalizedAudiences) {
    if (audience === "parents" && normalizedProgramIds.length > 0) {
      for (const programId of normalizedProgramIds) {
        parts.push(`${programNameById.get(programId) ?? "Program"} families`);
      }
      continue;
    }

    if (audience === "program") {
      if (normalizedProgramIds.length === 0) {
        parts.push(AUDIENCE_LABELS.program);
      } else {
        for (const programId of normalizedProgramIds) {
          parts.push(`${programNameById.get(programId) ?? "Program"} families`);
        }
      }
      continue;
    }

    parts.push(AUDIENCE_LABELS[audience]);
  }

  return parts.length > 0 ? parts.join(" · ") : "School-wide";
}

/** @deprecated Use formatBulletinAudiencesLabel */
export function formatBulletinAudienceLabel(
  audience: BulletinAudience,
  programNameById: ReadonlyMap<string, string>,
  programId?: string,
): string {
  return formatBulletinAudiencesLabel(
    [audience],
    programNameById,
    programId ? [programId] : [],
  );
}

export function resolveBulletinDisplayStatus(
  post: Pick<BulletinPost, "status" | "publishedAt" | "expiresAt">,
  now = new Date(),
) {
  if (post.status === "pending") return "pending" as const;
  if (post.status === "declined") return "declined" as const;
  if (post.status === "archived") return "archived" as const;
  if (post.status === "draft") return "draft" as const;

  if (post.publishedAt) {
    const publishedAt = new Date(post.publishedAt);
    if (publishedAt > now) return "scheduled" as const;
  }

  if (post.expiresAt) {
    const expiresAt = new Date(post.expiresAt);
    if (expiresAt <= now) return "expired" as const;
  }

  if (post.status === "published") return "active" as const;
  return "draft" as const;
}

export function audiencesIncludeProgramTargeting(audiences: BulletinAudience[]): boolean {
  const normalized = normalizeBulletinAudiences(audiences);
  return normalized.includes("parents") || normalized.includes("program");
}

export function programSelectionRequired(audiences: BulletinAudience[]): boolean {
  return normalizeBulletinAudiences(audiences).includes("program");
}

function hasBulletinAudience(
  audiences: BulletinAudience[],
  audience: BulletinAudience,
): boolean {
  return audiences.includes(audience);
}

export function bulletinNotifiesParents(audiences: BulletinAudience[]): boolean {
  const normalized = normalizeBulletinAudiences(audiences);
  return (
    hasBulletinAudience(normalized, "school_wide") ||
    hasBulletinAudience(normalized, "parents") ||
    hasBulletinAudience(normalized, "program")
  );
}

export function bulletinNotifiesStaff(audiences: BulletinAudience[]): boolean {
  const normalized = normalizeBulletinAudiences(audiences);
  return (
    hasBulletinAudience(normalized, "school_wide") ||
    hasBulletinAudience(normalized, "teachers")
  );
}

export function bulletinParentProgramFilter(
  audiences: BulletinAudience[],
  programIds: string[],
): string[] {
  const normalized = normalizeBulletinAudiences(audiences);
  const normalizedProgramIds = normalizeBulletinProgramIds(programIds);

  if (hasBulletinAudience(normalized, "school_wide")) {
    return [];
  }

  if (
    hasBulletinAudience(normalized, "parents") ||
    hasBulletinAudience(normalized, "program")
  ) {
    return normalizedProgramIds;
  }

  return [];
}

export function isCommunityBulletinPost(post: Pick<BulletinPost, "author">): boolean {
  return Boolean(post.author);
}

/** "By Sarah M. · Parent". Empty for admin posts (no byline). */
export function formatBulletinByline(author: BulletinPostAuthor | undefined | null): string {
  if (!author?.name.trim()) return "";
  const role = author.roleLabel.trim();
  return role ? `By ${author.name.trim()} · ${role}` : `By ${author.name.trim()}`;
}

export const BULLETIN_SUBMISSION_AUDIENCE_OPTIONS: Record<
  BulletinSubmitterKind,
  { value: BulletinSubmissionAudience; label: string; description: string }[]
> = {
  family: [
    { value: "families", label: "Families", description: "Other families at the school" },
    { value: "everyone", label: "Families and staff", description: "Families, teachers and staff" },
  ],
  staff: [
    { value: "everyone", label: "Everyone", description: "Families, teachers and staff" },
    { value: "families", label: "Families", description: "Families only" },
    { value: "staff", label: "Staff only", description: "Teachers and staff" },
  ],
};

export function defaultBulletinSubmissionAudience(
  kind: BulletinSubmitterKind,
): BulletinSubmissionAudience {
  return kind === "family" ? "families" : "everyone";
}

/**
 * Maps what a submitter picked to stored audiences. A family posting from a
 * program portal targets that program's families (the post is only visible in
 * that portal, same as admin program posts).
 */
export function resolveBulletinSubmissionAudiences(input: {
  kind: BulletinSubmitterKind;
  audience: BulletinSubmissionAudience;
  programId?: string | null;
}): { audiences: BulletinAudience[]; programIds: string[] } {
  const allowed = BULLETIN_SUBMISSION_AUDIENCE_OPTIONS[input.kind].map((o) => o.value);
  const audience = allowed.includes(input.audience)
    ? input.audience
    : defaultBulletinSubmissionAudience(input.kind);
  const programId = input.programId?.trim() || null;

  if (audience === "staff") return { audiences: ["teachers"], programIds: [] };
  if (audience === "everyone") {
    if (input.kind === "family" && programId) {
      return { audiences: ["parents", "teachers"], programIds: [programId] };
    }
    return { audiences: ["school_wide"], programIds: [] };
  }
  if (input.kind === "family" && programId) {
    return { audiences: ["parents"], programIds: [programId] };
  }
  return { audiences: ["parents"], programIds: [] };
}

/** From already plan-applied features (e.g. `fetchOrganizationWithSettings`). */
export function bulletinSubmissionsEnabledInFeatures(
  features: {
    admin?: { bulletin?: boolean } | null;
    bulletin_family_submissions?: unknown;
    bulletin_staff_submissions?: unknown;
  },
  kind: BulletinSubmitterKind,
): boolean {
  if (!features.admin?.bulletin) return false;
  return kind === "family"
    ? features.bulletin_family_submissions === true
    : features.bulletin_staff_submissions === true;
}
