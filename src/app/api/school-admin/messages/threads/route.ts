import { NextResponse } from "next/server";
import { PortalRouteError } from "@/lib/api/portal-route-errors";
import { apiError } from "@/lib/api/route-errors";
import {
  findOrCreateThread,
  getStaffMemberIdForUser,
  normalizeGroupName,
  requireSchoolAdminUser,
  resolveGroupParticipants,
  resolveParticipantsForContact,
} from "@/lib/messages/api-helpers";
import { loadAdminMessagesInbox } from "@/lib/messages/admin-messages";
import { SchoolAdminAuthError } from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/messages/threads";

export async function GET(request: Request) {
  const supabase = await createClientFromRequest(request);
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId")?.trim() ?? "";
  const schoolName = searchParams.get("schoolName")?.trim() ?? "School";

  if (!organizationId) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "organizationId is required.",
      code: "missing_fields",
    });
  }

  try {
    const user = await requireSchoolAdminUser(supabase, organizationId, request);
    const admin = createAdminClient();
    const inbox = await loadAdminMessagesInbox(
      admin,
      organizationId,
      user.id,
      schoolName,
      supabase,
      { includeContacts: false },
    );

    return NextResponse.json(inbox);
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
      error: "Failed to load messages.",
      cause: err,
      code: "internal_error",
    });
  }
}

export async function POST(request: Request) {
  const supabase = await createClientFromRequest(request);

  try {
    const body = (await request.json()) as {
      organizationId?: string;
      familyId?: string;
      contact?: {
        key: string;
        kind: "guardian" | "staff_member" | "school_office";
        guardianId?: string;
        familyId?: string;
        staffMemberId?: string;
        name: string;
      };
      /** Admin-created group: the office plus these parents and staff, everyone sees every reply. */
      group?: {
        name?: string;
        members?: unknown;
      };
    };

    const organizationId = body.organizationId?.trim() ?? "";
    if (!organizationId || (!body.contact && !body.group)) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "organizationId and contact (or group) are required.",
        code: "missing_fields",
      });
    }

    const user = await requireSchoolAdminUser(supabase, organizationId, request);

    if (body.group) {
      const admin = createAdminClient();
      const participants = await resolveGroupParticipants(
        admin,
        organizationId,
        body.group.members,
      );
      const threadId = await findOrCreateThread(admin, organizationId, participants, {
        group: true,
        subject: normalizeGroupName(body.group.name),
      });
      return NextResponse.json({ threadId });
    }

    if (!body.contact) {
      return apiError(ROUTE, {
        request,
        status: 400,
        error: "contact is required.",
        code: "missing_fields",
      });
    }

    const staffMemberId = await getStaffMemberIdForUser(
      supabase,
      user.id,
      organizationId,
    );

    const admin = createAdminClient();
    const participants = await resolveParticipantsForContact(
      admin,
      organizationId,
      body.contact,
      {
        staffMemberId,
        viewer: "admin",
      },
    );
    const threadId = await findOrCreateThread(admin, organizationId, participants);

    return NextResponse.json({ threadId });
  } catch (err) {
    if (err instanceof PortalRouteError) {
      return apiError(ROUTE, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
      });
    }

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
      error: "Failed to create thread.",
      cause: err,
      code: "internal_error",
    });
  }
}
