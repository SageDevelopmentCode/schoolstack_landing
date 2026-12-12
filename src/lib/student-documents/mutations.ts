import type { SupabaseClient } from "@supabase/supabase-js";
import { getStudentDocumentRecord, type StudentDocumentRecord } from "./queries";
import { removeStudentDocumentFile, uploadStudentDocumentFile } from "./storage";
import { StudentDocumentValidationError } from "./validate";
import type { StudentDocumentInput, StudentDocumentPatch } from "./types";

async function assertStaffBelongToSchool(
  admin: SupabaseClient,
  organizationId: string,
  staffIds: string[],
): Promise<void> {
  if (staffIds.length === 0) return;
  const { data, error } = await admin
    .from("staff_members")
    .select("id")
    .eq("organization_id", organizationId)
    .in("id", staffIds);
  if (error) throw error;
  if ((data ?? []).length !== staffIds.length) {
    throw new StudentDocumentValidationError("One of the chosen staff members isn't at this school.");
  }
}

async function replaceSelectedStaff(
  admin: SupabaseClient,
  organizationId: string,
  documentId: string,
  staffIds: string[],
): Promise<void> {
  const { error: deleteError } = await admin
    .from("student_document_staff_access")
    .delete()
    .eq("organization_id", organizationId)
    .eq("document_id", documentId);
  if (deleteError) throw deleteError;
  if (staffIds.length === 0) return;
  const { error } = await admin.from("student_document_staff_access").insert(
    staffIds.map((staffMemberId) => ({
      organization_id: organizationId,
      document_id: documentId,
      staff_member_id: staffMemberId,
    })),
  );
  if (error) throw error;
}

export async function createStudentDocument(
  admin: SupabaseClient,
  ctx: {
    organizationId: string;
    studentId: string;
    uploadedByUserId: string;
    uploadedByName: string;
  },
  input: StudentDocumentInput,
  file: File,
): Promise<StudentDocumentRecord> {
  await assertStaffBelongToSchool(admin, ctx.organizationId, input.selectedStaffIds);

  const documentId = crypto.randomUUID();
  const upload = await uploadStudentDocumentFile(
    admin,
    { organizationId: ctx.organizationId, studentId: ctx.studentId, documentId },
    file,
  );

  try {
    const { error } = await admin.from("student_documents").insert({
      id: documentId,
      organization_id: ctx.organizationId,
      student_id: ctx.studentId,
      title: input.title,
      description: input.description,
      category: input.category,
      storage_path: upload.storagePath,
      file_name: upload.fileName,
      mime_type: upload.mimeType,
      size_bytes: upload.sizeBytes,
      family_visible: input.familyVisible,
      staff_access: input.staffAccess,
      uploaded_by_user_id: ctx.uploadedByUserId,
      uploaded_by_name: ctx.uploadedByName || null,
      shared_with_family_at: input.familyVisible ? new Date().toISOString() : null,
    });
    if (error) throw error;
    await replaceSelectedStaff(admin, ctx.organizationId, documentId, input.selectedStaffIds);
  } catch (error) {
    // Don't leave an orphaned file (or a half-saved row) behind.
    await admin.from("student_documents").delete().eq("id", documentId);
    await removeStudentDocumentFile(admin, upload.storagePath).catch(() => undefined);
    throw error;
  }

  const created = await getStudentDocumentRecord(admin, ctx.organizationId, documentId);
  if (!created) throw new Error("The document was saved but couldn't be loaded.");
  return created;
}

export type StudentDocumentUpdateResult = {
  document: StudentDocumentRecord;
  /** True when this change shared it with the family for the first time. */
  firstSharedWithFamily: boolean;
};

/** Column-named patch for update_student_document_atomic: only the keys present change. */
export function toStudentDocumentPatchColumns(patch: StudentDocumentPatch): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (patch.title !== undefined) columns.title = patch.title;
  if (patch.description !== undefined) columns.description = patch.description;
  if (patch.category !== undefined) columns.category = patch.category;
  if (patch.staffAccess !== undefined) columns.staff_access = patch.staffAccess;
  if (patch.familyVisible !== undefined) columns.family_visible = patch.familyVisible;
  if (patch.archived !== undefined) columns.archived = patch.archived;
  return columns;
}

/**
 * Saves the fields and the named-staff list in one locked transaction, so a
 * failure leaves the old access in place and concurrent saves can't merge lists.
 */
export async function updateStudentDocument(
  admin: SupabaseClient,
  organizationId: string,
  documentId: string,
  patch: StudentDocumentPatch,
): Promise<StudentDocumentUpdateResult> {
  const { data, error } = await admin.rpc("update_student_document_atomic", {
    p_organization_id: organizationId,
    p_document_id: documentId,
    p_patch: toStudentDocumentPatchColumns(patch),
    p_selected_staff_ids: patch.selectedStaffIds ?? null,
  });
  if (error) {
    if (error.message?.includes("student_document:invalid_staff")) {
      throw new StudentDocumentValidationError("One of the chosen staff members isn't at this school.");
    }
    if (error.message?.includes("student_document:not_found")) {
      throw new Error("Document not found.");
    }
    throw error;
  }
  const firstSharedWithFamily =
    (data as { first_shared_with_family?: boolean } | null)?.first_shared_with_family === true;

  const document = await getStudentDocumentRecord(admin, organizationId, documentId);
  if (!document) throw new Error("Document not found.");
  return { document, firstSharedWithFamily };
}

/** Returns true when this is a new acknowledgement (false when already acknowledged). */
export async function acknowledgeStudentDocument(
  admin: SupabaseClient,
  ctx: {
    organizationId: string;
    documentId: string;
    familyId: string | null;
    userId: string;
    name: string | null;
  },
): Promise<boolean> {
  const { data, error } = await admin
    .from("student_document_acknowledgements")
    .upsert(
      {
        organization_id: ctx.organizationId,
        document_id: ctx.documentId,
        family_id: ctx.familyId,
        user_id: ctx.userId,
        acknowledged_by_name: ctx.name,
      },
      { onConflict: "document_id,user_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}
