import {
  STUDENT_DOCUMENT_CATEGORIES,
  STUDENT_DOCUMENT_STAFF_ACCESS,
  type StudentDocumentCategory,
  type StudentDocumentInput,
  type StudentDocumentPatch,
  type StudentDocumentStaffAccess,
} from "./types";

export const STUDENT_DOCUMENT_MAX_BYTES = 20 * 1024 * 1024;
export const STUDENT_DOCUMENT_TITLE_MAX = 200;
export const STUDENT_DOCUMENT_DESCRIPTION_MAX = 2000;

export const STUDENT_DOCUMENT_ACCEPT =
  ".pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

const ALLOWED_MIME_TYPES = new Set(Object.values(MIME_BY_EXTENSION));

export class StudentDocumentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StudentDocumentValidationError";
  }
}

/** The file's real type: declared type when it's one we accept, else from the extension. */
export function resolveStudentDocumentMimeType(file: { name: string; type: string }): string | null {
  const declared = file.type.trim().toLowerCase();
  const normalized = declared === "image/jpg" || declared === "image/pjpeg" ? "image/jpeg" : declared;
  if (ALLOWED_MIME_TYPES.has(normalized)) return normalized;
  const dot = file.name.lastIndexOf(".");
  if (dot < 0) return null;
  return MIME_BY_EXTENSION[file.name.slice(dot + 1).toLowerCase()] ?? null;
}

/** Returns an error message, or null when the file is fine. */
export function validateStudentDocumentFile(file: { name: string; type: string; size: number }): string | null {
  if (!file.size) return "That file is empty.";
  if (file.size > STUDENT_DOCUMENT_MAX_BYTES) return "Files must be 20 MB or smaller.";
  if (!resolveStudentDocumentMimeType(file)) return "Upload a PDF, Word document, JPG or PNG.";
  return null;
}

export function parseStudentDocumentCategory(value: unknown): StudentDocumentCategory {
  return STUDENT_DOCUMENT_CATEGORIES.includes(value as StudentDocumentCategory)
    ? (value as StudentDocumentCategory)
    : "other";
}

export function parseStudentDocumentStaffAccess(value: unknown): StudentDocumentStaffAccess | null {
  return STUDENT_DOCUMENT_STAFF_ACCESS.includes(value as StudentDocumentStaffAccess)
    ? (value as StudentDocumentStaffAccess)
    : null;
}

function parseIdList(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string" && value.trim()
      ? (() => {
          try {
            const parsed: unknown = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : value.split(",");
          } catch {
            return value.split(",");
          }
        })()
      : [];
  return [...new Set(raw.map((id) => String(id).trim()).filter(Boolean))];
}

function parseBool(value: unknown): boolean {
  return value === true || value === "true" || value === "1" || value === "on";
}

function cleanTitle(value: unknown): string {
  const title = typeof value === "string" ? value.trim() : "";
  if (!title) throw new StudentDocumentValidationError("Give the document a title.");
  if (title.length > STUDENT_DOCUMENT_TITLE_MAX) {
    throw new StudentDocumentValidationError(`Keep the title under ${STUDENT_DOCUMENT_TITLE_MAX} characters.`);
  }
  return title;
}

function cleanDescription(value: unknown): string {
  const description = typeof value === "string" ? value.trim() : "";
  if (description.length > STUDENT_DOCUMENT_DESCRIPTION_MAX) {
    throw new StudentDocumentValidationError(
      `Keep the note under ${STUDENT_DOCUMENT_DESCRIPTION_MAX} characters.`,
    );
  }
  return description;
}

function checkSelectedStaff(access: StudentDocumentStaffAccess, ids: string[]): string[] {
  if (access !== "selected_staff") return [];
  if (ids.length === 0) {
    throw new StudentDocumentValidationError("Pick at least one staff member, or choose another option.");
  }
  return ids;
}

/** Parses the upload form (multipart fields or JSON). */
export function parseStudentDocumentInput(fields: Record<string, unknown>): StudentDocumentInput {
  const staffAccess = parseStudentDocumentStaffAccess(fields.staffAccess) ?? "assigned_teachers";
  return {
    title: cleanTitle(fields.title),
    description: cleanDescription(fields.description),
    category: parseStudentDocumentCategory(fields.category),
    familyVisible: parseBool(fields.familyVisible),
    staffAccess,
    selectedStaffIds: checkSelectedStaff(staffAccess, parseIdList(fields.selectedStaffIds)),
  };
}

/** Parses a PATCH body: only the keys present change. */
export function parseStudentDocumentPatch(body: Record<string, unknown>): StudentDocumentPatch {
  const patch: StudentDocumentPatch = {};
  if ("title" in body) patch.title = cleanTitle(body.title);
  if ("description" in body) patch.description = cleanDescription(body.description);
  if ("category" in body) patch.category = parseStudentDocumentCategory(body.category);
  if ("familyVisible" in body) patch.familyVisible = parseBool(body.familyVisible);
  if ("archived" in body) patch.archived = parseBool(body.archived);
  if ("staffAccess" in body) {
    const access = parseStudentDocumentStaffAccess(body.staffAccess);
    if (!access) throw new StudentDocumentValidationError("Choose who on staff can see this.");
    patch.staffAccess = access;
    patch.selectedStaffIds = checkSelectedStaff(access, parseIdList(body.selectedStaffIds));
  }
  return patch;
}

export function readNotifyFamily(value: unknown): boolean {
  // On unless the admin unticks it.
  return value === undefined || value === null || value === "" ? true : parseBool(value);
}
