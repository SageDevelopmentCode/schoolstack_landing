import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { resolveFamilyBulletinAuthor } from "@/lib/school-bulletin/bulletin-author";
import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import { handleBulletinSubmissionWithdraw } from "@/lib/school-bulletin/submission-route-handlers";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/bulletin-submissions/[postId]";

/** Withdraw a pending post, or take down your own live post. */
export const DELETE = withParentPortalRoute<undefined, { postId: string }>(
  {
    route: ROUTE,
    fallbackErrorMessage: "Couldn't remove your post. Please try again.",
  },
  async ({ request, organizationId, access, user, params }) => {
    try {
      const admin = createAdminClient();
      const author = await resolveFamilyBulletinAuthor(admin, {
        organizationId,
        userId: user.id,
        linkedUserIds: access.link.memberUserIds,
        familyIds: access.familyIds,
        fallbackEmail: user.email,
      });
      return handleBulletinSubmissionWithdraw({
        route: ROUTE,
        request,
        admin,
        organizationId,
        postId: params.postId,
        author,
      });
    } catch (error) {
      return bulletinRouteError(ROUTE, request, error, "Couldn't remove your post. Please try again.");
    }
  },
);
