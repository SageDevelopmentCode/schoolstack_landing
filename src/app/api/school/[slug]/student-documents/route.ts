import { NextResponse } from "next/server";
import { requireAdminForSchoolSlug, studentDocumentRouteError } from "@/lib/student-documents/admin-route";
import {
  listActiveStaffOptions,
  listEnrolledStudentOptions,
  listSchoolStudentDocuments,
} from "@/lib/student-documents/queries";

const ROUTE = "/api/school/[slug]/student-documents";

type RouteContext = { params: Promise<{ slug: string }> };

/** Every student document at the school (My School → Student documents). */
export async function GET(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const { admin, organizationId } = await requireAdminForSchoolSlug(request, slug);
    const [documents, staffOptions, students] = await Promise.all([
      listSchoolStudentDocuments(admin, organizationId),
      listActiveStaffOptions(admin, organizationId),
      listEnrolledStudentOptions(admin, organizationId),
    ]);
    return NextResponse.json({ documents, staffOptions, students });
  } catch (error) {
    return studentDocumentRouteError(ROUTE, request, error, "Failed to load student documents.");
  }
}
