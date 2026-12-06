import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import { handleBulletinSubmissionWithdraw } from "@/lib/school-bulletin/submission-route-handlers";
import {
  requireStaffAuthor,
  requireTeacherBulletinRequest,
} from "@/lib/school-bulletin/teacher-bulletin-auth";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/teacher-portal/bulletin-submissions/[postId]";

type RouteContext = { params: Promise<{ postId: string }> };

/** Withdraw a pending post, or take down your own live post. */
export async function DELETE(request: Request, context: RouteContext) {
  const { postId } = await context.params;
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
  try {
    const ctx = await requireTeacherBulletinRequest(ROUTE, request, organizationId);
    if (ctx instanceof Response) return ctx;
    return handleBulletinSubmissionWithdraw({
      route: ROUTE,
      request,
      admin: createAdminClient(),
      organizationId,
      postId,
      author: requireStaffAuthor(ctx.author),
    });
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Couldn't remove your post. Please try again.");
  }
}
