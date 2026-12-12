import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACTIVITY_ACTIONS,
  formatActivityActionLabel,
} from "@/lib/activity-log";
import { extractStudentLabel } from "@/lib/admissions/application-submissions";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { adminStudentDocumentsHref } from "@/lib/student-documents/links";
import {
  getPaymentById,
  type PaymentRecord,
} from "@/lib/stripe/application-payments";
import { formatCents } from "@/lib/tuition/pricing";
import {
  fetchAssignmentActivityContexts,
  isTuitionAssignmentAction,
  type AssignmentActivityContext,
} from "@/lib/activity-event-context";
import {
  resolveActivityEventLinks,
  tuitionFamiliesAdminHref,
} from "@/lib/activity-event-links";
import { appendCommitteeActivityFocusParams } from "@/lib/committees/committee-workspace-notification-links";

export const SCHOOL_ADMIN_NOTIFICATION_ACTIONS = [
  ACTIVITY_ACTIONS.APPLICATION_SUBMITTED,
  ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED,
  ACTIVITY_ACTIONS.PAYMENT_ACH_VERIFICATION_REQUIRED,
  ACTIVITY_ACTIONS.APPLICATION_UNDER_REVIEW,
  ACTIVITY_ACTIONS.APPLICATION_OBSERVATION,
  ACTIVITY_ACTIONS.APPLICATION_ACCEPTED,
  ACTIVITY_ACTIONS.APPLICATION_DECLINED,
  ACTIVITY_ACTIONS.APPLICATION_WITHDRAWN,
  ACTIVITY_ACTIONS.POST_SUBMIT_VISIT_SCHEDULED,
  ACTIVITY_ACTIONS.ENROLLMENT_COMPLETED,
  ACTIVITY_ACTIONS.PAYMENTS_STRIPE_CONNECTED,
  ACTIVITY_ACTIONS.TUITION_AUTOPAY_ENABLED,
  ACTIVITY_ACTIONS.TUITION_AUTOPAY_DISABLED,
  ACTIVITY_ACTIONS.TUITION_AUTOPAY_SUCCEEDED,
  ACTIVITY_ACTIONS.TUITION_AUTOPAY_FAILED,
  ACTIVITY_ACTIONS.TUITION_PAYMENT_FAILED,
  ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_CREATED,
  ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UNASSIGNED,
  ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UPDATED,
  ACTIVITY_ACTIONS.TUITION_PAYMENT_COMPLETED,
  ACTIVITY_ACTIONS.TUITION_PAYMENT_METHOD_SAVED,
  ACTIVITY_ACTIONS.TUITION_PAYMENT_MANUAL,
  ACTIVITY_ACTIONS.TUITION_PAYMENT_REFUNDED,
  ACTIVITY_ACTIONS.PARENT_PROFILE_PHOTO_UPDATED,
  ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED,
  ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED,
  ACTIVITY_ACTIONS.COMMITTEE_JOIN_REQUESTED,
  ACTIVITY_ACTIONS.COMMITTEE_MESSAGE_POSTED,
  ACTIVITY_ACTIONS.COMMITTEE_TASK_CREATED,
  ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_CREATED,
  ACTIVITY_ACTIONS.COMMITTEE_EVENT_CREATED,
  ACTIVITY_ACTIONS.COMMITTEE_PROJECT_CREATED,
  ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_CREATED,
  ACTIVITY_ACTIONS.MESSAGES_RECEIVED,
  ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_CREATED,
  ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_UPDATED,
  ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_DELETED,
  ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED,
  ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_CREATED,
  ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_UPDATED,
  ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_DELETED,
  ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_PUBLISHED,
  ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_RESPONSE_SUBMITTED,
  ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_CLOSED,
  ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_PUBLISHED,
  ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_RESPONSE_SIGNED,
  ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_ENROLLED,
  ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_WITHDRAWN,
  ACTIVITY_ACTIONS.SCHOOL_GALLERY_PHOTOS_UPLOADED,
  ACTIVITY_ACTIONS.STAFF_HOURS_ADJUSTMENT_REQUESTED,
  ACTIVITY_ACTIONS.BULLETIN_POST_SUBMITTED,
  ACTIVITY_ACTIONS.BULLETIN_POST_WITHDRAWN,
] as const;

export type ActivityNotificationCategory =
  | "applications"
  | "payments"
  | "enrollment"
  | "committees"
  | "program_signups"
  | "messages"
  | "other";

export type SchoolAdminActivityNotification = {
  id: string;
  action: string;
  title: string;
  summary: string;
  subjectLabel: string | null;
  guardianLabel: string | null;
  programName: string | null;
  detail: string;
  createdAt: string;
  href: string;
  ctaLabel: string;
  category: ActivityNotificationCategory;
};

export type ActivityEventForNotification = {
  id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type SchoolAdminActivityNotificationsPage = {
  notifications: SchoolAdminActivityNotification[];
  nextCursor: string | null;
  hasMore: boolean;
};

type ApplicationNotificationContext = {
  subjectLabel: string | null;
  guardianLabel: string | null;
  programName: string | null;
};

export type TuitionNotificationContext = {
  subjectLabel: string | null;
  chargeLabel: string | null;
  familyName: string | null;
  studentName: string | null;
  payerLabel: string | null;
};

const NOTIFICATION_TITLE_BY_ACTION: Partial<Record<string, string>> = {
  [ACTIVITY_ACTIONS.APPLICATION_SUBMITTED]: "New application submitted",
  [ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED]: "Payment received",
  [ACTIVITY_ACTIONS.PAYMENT_ACH_VERIFICATION_REQUIRED]: "Bank verification needed",
  [ACTIVITY_ACTIONS.APPLICATION_UNDER_REVIEW]: "Application under review",
  [ACTIVITY_ACTIONS.APPLICATION_OBSERVATION]: "Application moved to observation",
  [ACTIVITY_ACTIONS.APPLICATION_ACCEPTED]: "Application accepted",
  [ACTIVITY_ACTIONS.APPLICATION_DECLINED]: "Application declined",
  [ACTIVITY_ACTIONS.APPLICATION_WITHDRAWN]: "Application withdrawn",
  [ACTIVITY_ACTIONS.POST_SUBMIT_VISIT_SCHEDULED]: "Visit scheduled",
  [ACTIVITY_ACTIONS.ENROLLMENT_COMPLETED]: "Enrollment completed",
  [ACTIVITY_ACTIONS.PAYMENTS_STRIPE_CONNECTED]: "Payments ready",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_ENABLED]: "Autopay enabled",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_DISABLED]: "Autopay disabled",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_SUCCEEDED]: "Autopay charge succeeded",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_FAILED]: "Autopay charge failed",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_FAILED]: "Tuition bank payment failed",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_CREATED]: "Tuition assigned",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UNASSIGNED]: "Tuition unassigned",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UPDATED]: "Payment plan selected",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_COMPLETED]: "Tuition payment received",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_METHOD_SAVED]: "Payment method saved",
  [ACTIVITY_ACTIONS.PARENT_PROFILE_PHOTO_UPDATED]: "Profile photo updated",
  [ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED]: "Student photo updated",
  [ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED]: "Notification settings updated",
  [ACTIVITY_ACTIONS.COMMITTEE_JOIN_REQUESTED]: "Committee join request",
  [ACTIVITY_ACTIONS.MESSAGES_RECEIVED]: "New message",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_CREATED]: "Student health update",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_UPDATED]: "Student health update",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_DELETED]: "Student health update",
  [ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED]: "Document read by family",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_CREATED]: "Authorized pickup added",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_UPDATED]: "Authorized pickup updated",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_DELETED]: "Authorized pickup removed",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_PUBLISHED]: "Classroom signup published",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_RESPONSE_SUBMITTED]: "Classroom signup response",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_CLOSED]: "Classroom signup closed",
  [ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_PUBLISHED]: "Teacher form published",
  [ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_RESPONSE_SIGNED]: "Teacher form signed",
  [ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_ENROLLED]: "Program sign-up",
  [ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_WITHDRAWN]: "Program withdrawal",
  [ACTIVITY_ACTIONS.SCHOOL_GALLERY_PHOTOS_UPLOADED]: "Photos uploaded",
  [ACTIVITY_ACTIONS.STAFF_HOURS_ADJUSTMENT_REQUESTED]: "Hours adjustment requested",
  [ACTIVITY_ACTIONS.BULLETIN_POST_SUBMITTED]: "Bulletin post to review",
  [ACTIVITY_ACTIONS.BULLETIN_POST_WITHDRAWN]: "Bulletin post withdrawn",
};

