import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { approveCommitteeJoinRequest } from "@/lib/committees/join-requests";
import type { CommitteeRole } from "@/lib/committees/types";
import {
  getSchoolAdminUserProfile,
  requireSchoolAdminUser,
  SchoolAdminAuthError,
} from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { loadOrganizationIdentity } from "@/lib/school-admin/org-owned-records";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/committees/join-requests/[id]/approve";

type RouteContext = { params: Promise<{ id: string }> };

type ApproveBody = {
  organizationId?: string;
  schoolSlug?: string;
  memberRole?: CommitteeRole;
  assignDutyRoleId?: string | null;
};

export async function POST(request: Request, context: RouteContext) {
  const supabase = await createClientFromRequest(request);
  const { id: requestId } = await context.params;

  let body: ApproveBody;
  try {
    body = await request.json();
  } catch {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Invalid request body.",
      code: "invalid_body",
    });
  }

  const organizationId = body.organizationId?.trim() ?? "";

  const COMMITTEE_ROLES: CommitteeRole[] = ["member", "lead", "faculty_liaison", "admin"];
  if (body.memberRole !== undefined && !COMMITTEE_ROLES.includes(body.memberRole)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Invalid memberRole.",
      code: "invalid_request",
    });
  }

  if (!organizationId || !requestId) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Missing required fields.",
      code: "missing_fields",
    });
  }

  try {
    const user = await requireSchoolAdminUser(supabase, organizationId, request);
    const profile = getSchoolAdminUserProfile(user);
    const admin = createAdminClient();
    // The slug goes into the member's notification link: use the stored value.
    const { slug: schoolSlug } = await loadOrganizationIdentity(admin, organizationId);

    const joinRequest = await approveCommitteeJoinRequest(admin, {
      requestId,
      organizationId,
      reviewerUserId: user.id,
      reviewerName: profile.displayName,
      schoolSlug,
      memberRole: body.memberRole,
      assignDutyRoleId: body.assignDutyRoleId ?? null,
    });

    return NextResponse.json({ request: joinRequest });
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

    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to approve request.",
      cause: err,
      code: "internal_error",
    });
  }
}
