import { NextResponse } from "next/server";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { canViewStudentDocument } from "@/lib/student-documents/access";
import { StudentDocumentRouteError, studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import { requireGuardianStudent } from "@/lib/student-documents/parent-route";
import { getStudentDocumentRecord } from "@/lib/student-documents/queries";
import { createStudentDocumentSignedUrl } from "@/lib/student-documents/storage";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/students/[studentId]/documents/[documentId]/file";

export const GET = withParentPortalRoute<undefined, { studentId: string; documentId: string }>(
  {
    route: ROUTE,
    enforceAccess: false,
    fallbackErrorMessage: "Failed to open the document.",
  },
  async ({ request, supabase, user, organizationId, access, params }) => {
    try {
      const admin = createAdminClient();
      const student = await requireGuardianStudent(supabase, admin, {
        user,
        organizationId,
        access,
        studentId: params.studentId,
      });
      const record = await getStudentDocumentRecord(admin, organizationId, params.documentId);
      if (!record || record.studentId !== student.id || !canViewStudentDocument({ kind: "guardian" }, record)) {
        throw new StudentDocumentRouteError("Document not found.", 404, "not_found");
      }
      const url = await createStudentDocumentSignedUrl(admin, record.storagePath, {
        downloadName: new URL(request.url).searchParams.get("download") === "1" ? record.fileName : undefined,
      });
      return NextResponse.json({ url, fileName: record.fileName, mimeType: record.mimeType });
    } catch (error) {
      return studentDocumentRouteError(ROUTE, request, error, "Failed to open the document.");
    }
  },
);
