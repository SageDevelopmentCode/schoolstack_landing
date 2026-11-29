import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import {
  isParentContentType,
  markParentContentRead,
  type ParentContentType,
} from "@/lib/parent-portal/parent-new-for-you";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/content-reads";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ContentReadBody = {
  organizationId: string;
  contentType: ParentContentType;
  contentId: string;
};

/** Marks a bulletin post or newsletter edition as opened (clears it from "New for you"). */
export const POST = withParentPortalRoute<ContentReadBody>(
  {
    route: ROUTE,
    organizationFrom: "body",
    missingOrganizationMessage:
      "organizationId, contentType and contentId are required.",
    invalidBodyMessage:
      "organizationId, contentType and contentId are required.",
    fallbackErrorMessage: "Failed to mark as read.",
    parseBody: (raw) => {
      const body = raw as Partial<ContentReadBody> | null;
      if (!body || !isParentContentType(body.contentType)) return null;
      if (typeof body.contentId !== "string" || !UUID_RE.test(body.contentId))
        return null;
      return body as ContentReadBody;
    },
  },
  async ({ request, user, organizationId, body }) => {
    try {
      const marked = await markParentContentRead(createAdminClient(), {
        userId: user.id,
        organizationId,
        contentType: body.contentType,
        contentId: body.contentId,
      });

      if (!marked) {
        return apiError(ROUTE, {
          request,
          status: 404,
          error: "Not found.",
          code: "not_found",
        });
      }

      return NextResponse.json({ ok: true });
    } catch (error) {
      return apiError(ROUTE, {
        request,
        status: 500,
        error: "Failed to mark as read.",
        code: "internal_error",
        cause: error,
      });
    }
  },
);
