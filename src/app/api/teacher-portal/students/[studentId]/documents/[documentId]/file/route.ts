import { NextResponse } from "next/server";
import { apiError } from "@/lib/api/route-errors";
import { TeacherPortalAuthError } from "@/lib/staff/teacher-portal-access";
import { canViewStudentDocument } from "@/lib/student-documents/access";
import { StudentDocumentRouteError, studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import { getStudentDocumentRecord } from "@/lib/student-documents/queries";
import { createStudentDocumentSignedUrl } from "@/lib/student-documents/storage";
import { requireTeacherDocumentViewer } from "@/lib/student-documents/teacher-route";

const ROUTE = "/api/teacher-portal/students/[studentId]/documents/[documentId]/file";

type RouteContext = { params: Promise<{ studentId: string; documentId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { studentId, documentId } = await context.params;
  const searchParams = new URL(request.url).searchParams;
  const organizationId = searchParams.get("organizationId")?.trim() ?? "";
  try {
    const { admin, viewer } = await requireTeacherDocumentViewer(request, organizationId, studentId);
    const record = await getStudentDocumentRecord(admin, organizationId, documentId);
    // Same 404 whether it doesn't exist or this teacher can't see it.
    if (!record || record.studentId !== studentId || !canViewStudentDocument(viewer, record)) {
      throw new StudentDocumentRouteError("Document not found.", 404, "not_found");
    }
    const url = await createStudentDocumentSignedUrl(admin, record.storagePath, {
      downloadName: searchParams.get("download") === "1" ? record.fileName : undefined,
    });
    return NextResponse.json({ url, fileName: record.fileName, mimeType: record.mimeType });
  } catch (error) {
    if (error instanceof TeacherPortalAuthError) {
      return apiError(ROUTE, { request, status: error.status, error: error.message, code: error.code, cause: error });
    }
    return studentDocumentRouteError(ROUTE, request, error, "Failed to open the document.");
  }
}
