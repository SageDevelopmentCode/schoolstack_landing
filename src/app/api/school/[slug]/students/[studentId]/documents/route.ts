import { NextResponse } from "next/server";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { apiError } from "@/lib/api/route-errors";
import { getSchoolAdminUserProfile } from "@/lib/school-admin/access";
import {
  requireAdminForSchoolSlug,
  StudentDocumentRouteError,
  studentDocumentRouteError,
} from "@/lib/student-documents/admin-route";
import { createStudentDocument } from "@/lib/student-documents/mutations";
import { sendStudentDocumentSharedNotifications } from "@/lib/student-documents/notifications";
import {
  listActiveStaffOptions,
  listStudentDocumentRecords,
  loadStudentForDocuments,
  loadStudentTeachers,
  toAdminStudentDocument,
} from "@/lib/student-documents/queries";
import {
  parseStudentDocumentInput,
  readNotifyFamily,
  validateStudentDocumentFile,
} from "@/lib/student-documents/validate";

const ROUTE = "/api/school/[slug]/students/[studentId]/documents";

type RouteContext = { params: Promise<{ slug: string; studentId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { slug, studentId } = await context.params;
  try {
    const { admin, organizationId } = await requireAdminForSchoolSlug(request, slug);
    const student = await loadStudentForDocuments(admin, organizationId, studentId);
    if (!student) throw new StudentDocumentRouteError("Student not found.", 404, "not_found");

    const [records, studentTeachers, staffOptions] = await Promise.all([
      listStudentDocumentRecords(admin, organizationId, studentId),
      loadStudentTeachers(admin, organizationId, studentId),
      listActiveStaffOptions(admin, organizationId),
    ]);

    return NextResponse.json({
      documents: records.map(toAdminStudentDocument),
      studentTeachers,
      staffOptions,
    });
  } catch (error) {
    return studentDocumentRouteError(ROUTE, request, error, "Failed to load documents.");
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { slug, studentId } = await context.params;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiError(ROUTE, { request, status: 400, error: "Invalid upload.", code: "invalid_body" });
  }

  try {
    const { admin, user, organizationId } = await requireAdminForSchoolSlug(request, slug);
    const student = await loadStudentForDocuments(admin, organizationId, studentId);
    if (!student) throw new StudentDocumentRouteError("Student not found.", 404, "not_found");

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new StudentDocumentRouteError("Choose a file to upload.", 400, "missing_file");
    }
    const fileProblem = validateStudentDocumentFile(file);
    if (fileProblem) throw new StudentDocumentRouteError(fileProblem, 400, "invalid_file");

    const fields = Object.fromEntries(
      [...formData.entries()].filter(([, value]) => typeof value === "string"),
    );
    const input = parseStudentDocumentInput(fields);
    const notifyFamily = readNotifyFamily(fields.notifyFamily);
    const actor = getSchoolAdminUserProfile(user);

    const record = await createStudentDocument(
      admin,
      {
        organizationId,
        studentId,
        uploadedByUserId: user.id,
        uploadedByName: actor.displayName,
      },
      input,
      file,
    );

    let notified = false;
    if (record.familyVisible && notifyFamily) {
      try {
        await sendStudentDocumentSharedNotifications(admin, {
          organizationId,
          student,
          document: record,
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
          entityId: record.id,
        }).catch(() => undefined);
      }
    }

    return NextResponse.json({ document: toAdminStudentDocument(record), notified });
  } catch (error) {
    return studentDocumentRouteError(ROUTE, request, error, "Failed to upload the document.");
  }
}
