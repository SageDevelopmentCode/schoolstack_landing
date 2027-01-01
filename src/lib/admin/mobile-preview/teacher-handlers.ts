import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { AuthError } from "@/lib/admissions/application-auth";
import { getOrganizationTimezone } from "@/lib/admissions/admissions-availability";
import {
  MobilePreviewAccessError,
  PREVIEW_NO_USER_ID,
  parseMobilePreviewQuery,
  requireMobilePreviewPlatformAdmin,
  validateStaffInOrganization,
} from "@/lib/admin/mobile-preview/access";
import { apiError } from "@/lib/api/route-errors";
import { portalRouteErrorStatus } from "@/lib/api/portal-route-errors";
import {
  fetchCommitteeActivityEvents,
  mapCommitteeActivityItems,
} from "@/lib/committees/activity-feed";
import { getCommitteeUnreadSummaryForUser } from "@/lib/committees/committee-unread";
import {
  getTeacherCommitteeWorkspace,
  listBrowsableCommitteesForTeacher,
  listTeacherCommitteeMemberships,
} from "@/lib/committees/teacher-committees";
import { assertTeacherCanAccessThread, getThreadDetail } from "@/lib/messages/api-helpers";
import { getTotalUnreadCount } from "@/lib/messages/threads";
import { fetchOrganizationWithSettingsUncached } from "@/lib/organization-settings/fetch";
import { isTeacherFeatureEnabled } from "@/lib/organization-settings/teacher-routes";
import {
  isTeacherNewslettersFeatureEnabled,
  loadParentNewsletterDetailBundleForOrganization,
  loadParentNewslettersListBundle,
} from "@/lib/parent-portal/newsletters/load-parent-newsletters";
import {
  fetchTeacherActivityNotifications,
  fetchUnreadTeacherActivityNotificationCount,
} from "@/lib/school-teacher/activity-notifications";
import { loadTeacherDashboardPreviewData } from "@/lib/school-teacher/load-teacher-dashboard-data";
import { loadTeacherMyHoursPageData } from "@/lib/school-teacher/my-hours/load-teacher-my-hours-data";
import {
  MyHoursMutationError,
  parseMyHoursDateKey,
} from "@/lib/school-teacher/my-hours/my-hours-mutations";
import { loadTeacherCalendarPreviewData } from "@/lib/school-events/load-teacher-calendar-data";
import { loadStudentAttendanceHistory } from "@/lib/school-admin/attendance/attendance-history";
import {
  AttendanceMutationError,
  parseAttendanceDate,
} from "@/lib/school-admin/attendance/attendance-mutations";
import { loadAttendancePickupContacts } from "@/lib/school-admin/attendance/attendance-pickup-contacts";
import { loadAttendanceRoster } from "@/lib/school-admin/attendance/attendance-roster";
import {
  loadTeacherAssignedStudentDetail,
  loadTeacherMessageableFamilyStudentDetail,
  loadTeacherSchoolStudentDetail,
} from "@/lib/school-admin/enrolled-students";
import { loadStudentHealthProfile } from "@/lib/student-health/load-student-health-profile";
import {
  getStaffPreviewContext,
  loadTeacherMessagesPreviewInbox,
  StaffPreviewAccessError,
} from "@/lib/staff/staff-preview-access";
import type { StaffPortalRole } from "@/lib/staff/staff-members";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  isStudentInStaffScope,
  loadStaffProgramScope,
  resolveScopedTeacherFeatures,
  scopedProgramIds,
  type StaffProgramScope,
} from "@/lib/staff/staff-program-scope";

const DEFAULT_ACTIVITY_LIMIT = 15;
const MAX_ACTIVITY_LIMIT = 30;

type TeacherPreviewContext = {
  admin: SupabaseClient;
  request: Request;
  route: string;
  organizationId: string;
  slug: string;
  staffMemberId: string;
  org: NonNullable<Awaited<ReturnType<typeof fetchOrganizationWithSettingsUncached>>>;
  previewContext: Awaited<ReturnType<typeof getStaffPreviewContext>>;
  /** Previews read with the service role, so the person's limit is applied here. */
  programScope: StaffProgramScope;
};

function parseActivityLimit(value: string | null): number {
  if (!value) return DEFAULT_ACTIVITY_LIMIT;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_ACTIVITY_LIMIT;
  return Math.min(parsed, MAX_ACTIVITY_LIMIT);
}

