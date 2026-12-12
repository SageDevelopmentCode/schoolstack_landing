import { NextResponse } from "next/server";
import {
  requireAdminForSchoolSlug,
  StudentDocumentRouteError,
  studentDocumentRouteError,
} from "@/lib/student-documents/admin-route";
import { getStudentDocumentRecord } from "@/lib/student-documents/queries";
import { createStudentDocumentSignedUrl } from "@/lib/student-documents/storage";

const ROUTE = "/api/school/[slug]/students/[studentId]/documents/[documentId]/file";

type RouteContext = { params: Promise<{ slug: string; studentId: string; documentId: string }> };

/** A short-lived link to the file. `?download=1` makes it save instead of open. */
export async function GET(request: Request, context: RouteContext) {
  const { slug, studentId, documentId } = await context.params;
  try {
    const { admin, organizationId } = await requireAdminForSchoolSlug(request, slug);
    const record = await getStudentDocumentRecord(admin, organizationId, documentId);
    if (!record || record.studentId !== studentId) {
      throw new StudentDocumentRouteError("Document not found.", 404, "not_found");
    }
    const download = new URL(request.url).searchParams.get("download") === "1";
    const url = await createStudentDocumentSignedUrl(admin, record.storagePath, {
      downloadName: download ? record.fileName : undefined,
    });
    return NextResponse.json({ url, fileName: record.fileName, mimeType: record.mimeType });
  } catch (error) {
    return studentDocumentRouteError(ROUTE, request, error, "Failed to open the document.");
  }
}
