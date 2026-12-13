import { NextResponse } from "next/server";
import { schoolDemoRegistry } from "@/data/school-demos";
import { isPastDate, SCHEDULER_TIMEZONE } from "@/lib/demo-scheduler";
import { isValidIanaTimezone } from "@/lib/marketing/demo-timezone-options";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { reportOperationalError } from "@/lib/operational-errors";
import { apiError } from "@/lib/api/route-errors";
import { notifyDemoBooking } from "@/lib/discord";
import { sendDemoBookingConfirmation } from "@/lib/emails";
import { defaultDemoMeetingLink } from "@/lib/admin/demo-meeting-link";
import {
  enforcePublicFormSubmission,
  shouldNotifyPublicFormProtectionFailure,
} from "@/lib/public-forms/enforce-public-form-submission";
import { readPublicFormHoneypot } from "@/lib/public-forms/honeypot";
import { getRequestIp } from "@/lib/public-forms/request-ip";
import { recordPublicFormSubmissionEvent } from "@/lib/public-forms/rate-limit";
import {
  exceedsMaxLength,
  fieldTooLongLabel,
  MAX_PUBLIC_FORM_EMAIL_LENGTH,
  MAX_PUBLIC_FORM_NAME_LENGTH,
  MAX_PUBLIC_FORM_SCHEDULED_TIME_LENGTH,
  MAX_PUBLIC_FORM_SCHOOL_NAME_FIELD_LENGTH,
  MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH,
} from "@/lib/public-forms/field-limits";
import { demoRequestRoleLabel } from "@/lib/demo-request-roles";
import { createAdminClient } from "@/utils/supabase/admin";
import { DEMO_PROMO_NOTES, isDemoPromoId } from "@/lib/marketing/gift-card-offer";
import { sanitizeAttribution } from "@/lib/marketing/attribution";

const ROUTE = "/api/demo-requests";

const VALID_ROLES = new Set([
  "starting",
  "running",
  "private",
  "program",
  "other",
]);

const VALID_PRIORITIES = new Set([
  "enrollment",
  "communication",
  "billing",
  "admissions",
  "operations",
  "full",
]);

interface DemoRequestBody {
  name?: string;
  email?: string;
  schoolName?: string;
  role?: string;
  launchTimeline?: string | null;
  studentCount?: string | null;
  currentSystems?: string;
  priorities?: string[];
  websiteUrl?: string;
  currentTools?: string;
  prepNotes?: string;
  conceptDemoSlug?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  timezone?: string;
  companyWebsite?: string;
  /** Promo id from a landing page; unknown ids are ignored. */
  promo?: string;
  /** Where the booking form was shown (e.g. "home", "get-started", "gift-card"). */
  source?: string;
  /** First-touch attribution from `readFirstTouch()`. */
  attribution?: unknown;
}

const SOURCE_PATTERN = /^[a-z0-9-]{1,40}$/;

