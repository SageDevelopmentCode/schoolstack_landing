import { apiError } from "@/lib/api/route-errors";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { buildTuitionReceiptPdf } from "@/lib/tuition/receipt-pdf/tuition-receipt-pdf";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

const ROUTE = "/api/parent-portal/billing/payments/[id]/receipt-pdf";

function contentDispositionAttachment(fileName: string): string {
  const safe = fileName.replace(/["\r\n]/g, "_");
  return `attachment; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * PDF receipt for one succeeded tuition / invoice payment (a combined checkout comes back as one
 * receipt). Query: organizationId, familyId. Works with cookie (web) and bearer (mobile) auth.
 */
export const GET = withParentPortalRoute<undefined, { id: string }>(
  {
    route: ROUTE,
    requireFamily: true,
    feature: "billing",
    fallbackErrorMessage: "Failed to build receipt.",
  },
  async ({ request, familyId, params }) => {
    const paymentId = params.id?.trim() ?? "";
    // The family check in withParentPortalRoute ran first; the loader scopes every read to it.
    const pdf = paymentId
      ? await buildTuitionReceiptPdf(createAdminClient(), {
          familyId: familyId!,
          paymentIds: [paymentId],
        })
      : null;

    if (!pdf) {
      return apiError(ROUTE, {
        request,
        status: 404,
        error: "Receipt not found.",
        code: "not_found",
      });
    }

    return new Response(new Uint8Array(pdf.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDispositionAttachment(pdf.fileName),
        "Content-Length": String(pdf.bytes.length),
        "Cache-Control": "private, no-store",
      },
    });
  },
);
