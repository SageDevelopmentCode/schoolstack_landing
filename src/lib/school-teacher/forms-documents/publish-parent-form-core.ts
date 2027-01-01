import type { SupabaseClient } from "@supabase/supabase-js";
import {
  countFormAudienceForType,
  resolveFormAudienceForType,
  type FormAudienceOptions,
} from "./audience";
import {
  mapTeacherParentFormRow,
  TEACHER_PARENT_FORM_SELECT,
  type TeacherParentFormRow,
} from "./db-mapper";
import type {
  PublishTeacherParentFormInput,
  TeacherFormAudienceType,
  TeacherFormConfig,
  TeacherParentForm,
  TeacherParentFormStatus,
} from "./types";
import { uploadTeacherFormFile } from "./teacher-form-file-storage";

export async function fetchClassroomNames(
  admin: SupabaseClient,
  organizationId: string,
  classroomIds: string[],
): Promise<string[]> {
  if (classroomIds.length === 0) return [];

  const { data, error } = await admin
    .from("classrooms")
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", classroomIds);

  if (error) throw error;

  const nameById = new Map(
    (data ?? []).map((row) => [String(row.id), String(row.name ?? "Classroom")]),
  );

  return classroomIds
    .map((id) => nameById.get(id))
    .filter((name): name is string => Boolean(name));
}

export async function fetchFamilyNames(
  admin: SupabaseClient,
  organizationId: string,
  familyIds: string[],
): Promise<string[]> {
  if (familyIds.length === 0) return [];

  const { data, error } = await admin
    .from("families")
    .select("id, name")
    .eq("organization_id", organizationId)
    .in("id", familyIds);

  if (error) throw error;

  const nameById = new Map(
    (data ?? []).map((row) => [String(row.id), String(row.name ?? "Family")]),
  );

  return familyIds
    .map((id) => nameById.get(id))
    .filter((name): name is string => Boolean(name));
}

function requiresAudience(input: PublishTeacherParentFormInput): boolean {
  if (input.status === "active") return true;
  return input.audienceType !== "unassigned";
}

export function validatePublishInput(input: PublishTeacherParentFormInput): void {
  if (!input.title.trim()) throw new Error("Title is required.");

  if (requiresAudience(input)) {
    if (input.audienceType === "classrooms" && input.classroomIds.length === 0) {
      throw new Error("Select at least one classroom.");
    }
    if (input.audienceType === "families" && input.familyIds.length === 0) {
      throw new Error("Select at least one family.");
    }
    if (input.audienceType === "unassigned") {
      throw new Error("Choose who should receive this form before sending.");
    }
  }

  if (input.formType === "upload") {
    if (!input.uploadFileName) {
      throw new Error("Upload a document before saving.");
    }
  }

  if (input.formType === "builder") {
    const hasSignature = input.fields.some((field) => field.type === "signature");
    if (!hasSignature) {
      throw new Error("Built forms must include a signature field.");
    }
  }
}

export type MaterializeFormResponsesResult = {
  expectedCount: number;
  insertedCount: number;
};

export type MaterializeFormResponsesOptions = FormAudienceOptions & {
  minExpectedCount?: number;
};

export async function revertFormToDraft(
  admin: SupabaseClient,
  organizationId: string,
  formId: string,
): Promise<void> {
  const { error } = await admin
    .from("teacher_parent_forms")
    .update({
      status: "draft",
      published_at: null,
      total_families: 0,
      updated_at: new Date().toISOString(),
    })
    .eq("organization_id", organizationId)
    .eq("id", formId);

  if (error) throw error;
}

export async function revertFormPublishState(
  admin: SupabaseClient,
  organizationId: string,
  formId: string,
  snapshot: {
    status: TeacherParentFormStatus;
    totalFamilies: number;
    publishedAt: string | null;
  },
): Promise<void> {
  const { error } = await admin
    .from("teacher_parent_forms")
    .update({
      status: snapshot.status,
      published_at: snapshot.publishedAt,
      total_families: snapshot.totalFamilies,
      updated_at: new Date().toISOString(),
    })
    .eq("organization_id", organizationId)
    .eq("id", formId);

  if (error) throw error;
}