export async function POST(request: Request) {
  let body: DemoRequestBody;

  try {
    body = await request.json();
  } catch {
    return apiError(ROUTE, { request, status: 400, error: "Invalid request body." });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const schoolName = body.schoolName?.trim() ?? "";
  const role = body.role?.trim() ?? "";
  const priorities = Array.isArray(body.priorities) ? body.priorities : [];
  const scheduledDate = body.scheduledDate?.trim() ?? "";
  const scheduledTime = body.scheduledTime?.trim() ?? "";
  const timezone = body.timezone?.trim() || SCHEDULER_TIMEZONE;

  if (!name || !email || !schoolName || !role || !scheduledDate || !scheduledTime) {
    return apiError(ROUTE, { request, status: 400, error: "Missing required fields." });
  }

  if (exceedsMaxLength(name, MAX_PUBLIC_FORM_NAME_LENGTH)) {
    return apiError(ROUTE, { request, status: 400, error: fieldTooLongLabel("Name") });
  }

  if (exceedsMaxLength(email, MAX_PUBLIC_FORM_EMAIL_LENGTH)) {
    return apiError(ROUTE, { request, status: 400, error: fieldTooLongLabel("Email") });
  }

  if (exceedsMaxLength(schoolName, MAX_PUBLIC_FORM_SCHOOL_NAME_FIELD_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("School name"),
    });
  }

  if (exceedsMaxLength(scheduledTime, MAX_PUBLIC_FORM_SCHEDULED_TIME_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("Scheduled time"),
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return apiError(ROUTE, { request, status: 400, error: "Invalid email address." });
  }

  if (!VALID_ROLES.has(role)) {
    return apiError(ROUTE, { request, status: 400, error: "Invalid role." });
  }

  if (!isValidIanaTimezone(timezone)) {
    return apiError(ROUTE, { request, status: 400, error: "Invalid timezone." });
  }

  if (priorities.length > 0 && !priorities.every((p) => VALID_PRIORITIES.has(p))) {
    return apiError(ROUTE, { request, status: 400, error: "Invalid priorities." });
  }

  const launchTimeline = body.launchTimeline?.trim() || null;
  const studentCount = body.studentCount?.trim() || null;
  const currentSystems = body.currentSystems?.trim() ?? "";
  const websiteUrl = body.websiteUrl?.trim() ?? "";
  const currentTools = body.currentTools?.trim() ?? "";
  const prepNotes = body.prepNotes?.trim() ?? "";
  const conceptDemoSlug = body.conceptDemoSlug?.trim() || null;

  if (exceedsMaxLength(currentSystems, MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("Current systems"),
    });
  }

  if (exceedsMaxLength(websiteUrl, MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("Website URL"),
    });
  }

  if (exceedsMaxLength(currentTools, MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("Current tools"),
    });
  }

  if (exceedsMaxLength(prepNotes, MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: fieldTooLongLabel("Prep notes"),
    });
  }

  // Tag promo leads (e.g. /gift-card) at the top of the prep notes. The column is capped at
  // MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH, so very long notes are trimmed to make room for the tag.
  const promoNote = isDemoPromoId(body.promo) ? DEMO_PROMO_NOTES[body.promo] : null;
  const storedPrepNotes = promoNote
    ? [promoNote, prepNotes.slice(0, MAX_PUBLIC_FORM_SHORT_TEXT_LENGTH - promoNote.length - 2)].filter(Boolean).join("\n\n")
    : prepNotes;

  if (conceptDemoSlug && !schoolDemoRegistry[conceptDemoSlug]) {
    return apiError(ROUTE, { request, status: 400, error: "Invalid concept demo." });
  }

  if (isPastDate(scheduledDate)) {
    return apiError(ROUTE, {
      request,
      status: 400,
      error: "Cannot book a date in the past.",
    });
  }

  const admin = createAdminClient();

  const { data: slotRow, error: slotError } = await admin
    .from("demo_availability_slots")
    .select("id")
    .eq("date", scheduledDate)
    .eq("time_slot", scheduledTime)
    .maybeSingle();

  if (slotError) {
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "An unexpected error occurred.",
      cause: slotError,
    });
  }

  if (!slotRow) {
    return apiError(ROUTE, {
      request,
      status: 409,
      error: "That time slot is no longer available.",
    });
  }

  const { data: existingBooking, error: bookingCheckError } = await admin
    .from("demo_requests")
    .select("id")
    .eq("scheduled_date", scheduledDate)
    .eq("scheduled_time", scheduledTime)
    .eq("status", "scheduled")
    .maybeSingle();

  if (bookingCheckError) {
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "An unexpected error occurred.",
      cause: bookingCheckError,
    });
  }

  if (existingBooking) {
    return apiError(ROUTE, {
      request,
      status: 409,
      error: "That time slot has already been booked.",
    });
  }

  const protection = await enforcePublicFormSubmission({
    request,
    form: "demo_request",
    email,
    companyWebsite: readPublicFormHoneypot(body),
  });
  if (!protection.ok) {
    return apiError(ROUTE, {
      request,
      status: protection.status,
      error: protection.error,
      code: protection.code,
      notify: shouldNotifyPublicFormProtectionFailure(protection),
    });
  }

  const rawSource = body.source?.trim() ?? "";
  const source = conceptDemoSlug
    ? "demo-walkthrough"
    : SOURCE_PATTERN.test(rawSource)
      ? rawSource
      : "get-started";
  const attribution = sanitizeAttribution(body.attribution);

  // Chosen here so the confirmation's calendar invite and the later meeting-link
  // invite share one UID (calendar apps then update the same event).
  const demoRequestId = crypto.randomUUID();
  const baseRow = {
    id: demoRequestId,
    name,
    email,
    school_name: schoolName,
    role,
    launch_timeline: launchTimeline,
    student_count: studentCount,
    current_systems: currentSystems,
    priorities,
    website_url: websiteUrl,
    current_tools: currentTools,
    prep_notes: storedPrepNotes,
    scheduled_date: scheduledDate,
    scheduled_time: scheduledTime,
    timezone,
    source,
  };
  const trackingColumns = {
    concept_demo_slug: conceptDemoSlug,
    attribution: Object.keys(attribution).length ? attribution : null,
  };

  let { error } = await admin.from("demo_requests").insert({ ...baseRow, ...trackingColumns });
  // Until 20261170_add_marketing_leads.sql is applied on a database, these columns don't
  // exist (PostgREST PGRST204). Never lose a booking over tracking data: retry without them.
  if (error?.code === "PGRST204") {
    void reportOperationalError({
      supabase: admin,
      surface: "api",
      operation: "demo_requests_tracking_columns_fallback",
      error:
        "demo_requests tracking columns missing; retried insert without attribution/concept_demo_slug. Apply 20261170_add_marketing_leads.sql.",
      severity: "warning",
      cause: error,
      actor: { type: "system" },
      metadata: { email: email.toLowerCase() },
    });
    ({ error } = await admin.from("demo_requests").insert(baseRow));
  }

  if (error) {
    if (error.code === "23505") {
      return apiError(ROUTE, {
        request,
        status: 409,
        error: "That time slot has already been booked.",
      });
    }
    return apiError(ROUTE, {
      request,
      status: 500,
      error: "An unexpected error occurred.",
      cause: error,
    });
  }

  void recordPublicFormSubmissionEvent({
    form: "demo_request",
    ip: getRequestIp(request),
    email,
    route: ROUTE,
    request,
  });

  // The visitor finished booking: close out their unfinished-booking lead, if any.
  void admin
    .from("marketing_leads")
    .update({ status: "booked" })
    .eq("magnet", "partial_booking")
    .eq("status", "new")
    .eq("email", email.toLowerCase())
    .then(({ error: leadError }) => {
      if (leadError) {
        void reportOperationalError({
          supabase: admin,
          surface: "api",
          operation: "demo_request_mark_partial_booking_booked",
          error: "Failed to mark partial_booking marketing lead as booked.",
          severity: "warning",
          cause: leadError,
          actor: { type: "system" },
          metadata: { email: email.toLowerCase() },
        });
      }
    });

  try {
    await notifyDemoBooking({
      name,
      email,
      schoolName,
      role,
      launchTimeline,
      studentCount,
      currentSystems,
      priorities,
      websiteUrl,
      currentTools,
      prepNotes: storedPrepNotes,
      conceptDemoSlug,
      scheduledDate,
      scheduledTime,
      visitorTimezone: timezone,
    });
  } catch (err) {
    void logNotificationFailure(admin, {
      operation: "demo_booking_discord",
      error: err,
      metadata: { email, schoolName },
    });
  }

  // The standing call link, when one is set: it goes in the confirmation and its invite,
  // so the visitor has it straight away instead of a hand-sent email the day before.
  const meetingLink = defaultDemoMeetingLink();
  let meetingLinkSent = false;
  try {
    const confirmation = await sendDemoBookingConfirmation({
      id: demoRequestId,
      name,
      email,
      schoolName,
      role,
      roleLabel: demoRequestRoleLabel(role),
      scheduledDate,
      scheduledTime,
      visitorTimezone: timezone,
      meetingLink,
    });
    meetingLinkSent = Boolean(meetingLink && confirmation.sent);
  } catch (err) {
    void logNotificationFailure(admin, {
      operation: "demo_booking_confirmation_email",
      error: err,
      metadata: { email, schoolName },
    });
  }

  if (meetingLinkSent) {
    // Shows as sent in /admin/demo-requests, the same as a link sent by hand.
    const { error: linkError } = await admin
      .from("demo_requests")
      .update({ meeting_link: meetingLink, meeting_link_sent_at: new Date().toISOString() })
      .eq("id", demoRequestId);
    if (linkError) {
      void logNotificationFailure(admin, {
        operation: "demo_booking_meeting_link_save",
        error: linkError,
        metadata: { email, schoolName },
      });
    }
  }

  return NextResponse.json({ ok: true, meetingLink });
}
