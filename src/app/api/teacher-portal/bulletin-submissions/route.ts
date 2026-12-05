import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import {
  buildBulletinSubmissionsPayload,
  handleBulletinSubmissionPost,
} from "@/lib/school-bulletin/submission-route-handlers";
import { loadBulletinSubmissionGate } from "@/lib/school-bulletin/submission-settings";
import {
  requireStaffAuthor,
  requireTeacherBulletinRequest,
} from "@/lib/school-bulletin/teacher-bulletin-auth";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/teacher-portal/bulletin-submissions";

/** "Your posts" for this staff member + whether they can send one. */
export async function GET(request: Request) {
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
  try {
    const ctx = await requireTeacherBulletinRequest(ROUTE, request, organizationId);
    if (ctx instanceof Response) return ctx;
    const admin = createAdminClient();
    const gate = await loadBulletinSubmissionGate(admin, organizationId);
    const payload = await buildBulletinSubmissionsPayload(admin, {
      organizationId,
      gate: ctx.author ? gate : { ...gate, staffSubmissions: false },
      kind: "staff",
      linkedUserIds: ctx.author?.linkedUserIds ?? [ctx.user.id],
    });
    return NextResponse.json(payload);
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Failed to load your bulletin posts.");
  }
}

/**
 * Send a bulletin post for admin review. Multipart: organizationId, title, body,
 * audience ("everyone" | "families" | "staff"), files[].
 */
export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Send the post as multipart form data.",
      code: "invalid_form",
    });
  }
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  try {
    const ctx = await requireTeacherBulletinRequest(ROUTE, request, organizationId);
    if (ctx instanceof Response) return ctx;
    const admin = createAdminClient();
    const gate = await loadBulletinSubmissionGate(admin, organizationId);
    return handleBulletinSubmissionPost({
      route: ROUTE,
      request,
      admin,
      organizationId,
      gate,
      author: requireStaffAuthor(ctx.author),
      formData,
    });
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Your post wasn't sent. Please try again.");
  }
}
