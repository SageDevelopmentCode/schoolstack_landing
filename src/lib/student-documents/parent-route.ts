import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { userIsGuardianForStudent } from "@/lib/admissions/parent-portal-access";
import type { ParentPortalAccess } from "@/lib/parent-portal/parent-portal-access-rpc";
import { StudentDocumentRouteError } from "./admin-route";
import { loadStudentForDocuments, type StudentDocumentStudent } from "./queries";

/** The signed-in parent must be a guardian of this student. */
export async function requireGuardianStudent(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  ctx: { user: User; organizationId: string; access: ParentPortalAccess; studentId: string },
): Promise<StudentDocumentStudent> {
  const isGuardian = await userIsGuardianForStudent(
    supabase,
    ctx.user.id,
    ctx.organizationId,
    ctx.studentId,
    ctx.access,
  );
  if (!isGuardian) {
    throw new StudentDocumentRouteError("You can't see this student's documents.", 403, "forbidden");
  }
  const student = await loadStudentForDocuments(admin, ctx.organizationId, ctx.studentId);
  if (!student) throw new StudentDocumentRouteError("Student not found.", 404, "not_found");
  return student;
}

/** How the family's read receipt names this parent. */
export async function resolveGuardianDisplayName(
  admin: SupabaseClient,
  user: User,
  familyId: string | null,
): Promise<string> {
  if (familyId) {
    const { data } = await admin
      .from("guardians")
      .select("first_name, last_name")
      .eq("family_id", familyId)
      .eq("user_id", user.id)
      .maybeSingle();
    const name = [data?.first_name, data?.last_name].filter(Boolean).join(" ").trim();
    if (name) return name;
  }
  const metadata = user.user_metadata ?? {};
  const fromMetadata =
    (typeof metadata.full_name === "string" && metadata.full_name.trim()) ||
    [metadata.first_name, metadata.last_name].filter((part) => typeof part === "string" && part.trim()).join(" ");
  return fromMetadata || user.email || "A parent";
}
