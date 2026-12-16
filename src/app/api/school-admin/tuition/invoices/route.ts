import { NextResponse } from "next/server";
import { parsePagination } from "@/lib/api/pagination";
import { apiError } from "@/lib/api/route-errors";
import { CustomInvoiceError } from "@/lib/tuition/custom-invoices";
import {
  createCustomInvoiceBatch,
  listOrganizationInvoices,
  parseInvoiceBatchInput,
  parseInvoiceStatusFilter,
} from "@/lib/tuition/invoice-admin";
import { schoolAdminActivityContext } from "@/lib/tuition/tuition-activity";
import {
  requireSchoolAdminUser,
  SchoolAdminAuthError,
} from "@/lib/school-admin/access";
import { createClientFromRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/school-admin/tuition/invoices";

function authError(request: Request, err: SchoolAdminAuthError) {
  return apiError(ROUTE, {
    request,
    status: err.status,
    error: err.message,
    code: err.code,
    cause: err,
  });
}

/** School-wide custom invoices, newest first, with counts for the stat tiles. */
export async function GET(request: Request) {
  const supabase = await createClientFromRequest(request);
  const { searchParams } = new URL(request.url);
  const organizationId = searchParams.get("organizationId")?.trim() ?? "";
  const status = parseInvoiceStatusFilter(searchParams.get("status"));
  const { limit, offset } = parsePagination(searchParams, { defaultLimit: 50, maxLimit: 200 });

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
    const { invoices, summary, filteredCount } = await listOrganizationInvoices(
      createAdminClient(),
      organizationId,
      { status, limit, offset },
    );
    return NextResponse.json({
      invoices,
      summary,
      totalCount: filteredCount,
      hasMore: offset + invoices.length < filteredCount,
    });
  } catch (err) {
    if (err instanceof SchoolAdminAuthError) return authError(request, err);
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to load invoices.",
      cause: err,
      code: "internal_error",
    });
  }
}

/** Create one invoice per chosen child (owners and admins only). */
export async function POST(request: Request) {
  const supabase = await createClientFromRequest(request);
  const body = await request.json().catch(() => null);
  const organizationId =
    body && typeof body === "object" && typeof (body as { organizationId?: unknown }).organizationId === "string"
      ? String((body as { organizationId: string }).organizationId).trim()
      : "";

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
    const { data: membership, error: membershipError } = await admin
      .from("organization_memberships")
      .select("role")
      .eq("organization_id", organizationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (membership?.role !== "owner" && membership?.role !== "admin") {
      return apiError(ROUTE, {
        request,
        status: 403,
        error: "Only school owners and admins can create invoices.",
        code: "forbidden",
      });
    }

    const input = parseInvoiceBatchInput(body);
    const result = await createCustomInvoiceBatch(
      admin,
      { ...input, organizationId, createdByUserId: user.id },
      { context: schoolAdminActivityContext(user) },
    );

    const status = result.failed.length === 0 ? 201 : result.created.length === 0 ? 422 : 207;
    return NextResponse.json(
      {
        created: result.created,
        emailed: result.emailed,
        notEmailed: result.notEmailed,
        failed: result.failed,
        reused: result.reused,
        error:
          result.created.length === 0 && result.failed[0]
            ? result.failed[0].error
            : undefined,
      },
      { status },
    );
  } catch (err) {
    if (err instanceof SchoolAdminAuthError) return authError(request, err);
    if (err instanceof CustomInvoiceError) {
      return apiError(ROUTE, {
        request,
        status: err.status,
        error: err.message,
        code: err.code,
      });
    }
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "Failed to create invoices.",
      cause: err,
      code: "internal_error",
    });
  }
}
