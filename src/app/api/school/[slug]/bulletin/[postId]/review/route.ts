import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { runAfterResponse } from "@/lib/next/run-after-response";
import { getSchoolAdminUserProfile, requireSchoolAdminUser } from "@/lib/school-admin/access";
import {
  bulletinRouteError,
  resolveBulletinOrganizationId,
} from "@/lib/school-bulletin/bulletin-route-helpers";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { notifyAuthorOfBulletinReview } from "@/lib/school-bulletin/submission-notifications";
import {
  reviewBulletinSubmission,
  type BulletinReviewEdits,
} from "@/lib/school-bulletin/submissions";
import type { BulletinAudience } from "@/lib/school-bulletin/types";
import { getStaffMemberIdForUser } from "@/lib/staff/teacher-portal-access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school/[slug]/bulletin/[postId]/review";

type RouteContext = { params: Promise<{ slug: string; postId: string }> };

type ReviewBody = {
  decision?: unknown;
  declineReason?: unknown;
  edits?: {
    title?: unknown;
    body?: unknown;
    audiences?: unknown;
    programIds?: unknown;
    publishedAt?: unknown;
    expiresAt?: unknown;
  } | null;
};

function parseEdits(raw: ReviewBody["edits"]): BulletinReviewEdits | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const edits: BulletinReviewEdits = {};
  if (typeof raw.title === "string") edits.title = raw.title;
  if (typeof raw.body === "string") edits.body = raw.body;
  if (Array.isArray(raw.audiences)) {
    edits.audiences = raw.audiences.filter((v): v is BulletinAudience => typeof v === "string");
  }
  if (Array.isArray(raw.programIds)) {
    edits.programIds = raw.programIds.filter((v): v is string => typeof v === "string");
  }
  if (typeof raw.publishedAt === "string" || raw.publishedAt === null) {
    edits.publishedAt = raw.publishedAt;
  }
  if (typeof raw.expiresAt === "string" || raw.expiresAt === null) {
    edits.expiresAt = raw.expiresAt;
  }
  return edits;
}

/** Approve (publish / schedule) or decline a community post waiting for review. */
export async function POST(request: Request, context: RouteContext) {
  const { slug, postId } = await context.params;
  const supabase = await createClientFromRequest(request);

  const body = (await request.json().catch(() => null)) as ReviewBody | null;
  const decision = body?.decision;
  if (decision !== "approve" && decision !== "decline") {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: 'decision must be "approve" or "decline".',
      code: "invalid_body",
    });
  }

  try {
    const admin = createAdminClient();
    const organizationId = await resolveBulletinOrganizationId(admin, slug);
    if (!organizationId) {
      return apiError(ROUTE, { request, status: 404, error: "School not found.", code: "not_found" });
    }
    const user = await requireSchoolAdminUser(supabase, organizationId, request);
    const reviewerStaffId = await getStaffMemberIdForUser(admin, user.id, organizationId).catch(
      () => null,
    );
    const reviewerName = getSchoolAdminUserProfile(user).displayName || null;

    const post = await reviewBulletinSubmission(admin, {
      organizationId,
      postId,
      decision,
      declineReason: typeof body?.declineReason === "string" ? body.declineReason : null,
      edits: decision === "approve" ? parseEdits(body?.edits) : undefined,
      reviewerUserId: user.id,
      reviewerName,
      reviewerStaffId,
    });

    runAfterResponse(() =>
      notifyAuthorOfBulletinReview(admin, {
        organizationId,
        postId,
        reviewerUserId: user.id,
        reviewerName,
      }).catch((err: unknown) =>
        logNotificationFailure(admin, {
          organizationId,
          operation: "bulletin_submission_reviewed_notify",
          error: err instanceof Error ? err : String(err),
          entityType: "school_bulletin_post",
          entityId: postId,
        }),
      ),
    );

    return NextResponse.json({ post });
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Failed to review this bulletin post.");
  }
}
