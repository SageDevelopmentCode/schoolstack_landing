import type { SupabaseClient, User } from "@supabase/supabase-js";
import { messageFromCause } from "@/lib/api/error-serialization";

export const ACTIVITY_ACTIONS = {
  APPLICATION_STARTED: "application.started",
  APPLICATION_SUBMITTED: "application.submitted",
  APPLICATION_PAYMENT_STARTED: "application.payment_started",
  APPLICATION_PAYMENT_COMPLETED: "application.payment_completed",
  APPLICATION_PAYMENT_FAILED: "application.payment_failed",
  PAYMENT_ACH_VERIFICATION_REQUIRED: "payment.ach_verification_required",
  PAYMENT_ACH_DEFERRED_RECEIPT_SENT: "payment.ach_deferred_receipt_sent",
  APPLICATION_FILE_UPLOADED: "application.file_uploaded",
  APPLICATION_FILE_REMOVED: "application.file_removed",
  APPLICATION_UNDER_REVIEW: "application.under_review",
  APPLICATION_OBSERVATION: "application.observation",
  APPLICATION_ACCEPTED: "application.accepted",
  APPLICATION_DECLINED: "application.declined",
  APPLICATION_WITHDRAWN: "application.withdrawn",
  POST_SUBMIT_VISIT_SCHEDULED: "post_submit.visit_scheduled",
  POST_SUBMIT_STEP_COMPLETED_MANUALLY: "post_submit.step_completed_manually",
  POST_SUBMIT_STEP_MANUAL_COMPLETION_UNDONE: "post_submit.step_manual_completion_undone",
  ADMISSIONS_TOUR_SCHEDULED_PRE_APPLICATION: "admissions.tour_scheduled_pre_application",
  FORM_CREATED: "form.created",
  FORM_SAVED: "form.saved",
  FORM_PUBLISHED: "form.published",
  FORM_UNPUBLISHED: "form.unpublished",
  FORM_DUPLICATED: "form.duplicated",
  CHECKLIST_SAVED: "checklist.saved",
  CHECKLIST_PUBLISHED: "checklist.published",
  CHECKLIST_UNPUBLISHED: "checklist.unpublished",
  CHECKLIST_RESIGN_REQUESTED: "checklist.resign_requested",
  ENROLLMENT_STARTED: "enrollment.started",
  ENROLLMENT_COMPLETED: "enrollment.completed",
  ENROLLMENT_CHECKLIST_ITEM_COMPLETED: "enrollment.checklist_item_completed",
  ENROLLMENT_CHECKLIST_ITEM_FAILED: "enrollment.checklist_item_failed",
  PROGRAM_CREATED: "program.created",
  PROGRAM_UPDATED: "program.updated",
  PROGRAM_DELETED: "program.deleted",
  AVAILABILITY_SLOT_TOGGLED: "availability.slot_toggled",
  PAYMENTS_STRIPE_CONNECTED: "payments.stripe_connected",
  API_ERROR: "api.error",
  PUBLIC_SITE_CLIENT_ERROR: "public_site.client_error",
  ADMIN_OPERATION_FAILED: "admin.operation_failed",
  NOTIFICATION_FAILED: "notification.failed",
  AUTH_OTP_REQUESTED: "auth.otp_requested",
  AUTH_OTP_VERIFIED: "auth.otp_verified",
  AUTH_OTP_FAILED: "auth.otp_failed",
  AUTH_ACCOUNT_CREATED: "auth.account_created",
  AUTH_SIGNED_IN: "auth.signed_in",
  ORGANIZATION_FREE_CREATED: "organization.free_created",
  AUTH_SIGNED_OUT: "auth.signed_out",
  AUTH_SESSION_RESTORED: "auth.session_restored",
  AUTH_SESSION_CLEARED: "auth.session_cleared",
  MOBILE_FEATURE_VISITED: "mobile.feature.visited",
  TUITION_AUTOPAY_ENABLED: "tuition.autopay_enabled",
  TUITION_AUTOPAY_DISABLED: "tuition.autopay_disabled",
  TUITION_AUTOPAY_SUCCEEDED: "tuition.autopay_succeeded",
  TUITION_AUTOPAY_FAILED: "tuition.autopay_failed",
  TUITION_PAYMENT_METHOD_SAVED: "tuition.payment_method_saved",
  TUITION_RATE_PLAN_CREATED: "tuition.rate_plan.created",
  TUITION_RATE_PLAN_UPDATED: "tuition.rate_plan.updated",
  TUITION_ASSIGNMENT_CREATED: "tuition.assignment.created",
  TUITION_ASSIGNMENT_UPDATED: "tuition.assignment.updated",
  TUITION_ASSIGNMENT_UNASSIGNED: "tuition.assignment.unassigned",
  TUITION_ORG_SETTINGS_UPDATED: "tuition.org_settings.updated",
  TUITION_LATE_FEE_OVERRIDE_UPDATED: "tuition.late_fee_override.updated",
  TUITION_LATE_FEE_OVERRIDE_DELETED: "tuition.late_fee_override.deleted",
  TUITION_ADJUSTMENT_RULE_CREATED: "tuition.adjustment_rule.created",
  TUITION_ADJUSTMENT_RULE_UPDATED: "tuition.adjustment_rule.updated",
  TUITION_ADJUSTMENT_CREATED: "tuition.adjustment.created",
  TUITION_ADJUSTMENT_REVOKED: "tuition.adjustment.revoked",
  TUITION_BILLING_SPLITS_UPDATED: "tuition.billing_splits.updated",
  TUITION_CHARGE_INVOICE_SENT: "tuition.charge.invoice_sent",
  TUITION_CHARGE_INVOICE_CREATED: "tuition.charge.invoice_created",
  TUITION_CHARGE_WAIVED: "tuition.charge.waived",
  TUITION_PAYMENT_MANUAL: "tuition.payment.manual",
  TUITION_PAYMENT_COMPLETED: "tuition.payment.completed",
  TUITION_PAYMENT_FAILED: "tuition.payment.failed",
  TUITION_PAYMENT_FAILED_PARENT_EMAIL: "tuition.payment_failed_parent_email",
  TUITION_PAYMENT_FAILED_SCHOOL_OPS: "tuition.payment_failed_school_ops",
  TUITION_PAYMENT_REFUNDED: "tuition.payment.refunded",
  TUITION_BILLING_RUN_COMPLETED: "tuition.billing_run.completed",
  TUITION_LATE_FEE_APPLIED: "tuition.late_fee.applied",
  COMMITTEE_JOIN_REQUESTED: "committee.join_requested",
  COMMITTEE_JOIN_APPROVED: "committee.join_approved",
  COMMITTEE_JOIN_DECLINED: "committee.join_declined",
  COMMITTEE_JOIN_WITHDRAWN: "committee.join_withdrawn",
  COMMITTEE_MEMBER_INVITED: "committee.member.invited",
  COMMITTEE_MEMBER_REMOVED: "committee.member.removed",
  COMMITTEE_TASK_CREATED: "committee.task.created",
  COMMITTEE_TASK_UPDATED: "committee.task.updated",
  COMMITTEE_TASK_DELETED: "committee.task.deleted",
  COMMITTEE_TASK_ASSIGNED: "committee.task.assigned",
  COMMITTEE_RESOURCE_CREATED: "committee.resource.created",
  COMMITTEE_RESOURCE_UPDATED: "committee.resource.updated",
  COMMITTEE_RESOURCE_DELETED: "committee.resource.deleted",
  COMMITTEE_EVENT_CREATED: "committee.event.created",
  COMMITTEE_EVENT_UPDATED: "committee.event.updated",
  COMMITTEE_EVENT_DELETED: "committee.event.deleted",
  COMMITTEE_PROJECT_CREATED: "committee.project.created",
  COMMITTEE_PROJECT_UPDATED: "committee.project.updated",
  COMMITTEE_PROJECT_DELETED: "committee.project.deleted",
  COMMITTEE_PROJECT_SUPPLY_CREATED: "committee.project_supply.created",
  COMMITTEE_PROJECT_SUPPLY_UPDATED: "committee.project_supply.updated",
  COMMITTEE_PROJECT_SUPPLY_DELETED: "committee.project_supply.deleted",
  COMMITTEE_MESSAGE_POSTED: "committee.message.posted",
  COMMITTEE_UNREAD_MESSAGES_CATCHUP_SENT: "committee.unread_messages.catchup_sent",
  COMMITTEE_DUTY_ROLE_CREATED: "committee.duty_role.created",
  COMMITTEE_DUTY_ROLE_UPDATED: "committee.duty_role.updated",
  COMMITTEE_DUTY_ROLE_DELETED: "committee.duty_role.deleted",
  MESSAGES_RECEIVED: "messages.received",
  STUDENT_HEALTH_ITEM_CREATED: "student_health.item_created",
  STUDENT_HEALTH_ITEM_UPDATED: "student_health.item_updated",
  STUDENT_HEALTH_ITEM_DELETED: "student_health.item_deleted",
  STUDENT_DOCUMENT_SHARED: "student_document.shared",
  STUDENT_DOCUMENT_ACKNOWLEDGED: "student_document.acknowledged",
  AUTHORIZED_PICKUP_CONTACT_CREATED: "authorized_pickup.contact_created",
  AUTHORIZED_PICKUP_CONTACT_UPDATED: "authorized_pickup.contact_updated",
  AUTHORIZED_PICKUP_CONTACT_DELETED: "authorized_pickup.contact_deleted",
  CLASSROOM_SIGNUP_PUBLISHED: "classroom_signup.published",
  CLASSROOM_SIGNUP_RESPONSE_SUBMITTED: "classroom_signup.response_submitted",
  CLASSROOM_SIGNUP_CLOSED: "classroom_signup.closed",
  CLASSROOM_SIGNUP_REMINDER_SENT: "classroom_signup.reminder_sent",
  FRIDAY_BRANCH_CLASS_ENROLLED: "friday_branch.class_enrolled",
  FRIDAY_BRANCH_CLASS_WITHDRAWN: "friday_branch.class_withdrawn",
  TEACHER_PARENT_FORM_PUBLISHED: "teacher_parent_form.published",
  TEACHER_PARENT_FORM_RESPONSE_SIGNED: "teacher_parent_form.response_signed",
  BULLETIN_POST_PUBLISHED: "bulletin.post_published",
  BULLETIN_POST_SUBMITTED: "bulletin.post_submitted",
  BULLETIN_POST_APPROVED: "bulletin.post_approved",
  BULLETIN_POST_DECLINED: "bulletin.post_declined",
  BULLETIN_POST_WITHDRAWN: "bulletin.post_withdrawn",
  SCHOOL_GALLERY_PHOTOS_UPLOADED: "school_gallery.photos_uploaded",
  STAFF_HOURS_ADJUSTMENT_REQUESTED: "staff_hours.adjustment_requested",
  STAFF_CREATED: "staff.created",
  STAFF_UPDATED: "staff.updated",
  STAFF_PORTAL_ACCESS_DEACTIVATED: "staff.portal_access_deactivated",
  STAFF_PORTAL_ACCESS_REACTIVATED: "staff.portal_access_reactivated",
  STAFF_STUDENTS_ASSIGNED: "staff.students_assigned",
  STAFF_STUDENT_UNASSIGNED: "staff.student_unassigned",
  CLASSROOM_CREATED: "classroom.created",
  CLASSROOM_UPDATED: "classroom.updated",
  CLASSROOM_DELETED: "classroom.deleted",
  CLASSROOM_STUDENTS_ASSIGNED: "classroom.students_assigned",
  CLASSROOM_STUDENT_REMOVED: "classroom.student_removed",
  CLASSROOM_STAFF_ASSIGNED: "classroom.staff_assigned",
  CLASSROOM_STAFF_REMOVED: "classroom.staff_removed",
  STUDENT_CLASSROOM_UPDATED: "student.classroom_updated",
  PARENT_PROFILE_PHOTO_UPDATED: "parent.profile_photo_updated",
  PARENT_STUDENT_PROFILE_PHOTO_UPDATED: "parent.student_profile_photo_updated",
  PARENT_NOTIFICATION_SETTINGS_UPDATED: "parent.notification_settings_updated",
  CALENDAR_EVENT_POSTED: "calendar.event_posted",
  COOP_SUPPLY_ITEM_ADDED: "coop.supply_item.added",
  COOP_SUPPLY_ITEM_UPDATED: "coop.supply_item.updated",
  COOP_TEACHING_WEEK_ADDED: "coop.teaching_week.added",
  COOP_TEACHING_WEEK_UPDATED: "coop.teaching_week.updated",
  COOP_CURRICULUM_UPDATED: "coop.curriculum.updated",
} as const;

