import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { portalRouteErrorStatus } from "@/lib/api/portal-route-errors";
import {
  getStaffMemberIdForUser,
  requireSchoolAdminUser,
} from "@/lib/messages/api-helpers";
import { sendMessageForViewer } from "@/lib/messages/api-helpers-server";
import { parseMessagePostRequest } from "@/lib/messages/parse-message-post-request";
import { MAX_MESSAGE_ATTACHMENTS } from "@/lib/messages/message-attachment-storage";
import { SchoolAdminAuthError } from "@/lib/school-admin/access";
import { loadOrganizationIdentity } from "@/lib/school-admin/org-owned-records";
import { activityClientMetadataFromRequest } from "@/lib/activity-client";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/messages/threads/[threadId]/messages";

type RouteContext = { params: Promise<{ threadId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const supabase = await createClientFromRequest(request);
  const { threadId } = await context.params;

  try {
    const parsed = await parseMessagePostRequest(request);
    const { organizationId, body: messageBody, files } = parsed;

    if (!organizationId || (!messageBody && files.length === 0)) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "organizationId and message content are required.",
        code: "missing_fields",
      });
    }

    if (files.length > MAX_MESSAGE_ATTACHMENTS) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: `You can attach up to ${MAX_MESSAGE_ATTACHMENTS} files.`,
        code: "too_many_files",
      });
    }

    const user = await requireSchoolAdminUser(supabase, organizationId, request);
    const admin = createAdminClient();
    // Name and slug go into notification emails and links: use the stored values.
    const [staffMemberId, { name: schoolName, slug: organizationSlug }] = await Promise.all([
      getStaffMemberIdForUser(supabase, user.id, organizationId),
      loadOrganizationIdentity(admin, organizationId),
    ]);

    const message = await sendMessageForViewer(admin, {
      organizationId,
      organizationSlug,
      threadId,
      body: messageBody,
      files,
      userId: user.id,
      viewer: "admin",
      staffMemberId,
      schoolName,
      schoolOfficeLabel: `${schoolName} Office`,
      activityMetadata: activityClientMetadataFromRequest(request),
    });

    return NextResponse.json({ message });
  } catch (err) {
    if (err instanceof SchoolAdminAuthError) {
      return apiError(ROUTE, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
        cause: err,
      });
    }

    const resolved = portalRouteErrorStatus(err, "Failed to send message.");
    return apiError(ROUTE, {
      request,
      status: resolved.status,
      error: resolved.message,
      code: resolved.code,
      cause: err,
    });
  }
}
