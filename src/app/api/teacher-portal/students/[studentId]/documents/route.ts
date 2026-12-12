import { NextResponse } from "next/server";
import { TeacherPortalAuthError } from "@/lib/staff/teacher-portal-access";
import { studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import {
  filterDocumentsForViewer,
  listStudentDocumentRecords,
  toTeacherStudentDocument,
} from "@/lib/student-documents/queries";
import { requireTeacherDocumentViewer } from "@/lib/student-documents/teacher-route";
import { apiError } from "@/lib/api/route-errors";

const ROUTE = "/api/teacher-portal/students/[studentId]/documents";

type RouteContext = { params: Promise<{ studentId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { studentId } = await context.params;
  const organizationId = new URL(request.url).searchParams.get("organizationId")?.trim() ?? "";
  try {
    const { admin, viewer } = await requireTeacherDocumentViewer(request, organizationId, studentId);
    const records = await listStudentDocumentRecords(admin, organizationId, studentId);
    return NextResponse.json({
      documents: filterDocumentsForViewer(records, viewer).map(toTeacherStudentDocument),
    });
  } catch (error) {
    if (error instanceof TeacherPortalAuthError) {
      return apiError(ROUTE, { request, status: error.status, error: error.message, code: error.code, cause: error });
    }
    return studentDocumentRouteError(ROUTE, request, error, "Failed to load documents.");
  }
}
