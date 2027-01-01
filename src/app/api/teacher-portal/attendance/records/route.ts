import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import {
  AttendanceMutationError,
  parseAttendanceDate,
  upsertAttendanceRecord,
} from "@/lib/school-admin/attendance/attendance-mutations";
import type {
  AttendanceAction,
  PickupContactSource,
} from "@/lib/school-admin/attendance/attendance-types";
import { assertStudentEligibleForAttendance } from "@/lib/school-admin/attendance/attendance-roster";
import {
  requireTeacherAttendanceAccess,
  TeacherPortalAuthError,
} from "@/lib/school-teacher/attendance/require-teacher-attendance-access";
import { scopedProgramIds } from "@/lib/staff/staff-program-scope";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  fireAttendanceParentExpoPush,
  sendAttendancePickupParentExpoPush,
  sendAttendancePresentParentExpoPush,
  shouldSendAttendancePickupPush,
  shouldSendAttendancePresentPush,
} from "@/lib/school-admin/attendance/attendance-parent-expo-push";

const ROUTE = "/api/teacher-portal/attendance/records";

type AttendanceRecordRequestBody = {
  organizationId?: string;
  studentId?: string;
  date?: string;
  action?: AttendanceAction;
  pickupSource?: PickupContactSource;
  pickupContactId?: string;
};

export async function POST(request: Request) {
  const supabase = await createClientFromRequest(request);

  let body: AttendanceRecordRequestBody;
  try {
    body = (await request.json()) as AttendanceRecordRequestBody;
  } catch {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Invalid JSON body.",
      code: "invalid_body",
    });
  }

  const organizationId = body.organizationId?.trim() ?? "";
  const studentId = body.studentId?.trim() ?? "";
  const date =
    body.date?.trim() ?? new Date().toISOString().slice(0, 10);
  const action = body.action;
  const pickupSource = body.pickupSource;
  const pickupContactId = body.pickupContactId?.trim() ?? null;

  if (!organizationId || !studentId || !action) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "organizationId, studentId, and action are required.",
      code: "missing_fields",
    });
  }

  if (action !== "present" && action !== "absent" && action !== "pickup") {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "action must be present, absent, or pickup.",
      code: "invalid_action",
    });
  }

  try {
    parseAttendanceDate(date);
    const { user, programScope } = await requireTeacherAttendanceAccess(
      supabase,
      organizationId,
    );
    const admin = createAdminClient();

    const { familyId, currentStatus } = await assertStudentEligibleForAttendance(
      admin,
      organizationId,
      studentId,
      date,
      { programIds: scopedProgramIds(programScope) },
    );

    const result = await upsertAttendanceRecord(
      admin,
      {
        organizationId,
        studentId,
        familyId,
        date,
        action,
        pickupSelection:
          action === "pickup" && pickupSource && pickupContactId
            ? { source: pickupSource, contactId: pickupContactId }
            : null,
        recordedByUserId: user.id,
      },
      currentStatus,
    );

    if (action === "present" && shouldSendAttendancePresentPush(currentStatus)) {
      fireAttendanceParentExpoPush(
        admin,
        sendAttendancePresentParentExpoPush(admin, {
          organizationId,
          familyId,
          studentId,
        }),
        {
          organizationId,
          studentId,
          operation: "attendance.present.expo_push",
        },
      );
    }

    if (shouldSendAttendancePickupPush(action)) {
      fireAttendanceParentExpoPush(
        admin,
        sendAttendancePickupParentExpoPush(admin, {
          organizationId,
          familyId,
          studentId,
          pickedUpByName: result.pickedUpByName,
        }),
        {
          organizationId,
          studentId,
          operation: "attendance.pickup.expo_push",
        },
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TeacherPortalAuthError) {
      return apiError(ROUTE, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
        cause: err,
      });
    }

    if (err instanceof AttendanceMutationError) {
      return apiError(ROUTE, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
        cause: err,
      });
    }

    if (err instanceof Error && err.message.includes("not eligible")) {
      return apiError(ROUTE, {
        request,
        status: 404,
        error: err.message,
        code: "student_not_eligible",
        cause: err,
      });
    }

    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to save attendance record.",
      code: "internal_error",
      cause: err,
    });
  }
}
