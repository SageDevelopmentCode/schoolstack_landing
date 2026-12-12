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

export async function updateStudentDocument(
  admin: SupabaseClient,
  organizationId: string,
  existing: StudentDocumentRecord,
  patch: StudentDocumentPatch,
): Promise<StudentDocumentUpdateResult> {
  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.category !== undefined) update.category = patch.category;
  if (patch.staffAccess !== undefined) update.staff_access = patch.staffAccess;
  if (patch.archived !== undefined) update.archived_at = patch.archived ? new Date().toISOString() : null;

  let firstSharedWithFamily = false;
  if (patch.familyVisible !== undefined) {
    update.family_visible = patch.familyVisible;
    if (patch.familyVisible && !existing.sharedWithFamilyAt) {
      update.shared_with_family_at = new Date().toISOString();
      firstSharedWithFamily = true;
    }
  }

  if (patch.selectedStaffIds !== undefined) {
    await assertStaffBelongToSchool(admin, organizationId, patch.selectedStaffIds);
  }

  if (Object.keys(update).length > 0) {
    const { error } = await admin
      .from("student_documents")
      .update(update)
      .eq("organization_id", organizationId)
      .eq("id", existing.id);
    if (error) throw error;
  }

  if (patch.selectedStaffIds !== undefined) {
    await replaceSelectedStaff(admin, organizationId, existing.id, patch.selectedStaffIds);
  }

  const document = await getStudentDocumentRecord(admin, organizationId, existing.id);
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
