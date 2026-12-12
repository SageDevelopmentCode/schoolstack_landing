import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { authorizeTeacherStudentHealthAccess } from "@/lib/student-health/authorize-teacher-student";
import { createClientFromRequest, getUserFromRequest, signedInErrorForRequest } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/utils/supabase/admin";
import type { StudentDocumentViewer } from "./access";
import { StudentDocumentRouteError } from "./admin-route";
import { loadStudentTeachers } from "./queries";

/**
 * A staff member looking at one student in the staff portal. Their documents
 * follow each document's staff rule for *this* staff member, even when the
 * signed-in user is also a school admin (the staff portal shows what the
 * teacher sees; the admin portal shows everything).
 */
export async function requireTeacherDocumentViewer(
  request: Request,
  organizationId: string,
  studentId: string,
): Promise<{ admin: SupabaseClient; viewer: StudentDocumentViewer }> {
  if (!organizationId) throw new StudentDocumentRouteError("organizationId is required.", 400, "missing_fields");
  const supabase = await createClientFromRequest(request);
  const {
    data: { user },
    error: authError,
  } = await getUserFromRequest(supabase, request);
  if (!user) {
    throw new StudentDocumentRouteError(await signedInErrorForRequest(request, authError), 401, "unauthorized");
  }

  const access = await authorizeTeacherStudentHealthAccess(supabase, user, organizationId, studentId);
  if (!access.ok) {
    throw new StudentDocumentRouteError("You can't see this student's documents.", 403, "forbidden");
  }

  const admin = createAdminClient();
  const teachers = await loadStudentTeachers(admin, organizationId, studentId);
  return {
    admin,
    viewer: {
      kind: "staff",
      staffMemberId: access.staffMemberId,
      isStudentTeacher: teachers.some((teacher) => teacher.id === access.staffMemberId),
    },
  };
}