export type ActivityAction =
  (typeof ACTIVITY_ACTIONS)[keyof typeof ACTIVITY_ACTIONS];

export type ActorType =
  | "parent"
  | "teacher"
  | "school_admin"
  | "platform_admin"
  | "system";

export type ActivitySurface =
  | "parent_portal"
  | "teacher_portal"
  | "school_admin"
  | "platform_admin"
  | "public_apply"
  | "public_site"
  | "login"
  | "api"
  | "system";

export type ActivitySeverity = "info" | "warning" | "error";

export type ActivityEventInput = {
  organizationId?: string | null;
  actorType: ActorType;
  actorUserId?: string | null;
  actorEmail?: string | null;
  actorName?: string | null;
  surface: ActivitySurface;
  action: ActivityAction | string;
  entityType?: string | null;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  severity?: ActivitySeverity;
};

export type ActivityEventRow = {
  id: string;
  organization_id: string | null;
  actor_type: ActorType;
  actor_user_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  surface: ActivitySurface;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  severity: ActivitySeverity;
  created_at: string;
  organizations: {
    id: string;
    slug: string;
    name: string;
  } | null;
};

export type ActivityDatePreset = "today" | "7d" | "30d" | "all";

export type FetchActivityEventsFilters = {
  organizationId?: string;
  surface?: ActivitySurface | "parent" | "teacher" | "school_admin" | "system";
  actorType?: ActorType;
  actorEmail?: string;
  actorUserId?: string;
  action?: string;
  /** When set, matches any of these actions (overrides `action` if both were passed). */
  actions?: string[];
  datePreset?: ActivityDatePreset;
  limit?: number;
};

