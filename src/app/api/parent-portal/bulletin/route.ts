import { NextResponse } from "next/server";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import { loadBulletinSubmissionGate } from "@/lib/school-bulletin/submission-settings";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/bulletin";

/** Every active bulletin post this family can see (Home only carries the latest 3). */
export const GET = withParentPortalRoute(
  {
    route: ROUTE,
    programScope: "optional",
    fallbackErrorMessage: "Failed to load the bulletin.",
  },
  async ({ request, supabase, organizationId, programId }) => {
    try {
      const admin = createAdminClient();
      const gate = await loadBulletinSubmissionGate(admin, organizationId);
      const posts = await loadHomeBulletinPosts({
        supabase,
        signedUrlClient: admin,
        organizationId,
        bulletinEnabled: gate.bulletinEnabled,
        viewer: "parent",
        programId: programId ?? undefined,
        limit: 50,
      });
      return NextResponse.json({ posts });
    } catch (error) {
      return bulletinRouteError(ROUTE, request, error, "Failed to load the bulletin.");
    }
  },
);