const DEFAULT_NOTIFICATION_DAYS = 30;
const DEFAULT_NOTIFICATION_PAGE_SIZE = 15;
const MAX_NOTIFICATION_PAGE_SIZE = 30;

export const ACTIVITY_NOTIFICATION_DAYS = DEFAULT_NOTIFICATION_DAYS;

const APPLICATION_CONTEXT_SELECT = `
  id,
  responses,
  students:student_id (
    first_name,
    last_name
  ),
  guardians:primary_guardian_id (
    first_name,
    last_name
  ),
  programs (
    name
  )
`;

function metadataString(
  metadata: Record<string, unknown>,
  key: string,
): string | null {
  const value = metadata[key];
  if (typeof value !== "string" || !value.trim()) return null;
  return value.trim();
}

function metadataStringArray(
  metadata: Record<string, unknown>,
  key: string,
): string[] {
  const value = metadata[key];
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function isSchoolOfficeLabel(label: string): boolean {
  return label.endsWith(" Office");
}

function metadataNumber(
  metadata: Record<string, unknown>,
  key: string,
): number | null {
  const value = metadata[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function formatSubjectShortLabel(
  first?: string | null,
  last?: string | null,
): string | null {
  const firstName = first?.trim();
  const lastName = last?.trim();

  if (firstName && lastName) {
    return `${firstName} ${lastName.charAt(0).toUpperCase()}.`;
  }
  if (firstName) return firstName;
  if (lastName) return lastName;
  return null;
}

export function shortenSubjectLabel(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return trimmed;

  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) return trimmed;

  const first = parts[0];
  const last = parts[parts.length - 1];
  return `${first} ${last.charAt(0).toUpperCase()}.`;
}

function parseStringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string") {
      result[key] = entry;
    } else if (entry != null) {
      result[key] = String(entry);
    }
  }
  return result;
}

export function encodeActivityNotificationCursor(
  createdAt: string,
  id: string,
): string {
  return `${createdAt}|${id}`;
}

export function decodeActivityNotificationCursor(
  cursor: string,
): { createdAt: string; id: string } | null {
  const separatorIndex = cursor.indexOf("|");
  if (separatorIndex <= 0) return null;

  const createdAt = cursor.slice(0, separatorIndex);
  const id = cursor.slice(separatorIndex + 1);
  if (!createdAt || !id) return null;

  return { createdAt, id };
}

export function getActivityNotificationCategory(
  action: string,
): ActivityNotificationCategory {
  if (
    action.startsWith("application.") ||
    action === ACTIVITY_ACTIONS.POST_SUBMIT_VISIT_SCHEDULED
  ) {
    return "applications";
  }
  if (
    action.startsWith("enrollment.") ||
    action === ACTIVITY_ACTIONS.ENROLLMENT_COMPLETED
  ) {
    return "enrollment";
  }
  if (
    action.startsWith("payments.") ||
    action.startsWith("tuition.") ||
    action === ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED ||
    action === ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED
  ) {
    return "payments";
  }
  if (action.startsWith("parent.")) {
    return "other";
  }
  if (action.startsWith("committee.")) {
    return "committees";
  }
  if (action.startsWith("friday_branch.")) {
    return "program_signups";
  }
  if (action === ACTIVITY_ACTIONS.MESSAGES_RECEIVED) {
    return "messages";
  }
  return "other";
}

export function formatSchoolAdminMessageNotificationTitle(
  metadata: Record<string, unknown>,
): string {
  const senderName = metadataString(metadata, "senderName");
  const senderPortal = metadataString(metadata, "senderPortal");
  const recipientLabels = metadataStringArray(metadata, "recipientLabels");

  if (!senderName) {
    return "New message";
  }

  if (senderPortal === "parent") {
    const personRecipients = recipientLabels.filter(
      (label) => !isSchoolOfficeLabel(label),
    );
    if (personRecipients.length === 0) {
      return `New message from ${senderName}`;
    }
    return `New message between ${senderName} and ${personRecipients[0]}`;
  }

  if (senderPortal === "teacher") {
    const personRecipients = recipientLabels.filter(
      (label) => !isSchoolOfficeLabel(label),
    );
    if (personRecipients.length > 0) {
      return `New message between ${personRecipients[0]} and ${senderName}`;
    }
    return `New message from ${senderName}`;
  }

  return `New message from ${senderName}`;
}