async function resolveTeacherPreviewContext(
  request: Request,
  pathSegments: string[],
): Promise<TeacherPreviewContext | Response> {
  const route = `/api/admin/mobile-preview/teacher/${pathSegments.join("/")}`;

  await requireMobilePreviewPlatformAdmin(request);

  const query = parseMobilePreviewQuery(request);
  if (!query.organizationId || !query.slug || !query.staffMemberId) {
    return apiError(route, {
      request,
      status: 400,
      error: "organizationId, slug, and staffMemberId are required.",
      code: "missing_fields",
    });
  }

  const admin = createAdminClient();
  const schoolOrg = await fetchOrganizationWithSettingsUncached(admin, query.slug);
  if (!schoolOrg || schoolOrg.id !== query.organizationId) {
    return apiError(route, {
      request,
      status: 404,
      error: "School not found.",
      code: "not_found",
    });
  }

  await validateStaffInOrganization(admin, query.organizationId, query.staffMemberId);

  const [previewContext, programScope] = await Promise.all([
    getStaffPreviewContext(admin, query.organizationId, query.staffMemberId),
    loadStaffProgramScope(admin, query.organizationId, query.staffMemberId),
  ]);
  const org = {
    ...schoolOrg,
    features: await resolveScopedTeacherFeatures(
      admin,
      query.organizationId,
      schoolOrg.features,
      programScope,
    ),
  };

  return {
    admin,
    request,
    route,
    organizationId: query.organizationId,
    slug: query.slug,
    staffMemberId: query.staffMemberId,
    org,
    previewContext,
    programScope,
  };
}

function studentOutOfScope(route: string, request: Request): Response {
  return apiError(route, {
    request,
    status: 403,
    error: "You do not have access to this student.",
    code: "forbidden",
  });
}

async function authorizeTeacherPreviewStudentHealthAccess(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
  studentId: string,
  programScope: StaffProgramScope,
): Promise<boolean> {
  if (!(await isStudentInStaffScope(admin, organizationId, programScope, studentId))) {
    return false;
  }

  const [assignedDetail, messageableDetail, schoolDetail] = await Promise.all([
    loadTeacherAssignedStudentDetail(
      admin,
      organizationId,
      staffMemberId,
      studentId,
    ),
    loadTeacherMessageableFamilyStudentDetail(
      admin,
      organizationId,
      staffMemberId,
      studentId,
    ),
    loadTeacherSchoolStudentDetail(admin, organizationId, studentId),
  ]);

  return Boolean(assignedDetail || messageableDetail || schoolDetail);
}

