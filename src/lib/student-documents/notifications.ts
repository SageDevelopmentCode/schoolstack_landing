import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVITY_ACTIONS, logActivityEvent } from "@/lib/activity-log";
import { logOutboundEmailSettledFailures } from "@/lib/admissions/notification-logging";
import { buildEmailNotificationContext, sendStudentDocumentSharedEmail } from "@/lib/emails";
import { loadFamilyNotificationEmails } from "@/lib/notifications/family-notification-emails";
import { schoolParentRootPath } from "@/lib/organization-settings/parent-routes";
import { getRuntimeSiteUrl } from "@/lib/site";
import { parentStudentDocumentsHref } from "./links";
import type { StudentDocumentStudent } from "./queries";
import { studentDocumentCategoryLabel, type StudentDocumentCategory } from "./types";

type SharedInput = {
  organizationId: string;
  student: StudentDocumentStudent;
  document: { id: string; title: string; category: StudentDocumentCategory };
  actorUserId: string;
  actorName: string;
  actorEmail: string;
};

/**
 * The family's notification feed entry (activity event with `familyId`) and
 * an email to the family's notification addresses. Failures are logged, never
 * thrown: the document is already shared.
 */
export async function sendStudentDocumentSharedNotifications(
  admin: SupabaseClient,
  input: SharedInput,
): Promise<void> {
  const familyId = input.student.familyId;
  if (!familyId) return;
  const categoryLabel = studentDocumentCategoryLabel(input.document.category);

  await logActivityEvent(admin, {
    organizationId: input.organizationId,
    actorType: "school_admin",
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    actorName: input.actorName,
    surface: "school_admin",
    action: ACTIVITY_ACTIONS.STUDENT_DOCUMENT_SHARED,
    entityType: "student_document",
    entityId: input.document.id,
    summary: `${input.actorName} shared "${input.document.title}" for ${input.student.firstName}`,
    metadata: {
      familyId,
      studentId: input.student.id,
      studentFirstName: input.student.firstName,
      documentId: input.document.id,
      documentTitle: input.document.title,
      documentCategory: input.document.category,
    },
  });

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .select("name, slug")
    .eq("id", input.organizationId)
    .maybeSingle();
  if (orgError || !org?.slug) return;

  const schoolSlug = String(org.slug);
  const schoolName = String(org.name ?? "Your school");
  const documentUrl = `${getRuntimeSiteUrl()}${parentStudentDocumentsHref(
    schoolParentRootPath(schoolSlug),
    input.student.id,
    input.document.id,
  )}`;
  const notificationContext = buildEmailNotificationContext({
    organizationId: input.organizationId,
    organizationSlug: schoolSlug,
    surface: "web",
    entityType: "student_document",
    entityId: input.document.id,
  });

  const emails = await loadFamilyNotificationEmails(admin, familyId);
  if (emails.length === 0) return;

  const results = await Promise.allSettled(
    emails.map((to) =>
      sendStudentDocumentSharedEmail({
        to,
        schoolName,
        studentFirstName: input.student.firstName,
        documentTitle: input.document.title,
        categoryLabel,
        sharedByName: input.actorName || null,
        documentUrl,
        notificationContext,
      }),
    ),
  );
  await logOutboundEmailSettledFailures(
    admin,
    {
      organizationId: input.organizationId,
      operation: "student_document_shared_email",
      entityType: "student_document",
      entityId: input.document.id,
    },
    results,
  );
}

export async function logStudentDocumentAcknowledged(
  admin: SupabaseClient,
  input: {
    organizationId: string;
    student: StudentDocumentStudent;
    document: { id: string; title: string };
    actorUserId: string;
    actorName: string;
    actorEmail: string;
  },
): Promise<void> {
  await logActivityEvent(admin, {
    organizationId: input.organizationId,
    actorType: "parent",
    actorUserId: input.actorUserId,
    actorEmail: input.actorEmail,
    actorName: input.actorName,
    surface: "parent_portal",
    action: ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED,
    entityType: "student_document",
    entityId: input.document.id,
    summary: `${input.actorName} read "${input.document.title}" for ${input.student.firstName}`,
    metadata: {
      familyId: input.student.familyId,
      studentId: input.student.id,
      studentFirstName: input.student.firstName,
      documentId: input.document.id,
      documentTitle: input.document.title,
    },
  });
}
