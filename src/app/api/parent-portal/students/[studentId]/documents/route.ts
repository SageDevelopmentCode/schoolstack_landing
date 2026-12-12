import { NextResponse } from "next/server";
import { withParentPortalRoute } from "@/lib/parent-portal/with-parent-portal-route";
import { studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import { requireGuardianStudent } from "@/lib/student-documents/parent-route";
import {
  filterDocumentsForViewer,
  listStudentDocumentRecords,
  loadFamilyGuardianUserIds,
  toParentStudentDocument,
} from "@/lib/student-documents/queries";
import { createAdminClient } from "@/utils/supabase/admin";

const ROUTE = "/api/parent-portal/students/[studentId]/documents";

export const GET = withParentPortalRoute<undefined, { studentId: string }>(
  {
    route: ROUTE,
    // Authorization is per student (guardian of this child), not enrolled access.
    enforceAccess: false,
    fallbackErrorMessage: "Failed to load documents.",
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
      const [records, familyUserIds] = await Promise.all([
        listStudentDocumentRecords(admin, organizationId, student.id),
        loadFamilyGuardianUserIds(admin, student.familyId),
      ]);
      familyUserIds.add(user.id);
      const documents = filterDocumentsForViewer(records, { kind: "guardian" })
        .map((record) => toParentStudentDocument(record, familyUserIds, user.id))
        .sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
      return NextResponse.json({ documents });
    } catch (error) {
      return studentDocumentRouteError(ROUTE, request, error, "Failed to load documents.");
    }
  },
);