/** Normalizes actor email for activity_events queries (stored lowercase). */
export function normalizeActivityActorEmail(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

/** Link to platform admin activity log with optional filters pre-filled. */
export function buildAdminActivityLogHref(params: {
  organizationId?: string;
  actorEmail?: string;
  actorType?: ActorType;
}): string {
  const search = new URLSearchParams();
  if (params.organizationId?.trim()) {
    search.set("organizationId", params.organizationId.trim());
  }
  const email = params.actorEmail
    ? normalizeActivityActorEmail(params.actorEmail)
    : null;
  if (email) search.set("actorEmail", email);
  if (params.actorType) search.set("actorType", params.actorType);
  const query = search.toString();
  return query ? `/admin/activity?${query}` : "/admin/activity";
}

const ACTION_LABELS: Record<string, string> = {
  [ACTIVITY_ACTIONS.APPLICATION_STARTED]: "Application started",
  [ACTIVITY_ACTIONS.APPLICATION_SUBMITTED]: "Application submitted",
  [ACTIVITY_ACTIONS.APPLICATION_PAYMENT_STARTED]: "Payment started",
  [ACTIVITY_ACTIONS.APPLICATION_PAYMENT_COMPLETED]: "Payment completed",
  [ACTIVITY_ACTIONS.APPLICATION_PAYMENT_FAILED]: "Payment failed",
  [ACTIVITY_ACTIONS.PAYMENT_ACH_VERIFICATION_REQUIRED]: "Bank verification needed",
  [ACTIVITY_ACTIONS.PAYMENT_ACH_DEFERRED_RECEIPT_SENT]: "ACH deferred receipt sent",
  [ACTIVITY_ACTIONS.APPLICATION_FILE_UPLOADED]: "File uploaded",
  [ACTIVITY_ACTIONS.APPLICATION_FILE_REMOVED]: "File removed",
  [ACTIVITY_ACTIONS.APPLICATION_UNDER_REVIEW]: "Marked under review",
  [ACTIVITY_ACTIONS.APPLICATION_OBSERVATION]: "Moved to observation",
  [ACTIVITY_ACTIONS.APPLICATION_ACCEPTED]: "Application accepted",
  [ACTIVITY_ACTIONS.APPLICATION_DECLINED]: "Application declined",
  [ACTIVITY_ACTIONS.APPLICATION_WITHDRAWN]: "Application withdrawn",
  [ACTIVITY_ACTIONS.ENROLLMENT_STARTED]: "Enrollment started",
  [ACTIVITY_ACTIONS.ENROLLMENT_COMPLETED]: "Enrollment completed",
  [ACTIVITY_ACTIONS.ENROLLMENT_CHECKLIST_ITEM_COMPLETED]: "Checklist item completed",
  [ACTIVITY_ACTIONS.ENROLLMENT_CHECKLIST_ITEM_FAILED]: "Checklist item failed",
  [ACTIVITY_ACTIONS.POST_SUBMIT_VISIT_SCHEDULED]: "Visit scheduled",
  [ACTIVITY_ACTIONS.POST_SUBMIT_STEP_COMPLETED_MANUALLY]: "Post-application step marked complete",
  [ACTIVITY_ACTIONS.POST_SUBMIT_STEP_MANUAL_COMPLETION_UNDONE]:
    "Post-application step manual completion undone",
  [ACTIVITY_ACTIONS.FORM_CREATED]: "Form created",
  [ACTIVITY_ACTIONS.FORM_SAVED]: "Form saved",
  [ACTIVITY_ACTIONS.FORM_PUBLISHED]: "Form published",
  [ACTIVITY_ACTIONS.FORM_UNPUBLISHED]: "Form unpublished",
  [ACTIVITY_ACTIONS.FORM_DUPLICATED]: "Form duplicated",
  [ACTIVITY_ACTIONS.CHECKLIST_SAVED]: "Checklist saved",
  [ACTIVITY_ACTIONS.CHECKLIST_PUBLISHED]: "Checklist published",
  [ACTIVITY_ACTIONS.CHECKLIST_UNPUBLISHED]: "Checklist unpublished",
  [ACTIVITY_ACTIONS.CHECKLIST_RESIGN_REQUESTED]: "Checklist re-sign requested",
  [ACTIVITY_ACTIONS.PROGRAM_CREATED]: "Program created",
  [ACTIVITY_ACTIONS.PROGRAM_UPDATED]: "Program updated",
  [ACTIVITY_ACTIONS.PROGRAM_DELETED]: "Program deleted",
  [ACTIVITY_ACTIONS.AVAILABILITY_SLOT_TOGGLED]: "Availability updated",
  [ACTIVITY_ACTIONS.PAYMENTS_STRIPE_CONNECTED]: "Stripe connected",
  [ACTIVITY_ACTIONS.API_ERROR]: "API error",
  [ACTIVITY_ACTIONS.PUBLIC_SITE_CLIENT_ERROR]: "Public page error",
  [ACTIVITY_ACTIONS.ADMIN_OPERATION_FAILED]: "Admin operation failed",
  [ACTIVITY_ACTIONS.NOTIFICATION_FAILED]: "Notification failed",
  [ACTIVITY_ACTIONS.AUTH_OTP_REQUESTED]: "Verification code sent",
  [ACTIVITY_ACTIONS.AUTH_OTP_VERIFIED]: "Verification code accepted",
  [ACTIVITY_ACTIONS.AUTH_OTP_FAILED]: "Verification code failed",
  [ACTIVITY_ACTIONS.AUTH_ACCOUNT_CREATED]: "Account created",
  [ACTIVITY_ACTIONS.AUTH_SIGNED_IN]: "Signed in",
  [ACTIVITY_ACTIONS.ORGANIZATION_FREE_CREATED]: "Free school created",
  [ACTIVITY_ACTIONS.AUTH_SIGNED_OUT]: "Signed out",
  [ACTIVITY_ACTIONS.AUTH_SESSION_RESTORED]: "Session restored",
  [ACTIVITY_ACTIONS.AUTH_SESSION_CLEARED]: "Session cleared unexpectedly",
  [ACTIVITY_ACTIONS.MOBILE_FEATURE_VISITED]: "Mobile feature opened",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_ENABLED]: "Autopay enabled",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_DISABLED]: "Autopay disabled",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_SUCCEEDED]: "Autopay charge succeeded",
  [ACTIVITY_ACTIONS.TUITION_AUTOPAY_FAILED]: "Autopay charge failed",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_METHOD_SAVED]: "Payment method saved",
  [ACTIVITY_ACTIONS.TUITION_RATE_PLAN_CREATED]: "Rate plan created",
  [ACTIVITY_ACTIONS.TUITION_RATE_PLAN_UPDATED]: "Rate plan updated",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_CREATED]: "Tuition assigned",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UPDATED]: "Tuition assignment updated",
  [ACTIVITY_ACTIONS.TUITION_ASSIGNMENT_UNASSIGNED]: "Tuition unassigned",
  [ACTIVITY_ACTIONS.TUITION_ORG_SETTINGS_UPDATED]: "Tuition settings updated",
  [ACTIVITY_ACTIONS.TUITION_LATE_FEE_OVERRIDE_UPDATED]: "Late fee override updated",
  [ACTIVITY_ACTIONS.TUITION_LATE_FEE_OVERRIDE_DELETED]: "Late fee override deleted",
  [ACTIVITY_ACTIONS.TUITION_ADJUSTMENT_RULE_CREATED]: "Adjustment rule created",
  [ACTIVITY_ACTIONS.TUITION_ADJUSTMENT_RULE_UPDATED]: "Adjustment rule updated",
  [ACTIVITY_ACTIONS.TUITION_ADJUSTMENT_CREATED]: "Tuition adjustment created",
  [ACTIVITY_ACTIONS.TUITION_ADJUSTMENT_REVOKED]: "Tuition adjustment revoked",
  [ACTIVITY_ACTIONS.TUITION_BILLING_SPLITS_UPDATED]: "Billing splits updated",
  [ACTIVITY_ACTIONS.TUITION_CHARGE_INVOICE_SENT]: "Invoice sent",
  [ACTIVITY_ACTIONS.TUITION_CHARGE_INVOICE_CREATED]: "Invoice created",
  [ACTIVITY_ACTIONS.TUITION_CHARGE_WAIVED]: "Charge waived",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_MANUAL]: "Manual payment recorded",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_COMPLETED]: "Tuition payment completed",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_FAILED]: "Tuition payment failed",
  [ACTIVITY_ACTIONS.TUITION_PAYMENT_REFUNDED]: "Tuition payment refunded",
  [ACTIVITY_ACTIONS.TUITION_BILLING_RUN_COMPLETED]: "Billing run completed",
  [ACTIVITY_ACTIONS.TUITION_LATE_FEE_APPLIED]: "Late fees applied",
  [ACTIVITY_ACTIONS.COMMITTEE_JOIN_REQUESTED]: "Committee join requested",
  [ACTIVITY_ACTIONS.COMMITTEE_JOIN_APPROVED]: "Committee join approved",
  [ACTIVITY_ACTIONS.COMMITTEE_JOIN_DECLINED]: "Committee join declined",
  [ACTIVITY_ACTIONS.COMMITTEE_JOIN_WITHDRAWN]: "Committee join withdrawn",
  [ACTIVITY_ACTIONS.COMMITTEE_MEMBER_INVITED]: "Committee member invited",
  [ACTIVITY_ACTIONS.COMMITTEE_MEMBER_REMOVED]: "Committee member removed",
  [ACTIVITY_ACTIONS.COMMITTEE_TASK_CREATED]: "Committee task created",
  [ACTIVITY_ACTIONS.COMMITTEE_TASK_UPDATED]: "Committee task updated",
  [ACTIVITY_ACTIONS.COMMITTEE_TASK_DELETED]: "Committee task deleted",
  [ACTIVITY_ACTIONS.COMMITTEE_TASK_ASSIGNED]: "Committee task assigned",
  [ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_CREATED]: "Committee resource added",
  [ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_UPDATED]: "Committee resource updated",
  [ACTIVITY_ACTIONS.COMMITTEE_RESOURCE_DELETED]: "Committee resource deleted",
  [ACTIVITY_ACTIONS.COMMITTEE_EVENT_CREATED]: "Committee event added",
  [ACTIVITY_ACTIONS.COMMITTEE_EVENT_UPDATED]: "Committee event updated",
  [ACTIVITY_ACTIONS.COMMITTEE_EVENT_DELETED]: "Committee event deleted",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_CREATED]: "Committee project created",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_UPDATED]: "Committee project updated",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_DELETED]: "Committee project deleted",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_CREATED]: "Committee supply item added",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_UPDATED]: "Committee supply item updated",
  [ACTIVITY_ACTIONS.COMMITTEE_PROJECT_SUPPLY_DELETED]: "Committee supply item removed",
  [ACTIVITY_ACTIONS.COMMITTEE_MESSAGE_POSTED]: "Committee message posted",
  [ACTIVITY_ACTIONS.COMMITTEE_UNREAD_MESSAGES_CATCHUP_SENT]:
    "Committee unread messages catch-up sent",
  [ACTIVITY_ACTIONS.COMMITTEE_DUTY_ROLE_CREATED]: "Duty role added",
  [ACTIVITY_ACTIONS.COMMITTEE_DUTY_ROLE_UPDATED]: "Duty role updated",
  [ACTIVITY_ACTIONS.COMMITTEE_DUTY_ROLE_DELETED]: "Duty role deleted",
  [ACTIVITY_ACTIONS.MESSAGES_RECEIVED]: "New message received",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_CREATED]: "Student health item added",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_UPDATED]: "Student health item updated",
  [ACTIVITY_ACTIONS.STUDENT_HEALTH_ITEM_DELETED]: "Student health item removed",
  [ACTIVITY_ACTIONS.STUDENT_DOCUMENT_SHARED]: "Student document shared",
  [ACTIVITY_ACTIONS.STUDENT_DOCUMENT_ACKNOWLEDGED]: "Student document read",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_CREATED]: "Authorized pickup contact added",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_UPDATED]: "Authorized pickup contact updated",
  [ACTIVITY_ACTIONS.AUTHORIZED_PICKUP_CONTACT_DELETED]: "Authorized pickup contact removed",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_PUBLISHED]: "Classroom signup published",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_RESPONSE_SUBMITTED]: "Classroom signup response",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_CLOSED]: "Classroom signup closed",
  [ACTIVITY_ACTIONS.CLASSROOM_SIGNUP_REMINDER_SENT]: "Classroom signup reminder sent",
  [ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_ENROLLED]: "Friday Branch sign-up",
  [ACTIVITY_ACTIONS.FRIDAY_BRANCH_CLASS_WITHDRAWN]: "Friday Branch withdrawal",
  [ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_PUBLISHED]: "Teacher form published",
  [ACTIVITY_ACTIONS.TEACHER_PARENT_FORM_RESPONSE_SIGNED]: "Teacher form signed",
  [ACTIVITY_ACTIONS.BULLETIN_POST_PUBLISHED]: "Bulletin published",
  [ACTIVITY_ACTIONS.BULLETIN_POST_SUBMITTED]: "Bulletin post sent for review",
  [ACTIVITY_ACTIONS.BULLETIN_POST_APPROVED]: "Bulletin post approved",
  [ACTIVITY_ACTIONS.BULLETIN_POST_DECLINED]: "Bulletin post declined",
  [ACTIVITY_ACTIONS.BULLETIN_POST_WITHDRAWN]: "Bulletin post withdrawn",
  [ACTIVITY_ACTIONS.SCHOOL_GALLERY_PHOTOS_UPLOADED]: "Photos uploaded",
  [ACTIVITY_ACTIONS.STAFF_HOURS_ADJUSTMENT_REQUESTED]: "Hours adjustment requested",
  [ACTIVITY_ACTIONS.STAFF_CREATED]: "Staff member added",
  [ACTIVITY_ACTIONS.STAFF_UPDATED]: "Staff member updated",
  [ACTIVITY_ACTIONS.STAFF_PORTAL_ACCESS_DEACTIVATED]: "Staff portal access deactivated",
  [ACTIVITY_ACTIONS.STAFF_PORTAL_ACCESS_REACTIVATED]: "Staff portal access reactivated",
  [ACTIVITY_ACTIONS.STAFF_STUDENTS_ASSIGNED]: "Students assigned to staff",
  [ACTIVITY_ACTIONS.STAFF_STUDENT_UNASSIGNED]: "Student unassigned from staff",
  [ACTIVITY_ACTIONS.CLASSROOM_CREATED]: "Classroom created",
  [ACTIVITY_ACTIONS.CLASSROOM_UPDATED]: "Classroom updated",
  [ACTIVITY_ACTIONS.CLASSROOM_DELETED]: "Classroom deleted",
  [ACTIVITY_ACTIONS.CLASSROOM_STUDENTS_ASSIGNED]: "Students assigned to classroom",
  [ACTIVITY_ACTIONS.CLASSROOM_STUDENT_REMOVED]: "Student removed from classroom",
  [ACTIVITY_ACTIONS.CLASSROOM_STAFF_ASSIGNED]: "Staff assigned to classroom",
  [ACTIVITY_ACTIONS.CLASSROOM_STAFF_REMOVED]: "Staff removed from classroom",
  [ACTIVITY_ACTIONS.STUDENT_CLASSROOM_UPDATED]: "Student classroom updated",
  [ACTIVITY_ACTIONS.PARENT_PROFILE_PHOTO_UPDATED]: "Profile photo updated",
  [ACTIVITY_ACTIONS.PARENT_STUDENT_PROFILE_PHOTO_UPDATED]: "Student profile photo updated",
  [ACTIVITY_ACTIONS.PARENT_NOTIFICATION_SETTINGS_UPDATED]: "Notification settings updated",
  [ACTIVITY_ACTIONS.CALENDAR_EVENT_POSTED]: "Calendar event posted",
  [ACTIVITY_ACTIONS.COOP_SUPPLY_ITEM_ADDED]: "Co-op supply item added",
  [ACTIVITY_ACTIONS.COOP_SUPPLY_ITEM_UPDATED]: "Co-op supply item updated",
  [ACTIVITY_ACTIONS.COOP_TEACHING_WEEK_ADDED]: "Co-op teaching week added",
  [ACTIVITY_ACTIONS.COOP_TEACHING_WEEK_UPDATED]: "Co-op teaching week updated",
  [ACTIVITY_ACTIONS.COOP_CURRICULUM_UPDATED]: "Co-op curriculum updated",
};