export async function handleTeacherMobilePreviewGet(
  request: Request,
  pathSegments: string[],
): Promise<Response> {
  const route = `/api/admin/mobile-preview/teacher/${pathSegments.join("/")}`;

  try {
    const context = await resolveTeacherPreviewContext(request, pathSegments);
    if (context instanceof Response) return context;

    const {
      admin,
      request: req,
      organizationId,
      slug,
      staffMemberId,
      org,
      previewContext,
      programScope,
    } = context;
    const url = new URL(req.url);
    const segment = pathSegments[0] ?? "";
    const previewUserId = previewContext.userId ?? PREVIEW_NO_USER_ID;

    if (segment === "home") {
      const summary = await loadTeacherDashboardPreviewData({
        organizationId,
        slug,
        features: org.features,
        staffMemberId,
        schoolName: org.name,
      });

      const portalRole: StaffPortalRole | null = previewContext.portalRole;

      return NextResponse.json({
        branding: org.branding,
        schoolSlug: slug,
        schoolName: org.name,
        organizationId,
        features: org.features,
        userProfile: previewContext.userProfile,
        roleTitle: previewContext.roleTitle,
        portalRole,
        summary,
      });
    }

    if (segment === "calendar") {
      if (!isTeacherFeatureEnabled(org.features, "calendar")) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "Calendar is not enabled for this school.",
          code: "feature_disabled",
        });
      }

      const [initialData, timezone] = await Promise.all([
        loadTeacherCalendarPreviewData({
          organizationId,
          staffMemberId: previewContext.staffMemberId,
          portalRole: previewContext.portalRole,
          membershipStatus: previewContext.membershipStatus,
        }),
        getOrganizationTimezone(admin, organizationId),
      ]);

      return NextResponse.json({
        events: initialData.events,
        timezone,
        canManageEvents: initialData.canManageEvents,
      });
    }

    if (segment === "messages") {
      const subsegment = pathSegments[1] ?? "";
      const schoolName = url.searchParams.get("schoolName")?.trim() || org.name;

      if (subsegment === "threads") {
        const threadId = pathSegments[2];
        if (!threadId) {
          const inbox = await loadTeacherMessagesPreviewInbox(
            admin,
            organizationId,
            staffMemberId,
            schoolName,
          );
          return NextResponse.json(inbox);
        }

        await assertTeacherCanAccessThread(
          admin,
          organizationId,
          staffMemberId,
          threadId,
        );

        const thread = await getThreadDetail(
          admin,
          organizationId,
          threadId,
          previewUserId,
          `${schoolName} Office`,
          "teacher",
          { currentStaffMemberId: staffMemberId },
        );

        if (!thread) {
          return apiError(route, {
            request: req,
            status: 404,
            error: "Thread not found.",
            code: "not_found",
          });
        }

        return NextResponse.json({ thread });
      }

      if (subsegment === "unread-count") {
        const unreadCount = await getTotalUnreadCount(
          admin,
          organizationId,
          previewUserId,
          `${schoolName} Office`,
          "teacher",
          { type: "staff", staffMemberId },
        );

        return NextResponse.json({ unreadCount });
      }
    }

    if (segment === "students" && pathSegments[2] === "health") {
      const studentId = pathSegments[1];
      if (!studentId) {
        return apiError(route, {
          request: req,
          status: 400,
          error: "studentId is required.",
          code: "missing_fields",
        });
      }

      const hasAccess = await authorizeTeacherPreviewStudentHealthAccess(
        admin,
        organizationId,
        staffMemberId,
        studentId,
        programScope,
      );

      if (!hasAccess) {
        return apiError(route, {
          request: req,
          status: 403,
          error: "You do not have permission to view this student's health profile.",
          code: "forbidden",
        });
      }

      const profile = await loadStudentHealthProfile(admin, organizationId, studentId);
      return NextResponse.json({ profile });
    }

    if (segment === "newsletters") {
      if (!isTeacherFeatureEnabled(org.features, "newsletters")) {
        return apiError(route, {
          request: req,
          status: 403,
          error: "Newsletters are not available for this school.",
          code: "feature_disabled",
        });
      }
      const editionId = pathSegments[1];
      if (!editionId) {
        const bundle = await loadParentNewslettersListBundle(admin, organizationId);
        return NextResponse.json(bundle);
      }
      const result = await loadParentNewsletterDetailBundleForOrganization(admin, organizationId, editionId, {
        isFeatureEnabled: isTeacherNewslettersFeatureEnabled,
      });
      if (!result.ok) {
        const notFound = result.reason === "org_not_found" || result.reason === "not_found";
        return apiError(route, {
          request: req,
          status: notFound ? 404 : 403,
          error: notFound ? "Newsletter not found." : "Newsletters are not available for this school.",
          code: notFound ? "not_found" : "feature_disabled",
        });
      }
      if (pathSegments[2] === "document") {
        return new Response(result.bundle.htmlDocument, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
        });
      }
      return NextResponse.json(result.bundle);
    }

    if (segment === "my-hours") {
      if (pathSegments.length !== 1) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "Not found.",
          code: "not_found",
        });
      }

      if (!isTeacherFeatureEnabled(org.features, "my_hours")) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "My Hours is not enabled for this school.",
          code: "feature_disabled",
        });
      }

      const fromParam = url.searchParams.get("from")?.trim();
      const toParam = url.searchParams.get("to")?.trim();

      try {
        const from = fromParam ? parseMyHoursDateKey(fromParam) : undefined;
        const to = toParam ? parseMyHoursDateKey(toParam) : undefined;

        const pageData = await loadTeacherMyHoursPageData(
          admin,
          organizationId,
          staffMemberId,
          { from, to },
        );

        return NextResponse.json(pageData);
      } catch (err) {
        if (err instanceof MyHoursMutationError) {
          return apiError(route, {
            request: req,
            status: err.status,
            error: err.message,
            code: err.code,
            cause: err,
          });
        }
        throw err;
      }
    }

    if (segment === "attendance") {
      if (!isTeacherFeatureEnabled(org.features, "attendance")) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "Attendance is not enabled for this school.",
          code: "feature_disabled",
        });
      }

      const subsegment = pathSegments[1] ?? "";

      if (!subsegment) {
        const date =
          url.searchParams.get("date")?.trim() ??
          new Date().toISOString().slice(0, 10);

        try {
          parseAttendanceDate(date);
        } catch (err) {
          if (err instanceof AttendanceMutationError) {
            return apiError(route, {
              request: req,
              status: err.status,
              error: err.message,
              code: err.code,
              cause: err,
            });
          }
          throw err;
        }

        const roster = await loadAttendanceRoster(admin, organizationId, date, {
          programIds: scopedProgramIds(programScope),
        });
        return NextResponse.json(roster);
      }

      if (subsegment === "history") {
        const studentId = url.searchParams.get("studentId")?.trim() ?? "";
        const limitParam = url.searchParams.get("limit")?.trim();
        const offsetParam = url.searchParams.get("offset")?.trim();
        const limit = limitParam ? Number.parseInt(limitParam, 10) : 14;
        const offset = offsetParam ? Number.parseInt(offsetParam, 10) : 0;

        if (!studentId) {
          return apiError(route, {
            request: req,
            status: 400,
            error: "studentId is required.",
            code: "missing_fields",
          });
        }

        if (!(await isStudentInStaffScope(admin, organizationId, programScope, studentId))) {
          return studentOutOfScope(route, req);
        }

        const history = await loadStudentAttendanceHistory(
          admin,
          organizationId,
          studentId,
          {
            limit: Number.isFinite(limit) ? limit : 14,
            offset: Number.isFinite(offset) ? offset : 0,
          },
        );

        return NextResponse.json(history);
      }

      if (subsegment === "pickup-contacts") {
        const familyId = url.searchParams.get("familyId")?.trim() ?? "";
        const studentId = url.searchParams.get("studentId")?.trim() ?? "";

        if (!familyId || !studentId) {
          return apiError(route, {
            request: req,
            status: 400,
            error: "familyId and studentId are required.",
            code: "missing_fields",
          });
        }

        if (!(await isStudentInStaffScope(admin, organizationId, programScope, studentId))) {
          return studentOutOfScope(route, req);
        }

        const contacts = await loadAttendancePickupContacts(
          admin,
          organizationId,
          studentId,
          familyId,
        );

        return NextResponse.json({ contacts });
      }
    }

    if (segment === "activity-notifications") {
      if (pathSegments[1] === "unread-count") {
        const unreadCount = await fetchUnreadTeacherActivityNotificationCount(
          admin,
          previewUserId,
          organizationId,
          slug,
          staffMemberId,
        );

        return NextResponse.json({ unreadCount });
      }

      const page = await fetchTeacherActivityNotifications(
        admin,
        organizationId,
        slug,
        staffMemberId,
        {
          cursor: url.searchParams.get("cursor")?.trim() || null,
          limit: parseActivityLimit(url.searchParams.get("limit")),
          viewerUserId: previewUserId,
        },
      );

      return NextResponse.json(page);
    }

    if (segment === "committees") {
      const subsegment = pathSegments[1] ?? "";

      if (subsegment === "browse") {
        const committees = await listBrowsableCommitteesForTeacher(
          admin,
          organizationId,
          previewUserId,
        );
        return NextResponse.json({ committees });
      }

      if (subsegment === "mine") {
        const committees = previewContext.userId
          ? await listTeacherCommitteeMemberships(
              admin,
              organizationId,
              previewContext.userId,
            )
          : [];
        return NextResponse.json({ committees });
      }

      if (subsegment === "unread-summary") {
        if (!previewContext.userId) {
          return NextResponse.json({ totalUnread: 0, byCommittee: [] });
        }

        const summary = await getCommitteeUnreadSummaryForUser(
          admin,
          organizationId,
          previewContext.userId,
        );
        return NextResponse.json(summary);
      }

      const committeeId = subsegment;
      if (!committeeId || pathSegments.length > 3) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "Not found.",
          code: "not_found",
        });
      }

      if (!previewContext.userId) {
        return apiError(route, {
          request: req,
          status: 403,
          error: "You do not have access to this committee.",
          code: "forbidden",
        });
      }

      if (pathSegments[2] === "activity") {
        const limitParam = url.searchParams.get("limit");
        const limit = limitParam
          ? Math.min(Math.max(Number(limitParam) || 15, 1), 50)
          : 15;

        await getTeacherCommitteeWorkspace(
          admin,
          organizationId,
          previewContext.userId,
          committeeId,
        );

        const rows = await fetchCommitteeActivityEvents(admin, {
          organizationId,
          committeeId,
          limit,
          audience: "parent",
        });
        const items = mapCommitteeActivityItems(rows, {
          slug,
          committeeId,
          staffMemberId,
          linkSurface: "teacherPreview",
          includeHref: Boolean(slug),
        });

        return NextResponse.json({ items });
      }

      if (pathSegments[2]) {
        return apiError(route, {
          request: req,
          status: 404,
          error: "Not found.",
          code: "not_found",
        });
      }

      const committee = await getTeacherCommitteeWorkspace(
        admin,
        organizationId,
        previewContext.userId,
        committeeId,
      );
      const viewerMemberId =
        committee.members.find(
          (member) =>
            member.userId === previewContext.userId && member.status === "active",
        )?.id ?? null;

      return NextResponse.json({ committee, viewerMemberId });
    }

    return apiError(route, {
      request: req,
      status: 404,
      error: "Not found.",
      code: "not_found",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(route, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
        cause: err,
      });
    }

    if (err instanceof AttendanceMutationError) {
      return apiError(route, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
        cause: err,
      });
    }

    if (
      err instanceof MobilePreviewAccessError ||
      err instanceof StaffPreviewAccessError
    ) {
      const code = err.code;
      const status = code === "not_found" ? 404 : 403;
      return apiError(route, {
        request,
        status,
        error: err.message,
        code,
        cause: err,
      });
    }

    const resolved = portalRouteErrorStatus(
      err,
      "Failed to load preview data.",
    );
    return apiError(route, {
      request,
      status: resolved.status,
      error: resolved.message,
      code: resolved.code,
      cause: err,
    });
  }
}
