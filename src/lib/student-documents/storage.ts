import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveStudentDocumentMimeType, validateStudentDocumentFile } from "./validate";

export const STUDENT_DOCUMENTS_BUCKET = "student-documents";
export const STUDENT_DOCUMENT_SIGNED_URL_TTL_SECONDS = 10 * 60;

export function buildStudentDocumentStoragePath(
  organizationId: string,
  studentId: string,
  documentId: string,
  fileName: string,
): string {
  const safeName = fileName.replace(/[/\\]/g, "_").replace(/\s+/g, " ").trim() || "document";
  return `${organizationId}/students/${studentId}/${documentId}/${crypto.randomUUID()}_${safeName}`;
}

export async function uploadStudentDocumentFile(
  admin: SupabaseClient,
  ctx: { organizationId: string; studentId: string; documentId: string },
  file: File,
): Promise<{ storagePath: string; fileName: string; mimeType: string; sizeBytes: number }> {
  const problem = validateStudentDocumentFile(file);
  if (problem) throw new Error(problem);
  const mimeType = resolveStudentDocumentMimeType(file) ?? "application/octet-stream";
  const storagePath = buildStudentDocumentStoragePath(
    ctx.organizationId,
    ctx.studentId,
    ctx.documentId,
    file.name,
  );

  const { error } = await admin.storage
    .from(STUDENT_DOCUMENTS_BUCKET)
    .upload(storagePath, file, { contentType: mimeType, upsert: false });
  if (error) throw error;

  return { storagePath, fileName: file.name, mimeType, sizeBytes: file.size };
}

/** Short-lived link. `download` makes the browser save the file under its name. */
export async function createStudentDocumentSignedUrl(
  admin: SupabaseClient,
  storagePath: string,
  options: { downloadName?: string } = {},
): Promise<string> {
  const { data, error } = await admin.storage
    .from(STUDENT_DOCUMENTS_BUCKET)
    .createSignedUrl(
      storagePath,
      STUDENT_DOCUMENT_SIGNED_URL_TTL_SECONDS,
      options.downloadName ? { download: options.downloadName } : undefined,
    );
  if (error) throw error;
  if (!data?.signedUrl) throw new Error("Failed to create a link to this document.");
  return data.signedUrl;
}

export async function removeStudentDocumentFile(admin: SupabaseClient, storagePath: string): Promise<void> {
  const { error } = await admin.storage.from(STUDENT_DOCUMENTS_BUCKET).remove([storagePath]);
  if (error) throw error;
}
