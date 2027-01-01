import { NextResponse } from "next/server";
import { ACTIVITY_ACTIONS } from "@/lib/activity-log";
import { apiError } from "@/lib/api/route-errors";
import {
  addStaffPortalAccess,
  listStaffMembers,
  parseStaffProgramAccess,
  StaffMemberError,
  type StaffPortalRole,
} from "@/lib/staff/staff-members";
import { listStaffMembersWithLoginStatus } from "@/lib/staff/staff-portal-login-status";
import { fetchAssignedStudentCountsByStaffIds } from "@/lib/school-admin/enrolled-students";
import {
  getSchoolAdminUserProfile,
  requireSchoolAdminUser,
  SchoolAdminAuthError,
} from "@/lib/school-admin/access";
import { logSchoolAdminActivity } from "@/lib/school-admin/school-admin-activity";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school/[slug]/staff";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

type CreateStaffBody = {
  email?: string;
  firstName?: string;
  lastName?: string;
  roleTitle?: string;
  portalRole?: StaffPortalRole;
  programAccess?: unknown;
  programIds?: unknown;
};

async function resolveOrganizationId(
  admin: ReturnType<typeof createAdminClient>,
  slug: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data?.id ? String(data.id) : null;
}

export async function GET(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const supabase = await createClientFromRequest(request);

  try {
    const admin = createAdminClient();
    const organizationId = await resolveOrganizationId(admin, slug);

    if (!organizationId) {
      return apiError(ROUTE, {
        status: 404,
        error: "School not found.",
        code: "not_found",
      });
    }

    await requireSchoolAdminUser(supabase, organizationId, request);

    const [staffMembers, programs] = await Promise.all([
      listStaffMembersWithLoginStatus(admin, organizationId, listStaffMembers),
      admin
        .from("programs")
        .select("id, name")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: true }),
    ]);
    if (programs.error) throw programs.error;

    const countsByStaffId = await fetchAssignedStudentCountsByStaffIds(
      admin,
      organizationId,
      staffMembers.map((member) => member.id),
    );

    const staffMembersWithCounts = staffMembers.map((member) => ({
      ...member,
      assignedStudentCount: countsByStaffId.get(member.id) ?? 0,
    }));

    return NextResponse.json({
      staffMembers: staffMembersWithCounts,
      programs: (programs.data ?? []).map((program) => ({
        id: String(program.id),
        name: String(program.name),
      })),
    });
  } catch (error) {
    if (error instanceof SchoolAdminAuthError) {
      return apiError(ROUTE, {
        status: error.status,
        error: error.message,
        code: error.code,
      });
    }

    return apiError(ROUTE, {
      status: 500,
      error: "Failed to load staff.",
      code: "internal_error",
      cause: error,
    });
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const supabase = await createClientFromRequest(request);

  try {
    let body: CreateStaffBody;
    try {
      body = (await request.json()) as CreateStaffBody;
    } catch {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "Invalid request body.",
        code: "invalid_body",
      });
    }

    const admin = createAdminClient();
    const organizationId = await resolveOrganizationId(admin, slug);

    if (!organizationId) {
      return apiError(ROUTE, {
        request,
        status: 404,
        error: "School not found.",
        code: "not_found",
      });
    }

    const user = await requireSchoolAdminUser(supabase, organizationId, request);
    const actor = getSchoolAdminUserProfile(user);

    const email = body.email?.trim();
    const firstName = body.firstName?.trim();
    const lastName = body.lastName?.trim();
    const roleTitle = body.roleTitle?.trim();
    const portalRole = body.portalRole;

    if (!email || !firstName || !lastName || !roleTitle || !portalRole) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "email, firstName, lastName, roleTitle, and portalRole are required.",
        code: "missing_fields",
      });
    }

    const programAccess = parseStaffProgramAccess(body);
    const staffMember = await addStaffPortalAccess(admin, {
      organizationId,
      email,
      firstName,
      lastName,
      roleTitle,
      portalRole,
      programAccess,
    });

    void logSchoolAdminActivity(admin, {
      organizationId,
      actorUserId: user.id,
      actorEmail: actor.email,
      actorName: actor.displayName,
      action: ACTIVITY_ACTIONS.STAFF_CREATED,
      summary: `Added staff member ${firstName} ${lastName}`,
      entityType: "staff_member",
      entityId: staffMember.id,
      metadata: { email, portalRole, roleTitle, ...programAccess },
      request,
    });

    return NextResponse.json({ staffMember });
  } catch (error) {
    if (error instanceof SchoolAdminAuthError) {
      return apiError(ROUTE, {
        request,
        status: error.status,
        error: error.message,
        code: error.code,
        cause: error,
      });
    }

    if (error instanceof StaffMemberError) {
      return apiError(ROUTE, {
        request,
        status: error.status,
        error: error.message,
        code: error.code,
        cause: error,
      });
    }

    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to add staff access.",
      cause: error,
      code: "internal_error",
    });
  }
}
