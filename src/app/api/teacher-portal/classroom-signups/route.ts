import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import {
  fireClassroomSignupActivityNotification,
  sendClassroomSignupPublishedNotification,
} from "@/lib/classroom-signups/classroom-signup-notifications";
import { countAssignedFamiliesForTeacher } from "@/lib/classroom-signups/audience";
import { loadTeacherClassroomOptions } from "@/lib/classroom-signups/load-teacher-classrooms";
import { listTeacherClassroomSignups } from "@/lib/classroom-signups/load-teacher-signups";
import {
  ClassroomSignupScopeError,
  publishClassroomSignup,
} from "@/lib/classroom-signups/mutations";
import type { ClassroomSignupDraft } from "@/lib/classroom-signups/types";
import { classroomAudienceRequiresSelection } from "@/lib/classroom-signups/validate-signup-audience";
import {
  getTeacherPortalStaffMemberIdForUser,
  getStaffUserProfile,
  TeacherPortalAuthError,
} from "@/lib/staff/teacher-portal-access";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  createClientFromRequest,
  getUserFromRequest,
  signedInErrorForRequest,
} from "@/lib/supabase/request-client";

const ROUTE = "/api/teacher-portal/classroom-signups";

export async function GET(request: Request) {
  const supabase = await createClientFromRequest(request);
  const {
    data: { user },
    error: authError,
  } = await getUserFromRequest(supabase, request);

  if (!user) {
    return apiError(ROUTE, {
      request,
      status: 401,
      error: await signedInErrorForRequest(request, authError),
      code: "unauthorized",
    });
  }

  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
  if (!organizationId) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "organizationId is required.",
      code: "missing_fields",
    });
  }

  try {
    const staffMemberId = await getTeacherPortalStaffMemberIdForUser(
      supabase,
      user.id,
      organizationId,
    );
    if (!staffMemberId) {
      return apiError(ROUTE, {
        request,
        status: 403,
        error: "You do not have permission to view classroom signups.",
        code: "forbidden",
      });
    }

    const admin = createAdminClient();
    const [signups, classroomOptions, assignedFamilyCount] = await Promise.all([
      listTeacherClassroomSignups(admin, organizationId, staffMemberId),
      loadTeacherClassroomOptions(admin, organizationId, staffMemberId),
      countAssignedFamiliesForTeacher(admin, organizationId, staffMemberId),
    ]);

    return NextResponse.json({
      signups,
      classroomOptions,
      assignedFamilyCount,
      staffMemberId,
    });
  } catch (error) {
    if (error instanceof TeacherPortalAuthError) {
      return apiError(ROUTE, {
        request,
        status: error.status,
        error: error.message,
        code: error.code,
      });
    }
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to load signups.",
      cause: error,
      code: "load_failed",
    });
  }
}

type PublishBody = Partial<ClassroomSignupDraft> & {
  organizationId?: string;
  status?: "open" | "draft";
};

export async function POST(request: Request) {
  const supabase = await createClientFromRequest(request);
  const {
    data: { user },
    error: authError,
  } = await getUserFromRequest(supabase, request);

  if (!user) {
    return apiError(ROUTE, {
      request,
      status: 401,
      error: await signedInErrorForRequest(request, authError),
      code: "unauthorized",
    });
  }

  let body: PublishBody;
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
  const audience = body.audience ?? "classrooms";
  const classroomIds = body.classroomIds ?? [];
  const status = body.status ?? "open";

  if (!organizationId || !body.title?.trim()) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "organizationId and title are required.",
      code: "missing_fields",
    });
  }

  if (classroomAudienceRequiresSelection(audience, classroomIds, status)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Select at least one classroom for this signup.",
      code: "missing_classrooms",
    });
  }

  try {
    const staffMemberId = await getTeacherPortalStaffMemberIdForUser(
      supabase,
      user.id,
      organizationId,
    );
    if (!staffMemberId) {
      return apiError(ROUTE, {
        request,
        status: 403,
        error: "You do not have permission to create classroom signups.",
        code: "forbidden",
      });
    }

    const profile = await getStaffUserProfile(supabase, user.id, organizationId, user);
    const admin = createAdminClient();

    const signup = await publishClassroomSignup(admin, organizationId, staffMemberId, {
      title: body.title,
      description: body.description ?? "",
      signupType: body.signupType ?? "time_slots",
      audience,
      classroomId: body.classroomId ?? null,
      classroomIds,
      classroomName: body.classroomName ?? null,
      responseDeadline: body.responseDeadline ?? null,
      config: body.config ?? {},
      status,
    });

    if (status === "open") {
      fireClassroomSignupActivityNotification(
        admin,
        sendClassroomSignupPublishedNotification(admin, {
          organizationId,
          signupId: signup.id,
          signupTitle: signup.title,
          teacherName: profile.displayName,
          staffMemberId,
          actorUserId: user.id,
          actorName: profile.displayName,
          actorEmail: profile.email,
        }),
        {
          organizationId,
          signupId: signup.id,
          operation: "classroom_signup_published_notification",
          surface: "teacher_portal",
          actorType: "teacher",
          actorUserId: user.id,
          actorEmail: profile.email,
        },
      );
    }

    return NextResponse.json({ signup });
  } catch (error) {
    if (error instanceof ClassroomSignupScopeError) {
      return apiError(ROUTE, {
        request,
        status: 403,
        error: error.message,
        code: "forbidden",
      });
    }

    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to publish signup.",
      cause: error,
      code: "publish_failed",
    });
  }
}