const PARENT_SURFACES: ActivitySurface[] = [
  "parent_portal",
  "public_apply",
  "login",
];

export type AuthActivityMetadata = {
  method?: "otp" | "password";
  mode?: "create" | "login";
  page?: "/login" | "/forms/apply" | "/apply" | "/parent";
  resent?: boolean;
  organizationSlug?: string;
  errorCode?: string;
  client?: "web" | "mobile";
  platform?: "ios" | "android";
  appVersion?: string;
  /** Store binary build (iOS CFBundleVersion / Android versionCode). Mobile only. */
  buildNumber?: string;
  /** Active EAS OTA update id; absent on the embedded (store) bundle. Mobile only. */
  updateId?: string;
  updateChannel?: string;
  runtimeVersion?: string;
  isEmbeddedLaunch?: boolean;
  osVersion?: string;
  deviceModel?: string;
  freshSignIn?: boolean;
};

export type LogAuthActivityInput = {
  organizationId?: string | null;
  actorUserId?: string | null;
  actorEmail?: string | null;
  actorName?: string | null;
  actorType?: ActorType;
  surface: ActivitySurface;
  action: ActivityAction | string;
  summary: string;
  metadata?: AuthActivityMetadata & Record<string, unknown>;
  severity?: ActivitySeverity;
};