export async function materializeFormResponses(
  admin: SupabaseClient,
  organizationId: string,
  formId: string,
  audienceType: TeacherFormAudienceType,
  classroomIds: string[],
  familyIds: string[],
  options: MaterializeFormResponsesOptions = {},
): Promise<MaterializeFormResponsesResult> {
  const families = await resolveFormAudienceForType(
    admin,
    organizationId,
    audienceType,
    classroomIds,
    familyIds,
    { programIds: options.programIds },
  );
  const expectedCount = families.length;

  if (
    options.minExpectedCount != null &&
    options.minExpectedCount > 0 &&
    expectedCount === 0
  ) {
    throw new Error("Failed to materialize form responses for the selected audience.");
  }

  if (expectedCount === 0) {
    return { expectedCount: 0, insertedCount: 0 };
  }

  const rows = families.map((family) => ({
    organization_id: organizationId,
    form_id: formId,
    family_id: family.familyId,
    student_ids: family.studentIds,
    status: "pending" as const,
    responses: {},
  }));

  const { data, error } = await admin
    .from("teacher_parent_form_responses")
    .upsert(rows, { onConflict: "form_id,family_id", ignoreDuplicates: true })
    .select("id");

  if (error) throw error;

  return {
    expectedCount,
    insertedCount: (data ?? []).length,
  };
}

export async function publishParentFormCore(
  admin: SupabaseClient,
  organizationId: string,
  staffMemberId: string,
  input: PublishTeacherParentFormInput,
  uploadFile?: File | null,
  options: FormAudienceOptions = {},
): Promise<TeacherParentForm> {
  validatePublishInput(input);

  const formId = crypto.randomUUID();
  const now = new Date().toISOString();
  const classroomIds =
    input.audienceType === "classrooms" ? input.classroomIds : [];
  const familyIds = input.audienceType === "families" ? input.familyIds : [];
  const classroomNames = await fetchClassroomNames(admin, organizationId, classroomIds);
  const familyNames = await fetchFamilyNames(admin, organizationId, familyIds);

  let config: TeacherFormConfig = {
    classroomNames,
    familyNames,
  };

  if (input.formType === "builder") {
    config = {
      ...config,
      fields: input.fields,
    };
  }

  if (input.formType === "upload") {
    if (!uploadFile) {
      throw new Error("Upload a document before saving.");
    }
    const uploaded = await uploadTeacherFormFile(
      admin,
      { organizationId, formId },
      uploadFile,
    );
    config = {
      ...config,
      upload: {
        storagePath: uploaded.storagePath,
        fileName: uploaded.fileName,
        fileSizeBytes: uploaded.fileSizeBytes,
        mimeType: uploaded.mimeType,
        uploadFormat: uploaded.uploadFormat,
      },
    };
  }

  const isActive = input.status === "active";
  const totalFamilies = isActive
    ? await countFormAudienceForType(
        admin,
        organizationId,
        input.audienceType,
        classroomIds,
        familyIds,
        options,
      )
    : 0;

  const { data, error } = await admin
    .from("teacher_parent_forms")
    .insert({
      id: formId,
      organization_id: organizationId,
      created_by_staff_member_id: staffMemberId,
      title: input.title.trim(),
      description: input.description.trim(),
      form_type: input.formType,
      form_category: input.formCategory === "tuition" ? "tuition" : "general",
      status: input.status,
      audience_type: input.audienceType,
      classroom_ids: classroomIds,
      family_ids: familyIds,
      due_date: input.dueDate,
      require_signature: input.requireSignature,
      config,
      total_families: totalFamilies,
      signed_families: 0,
      published_at: isActive ? now : null,
      archived_at: null,
    })
    .select(TEACHER_PARENT_FORM_SELECT)
    .single();

  if (error) throw error;

  if (isActive) {
    try {
      await materializeFormResponses(
        admin,
        organizationId,
        formId,
        input.audienceType,
        classroomIds,
        familyIds,
        { ...options, minExpectedCount: totalFamilies },
      );
    } catch (err) {
      await revertFormToDraft(admin, organizationId, formId);
      throw err;
    }
  }

  return mapTeacherParentFormRow(data as TeacherParentFormRow);
}
