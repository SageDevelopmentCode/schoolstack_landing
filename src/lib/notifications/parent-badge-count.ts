import type { SupabaseClient } from "@supabase/supabase-js";
import { getParentMessagesUnreadCountForUser } from "@/lib/messages/unread-count-api";
import { fetchOrganizationWithSettingsForClient } from "@/lib/organization-settings/fetch";
import { isParentFeatureEnabled } from "@/lib/organization-settings/parent-routes";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { loadParentNewForYou } from "@/lib/parent-portal/parent-new-for-you";
import { parentMainPortalBulletinScope } from "@/lib/school-bulletin/bulletin-audience";
import { listActiveBulletinPostsForViewer } from "@/lib/school-bulletin/posts-home";

/**
 * The number on the parent app icon: unread messages plus the bulletin posts and newsletters the
 * parent has not opened (the Home "New for you" items). Sent with every parent push and read by
 * the app whenever it comes to the foreground, so the badge clears as things are read.
 */

/** Same cap as the Home bulletin feed, so the badge only counts posts the Home can open. */
const HOME_BULLETIN_LIMIT = 3;

/** Bulletin posts and newsletters the parent has not opened (no item cap). */
export async function countParentUnreadContent(
  admin: SupabaseClient,
  input: {
    userId: string;
    organizationId: string;
    features: OrganizationFeatures;
    now?: Date;
  },
): Promise<number> {
  const bulletinEnabled = Boolean(input.features.admin?.bulletin);
  const newslettersEnabled = isParentFeatureEnabled(input.features, "newsletters");
  if (!bulletinEnabled && !newslettersEnabled) return 0;

  const newForYou = await loadParentNewForYou({
    admin,
    userId: input.userId,
    organizationId: input.organizationId,
    bulletinPosts: bulletinEnabled
      ? listActiveBulletinPostsForViewer(
          admin,
          input.organizationId,
          parentMainPortalBulletinScope(),
          HOME_BULLETIN_LIMIT,
        )
      : [],
    newslettersEnabled,
    now: input.now,
    limit: Number.MAX_SAFE_INTEGER,
  });
  return newForYou.items.length;
}

export type ParentBadgeCountDeps = {
  loadOrganization?: typeof fetchOrganizationWithSettingsForClient;
  countMessages?: typeof getParentMessagesUnreadCountForUser;
  countContent?: typeof countParentUnreadContent;
};

/**
 * Badge for a push to a parent who has already been resolved as a recipient (enrolled guardian),
 * so there is no access check here. Returns null on any failure: the push still goes out, just
 * without a badge number.
 */
export async function getParentBadgeCountForPush(
  admin: SupabaseClient,
  input: { userId: string; organizationId: string; organizationSlug: string },
  deps: ParentBadgeCountDeps = {},
): Promise<number | null> {
  const loadOrganization = deps.loadOrganization ?? fetchOrganizationWithSettingsForClient;
  const countMessages = deps.countMessages ?? getParentMessagesUnreadCountForUser;
  const countContent = deps.countContent ?? countParentUnreadContent;

  try {
    const org = await loadOrganization(admin, input.organizationSlug);
    if (!org || org.id !== input.organizationId) return null;

    const [messages, content] = await Promise.all([
      countMessages(admin, input.organizationId, input.userId, org.name),
      countContent(admin, {
        userId: input.userId,
        organizationId: input.organizationId,
        features: org.features,
      }),
    ]);
    return Math.max(0, messages) + Math.max(0, content);
  } catch {
    return null;
  }
}