export function formatActivityActionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const parts = action.split(".");
  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getActivityDateRangeStart(
  preset: ActivityDatePreset,
): string | null {
  if (preset === "all") return null;

  const now = new Date();
  if (preset === "today") {
    now.setHours(0, 0, 0, 0);
    return now.toISOString();
  }
  if (preset === "7d") {
    now.setDate(now.getDate() - 7);
    return now.toISOString();
  }
  if (preset === "30d") {
    now.setDate(now.getDate() - 30);
    return now.toISOString();
  }
  return null;
}

function surfacesForFilter(
  surface: FetchActivityEventsFilters["surface"],
): ActivitySurface[] | null {
  if (!surface) return null;
  if (surface === "parent") return PARENT_SURFACES;
  if (surface === "teacher") return ["teacher_portal"];
  if (surface === "school_admin") return ["school_admin"];
  if (surface === "system") return ["api", "system"];
  return [surface];
}

function rowFromDb(data: Record<string, unknown>): ActivityEventRow {
  const org = data.organizations;
  return {
    id: String(data.id),
    organization_id:
      data.organization_id === null || data.organization_id === undefined
        ? null
        : String(data.organization_id),
    actor_type: data.actor_type as ActorType,
    actor_user_id:
      data.actor_user_id === null || data.actor_user_id === undefined
        ? null
        : String(data.actor_user_id),
    actor_email:
      data.actor_email === null || data.actor_email === undefined
        ? null
        : String(data.actor_email),
    actor_name:
      data.actor_name === null || data.actor_name === undefined
        ? null
        : String(data.actor_name),
    surface: data.surface as ActivitySurface,
    action: String(data.action),
    entity_type:
      data.entity_type === null || data.entity_type === undefined
        ? null
        : String(data.entity_type),
    entity_id:
      data.entity_id === null || data.entity_id === undefined
        ? null
        : String(data.entity_id),
    summary: String(data.summary),
    metadata:
      data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata)
        ? (data.metadata as Record<string, unknown>)
        : {},
    severity: (data.severity as ActivitySeverity) ?? "info",
    created_at: String(data.created_at),
    organizations:
      org && typeof org === "object" && !Array.isArray(org)
        ? {
            id: String((org as Record<string, unknown>).id),
            slug: String((org as Record<string, unknown>).slug),
            name: String((org as Record<string, unknown>).name),
          }
        : null,
  };
}

