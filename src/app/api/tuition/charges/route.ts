import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { AuthError } from "@/lib/admissions/application-auth";
import { requireAuthenticatedUser } from "@/lib/admissions/application-auth-server";
import {
  createCustomInvoice,
  CustomInvoiceError,
  parseCustomInvoiceInput,
} from "@/lib/tuition/custom-invoices";
import { schoolAdminActivityContext } from "@/lib/tuition/tuition-activity";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

const ROUTE = "/api/tuition/charges";

/** Create a custom invoice (incidental charge or tuition prepayment) for one child. */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  try {
    const user = await requireAuthenticatedUser(supabase, request);
    const admin = createAdminClient();
    const body = await request.json().catch(() => null);
    const input = parseCustomInvoiceInput(body);

    const { data: family, error: familyError } = await admin
      .from("families")
      .select("id, organization_id")
      .eq("id", input.familyId)
      .maybeSingle();

    if (familyError) throw familyError;
    if (!family) {
      return apiError(ROUTE, {
        request,
        status: 404,
        error: "Family not found.",
        code: "not_found",
      });
    }

    const organizationId = String(family.organization_id);
    const { data: membership, error: membershipError } = await admin
      .from("organization_memberships")
      .select("role")
      .eq("organization_id", organizationId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (membershipError) throw membershipError;
    if (membership?.role !== "owner" && membership?.role !== "admin") {
      return apiError(ROUTE, {
        request,
        status: 403,
        error: "Admin access required.",
        code: "forbidden",
      });
    }

    const { charge, emailed } = await createCustomInvoice(
      admin,
      { ...input, organizationId, createdByUserId: user.id },
      { context: schoolAdminActivityContext(user) },
    );

    return NextResponse.json({ charge, emailed }, { status: 201 });
  } catch (error) {
    if (error instanceof CustomInvoiceError) {
      return apiError(ROUTE, {
        request,
        status: error.status,
        error: error.message,
        code: error.code,
      });
    }
    if (error instanceof AuthError) {
      return apiError(ROUTE, {
        request,
        status: error.status,
        error: error.message,
        code: error.code,
      });
    }
    throw error;
  }
}
