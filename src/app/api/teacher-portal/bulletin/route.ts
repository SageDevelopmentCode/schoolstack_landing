import { NextResponse } from "next/server";
import { bulletinRouteError } from "@/lib/school-bulletin/bulletin-route-helpers";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import { loadBulletinSubmissionGate } from "@/lib/school-bulletin/submission-settings";
import { requireTeacherBulletinRequest } from "@/lib/school-bulletin/teacher-bulletin-auth";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/teacher-portal/bulletin";

/** Every active bulletin post staff can see. */
export async function GET(request: Request) {
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
  try {
    const ctx = await requireTeacherBulletinRequest(ROUTE, request, organizationId);
    if (ctx instanceof Response) return ctx;
    const admin = createAdminClient();
    const gate = await loadBulletinSubmissionGate(admin, organizationId);
    const posts = await loadHomeBulletinPosts({
      supabase: ctx.supabase,
      signedUrlClient: admin,
      organizationId,
      bulletinEnabled: gate.bulletinEnabled,
      viewer: "teacher",
      limit: 50,
    });
    return NextResponse.json({ posts });
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Failed to load the bulletin.");
  }
}
