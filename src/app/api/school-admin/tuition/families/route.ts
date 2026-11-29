import { NextResponse } from "next/server";
import { parsePagination } from "@/lib/api/pagination";
import { apiError } from "@/lib/api/route-errors";
import { listFamilyBillingSummaries } from "@/lib/tuition/charges";
import {
  requireSchoolAdminUser,
  SchoolAdminAuthError,
} from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/tuition/families";
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export async function GET(request: Request) {
  const supabase = await createClientFromRequest(request);
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId")?.trim() ?? "";
  const { limit, offset } = parsePagination(searchParams, {
    defaultLimit: DEFAULT_LIMIT,
    maxLimit: MAX_LIMIT,
  });

  if (!organizationId) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "organizationId is required.",
      code: "missing_fields",
    });
  }

  try {
    await requireSchoolAdminUser(supabase, organizationId, request);
    const admin = createAdminClient();

    const [families, totalCountResult] = await Promise.all([
      listFamilyBillingSummaries(admin, organizationId, { limit, offset }),
      admin
        .from("families")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId),
    ]);

    if (totalCountResult.error) throw totalCountResult.error;

    return NextResponse.json({
      families,
      totalCount: totalCountResult.count ?? families.length,
      limit,
      offset,
      hasMore: families.length >= limit,
    });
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
      error: "Failed to load tuition families.",
      cause: err,
      code: "internal_error",
    });
  }
}
