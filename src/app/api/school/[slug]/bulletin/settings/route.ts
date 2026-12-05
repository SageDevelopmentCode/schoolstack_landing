import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { requireSchoolAdminUser } from "@/lib/school-admin/access";
import {
  bulletinRouteError,
  resolveBulletinOrganizationId,
} from "@/lib/school-bulletin/bulletin-route-helpers";
import { saveBulletinSubmissionSettings } from "@/lib/school-bulletin/submission-settings";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school/[slug]/bulletin/settings";

type RouteContext = { params: Promise<{ slug: string }> };

type SettingsBody = {
  familySubmissions?: unknown;
  staffSubmissions?: unknown;
};

/** Community posts toggles: who can send bulletin posts for review. */
export async function PATCH(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const supabase = await createClientFromRequest(request);

  const body = (await request.json().catch(() => null)) as SettingsBody | null;
  const patch = {
    familySubmissions:
      typeof body?.familySubmissions === "boolean" ? body.familySubmissions : undefined,
    staffSubmissions:
      typeof body?.staffSubmissions === "boolean" ? body.staffSubmissions : undefined,
  };
  if (patch.familySubmissions === undefined && patch.staffSubmissions === undefined) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Send familySubmissions and/or staffSubmissions as true or false.",
      code: "missing_fields",
    });
  }

  try {
    const admin = createAdminClient();
    const organizationId = await resolveBulletinOrganizationId(admin, slug);
    if (!organizationId) {
      return apiError(ROUTE, { request, status: 404, error: "School not found.", code: "not_found" });
    }
    await requireSchoolAdminUser(supabase, organizationId, request);
    const settings = await saveBulletinSubmissionSettings(admin, organizationId, patch);
    return NextResponse.json({ settings });
  } catch (error) {
    return bulletinRouteError(ROUTE, request, error, "Failed to save bulletin settings.");
  }
}
