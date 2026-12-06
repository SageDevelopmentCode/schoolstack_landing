import { NextResponse } from "next/server";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { resolveFamilyBulletinAuthor } from "@/lib/school-bulletin/bulletin-author";
import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import {
  buildBulletinSubmissionsPayload,
  handleBulletinSubmissionPost,
} from "@/lib/school-bulletin/submission-route-handlers";
import { loadBulletinSubmissionGate } from "@/lib/school-bulletin/submission-settings";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/bulletin-submissions";

/** "Your posts": this family member's bulletin posts + whether they can send one. */
export const GET = withParentPortalRoute(
  {
    route: ROUTE,
    programScope: "optional",
    fallbackErrorMessage: "Failed to load your bulletin posts.",
  },
  async ({ request, organizationId, access, user }) => {
    try {
      const admin = createAdminClient();
      const gate = await loadBulletinSubmissionGate(admin, organizationId);
      const linkedUserIds =
        access.link.memberUserIds.length > 0 ? access.link.memberUserIds : [user.id];
      const payload = await buildBulletinSubmissionsPayload(admin, {
        organizationId,
        gate,
        kind: "family",
        linkedUserIds,
      });
      return NextResponse.json(payload);
    } catch (error) {
      return bulletinRouteError(ROUTE, request, error, "Failed to load your bulletin posts.");
    }
  },
);

/**
 * Send a bulletin post for admin review. Multipart: organizationId, programId?,
 * title, body, audience ("families" | "everyone"), files[].
 */
export const POST = withParentPortalRoute(
  {
    route: ROUTE,
    organizationFrom: "body",
    programScope: "optional",
    fallbackErrorMessage: "Your post wasn't sent. Please try again.",
  },
  async ({ request, organizationId, programId, access, user, formData }) => {
    try {
      const admin = createAdminClient();
      const gate = await loadBulletinSubmissionGate(admin, organizationId);
      const author = await resolveFamilyBulletinAuthor(admin, {
        organizationId,
        userId: user.id,
        linkedUserIds: access.link.memberUserIds,
        familyIds: access.familyIds,
        fallbackEmail: user.email,
      });
      return handleBulletinSubmissionPost({
        route: ROUTE,
        request,
        admin,
        organizationId,
        gate,
        author,
        formData,
        programId,
      });
    } catch (error) {
      return bulletinRouteError(ROUTE, request, error, "Your post wasn't sent. Please try again.");
    }
  },
);
