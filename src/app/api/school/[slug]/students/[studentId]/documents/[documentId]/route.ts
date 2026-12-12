import { NextResponse } from "next/server";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { apiError } from "@/lib/api/route-errors";
import { getSchoolAdminUserProfile } from "@/lib/school-admin/access";
import {
  requireAdminForSchoolSlug,
  StudentDocumentRouteError,
  studentDocumentRouteError,
} from "@/lib/student-documents/admin-route";
import { updateStudentDocument } from "@/lib/student-documents/mutations";
import { sendStudentDocumentSharedNotifications } from "@/lib/student-documents/notifications";
import {
  getStudentDocumentRecord,
  loadStudentForDocuments,
  toAdminStudentDocument,
} from "@/lib/student-documents/queries";
import { parseStudentDocumentPatch, readNotifyFamily } from "@/lib/student-documents/validate";

const ROUTE = "/api/school/[slug]/students/[studentId]/documents/[documentId]";

type RouteContext = { params: Promise<{ slug: string; studentId: string; documentId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { slug, studentId, documentId } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiError(ROUTE, { request, status: 400, error: "Invalid request body.", code: "invalid_body" });
  }

  try {
    const { admin, user, organizationId } = await requireAdminForSchoolSlug(request, slug);
    const existing = await getStudentDocumentRecord(admin, organizationId, documentId);
    if (!existing || existing.studentId !== studentId) {
      throw new StudentDocumentRouteError("Document not found.", 404, "not_found");
    }

    const patch = parseStudentDocumentPatch(body);
    const { document, firstSharedWithFamily } = await updateStudentDocument(admin, organizationId, existing.id, patch);

    let notified = false;
    if (firstSharedWithFamily && !document.archivedAt && readNotifyFamily(body.notifyFamily)) {
      const student = await loadStudentForDocuments(admin, organizationId, studentId);
      if (student) {
        const actor = getSchoolAdminUserProfile(user);
        try {
          await sendStudentDocumentSharedNotifications(admin, {
            organizationId,
            student,
            document,
            actorUserId: user.id,
            actorName: actor.displayName,
            actorEmail: actor.email,
          });
          notified = true;
        } catch (error) {
          await logNotificationFailure(admin, {
            organizationId,
            operation: "student_document_shared_notify",
            error,
            entityType: "student_document",
            entityId: document.id,
          }).catch(() => undefined);
        }
      }
    }

    return NextResponse.json({ document: toAdminStudentDocument(document), notified });
  } catch (error) {
    return studentDocumentRouteError(ROUTE, request, error, "Failed to update the document.");
  }
}
