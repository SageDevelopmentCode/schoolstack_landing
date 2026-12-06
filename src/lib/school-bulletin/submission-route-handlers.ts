import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { runAfterResponse } from "@/lib/next/run-after-response";
import { MAX_BULLETIN_ATTACHMENT_BYTES } from "./attachment-storage";
import type { BulletinSubmissionAuthor } from "./bulletin-author";
import { bulletinRouteError } from "./bulletin-route-helpers";
import {
  logBulletinSubmissionWithdrawn,
  notifyAdminsOfBulletinSubmission,
} from "./submission-notifications";
import {
  bulletinSubmissionsOpenFor,
  type BulletinSubmissionGate,
} from "./submission-settings";
import {
  BULLETIN_SUBMISSION_LIMITS,
  countPendingBulletinSubmissions,
  listMyBulletinSubmissions,
  submitBulletinPost,
  withdrawBulletinSubmission,
} from "./submissions";
import type { BulletinSubmissionAudience, BulletinSubmissionsPayload } from "./types";

/*
 * Shared bodies for the parent (/api/parent-portal/bulletin-submissions) and
 * teacher (/api/teacher-portal/bulletin-submissions) routes. Each route does
 * its own auth and resolves the author; everything after that is the same.
 */

export type { BulletinSubmissionsPayload };

export async function buildBulletinSubmissionsPayload(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    gate: BulletinSubmissionGate;
    kind: BulletinSubmissionAuthor["kind"];
    linkedUserIds: string[];
  },
): Promise<BulletinSubmissionsPayload> {
  const enabled = bulletinSubmissionsOpenFor(input.gate, input.kind);
  const [posts, pending] = await Promise.all([
    listMyBulletinSubmissions(admin, {
      organizationId: input.organizationId,
      authorKind: input.kind,
      linkedUserIds: input.linkedUserIds,
    }),
    countPendingBulletinSubmissions(admin, {
      organizationId: input.organizationId,
      linkedUserIds: input.linkedUserIds,
    }),
  ]);
  return {
    enabled,
    canSubmit: enabled && pending < BULLETIN_SUBMISSION_LIMITS.maxPendingPerAuthor,
    posts,
    limits: {
      maxPending: BULLETIN_SUBMISSION_LIMITS.maxPendingPerAuthor,
      pending,
      maxAttachments: BULLETIN_SUBMISSION_LIMITS.maxAttachments,
      maxBytes: MAX_BULLETIN_ATTACHMENT_BYTES,
      titleMax: BULLETIN_SUBMISSION_LIMITS.titleMax,
      bodyMax: BULLETIN_SUBMISSION_LIMITS.bodyMax,
    },
  };
}

function readAudience(value: FormDataEntryValue | null): BulletinSubmissionAudience {
  return value === "everyone" || value === "staff" || value === "families" ? value : "families";
}

export async function handleBulletinSubmissionPost(input: {
  route: string;
  request: Request;
  admin: SupabaseClient;
  organizationId: string;
  gate: BulletinSubmissionGate;
  author: BulletinSubmissionAuthor;
  formData: FormData | null;
  programId?: string | null;
}): Promise<Response> {
  const { route, request, admin, organizationId } = input;
  if (!input.formData) {
    return apiError(route, {
      request,
      status: 400,
      error: "Send the post as multipart form data.",
      code: "invalid_form",
    });
  }
  const form = input.formData;
  const files = form
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  try {
    const post = await submitBulletinPost(admin, {
      organizationId,
      gate: input.gate,
      author: input.author,
      title: String(form.get("title") ?? ""),
      body: String(form.get("body") ?? ""),
      audience: readAudience(form.get("audience")),
      programId: input.programId ?? null,
      files,
    });

    runAfterResponse(() =>
      notifyAdminsOfBulletinSubmission(admin, { organizationId, postId: post.id })
        .then(() => undefined)
        .catch((err: unknown) =>
          logNotificationFailure(admin, {
            organizationId,
            operation: "bulletin_submission_notify",
            error: err instanceof Error ? err : String(err),
            entityType: "school_bulletin_post",
            entityId: post.id,
          }),
        ),
    );

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    return bulletinRouteError(route, request, error, "Your post wasn't sent. Please try again.");
  }
}

export async function handleBulletinSubmissionWithdraw(input: {
  route: string;
  request: Request;
  admin: SupabaseClient;
  organizationId: string;
  postId: string;
  author: BulletinSubmissionAuthor;
}): Promise<Response> {
  try {
    const result = await withdrawBulletinSubmission(input.admin, {
      organizationId: input.organizationId,
      postId: input.postId,
      authorKind: input.author.kind,
      linkedUserIds: input.author.linkedUserIds,
    });
    runAfterResponse(() =>
      logBulletinSubmissionWithdrawn(input.admin, {
        organizationId: input.organizationId,
        postId: result.postId,
        title: result.title,
        outcome: result.outcome,
        kind: input.author.kind,
        actorUserId: input.author.userId,
        actorName: input.author.displayName,
        familyId: input.author.familyId,
        staffMemberId: input.author.staffMemberId,
      }),
    );
    return NextResponse.json({ outcome: result.outcome, postId: result.postId });
  } catch (error) {
    return bulletinRouteError(
      input.route,
      input.request,
      error,
      "Couldn't remove your post. Please try again.",
    );
  }
}
