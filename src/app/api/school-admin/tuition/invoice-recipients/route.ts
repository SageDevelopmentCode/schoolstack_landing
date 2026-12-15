import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { listInvoiceRecipients } from "@/lib/tuition/invoice-admin";
import {
  requireSchoolAdminUser,
  SchoolAdminAuthError,
} from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/tuition/invoice-recipients";

/** Every child with active tuition billing, grouped by family, for the New invoice picker. */
export async function GET(request: Request) {
  const supabase = await createClientFromRequest(request);
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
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
    const families = await listInvoiceRecipients(createAdminClient(), organizationId);
    return NextResponse.json({ families });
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
      error: "Failed to load children for invoices.",
      cause: err,
      code: "internal_error",
    });
  }
}