export function formatActivityNotificationTitle(action: string): string {
  return (
    NOTIFICATION_TITLE_BY_ACTION[action] ?? formatActivityActionLabel(action)
  );
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `${diffWeeks}w ago`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function submissionsHref(slug: string, applicationId: string): string {
  return `${schoolAdminPath(slug, "admissions", "submissions")}?application=${applicationId}`;
}

function paymentsHref(slug: string): string {
  return schoolAdminPath(slug, "admissions", "payments");
}

function committeesHref(slug: string, committeeId?: string | null): string {
  const base = schoolAdminPath(slug, "committees");
  if (!committeeId) return base;
  return `${base}?committee=${committeeId}&section=members`;
}

function tuitionHref(slug: string): string {
  return schoolAdminPath(slug, "my_school", "tuition");
}

function studentsHref(slug: string): string {
  return schoolAdminPath(slug, "students");
}

function isStudentHealthNotificationAction(action: string): boolean {
  return (
    action === ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_CREATED ||
    action === ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_UPDATED ||
    action === ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_DELETED
  );
}

function isAuthorizedPickupNotificationAction(action: string): boolean {
  return (
    action === ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_CREATED ||
    action === ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_UPDATED ||
    action === ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_DELETED
  );
}

function isClassroomSignupNotificationAction(action: string): boolean {
  return (
    action === ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_PUBLISHED ||
    action === ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_RESPONSE_SUBMITTED ||
    action === ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_CLOSED
  );
}

function isFridayBranchNotificationAction(action: string): boolean {
  return (
    action === ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_ENROLLED ||
    action === ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_WITHDRAWN
  );
}

function fridayBranchAdminHref(slug: string, classId?: string | null): string {
  const base = schoolAdminPath(slug, "my_school", "friday_branch");
  if (!classId) return base;
  return `${base}?class=${encodeURIComponent(classId)}`;
}

function classroomSignupPreviewHref(
  slug: string,
  staffMemberId: string | null,
  signupId: string | null,
): string {
  if (!staffMemberId || !signupId) {
    return `/admin/preview/${slug}`;
  }
  return `/admin/preview/${slug}/teacher/${staffMemberId}/classroom_signups/${signupId}`;
}

function mapApplicationRowToContext(
  row: Record<string, unknown>,
): ApplicationNotificationContext {
  const responses = parseStringRecord(row.responses);
  const student = row.students as
    | { first_name?: string; last_name?: string }
    | { first_name?: string; last_name?: string }[]
    | null;
  const studentRow = Array.isArray(student) ? student[0] : student;
  const studentFromTable = studentRow
    ? formatSubjectShortLabel(studentRow.first_name, studentRow.last_name)
    : null;
  const studentFromResponses = extractStudentLabel(responses);
  const subjectLabel =
    studentFromTable ??
    (studentFromResponses ? shortenSubjectLabel(studentFromResponses) : null);

  const program = row.programs as { name?: string } | { name?: string }[] | null;
  const programRow = Array.isArray(program) ? program[0] : program;
  const guardian = row.guardians as
    | { first_name?: string; last_name?: string }
    | { first_name?: string; last_name?: string }[]
    | null;
  const guardianRow = Array.isArray(guardian) ? guardian[0] : guardian;
  const guardianLabel = guardianRow
    ? formatSubjectShortLabel(guardianRow.first_name, guardianRow.last_name)
    : null;

  return {
    subjectLabel,
    guardianLabel,
    programName: programRow?.name ? String(programRow.name) : null,
  };
}

async function fetchApplicationNotificationContexts(
  supabase: SupabaseClient,
  applicationIds: string[],
): Promise<Map<string, ApplicationNotificationContext>> {
  const uniqueIds = [...new Set(applicationIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("applications")
    .select(APPLICATION_CONTEXT_SELECT)
    .in("id", uniqueIds);

  if (error) throw error;

  const contexts = new Map<string, ApplicationNotificationContext>();
  for (const row of data ?? []) {
    contexts.set(
      String(row.id),
      mapApplicationRowToContext(row as Record<string, unknown>),
    );
  }
  return contexts;
}

type PaymentNotificationContext = {
  amountCents: number;
  currency: string;
  label: string | null;
};

function resolveApplicationPaymentFeeLabel(
  paymentLabel: string | null | undefined,
  entityType: string | null | undefined,
): string {
  if (paymentLabel?.trim()) return paymentLabel.trim();
  if (entityType === "application") return "application fee";
  return "fee";
}

export function formatGuardianActionForStudent(
  guardianLabel: string | null | undefined,
  studentLabel: string,
  guardianActionPhrase: string,
  studentOnlyPhrase: string,
): string {
  if (guardianLabel && guardianLabel !== studentLabel) {
    return `${guardianLabel} ${guardianActionPhrase} for ${studentLabel}`;
  }
  return studentOnlyPhrase;
}

function resolvePaymentIdForEvent(
  event: ActivityEventForNotification,
): string | null {
  const fromMetadata = metadataString(event.metadata, "paymentId");
  if (fromMetadata) return fromMetadata;

  if (event.entity_type === "payment" && event.entity_id) {
    return event.entity_id;
  }

  return null;
}

function formatPaymentAmountLabel(
  amount: Pick<PaymentNotificationContext, "amountCents" | "currency"> | null,
): string | null {
  if (!amount || amount.amountCents <= 0) return null;
  return formatCents(amount.amountCents, amount.currency);
}

async function fetchPaymentNotificationContexts(
  supabase: SupabaseClient,
  events: ActivityEventForNotification[],
): Promise<Map<string, PaymentNotificationContext>> {
  const paymentIds = new Set<string>();
  const directAmounts = new Map<string, PaymentNotificationContext>();

  for (const event of events) {
    if (event.action !== ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED) {
      continue;
    }

    const amountCents = metadataNumber(event.metadata, "amountCents");
    if (amountCents != null && amountCents > 0) {
      directAmounts.set(event.id, {
        amountCents,
        currency: metadataString(event.metadata, "currency") ?? "USD",
        label:
          metadataString(event.metadata, "chargeLabel") ??
          metadataString(event.metadata, "paymentLabel"),
      });
      continue;
    }

    const paymentId = resolvePaymentIdForEvent(event);
    if (paymentId) {
      paymentIds.add(paymentId);
    }
  }

  const paymentsById = new Map<string, PaymentNotificationContext>();
  await Promise.all(
    [...paymentIds].map(async (paymentId) => {
      const payment = await getPaymentById(supabase, paymentId);
      if (!payment) return;

      const amountCents = payment.chargedAmountCents ?? payment.amountCents;
      if (amountCents <= 0) return;

      paymentsById.set(paymentId, {
        amountCents,
        currency: payment.currency,
        label: payment.label?.trim() || null,
      });
    }),
  );

  const contextsByEventId = new Map<string, PaymentNotificationContext>();
  for (const event of events) {
    if (event.action !== ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED) {
      continue;
    }

    const directAmount = directAmounts.get(event.id);
    if (directAmount) {
      contextsByEventId.set(event.id, directAmount);
      continue;
    }

    const paymentId = resolvePaymentIdForEvent(event);
    if (!paymentId) continue;

    const paymentContext = paymentsById.get(paymentId);
    if (paymentContext) {
      contextsByEventId.set(event.id, paymentContext);
    }
  }

  return contextsByEventId;
}

export function resolveTuitionChargeIdForEvent(
  event: Pick<
    ActivityEventForNotification,
    "entity_type" | "entity_id" | "metadata"
  >,
): string | null {
  if (event.entity_type === "tuition_charge" && event.entity_id) {
    return event.entity_id;
  }

  const fromMetadata = metadataString(event.metadata, "tuitionChargeId");
  if (fromMetadata) return fromMetadata;

  const chargeId = metadataString(event.metadata, "chargeId");
  if (chargeId) return chargeId;

  return null;
}

type GuardianPayerRow = {
  userId: string | null;
  firstName: string;
  lastName: string;
};

function resolvePayerLabelForPayment(
  payment: PaymentRecord,
  guardiansByFamilyId: Map<string, GuardianPayerRow[]>,
  familyNameById: Map<string, string>,
): string | null {
  if (payment.payerUserId && payment.familyId) {
    const guardians = guardiansByFamilyId.get(payment.familyId) ?? [];
    const payer = guardians.find(
      (guardian) => guardian.userId === payment.payerUserId,
    );
    if (payer) {
      return formatSubjectShortLabel(payer.firstName, payer.lastName);
    }
  }

  if (payment.familyId) {
    const familyName = familyNameById.get(payment.familyId);
    if (familyName) return familyName;
  }

  return null;
}

export async function fetchTuitionNotificationContexts(
  supabase: SupabaseClient,
  events: ActivityEventForNotification[],
): Promise<Map<string, TuitionNotificationContext>> {
  const chargeIds = new Set<string>();

  for (const event of events) {
    const chargeId = resolveTuitionChargeIdForEvent(event);
    if (chargeId) {
      chargeIds.add(chargeId);
    }
  }

  if (chargeIds.size === 0) {
    return new Map();
  }

  const { data: charges, error: chargesError } = await supabase
    .from("tuition_charges")
    .select("id, label, family_id, assignment_id, families(name)")
    .in("id", [...chargeIds]);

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

  const studentNameByAssignmentId = new Map<string, string>();

  if (assignmentIds.length > 0) {
    const { data: assignments, error: assignmentsError } = await supabase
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

    const enrollmentStudentId = new Map<string, string | null>();
    if (enrollmentIds.length > 0) {
      const { data: enrollments, error: enrollmentsError } = await supabase
        .from("enrollments")
        .select("id, student_id")
        .in("id", enrollmentIds);

      if (enrollmentsError) throw enrollmentsError;

      for (const enrollment of enrollments ?? []) {
        enrollmentStudentId.set(
          String(enrollment.id),
          enrollment.student_id ? String(enrollment.student_id) : null,
        );
      }
    }

    const studentIds = [
      ...new Set(
        [...enrollmentStudentId.values()].filter((id): id is string => Boolean(id)),
      ),
    ];

    const studentNameById = new Map<string, string>();
    if (studentIds.length > 0) {
      const { data: students, error: studentsError } = await supabase
        .from("students")
        .select("id, first_name, last_name")
        .in("id", studentIds);

      if (studentsError) throw studentsError;

      for (const student of students ?? []) {
        studentNameById.set(
          String(student.id),
          [student.first_name, student.last_name].filter(Boolean).join(" ").trim() ||
            "Student",
        );
      }
    }

    const assignmentEnrollmentId = new Map(
      (assignments ?? []).map((assignment) => [
        String(assignment.id),
        assignment.enrollment_id ? String(assignment.enrollment_id) : null,
      ]),
    );

    for (const assignmentId of assignmentIds) {
      const enrollmentId = assignmentEnrollmentId.get(assignmentId) ?? null;
      if (!enrollmentId) continue;
      const studentId = enrollmentStudentId.get(enrollmentId) ?? null;
      if (!studentId) continue;
      const studentName = studentNameById.get(studentId);
      if (studentName) {
        studentNameByAssignmentId.set(assignmentId, studentName);
      }
    }
  }

  const familyNameById = new Map<string, string>();
  for (const charge of charges ?? []) {
    const family = charge.families as { name?: string } | { name?: string }[] | null;
    const familyRow = Array.isArray(family) ? family[0] : family;
    const familyName =
      typeof familyRow?.name === "string" ? familyRow.name.trim() : null;
    if (charge.family_id && familyName) {
      familyNameById.set(String(charge.family_id), familyName);
    }
  }

  const paymentIdsByChargeId = new Map<string, string>();
  for (const event of events) {
    if (event.action !== ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED) {
      continue;
    }
    const chargeId = resolveTuitionChargeIdForEvent(event);
    const paymentId = metadataString(event.metadata, "paymentId");
    if (chargeId && paymentId) {
      paymentIdsByChargeId.set(chargeId, paymentId);
    }
  }

  const paymentsById = new Map<string, PaymentRecord>();
  await Promise.all(
    [...new Set(paymentIdsByChargeId.values())].map(async (paymentId) => {
      const payment = await getPaymentById(supabase, paymentId);
      if (payment) {
        paymentsById.set(paymentId, payment);
      }
    }),
  );

  const paymentFamilyIds = [
    ...new Set(
      [...paymentsById.values()]
        .map((payment) => payment.familyId)
        .filter((id): id is string => Boolean(id)),
    ),
  ].filter((familyId) => !familyNameById.has(familyId));

  if (paymentFamilyIds.length > 0) {
    const { data: families, error: familiesError } = await supabase
      .from("families")
      .select("id, name")
      .in("id", paymentFamilyIds);

    if (familiesError) throw familiesError;

    for (const family of families ?? []) {
      const name =
        typeof family.name === "string" ? family.name.trim() : "";
      if (name) {
        familyNameById.set(String(family.id), name);
      }
    }
  }

  const guardianFamilyIds = [
    ...new Set([
      ...familyNameById.keys(),
      ...[...paymentsById.values()]
        .map((payment) => payment.familyId)
        .filter((id): id is string => Boolean(id)),
    ]),
  ];

  const guardiansByFamilyId = new Map<string, GuardianPayerRow[]>();
  if (guardianFamilyIds.length > 0) {
    const { data: guardians, error: guardiansError } = await supabase
      .from("guardians")
      .select("family_id, user_id, first_name, last_name")
      .in("family_id", guardianFamilyIds);

    if (guardiansError) throw guardiansError;

    for (const guardian of guardians ?? []) {
      const familyId = String(guardian.family_id);
      const rows = guardiansByFamilyId.get(familyId) ?? [];
      rows.push({
        userId:
          guardian.user_id != null && String(guardian.user_id).trim() !== ""
            ? String(guardian.user_id)
            : null,
        firstName: String(guardian.first_name ?? ""),
        lastName: String(guardian.last_name ?? ""),
      });
      guardiansByFamilyId.set(familyId, rows);
    }
  }

  const payerLabelByChargeId = new Map<string, string | null>();
  for (const [chargeId, paymentId] of paymentIdsByChargeId) {
    const payment = paymentsById.get(paymentId);
    payerLabelByChargeId.set(
      chargeId,
      payment
        ? resolvePayerLabelForPayment(
            payment,
            guardiansByFamilyId,
            familyNameById,
          )
        : null,
    );
  }

  const contexts = new Map<string, TuitionNotificationContext>();

  for (const charge of charges ?? []) {
    const chargeId = String(charge.id);
    const familyName = familyNameById.get(String(charge.family_id ?? "")) ?? null;
    const assignmentId = charge.assignment_id
      ? String(charge.assignment_id)
      : null;
    const studentName = assignmentId
      ? studentNameByAssignmentId.get(assignmentId) ?? null
      : null;
    const subjectLabel = studentName ?? familyName;

    contexts.set(chargeId, {
      subjectLabel,
      chargeLabel: String(charge.label ?? ""),
      familyName,
      studentName,
      payerLabel: payerLabelByChargeId.get(chargeId) ?? null,
    });
  }

  return contexts;
}

export function formatActivityNotificationDetail(
  action: string,
  subjectLabel: string | null,
  fallbackSummary: string,
  paymentAmountLabel?: string | null,
  tuitionContext?: TuitionNotificationContext | null,
  options?: {
    guardianLabel?: string | null;
    paymentLabel?: string | null;
    entityType?: string | null;
    assignmentContext?: AssignmentActivityContext | null;
    metadata?: Record<string, unknown>;
  },
): string {
  const metadata = options?.metadata ?? {};
  const assignmentContext = options?.assignmentContext ?? null;

  if (isTuitionAssignmentAction(action)) {
    const changes = metadata.changes;
    if (Array.isArray(changes) && typeof changes[0] === "string") {
      const first = changes[0].trim();
      if (first) return first;
    }

    const ctx = assignmentContext;
    const student = ctx?.studentName ?? subjectLabel;
    const family = ctx?.familyName ?? options?.guardianLabel ?? null;
    const plan = ctx?.ratePlanName;

    if (action === ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UNASSIGNED) {
      const subject = student ?? family ?? "a student";
      const planPart = plan ? ` (${plan})` : "";
      return `Unassigned tuition for ${subject}${planPart} and voided open charges`;
    }

    if (
      action === ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UPDATED &&
      fallbackSummary.toLowerCase().includes("payment plan")
    ) {
      const subject = student ?? family ?? "a family";
      const planName = ctx?.paymentPlanName;
      if (planName) {
        return `${subject} selected payment plan “${planName}”`;
      }
      return family
        ? `${family} selected a tuition payment plan`
        : fallbackSummary;
    }

    if (student || family || plan) {
      const subject = student ?? family ?? "a student";
      const familyPart =
        student && family && student !== family ? ` (${family})` : "";
      const planPart = plan ? `“${plan}”` : "tuition";
      return `Assigned ${planPart} to ${subject}${familyPart}`;
    }
  }

  if (action === ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_PUBLISHED) {
    const summary = fallbackSummary.trim();
    if (summary.includes('"') || summary.toLowerCase().includes("posted ")) {
      return summary;
    }
    const formTitle = metadataString(metadata, "formTitle");
    const teacherName = metadataString(metadata, "teacherName");
    const dueDate = metadataString(metadata, "dueDate");
    if (formTitle && teacherName) {
      return dueDate
        ? `Published “${formTitle}” from ${teacherName} · Due ${dueDate}`
        : `Published “${formTitle}” from ${teacherName} for families to sign`;
    }
    if (formTitle) {
      return `Published “${formTitle}” for families to sign`;
    }
  }

  if (action === ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED) {
    const summary = fallbackSummary.trim();
    if (summary) return summary;
    const documentTitle = metadataString(metadata, "documentTitle");
    if (documentTitle) return `A family read “${documentTitle}”`;
  }

  if (action === ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_RESPONSE_SIGNED) {
    const formTitle = metadataString(metadata, "formTitle");
    const familyName = metadataString(metadata, "familyName");
    if (formTitle && familyName) {
      return `${familyName} signed “${formTitle}”`;
    }
    if (fallbackSummary.trim()) return fallbackSummary.trim();
  }

  if (
    action === ACTIVITY_ACTIONS.TUITION_PAYMENT_COMPLETED &&
    tuitionContext == null
  ) {
    const payer =
      metadataString(metadata, "payerLabel") ??
      metadataString(metadata, "guardianName") ??
      metadataString(metadata, "familyName");
    const amountCents = metadataNumber(metadata, "amountCents");
    const amountLabel =
      amountCents != null && amountCents > 0 ? formatCents(amountCents) : null;
    if (payer && amountLabel) {
      return `${payer} paid ${amountLabel}`;
    }
    if (payer && Array.isArray(metadata.changes) && metadata.changes[0]) {
      return String(metadata.changes[0]);
    }
  }

  const isTuitionPayment =
    (action === ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED ||
      action === ACTIVITY_ACTIONS.TUITION_PAYMENT_COMPLETED) &&
    tuitionContext != null;

  if (isTuitionPayment) {
    const payer =
      tuitionContext.payerLabel ?? tuitionContext.familyName ?? "A family";
    const student = tuitionContext.studentName
      ? shortenSubjectLabel(tuitionContext.studentName)
      : null;
    const amountPart = paymentAmountLabel ? ` ${paymentAmountLabel}` : "";

    if (student) {
      return formatGuardianActionForStudent(
        payer !== student ? payer : null,
        student,
        `paid${amountPart}`,
        `${payer} paid${amountPart} for ${student}`,
      );
    }

    return `${payer} paid${amountPart}`;
  }

  if (action === ACTIVITY_ACTIONS.TUITION_AUTOPAY_SUCCEEDED) {
    if (paymentAmountLabel && !fallbackSummary.includes(paymentAmountLabel)) {
      return `${fallbackSummary} — ${paymentAmountLabel}`;
    }
    return fallbackSummary;
  }

  const familyLabel = options?.guardianLabel ?? null;

  if (action === ACTIVITY_ACTIONS.TUITION_AUTOPAY_ENABLED) {
    return familyLabel
      ? `${familyLabel} enabled tuition autopay`
      : "A family enabled tuition autopay";
  }

  if (action === ACTIVITY_ACTIONS.TUITION_AUTOPAY_DISABLED) {
    return familyLabel
      ? `${familyLabel} disabled tuition autopay`
      : "A family disabled tuition autopay";
  }

  if (action === ACTIVITY_ACTIONS.TUITION_PAYMENT_FAILED) {
    const payer =
      tuitionContext?.payerLabel ??
      tuitionContext?.familyName ??
      familyLabel ??
      subjectLabel;
    const charge =
      tuitionContext?.chargeLabel ??
      metadataString(metadata, "chargeLabel") ??
      "tuition";
    const amountCents = metadataNumber(metadata, "amountCents");
    const amountPart =
      amountCents != null && amountCents > 0
        ? ` (${formatCents(amountCents)})`
        : paymentAmountLabel
          ? ` (${paymentAmountLabel})`
          : "";
    const student = tuitionContext?.studentName
      ? shortenSubjectLabel(tuitionContext.studentName)
      : null;

    if (student && payer) {
      return `${payer}'s bank payment for ${student}'s ${charge}${amountPart} did not go through`;
    }
    if (payer) {
      return `${payer}'s bank payment for ${charge}${amountPart} did not go through`;
    }
    return fallbackSummary;
  }

  if (action === ACTIVITY_ACTIONS.TUITION_PAYMENT_METHOD_SAVED) {
    return familyLabel
      ? `${familyLabel} saved a payment method`
      : fallbackSummary;
  }

  if (action === ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UPDATED) {
    if (fallbackSummary.toLowerCase().includes("payment plan")) {
      return familyLabel
        ? `${familyLabel} selected a tuition payment plan`
        : fallbackSummary;
    }
    return fallbackSummary;
  }

  if (action === ACTIVITY_ACTIONS.PARENT_PROFILE_PHOTO_UPDATED) {
    return familyLabel
      ? `${familyLabel} updated their profile photo`
      : fallbackSummary;
  }

  if (action === ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED) {
    const studentName = subjectLabel;
    if (familyLabel && studentName) {
      return `${familyLabel} updated ${studentName}'s profile photo`;
    }
    return fallbackSummary;
  }

  if (action === ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED) {
    return familyLabel
      ? `${familyLabel} updated notification email settings`
      : fallbackSummary;
  }

  if (!subjectLabel) {
    return fallbackSummary;
  }

  const guardianLabel = options?.guardianLabel ?? null;

  switch (action) {
    case ACTIVITY_ACTIONS.APPLICATION_SUBMITTED:
      return formatGuardianActionForStudent(
        guardianLabel,
        subjectLabel,
        "submitted an application",
        `${subjectLabel} submitted an application`,
      );
    case ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED: {
      const feeLabel = resolveApplicationPaymentFeeLabel(
        options?.paymentLabel,
        options?.entityType,
      );

      if (guardianLabel && guardianLabel !== subjectLabel) {
        const paymentPhrase = paymentAmountLabel
          ? `paid a ${paymentAmountLabel} ${feeLabel}`
          : `paid a ${feeLabel}`;
        return formatGuardianActionForStudent(
          guardianLabel,
          subjectLabel,
          paymentPhrase,
          paymentAmountLabel
            ? `${subjectLabel} paid a ${paymentAmountLabel} application fee`
            : `${subjectLabel} paid an application fee`,
        );
      }

      return paymentAmountLabel
        ? `${subjectLabel} paid a ${paymentAmountLabel} application fee`
        : `${subjectLabel} paid an application fee`;
    }
    case ACTIVITY_ACTIONS.APPLICATION_UNDER_REVIEW:
      return `${subjectLabel}'s application is under review`;
    case ACTIVITY_ACTIONS.APPLICATION_OBSERVATION:
      return `${subjectLabel}'s application moved to observation`;
    case ACTIVITY_ACTIONS.APPLICATION_ACCEPTED:
      return `${subjectLabel}'s application was accepted`;
    case ACTIVITY_ACTIONS.APPLICATION_DECLINED:
      return `${subjectLabel}'s application was declined`;
    case ACTIVITY_ACTIONS.APPLICATION_WITHDRAWN:
      return `${subjectLabel}'s application was withdrawn`;
    case ACTIVITY_ACTIONS.POST_SUBMIT_VISIT_SCHEDULED:
      return formatGuardianActionForStudent(
        guardianLabel,
        subjectLabel,
        "scheduled a visit",
        `${subjectLabel} scheduled a visit`,
      );
    case ACTIVITY_ACTIONS.ENROLLMENT_COMPLETED:
      return formatGuardianActionForStudent(
        guardianLabel,
        subjectLabel,
        "finished enrollment",
        `${subjectLabel} finished enrollment`,
      );
    default:
      return fallbackSummary;
  }
}

async function batchLookupPaymentApplicationIds(
  supabase: SupabaseClient,
  paymentIds: string[],
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();
  if (paymentIds.length === 0) return results;

  const { data, error } = await supabase
    .from("application_payments")
    .select("id, application_id")
    .in("id", paymentIds);

  if (error) throw error;

  for (const row of data ?? []) {
    results.set(
      String(row.id),
      row.application_id ? String(row.application_id) : null,
    );
  }

  return results;
}

async function resolveApplicationIdsForEvents(
  supabase: SupabaseClient,
  events: ActivityEventForNotification[],
): Promise<Map<string, string | null>> {
  const eventResults = new Map<string, string | null>();
  const entityCache = new Map<string, string | null>();
  const enrollmentIds = new Set<string>();
  const checklistItemIds = new Set<string>();
  const paymentIds = new Set<string>();
  const deferredEvents: ActivityEventForNotification[] = [];

  for (const event of events) {
    const fromMetadata = metadataString(event.metadata, "applicationId");
    if (fromMetadata) {
      eventResults.set(event.id, fromMetadata);
      continue;
    }

    if (event.entity_type === "application" && event.entity_id) {
      eventResults.set(event.id, event.entity_id);
      continue;
    }

    const paymentIdFromMetadata = metadataString(event.metadata, "paymentId");
    if (paymentIdFromMetadata) {
      paymentIds.add(paymentIdFromMetadata);
    }

    if (!event.entity_id) {
      deferredEvents.push(event);
      continue;
    }

    const cacheKey = `${event.entity_type}:${event.entity_id}`;
    if (entityCache.has(cacheKey)) {
      eventResults.set(event.id, entityCache.get(cacheKey) ?? null);
      continue;
    }

    if (event.entity_type === "enrollment") {
      enrollmentIds.add(event.entity_id);
    } else if (event.entity_type === "enrollment_checklist_item") {
      checklistItemIds.add(event.entity_id);
    } else if (event.entity_type === "payment") {
      paymentIds.add(event.entity_id);
    }

    deferredEvents.push(event);
  }

  const [enrollmentResult, checklistResult, paymentApplicationIds] =
    await Promise.all([
      enrollmentIds.size > 0
        ? supabase
            .from("enrollments")
            .select("id, application_id")
            .in("id", [...enrollmentIds])
        : Promise.resolve({ data: [], error: null }),
      checklistItemIds.size > 0
        ? supabase
            .from("enrollment_checklist_items")
            .select("id, enrollment_checklists(application_id)")
            .in("id", [...checklistItemIds])
        : Promise.resolve({ data: [], error: null }),
      batchLookupPaymentApplicationIds(supabase, [...paymentIds]),
    ]);

  if (enrollmentResult.error) throw enrollmentResult.error;
  if (checklistResult.error) throw checklistResult.error;

  for (const row of enrollmentResult.data ?? []) {
    entityCache.set(
      `enrollment:${String(row.id)}`,
      row.application_id ? String(row.application_id) : null,
    );
  }

  for (const row of checklistResult.data ?? []) {
    const checklist = row.enrollment_checklists as
      | { application_id?: string }
      | { application_id?: string }[]
      | null;
    const checklistRow = Array.isArray(checklist) ? checklist[0] : checklist;
    entityCache.set(
      `enrollment_checklist_item:${String(row.id)}`,
      checklistRow?.application_id ? String(checklistRow.application_id) : null,
    );
  }

  for (const [paymentId, applicationId] of paymentApplicationIds) {
    entityCache.set(`payment:${paymentId}`, applicationId);
  }

  for (const event of deferredEvents) {
    if (eventResults.has(event.id)) continue;

    let applicationId: string | null = null;

    if (event.entity_id) {
      const cacheKey = `${event.entity_type}:${event.entity_id}`;
      applicationId = entityCache.get(cacheKey) ?? null;
    }

    const paymentId = metadataString(event.metadata, "paymentId");
    if (!applicationId && paymentId) {
      applicationId = paymentApplicationIds.get(paymentId) ?? null;
    }

    eventResults.set(event.id, applicationId);
  }

  return eventResults;
}

export async function resolveActivityNotificationLink(
  supabase: SupabaseClient,
  slug: string,
  event: ActivityEventForNotification,
  applicationId: string | null,
): Promise<{ href: string; ctaLabel: string }> {
  if (event.action === ACTIVITY_ACTIONS.PAYMENTS_STRIPE_CONNECTED) {
    return { href: paymentsHref(slug), ctaLabel: "View payments" };
  }

  if (
    event.entity_type === "tuition_charge" ||
    event.action.startsWith("tuition.")
  ) {
    const familyId = metadataString(event.metadata, "familyId");
    if (isTuitionAssignmentAction(event.action) || familyId) {
      return {
        href: tuitionFamiliesAdminHref(slug, familyId),
        ctaLabel: familyId ? "Open family billing" : "View tuition",
      };
    }
    return { href: tuitionHref(slug), ctaLabel: "View tuition" };
  }

  if (event.action === ACTIVITY_ACTIONS.SCHOOL_GALLERY_PHOTOS_UPLOADED) {
    return {
      href: schoolAdminPath(slug, "photos"),
      ctaLabel: "View photos",
    };
  }

  if (event.action === ACTIVITY_ACTIONS.BULLETIN_POST_SUBMITTED) {
    const postId = metadataString(event.metadata, "postId") ?? event.entity_id;
    const params = new URLSearchParams({ view: "pending" });
    if (postId) params.set("post", postId);
    return {
      href: `${schoolAdminPath(slug, "bulletin")}?${params.toString()}`,
      ctaLabel: "Review post",
    };
  }

  if (event.action === ACTIVITY_ACTIONS.BULLETIN_POST_WITHDRAWN) {
    return {
      href: `${schoolAdminPath(slug, "bulletin")}?view=pending`,
      ctaLabel: "Open bulletin",
    };
  }

  if (event.action === ACTIVITY_ACTIONS.STAFF_HOURS_ADJUSTMENT_REQUESTED) {
    const requestId =
      metadataString(event.metadata, "requestId") ?? event.entity_id;
    const params = new URLSearchParams({ view: "requests" });
    if (requestId) params.set("request", requestId);
    return {
      href: `${schoolAdminPath(slug, "my_school", "staff_hours")}?${params.toString()}`,
      ctaLabel: "Review adjustment",
    };
  }

  if (
    event.action === ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_PUBLISHED ||
    event.action === ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_RESPONSE_SIGNED
  ) {
    const resolved = resolveActivityEventLinks(slug, {
      action: event.action,
      entity_type: event.entity_type,
      entity_id: event.entity_id,
      metadata: event.metadata,
    });
    if (resolved) {
      return resolved.primary;
    }
  }

  if (
    event.action === ACTIVITY_ACTIONS.PARENT_PROFILE_PHOTO_UPDATED ||
    event.action === ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED
  ) {
    const studentId = metadataString(event.metadata, "studentId");
    if (studentId) {
      return {
        href: schoolAdminPath(slug, "students", studentId),
        ctaLabel: "View student",
      };
    }
    return { href: studentsHref(slug), ctaLabel: "View students" };
  }

  if (event.action === ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED) {
    return { href: tuitionHref(slug), ctaLabel: "View billing" };
  }

  if (event.action === ACTIVITY_ACTIONS.COMMITTEE_JOIN_REQUESTED) {
    const committeeId = metadataString(event.metadata, "committeeId");
    return {
      href: committeesHref(slug, committeeId),
      ctaLabel: "Review request",
    };
  }

  if (
    event.action === ACTIVITY_ACTIONS.COMMITTEE_MESSAGE_POSTED ||
    event.action === ACTIVITY_ACTIONS.COMMITTEE_TASK_CREATED ||
    event.action === ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_CREATED ||
    event.action === ACTIVITY_ACTIONS.COMMITTEE_EVENT_CREATED ||
    event.action === ACTIVITY_ACTIONS.COMMITTEE_PROJECT_CREATED ||
    event.action === ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_CREATED
  ) {
    const committeeId = metadataString(event.metadata, "committeeId");
    const sectionByAction: Record<string, string> = {
      [ACTIVITY_ACTIONS.COMMITTEE_MESSAGE_POSTED]: "messages",
      [ACTIVITY_ACTIONS.COMMITTEE_TASK_CREATED]: "tasks",
      [ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_CREATED]: "resources",
      [ACTIVITY_ACTIONS.COMMITTEE_EVENT_CREATED]: "calendar",
      [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_CREATED]: "projects",
      [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_CREATED]: "projects",
    };
    const section = sectionByAction[event.action];
    if (committeeId && section) {
      const params = new URLSearchParams({
        committee: committeeId,
        section,
      });
      appendCommitteeActivityFocusParams(
        params,
        event.action,
        event,
        metadataString,
      );
      const base = schoolAdminPath(slug, "committees");
      return {
        href: `${base}?${params.toString()}`,
        ctaLabel: "Open committee",
      };
    }
    return {
      href: committeesHref(slug),
      ctaLabel: "View committees",
    };
  }

  if (event.action === ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED) {
    const studentId = metadataString(event.metadata, "studentId");
    return studentId
      ? {
          href: adminStudentDocumentsHref(schoolAdminPath(slug, "my_school", "students"), studentId),
          ctaLabel: "Open documents",
        }
      : { href: schoolAdminPath(slug, "my_school", "student_documents"), ctaLabel: "View documents" };
  }

  if (isStudentHealthNotificationAction(event.action)) {
    return {
      href: studentsHref(slug),
      ctaLabel: "View students",
    };
  }

  if (isAuthorizedPickupNotificationAction(event.action)) {
    const studentId = metadataString(event.metadata, "studentId");
    if (studentId) {
      return {
        href: schoolAdminPath(slug, "students", studentId),
        ctaLabel: "View student",
      };
    }
    return {
      href: studentsHref(slug),
      ctaLabel: "View students",
    };
  }

  if (isClassroomSignupNotificationAction(event.action)) {
    const staffMemberId = metadataString(event.metadata, "staffMemberId");
    const signupId =
      metadataString(event.metadata, "signupId") ?? event.entity_id;
    return {
      href: classroomSignupPreviewHref(slug, staffMemberId, signupId),
      ctaLabel: "View signup",
    };
  }

  if (isFridayBranchNotificationAction(event.action)) {
    const classId = metadataString(event.metadata, "classId") ?? event.entity_id;
    return {
      href: fridayBranchAdminHref(slug, classId),
      ctaLabel: "View Friday Branch",
    };
  }

  if (applicationId) {
    const category = getActivityNotificationCategory(event.action);
    if (category === "enrollment") {
      return {
        href: submissionsHref(slug, applicationId),
        ctaLabel: "View enrollment",
      };
    }
    if (event.action === ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED) {
      return {
        href: submissionsHref(slug, applicationId),
        ctaLabel: "View application",
      };
    }
    return {
      href: submissionsHref(slug, applicationId),
      ctaLabel: "View application",
    };
  }

  if (
    event.action === ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED ||
    event.entity_type === "payment"
  ) {
    return { href: paymentsHref(slug), ctaLabel: "View payment" };
  }

  if (event.action.startsWith("enrollment.")) {
    return { href: paymentsHref(slug), ctaLabel: "View enrollment" };
  }

  if (event.action === ACTIVITY_ACTIONS.MESSAGES_RECEIVED) {
    const threadId = metadataString(event.metadata, "threadId");
    const messagesBase = schoolAdminPath(slug, "messages");
    return {
      href: threadId ? `${messagesBase}?thread=${threadId}` : messagesBase,
      ctaLabel: "View message",
    };
  }

  return {
    href: schoolAdminPath(slug, "admissions", "submissions"),
    ctaLabel: "View",
  };
}

export function mapActivityEventToNotification(
  event: ActivityEventForNotification,
  link: { href: string; ctaLabel: string },
  context: ApplicationNotificationContext | null,
  paymentAmountLabel?: string | null,
  tuitionContext?: TuitionNotificationContext | null,
  paymentLabel?: string | null,
  assignmentContext?: AssignmentActivityContext | null,
): SchoolAdminActivityNotification {
  const metadataSubject = metadataString(event.metadata, "guardianName");
  const metadataFamilyName = metadataString(event.metadata, "familyName");
  let guardianLabel =
    context?.guardianLabel ?? metadataSubject ?? metadataFamilyName ?? null;
  let subjectLabel =
    tuitionContext?.subjectLabel ??
    context?.subjectLabel ??
    metadataSubject;

  if (event.action === ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED) {
    const studentName = metadataString(event.metadata, "studentName");
    if (studentName) {
      subjectLabel = shortenSubjectLabel(studentName);
    }
  }

  if (isFridayBranchNotificationAction(event.action)) {
    const studentName = metadataString(event.metadata, "studentName");
    if (studentName) {
      subjectLabel = shortenSubjectLabel(studentName);
    }
    const familyName = metadataString(event.metadata, "familyName");
    if (familyName) {
      guardianLabel = familyName;
    }
  }

  if (isAuthorizedPickupNotificationAction(event.action)) {
    const studentName = metadataString(event.metadata, "studentName");
    if (studentName) {
      subjectLabel = shortenSubjectLabel(studentName);
    }
    const actorName = metadataString(event.metadata, "actorName");
    if (actorName) {
      guardianLabel = actorName;
    }
  }

  if (tuitionContext) {
    guardianLabel =
      tuitionContext.payerLabel ?? tuitionContext.familyName ?? guardianLabel;
    subjectLabel = tuitionContext.studentName
      ? shortenSubjectLabel(tuitionContext.studentName)
      : subjectLabel;
  }

  if (assignmentContext?.familyName && !guardianLabel) {
    guardianLabel = assignmentContext.familyName;
  }
  if (assignmentContext?.studentName && !subjectLabel) {
    subjectLabel = shortenSubjectLabel(assignmentContext.studentName);
  }

  const programName = context?.programName ?? null;

  const title =
    event.action === ACTIVITY_ACTIONS.MESSAGES_RECEIVED
      ? formatSchoolAdminMessageNotificationTitle(event.metadata)
      : formatActivityNotificationTitle(event.action);

  return {
    id: event.id,
    action: event.action,
    title,
    summary: event.summary,
    subjectLabel,
    guardianLabel,
    programName,
    detail: formatActivityNotificationDetail(
      event.action,
      subjectLabel,
      event.summary,
      paymentAmountLabel,
      tuitionContext,
      {
        guardianLabel,
        paymentLabel,
        entityType: event.entity_type,
        assignmentContext,
        metadata: event.metadata,
      },
    ),
    createdAt: event.created_at,
    href: link.href,
    ctaLabel: link.ctaLabel,
    category: getActivityNotificationCategory(event.action),
  };
}

function mapActivityEventRow(
  row: Record<string, unknown>,
): ActivityEventForNotification {
  return {
    id: String(row.id),
    action: String(row.action),
    entity_type:
      row.entity_type === null || row.entity_type === undefined
        ? null
        : String(row.entity_type),
    entity_id:
      row.entity_id === null || row.entity_id === undefined
        ? null
        : String(row.entity_id),
    summary: String(row.summary),
    metadata:
      row.metadata &&
      typeof row.metadata === "object" &&
      !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    created_at: String(row.created_at),
  };
}

export async function fetchSchoolAdminActivityNotifications(
  supabase: SupabaseClient,
  organizationId: string,
  slug: string,
  options?: { limit?: number; days?: number; cursor?: string | null },
): Promise<SchoolAdminActivityNotificationsPage> {
  const requestedLimit = options?.limit ?? DEFAULT_NOTIFICATION_PAGE_SIZE;
  const limit = Math.min(
    Math.max(requestedLimit, 1),
    MAX_NOTIFICATION_PAGE_SIZE,
  );
  const days = options?.days ?? DEFAULT_NOTIFICATION_DAYS;

  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - days);

  let query = supabase
    .from("activity_events")
    .select("id, action, entity_type, entity_id, summary, metadata, created_at")
    .eq("organization_id", organizationId)
    .in("action", [...SCHOOL_ADMIN_NOTIFICATION_ACTIONS])
    .gte("created_at", rangeStart.toISOString())
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);

  const decodedCursor = options?.cursor
    ? decodeActivityNotificationCursor(options.cursor)
    : null;
  if (decodedCursor) {
    query = query.or(
      `created_at.lt.${decodedCursor.createdAt},and(created_at.eq.${decodedCursor.createdAt},id.lt.${decodedCursor.id})`,
    );
  }

  const { data, error } = await query;
  if (error) throw error;

  const rawEvents = (data ?? []).map((row) =>
    mapActivityEventRow(row as Record<string, unknown>),
  );
  const hasMore = rawEvents.length > limit;
  const events = hasMore ? rawEvents.slice(0, limit) : rawEvents;

  const applicationIdByEventId = await resolveApplicationIdsForEvents(
    supabase,
    events,
  );
  const applicationIdCache = new Map<string, string | null>();
  const applicationIds: string[] = [];

  for (const event of events) {
    const applicationId = applicationIdByEventId.get(event.id) ?? null;
    applicationIdCache.set(`event:${event.id}`, applicationId);
    if (applicationId) {
      applicationIds.push(applicationId);
    }
  }

  const applicationContexts = await fetchApplicationNotificationContexts(
    supabase,
    applicationIds,
  );
  const paymentContexts = await fetchPaymentNotificationContexts(
    supabase,
    events,
  );
  const tuitionContexts = await fetchTuitionNotificationContexts(
    supabase,
    events,
  );
  const assignmentContexts = await fetchAssignmentActivityContexts(
    supabase,
    events,
  );

  const notifications: SchoolAdminActivityNotification[] = [];

  for (const event of events) {
    if (
      event.action === ACTIVITY_ACTIONS.MESSAGES_RECEIVED &&
      metadataString(event.metadata, "recipientPortal") === "parent"
    ) {
      continue;
    }

    const applicationId = applicationIdCache.get(`event:${event.id}`) ?? null;
    const link = await resolveActivityNotificationLink(
      supabase,
      slug,
      event,
      applicationId,
    );
    const context = applicationId
      ? applicationContexts.get(applicationId) ?? null
      : null;
    const chargeId = resolveTuitionChargeIdForEvent(event);
    const tuitionContext = chargeId
      ? tuitionContexts.get(chargeId) ?? null
      : null;
    const paymentContext = paymentContexts.get(event.id) ?? null;
    let paymentAmountLabel = formatPaymentAmountLabel(paymentContext);
    if (
      !paymentAmountLabel &&
      event.action === ACTIVITY_ACTIONS.TUITION_AUTOPAY_SUCCEEDED
    ) {
      const amountCents = metadataNumber(event.metadata, "amountCents");
      if (amountCents != null && amountCents > 0) {
        paymentAmountLabel = formatCents(amountCents);
      }
    }
    notifications.push(
      mapActivityEventToNotification(
        event,
        link,
        context,
        paymentAmountLabel,
        tuitionContext,
        paymentContext?.label ?? null,
        assignmentContexts.get(event.id) ?? null,
      ),
    );
  }

  const lastEvent = events.at(-1);
  return {
    notifications,
    nextCursor:
      hasMore && lastEvent
        ? encodeActivityNotificationCursor(lastEvent.created_at, lastEvent.id)
        : null,
    hasMore,
  };
}

export function getActivityNotificationRangeStart(
  days: number = DEFAULT_NOTIFICATION_DAYS,
  now: Date = new Date(),
): Date {
  const rangeStart = new Date(now);
  rangeStart.setDate(rangeStart.getDate() - days);
  return rangeStart;
}

export function isUnreadActivityNotificationEvent(
  createdAt: string,
  lastReadAt: string | null,
  rangeStart: Date,
): boolean {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return false;
  if (created < rangeStart) return false;
  if (!lastReadAt) return true;

  const read = new Date(lastReadAt);
  if (Number.isNaN(read.getTime())) return true;
  return created.getTime() > read.getTime();
}

export async function getActivityNotificationReadWatermark(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("school_admin_activity_notification_reads")
    .select("last_read_at")
    .eq("user_id", userId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;
  return data?.last_read_at ? String(data.last_read_at) : null;
}

export async function markActivityNotificationsRead(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
  readAt: Date = new Date(),
): Promise<string> {
  const lastReadAt = readAt.toISOString();
  const { data, error } = await supabase
    .from("school_admin_activity_notification_reads")
    .upsert(
      {
        user_id: userId,
        organization_id: organizationId,
        last_read_at: lastReadAt,
      },
      { onConflict: "user_id,organization_id" },
    )
    .select("last_read_at")
    .single();

  if (error) throw error;
  return String(data.last_read_at);
}

export async function countUnreadActivityNotifications(
  supabase: SupabaseClient,
  organizationId: string,
  lastReadAt: string | null,
  options?: { days?: number },
): Promise<number> {
  const days = options?.days ?? DEFAULT_NOTIFICATION_DAYS;
  const rangeStart = getActivityNotificationRangeStart(days);

  let query = supabase
    .from("activity_events")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .in("action", [...SCHOOL_ADMIN_NOTIFICATION_ACTIONS])
    .gte("created_at", rangeStart.toISOString());

  if (lastReadAt) {
    query = query.gt("created_at", lastReadAt);
  }

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function fetchUnreadActivityNotificationCount(
  supabase: SupabaseClient,
  userId: string,
  organizationId: string,
  options?: { days?: number },
): Promise<number> {
  const lastReadAt = await getActivityNotificationReadWatermark(
    supabase,
    userId,
    organizationId,
  );
  return countUnreadActivityNotifications(
    supabase,
    organizationId,
    lastReadAt,
    options,
  );
}
