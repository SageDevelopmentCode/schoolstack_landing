import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getFamilyPreviewGuardianUserId } from "@/lib/admissions/family-preview-access";
import { resolvePortalAccountMemberUserIds } from "@/lib/auth/portal-account-link-context";
import { listMyBulletinSubmissions } from "./submissions";
import type { MyBulletinSubmission } from "./types";

/**
 * Staff preview of a family's Home: the previewed guardian's own bulletin posts
 * ("Your posts"), including linked logins. Same list the live parent portal
 * returns. Empty when that guardian has no login. Read-only.
 */
export async function loadFamilyPreviewBulletinSubmissions(input: {
  admin: SupabaseClient;
  organizationId: string;
  familyId: string;
  previewGuardianId?: string | null;
}): Promise<MyBulletinSubmission[]> {
  const userId = await getFamilyPreviewGuardianUserId(
    input.admin,
    input.organizationId,
    input.familyId,
    input.previewGuardianId,
  );
  if (!userId) return [];

  const linkedUserIds = await resolvePortalAccountMemberUserIds(
    input.admin,
    input.organizationId,
    userId,
  );

  return listMyBulletinSubmissions(input.admin, {
    organizationId: input.organizationId,
    authorKind: "family",
    linkedUserIds,
  });
}
