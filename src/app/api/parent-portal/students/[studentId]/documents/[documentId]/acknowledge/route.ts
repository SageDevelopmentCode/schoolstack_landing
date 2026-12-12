import { NextResponse } from "next/server";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { canViewStudentDocument } from "@/lib/student-documents/access";
import { StudentDocumentRouteError, studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import { acknowledgeStudentDocument } from "@/lib/student-documents/mutations";
import { logStudentDocumentAcknowledged } from "@/lib/student-documents/notifications";
import { requireGuardianStudent, resolveGuardianDisplayName } from "@/lib/student-documents/parent-route";
import {
  getStudentDocumentRecord,
  loadFamilyGuardianUserIds,
  toParentStudentDocument,
} from "@/lib/student-documents/queries";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/students/[studentId]/documents/[documentId]/acknowledge";

/** "I've read this". Saying it twice is fine: the first time is kept. */
export const POST = withParentPortalRoute<Record<string, unknown>, { studentId: string; documentId: string }>(
  {
    route: ROUTE,
    organizationFrom: "body",
    enforceAccess: false,
    fallbackErrorMessage: "Failed to save.",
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

      const name = await resolveGuardianDisplayName(admin, user, student.familyId);
      const isNew = await acknowledgeStudentDocument(admin, {
        organizationId,
        documentId: record.id,
        familyId: student.familyId,
        userId: user.id,
        name,
      });
      if (isNew) {
        await logStudentDocumentAcknowledged(admin, {
          organizationId,
          student,
          document: record,
          actorUserId: user.id,
          actorName: name,
          actorEmail: user.email ?? "",
        }).catch((error) => console.error(`[${ROUTE}] activity log failed`, error));
      }

      const [updated, familyUserIds] = await Promise.all([
        getStudentDocumentRecord(admin, organizationId, record.id),
        loadFamilyGuardianUserIds(admin, student.familyId),
      ]);
      familyUserIds.add(user.id);
      return NextResponse.json({
        document: toParentStudentDocument(updated ?? record, familyUserIds, user.id),
      });
    } catch (error) {
      return studentDocumentRouteError(ROUTE, request, error, "Failed to save.");
    }
  },
);
