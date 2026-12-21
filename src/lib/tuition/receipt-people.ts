import type { SupabaseClient } from "@supabase/supabase-js";
import { loadFamilyNotificationEmails } from "@/lib/notifications/family-notification-emails";

/** Who a tuition receipt goes to, and the student names its lines show. Shared by the receipt
 * emails and the PDF receipt. */

export async function resolvePayerContact(
  admin: SupabaseClient,
  input: {
    familyId: string | null;
    payerUserId: string | null;
  },
): Promise<{ emails: string[]; name: string; payerEmail: string | null } | null> {
  if (!input.familyId) return null;

  const emails = await loadFamilyNotificationEmails(admin, input.familyId);
  if (emails.length === 0) return null;

  const { data: family, error: familyError } = await admin
    .from("families")
    .select("name")
    .eq("id", input.familyId)
    .maybeSingle();

  if (familyError) throw familyError;

  let displayName = String(family?.name ?? "Family");
  let payerEmail: string | null = null;

  if (input.payerUserId) {
    const { data: userData, error: userError } =
      await admin.auth.admin.getUserById(input.payerUserId);

    if (!userError && userData.user) {
      payerEmail = userData.user.email?.trim() || null;
      const metadata = userData.user.user_metadata ?? {};
      const firstName =
        typeof metadata.first_name === "string" ? metadata.first_name.trim() : "";
      const lastName =
        typeof metadata.last_name === "string" ? metadata.last_name.trim() : "";
      const fullName = [firstName, lastName].filter(Boolean).join(" ");
      if (fullName) {
        displayName = fullName;
      }
    }
  }

  return { emails, name: displayName, payerEmail: payerEmail ?? emails[0] ?? null };
}

export async function getStudentNamesByChargeIds(
  admin: SupabaseClient,
  chargeIds: string[],
): Promise<Map<string, string>> {
  const uniqueChargeIds = [...new Set(chargeIds.filter(Boolean))];
  if (uniqueChargeIds.length === 0) return new Map();

  const { data: charges, error: chargesError } = await admin
    .from("tuition_charges")
    .select("id, assignment_id")
    .in("id", uniqueChargeIds);

  if (chargesError) throw chargesError;

  const assignmentIds = [
    ...new Set(
      (charges ?? [])
        .map((charge) =>
          charge.assignment_id ? String(charge.assignment_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (assignmentIds.length === 0) return new Map();

  const { data: assignments, error: assignmentsError } = await admin
    .from("tuition_enrollment_assignments")
    .select("id, enrollment_id")
    .in("id", assignmentIds);

  if (assignmentsError) throw assignmentsError;

  const enrollmentIds = [
    ...new Set(
      (assignments ?? [])
        .map((assignment) =>
          assignment.enrollment_id ? String(assignment.enrollment_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (enrollmentIds.length === 0) return new Map();

  const { data: enrollments, error: enrollmentsError } = await admin
    .from("enrollments")
    .select("id, student_id")
    .in("id", enrollmentIds);

  if (enrollmentsError) throw enrollmentsError;

  const studentIds = [
    ...new Set(
      (enrollments ?? [])
        .map((enrollment) =>
          enrollment.student_id ? String(enrollment.student_id) : null,
        )
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const studentNameById = new Map<string, string>();
  if (studentIds.length > 0) {
    const { data: students, error: studentsError } = await admin
      .from("students")
      .select("id, first_name, last_name")
      .in("id", studentIds);

    if (studentsError) throw studentsError;

    for (const student of students ?? []) {
      const firstName =
        typeof student.first_name === "string" ? student.first_name.trim() : "";
      const lastName =
        typeof student.last_name === "string" ? student.last_name.trim() : "";
      const fullName = [firstName, lastName].filter(Boolean).join(" ");
      studentNameById.set(String(student.id), fullName || "Student");
    }
  }

  const enrollmentIdByAssignmentId = new Map(
    (assignments ?? []).map((assignment) => [
      String(assignment.id),
      assignment.enrollment_id ? String(assignment.enrollment_id) : null,
    ]),
  );
  const studentIdByEnrollmentId = new Map(
    (enrollments ?? []).map((enrollment) => [
      String(enrollment.id),
      enrollment.student_id ? String(enrollment.student_id) : null,
    ]),
  );
  const assignmentIdByChargeId = new Map(
    (charges ?? []).map((charge) => [
      String(charge.id),
      charge.assignment_id ? String(charge.assignment_id) : null,
    ]),
  );

  const result = new Map<string, string>();
  for (const chargeId of uniqueChargeIds) {
    const assignmentId = assignmentIdByChargeId.get(chargeId);
    const enrollmentId = assignmentId
      ? enrollmentIdByAssignmentId.get(assignmentId)
      : null;
    const studentId = enrollmentId
      ? studentIdByEnrollmentId.get(enrollmentId)
      : null;
    const studentName = studentId ? studentNameById.get(studentId) : null;
    if (studentName) {
      result.set(chargeId, studentName);
    }
  }

  return result;
}