export async function logAuthActivity(
  supabase: SupabaseClient,
  event: LogAuthActivityInput,
): Promise<void> {
  await logActivityEvent(supabase, {
    organizationId: event.organizationId,
    actorType: event.actorType ?? "parent",
    actorUserId: event.actorUserId,
    actorEmail: event.actorEmail,
    actorName: event.actorName,
    surface: event.surface,
    action: event.action,
    summary: event.summary,
    metadata: event.metadata,
    severity: event.severity,
  });
}

export function isRecentlyCreatedAuthUser(createdAt: string | undefined): boolean {
  if (!createdAt) return false;
  const createdMs = Date.parse(createdAt);
  if (Number.isNaN(createdMs)) return false;
  return Date.now() - createdMs <= 2 * 60 * 1000;
}

export function getActorIdentityFromUser(user: User): {
  name: string | null;
  email: string | null;
} {
  const metadata = user.user_metadata ?? {};
  const metadataFullName =
    typeof metadata.full_name === "string" ? metadata.full_name.trim() : "";
  const metadataFirstName =
    typeof metadata.first_name === "string" ? metadata.first_name.trim() : "";
  const metadataLastName =
    typeof metadata.last_name === "string" ? metadata.last_name.trim() : "";

  const email = user.email?.trim() ?? null;
  const name =
    metadataFullName ||
    [metadataFirstName, metadataLastName].filter(Boolean).join(" ") ||
    null;

  return { name, email };
}

