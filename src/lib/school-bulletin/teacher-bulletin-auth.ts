import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { apiError } from "@/lib/api/route-errors";
import { loadTeacherPortalContext } from "@/lib/staff/teacher-portal-access";
import {
  createClientFromRequest,
  getUserFromRequest,
  signedInErrorForRequest,
} from "@/lib/supabase/request-client";
import {
  resolveStaffBulletinAuthor,
  type BulletinSubmissionAuthor,
} from "./bulletin-author";
import { BulletinError } from "./bulletin-errors";

export type TeacherBulletinRequestContext = {
  supabase: SupabaseClient;
  user: User;
  organizationId: string;
  /** Null when the login has teacher access but no staff record (can read, can't post). */
  author: BulletinSubmissionAuthor | null;
};

/**
 * Auth for /api/teacher-portal/bulletin*: signed-in user (cookie or bearer),
 * active teacher/staff membership in the school. Returns a Response on failure.
 */
export async function requireTeacherBulletinRequest(
  route: string,
  request: Request,
  organizationId: string,
): Promise<TeacherBulletinRequestContext | Response> {
  const supabase = await createClientFromRequest(request);
  const {
    data: { user },
    error: authError,
  } = await getUserFromRequest(supabase, request);
  if (!user) {
    return apiError(route, {
      request,
      status: 401,
      error: await signedInErrorForRequest(request, authError),
      code: "unauthorized",
    });
  }
  if (!organizationId) {
    return apiError(route, {
      request,
      status: 400,
      error: "organizationId is required.",
      code: "missing_fields",
    });
  }

  const context = await loadTeacherPortalContext(supabase, user.id, organizationId);
  if (!context.hasAccess) {
    return apiError(route, {
      request,
      status: 403,
      error: "You do not have access to the teacher portal.",
      code: "forbidden",
    });
  }

  let author: BulletinSubmissionAuthor | null = null;
  try {
    author = resolveStaffBulletinAuthor({
      userId: user.id,
      linkedUserIds: context.orderedUserIds,
      staffMember: context.staffMember,
      fallbackEmail: user.email,
    });
  } catch (err) {
    if (!(err instanceof BulletinError)) throw err;
  }

  return { supabase, user, organizationId, author };
}

export function requireStaffAuthor(
  author: BulletinSubmissionAuthor | null,
): BulletinSubmissionAuthor {
  if (!author) {
    throw new BulletinError(
      "We couldn't find your staff profile at this school.",
      "forbidden",
      403,
    );
  }
  return author;
}
