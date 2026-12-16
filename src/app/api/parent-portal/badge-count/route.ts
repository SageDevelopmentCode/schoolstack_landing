import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { getParentMessagesUnreadCount } from "@/lib/messages/unread-count-api";
import { countParentUnreadContent } from "@/lib/notifications/parent-badge-count";
import { fetchOrganizationWithSettingsForClient } from "@/lib/organization-settings/fetch";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/badge-count";

/**
 * The number for the parent app icon badge: unread messages plus unopened bulletin posts and
 * newsletters (same rule as the badge sent with each parent push).
 */
export const GET = withParentPortalRoute(
  {
    route: ROUTE,
    // The badge answers 0 for a user without enrolled access instead of failing.
    enforceAccess: false,
    missingOrganizationMessage: "organizationId and slug are required.",
    fallbackErrorMessage: "Failed to load badge count.",
  },
  async ({ request, supabase, user, organizationId, access }) => {
    const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
    if (!slug) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "organizationId and slug are required.",
        code: "missing_fields",
      });
    }

    if (!access.hasEnrolledAccess) {
      return NextResponse.json({ badgeCount: 0 });
    }

    try {
      const org = await fetchOrganizationWithSettingsForClient(supabase, slug);
      if (!org || org.id !== organizationId) {
        return apiError(ROUTE, {
          request,
          status: 404,
          error: "School not found.",
          code: "not_found",
        });
      }

      const admin = createAdminClient();
      const [messages, content] = await Promise.all([
        getParentMessagesUnreadCount(admin, supabase, organizationId, user.id, org.name),
        countParentUnreadContent(admin, {
          userId: user.id,
          organizationId,
          features: org.features,
        }),
      ]);

      return NextResponse.json({ badgeCount: messages + content });
    } catch (err) {
      return apiError(ROUTE, {
        request,
        status: 500,
        error: "Failed to load badge count.",
        cause: err,
        code: "internal_error",
      });
    }
  },
);