async function resolveActorFieldsFromSession(
  supabase: SupabaseClient,
  actorUserId: string | null,
  actorEmail: string | null,
  actorName: string | null,
): Promise<{ actorUserId: string | null; actorEmail: string | null; actorName: string | null }> {
  const { data: authData } = await supabase.auth.getUser();
  const sessionUser = authData.user;
  if (!sessionUser) {
    return { actorUserId, actorEmail, actorName };
  }

  const identity = getActorIdentityFromUser(sessionUser);

  if (!actorUserId) {
    return {
      actorUserId: sessionUser.id,
      actorEmail: actorEmail ?? identity.email,
      actorName: actorName ?? identity.name,
    };
  }

  if (sessionUser.id !== actorUserId) {
    return { actorUserId, actorEmail, actorName };
  }

  return {
    actorUserId,
    actorEmail: actorEmail ?? identity.email,
    actorName: actorName ?? identity.name,
  };
}

let activityWriteClientOverride: SupabaseClient | null = null;

/** Enables server-style insert retry in unit tests (see activity-log-server-write.test.ts). */
let activityLogInsertRetryInTests = false;

export const ACTIVITY_LOG_INSERT_TIMEOUT_MS = 30_000;
export const ACTIVITY_LOG_INSERT_MAX_ATTEMPTS = 2;

export function setActivityWriteClientForTests(
  client: SupabaseClient | null,
): void {
  activityWriteClientOverride = client;
}

export function setActivityLogInsertRetryInTests(enabled: boolean): void {
  activityLogInsertRetryInTests = enabled;
}

function createActivityLogBoundedFetch(timeoutMs: number): typeof fetch {
  return (input, init) => {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal =
      init?.signal != null
        ? AbortSignal.any([init.signal, timeoutSignal])
        : timeoutSignal;
    return fetch(input, { ...init, signal });
  };
}

function shouldUseServerActivityLogInsertPolicy(): boolean {
  if (activityWriteClientOverride) {
    return activityLogInsertRetryInTests;
  }
  if (typeof window !== "undefined") {
    return false;
  }
  if (process.env.NODE_ENV === "test") {
    return activityLogInsertRetryInTests;
  }
  return true;
}

/**
 * A retry reuses the row id. If the earlier attempt actually committed but the
 * client gave up (timeout/abort), the retry hits the primary key: the event is
 * already logged, so this is success, not a failure to report.
 */
function isDuplicateActivityEventIdError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message, details } = error as {
    code?: unknown;
    message?: unknown;
    details?: unknown;
  };
  if (code !== "23505") return false;
  const text = [message, details]
    .filter((part): part is string => typeof part === "string")
    .join(" ");
  return text.length === 0 || text.includes("activity_events_pkey");
}

function isRetryableActivityLogInsertFailure(error: unknown): boolean {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: string | null }).code;
    if (typeof code === "string" && code.length > 0) {
      return false;
    }
  }

  const message = messageFromCause(error) ?? "";
  if (error instanceof TypeError && message.includes("fetch failed")) {
    return true;
  }
  if (
    message.includes("HeadersTimeoutError") ||
    message.includes("BodyTimeoutError") ||
    message.includes("AbortError") ||
    message.includes("The operation was aborted")
  ) {
    return true;
  }

  return false;
}

type ActivityEventInsertRow = {
  id: string;
  organization_id: string | null;
  actor_type: ActivityEventInput["actorType"];
  actor_user_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  surface: ActivityEventInput["surface"];
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  severity: ActivitySeverity;
};

async function insertActivityEventRow(
  writeClient: SupabaseClient,
  row: ActivityEventInsertRow,
): Promise<{ data: { id: string } | null; error: unknown }> {
  // In the browser the write runs as the signed-in user. `INSERT … RETURNING`
  // also has to pass the SELECT policy, which only platform admins have, so a
  // school admin's insert fails with 42501. Insert without returning and use
  // the id generated here.
  if (typeof window !== "undefined") {
    const { error } = await writeClient.from("activity_events").insert(row);
    return { data: error ? null : { id: row.id }, error: error ?? null };
  }

  const { data, error } = await writeClient
    .from("activity_events")
    .insert(row)
    .select("id")
    .single();

  return { data: data?.id ? { id: String(data.id) } : null, error: error ?? null };
}

async function getActivityLogWriteClient(): Promise<SupabaseClient> {
  if (process.env.NODE_ENV === "test") {
    if (activityWriteClientOverride) {
      return activityWriteClientOverride;
    }
    return getActivityLogAdminClient();
  }

  const { createAdminClient } = await import("@/utils/supabase/admin");
  return createAdminClient({
    fetch: createActivityLogBoundedFetch(ACTIVITY_LOG_INSERT_TIMEOUT_MS),
  });
}

async function getActivityLogAdminClient(): Promise<SupabaseClient> {
  if (process.env.NODE_ENV === "test") {
    return {
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({
                    data: { name: "Test School", slug: "test-school" },
                    error: null,
                  }),
                };
              },
            };
          },
        };
      },
    } as unknown as SupabaseClient;
  }

  const { createAdminClient } = await import("@/utils/supabase/admin");
  return createAdminClient();
}

export async function resolveActivityWriteClient(
  sessionClient: SupabaseClient,
): Promise<SupabaseClient> {
  if (activityWriteClientOverride) {
    return activityWriteClientOverride;
  }

  if (typeof window !== "undefined" || process.env.NODE_ENV === "test") {
    return sessionClient;
  }

  return getActivityLogAdminClient();
}

export async function logActivityEvent(
  supabase: SupabaseClient,
  event: ActivityEventInput,
): Promise<string | null> {
  try {
    let actorUserId = event.actorUserId ?? null;
    let actorEmail = event.actorEmail ?? null;
    let actorName = event.actorName?.trim() || null;

    if (event.actorType !== "system") {
      const resolved = await resolveActorFieldsFromSession(
        supabase,
        actorUserId,
        actorEmail,
        actorName,
      );
      actorUserId = resolved.actorUserId;
      actorEmail = resolved.actorEmail;
      actorName = resolved.actorName;
    }

    const row: ActivityEventInsertRow = {
      id: crypto.randomUUID(),
      organization_id: event.organizationId ?? null,
      actor_type: event.actorType,
      actor_user_id: actorUserId,
      actor_email: actorEmail,
      actor_name: actorName,
      surface: event.surface,
      action: event.action,
      entity_type: event.entityType ?? null,
      entity_id: event.entityId ?? null,
      summary: event.summary,
      metadata: event.metadata ?? {},
      severity: event.severity ?? "info",
    };

    const useServerInsertPolicy = shouldUseServerActivityLogInsertPolicy();
    const maxAttempts = useServerInsertPolicy
      ? ACTIVITY_LOG_INSERT_MAX_ATTEMPTS
      : 1;

    let lastFailure: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const writeClient = useServerInsertPolicy
          ? await getActivityLogWriteClient()
          : await resolveActivityWriteClient(supabase);

        const { data, error } = await insertActivityEventRow(writeClient, row);

        if (error) {
          if (attempt > 1 && isDuplicateActivityEventIdError(error)) {
            return row.id;
          }
          lastFailure = error;
          if (
            attempt < maxAttempts &&
            isRetryableActivityLogInsertFailure(error)
          ) {
            continue;
          }
          await safeReportActivityLogInsertFailure(error, event);
          return null;
        }

        return data?.id ?? null;
      } catch (error) {
        lastFailure = error;
        if (
          attempt < maxAttempts &&
          isRetryableActivityLogInsertFailure(error)
        ) {
          continue;
        }
        await safeReportActivityLogInsertFailure(error, event);
        return null;
      }
    }

    await safeReportActivityLogInsertFailure(lastFailure, event);
    return null;
  } catch (error) {
    await safeReportActivityLogInsertFailure(error, event);
    return null;
  }
}

async function safeReportActivityLogInsertFailure(
  error: unknown,
  event: ActivityEventInput,
): Promise<void> {
  try {
    await reportActivityLogInsertFailure(error, event);
  } catch (reportError) {
    console.error("[activity-log] failed to report insert failure:", reportError);
  }
}

function activityLogInsertFailureDetails(
  event: ActivityEventInput,
  parsedDetails: string | undefined,
): string {
  return [
    `Original action: ${event.action}`,
    `Original surface: ${event.surface}`,
    parsedDetails,
  ]
    .filter(Boolean)
    .join(" | ");
}

async function reportActivityLogInsertFailure(
  error: unknown,
  event: ActivityEventInput,
): Promise<void> {
  const { parseOperationalError, reportClientOperationalError } = await import(
    "@/lib/operational-errors-client"
  );
  const parsed = parseOperationalError(error);
  const message = messageFromCause(error) ?? parsed.message;
  const originalEventDetails = activityLogInsertFailureDetails(
    event,
    parsed.details,
  );

  if (typeof window !== "undefined") {
    if (event.organizationId) {
      await reportClientOperationalError({
        organizationId: event.organizationId,
        operation: "activity_log_insert",
        error: message,
        code: parsed.code,
        details: originalEventDetails || undefined,
        entityType: event.entityType ?? undefined,
        entityId: event.entityId ?? undefined,
        metadata: {
          action: event.action,
          eventSurface: event.surface,
        },
      });
    } else {
      console.error("[activity-log] insert failed:", message, originalEventDetails);
    }
    return;
  }

  const { reportOperationalError } = await import("@/lib/operational-errors");
  const admin = await getActivityLogAdminClient();

  let organizationName: string | null = null;
  let organizationSlug: string | null = null;

  if (event.organizationId) {
    const { data: organization } = await admin
      .from("organizations")
      .select("name, slug")
      .eq("id", event.organizationId)
      .maybeSingle();

    organizationName =
      typeof organization?.name === "string" ? organization.name : null;
    organizationSlug =
      typeof organization?.slug === "string" ? organization.slug : null;
  }

  await reportOperationalError({
    supabase: admin,
    surface: "system",
    skipActivityLog: true,
    operation: "activity_log_insert",
    error: message,
    code: parsed.code ?? null,
    details: originalEventDetails || null,
    organizationId: event.organizationId,
    organizationName,
    organizationSlug,
    entityType: event.entityType,
    entityId: event.entityId,
    metadata: {
      action: event.action,
      eventSurface: event.surface,
    },
    actor: { type: "system" },
    cause: error,
  });
}

export async function fetchActivityEvents(
  supabase: SupabaseClient,
  filters: FetchActivityEventsFilters = {},
): Promise<ActivityEventRow[]> {
  let query = supabase
    .from("activity_events")
    .select("*, organizations(id, slug, name)")
    .order("created_at", { ascending: false })
    .limit(filters.limit ?? 500);

  if (filters.organizationId) {
    query = query.eq("organization_id", filters.organizationId);
  }

  if (filters.actorType) {
    query = query.eq("actor_type", filters.actorType);
  }

  const actorEmail =
    filters.actorEmail != null
      ? normalizeActivityActorEmail(filters.actorEmail)
      : null;
  const actorUserId = filters.actorUserId?.trim() || null;

  if (actorEmail && actorUserId) {
    query = query.or(
      `actor_email.eq.${actorEmail},actor_user_id.eq.${actorUserId}`,
    );
  } else if (actorEmail) {
    query = query.eq("actor_email", actorEmail);
  } else if (actorUserId) {
    query = query.eq("actor_user_id", actorUserId);
  }

  const surfaces = surfacesForFilter(filters.surface);
  if (surfaces?.length === 1) {
    query = query.eq("surface", surfaces[0]);
  } else if (surfaces && surfaces.length > 1) {
    query = query.in("surface", surfaces);
  }

  if (filters.actions && filters.actions.length > 0) {
    query = query.in("action", filters.actions);
  } else if (filters.action) {
    query = query.eq("action", filters.action);
  }

  const rangeStart = getActivityDateRangeStart(filters.datePreset ?? "7d");
  if (rangeStart) {
    query = query.gte("created_at", rangeStart);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) =>
    rowFromDb(row as Record<string, unknown>),
  );
}
