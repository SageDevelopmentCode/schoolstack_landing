import {
  composeEmail,
  emailBadge,
  emailBulletList,
  emailContactCard,
  emailCta,
  emailDetailCard,
  emailDigestActivityCard,
  emailDigestSectionHeader,
  emailHeading,
  emailMutedParagraph,
  emailNumberedSteps,
  emailParagraph,
  emailSignOff,
  escapeHtml,
} from "@/lib/email-layout";
import {
  formatDateOnlyLongLabel,
  formatDateOnlyWithWeekdayLabel,
  formatDurationLabel,
  formatInstantDateTimeInTimezone,
} from "@/lib/admissions/admissions-availability";
import { formatFeeAmount } from "@/lib/admissions/application-form-schema";
import { getRuntimeSiteUrl, SITE_NAME } from "@/lib/site";
import { SCHEDULER_TIMEZONE } from "@/lib/demo-scheduler";
import { demoCanonicalSlotToInstant, formatDemoWhenInTimezone } from "@/lib/demo-scheduler-timezone";
import { DEMO_CALL_MINUTES, demoBookingIcsAttachments } from "@/lib/demo-booking-ics";
import { demoCalendarLinks } from "@/lib/demo-calendar-links";
import {
  composeGardenEmail,
  GARDEN_EMAIL_COLORS,
  gardenButton,
  gardenCalendarLinks,
  gardenEyebrow,
  gardenHeading,
  gardenNote,
  gardenParagraph,
  gardenSignOff,
  gardenTicket,
  type GardenTicketRow,
} from "@/lib/email-garden-layout";
import type { SchoolVisitEmailDetailRow } from "@/lib/school-admin/school-profile/school-visit-email-details";
import type {
  OutboundEmailAudience,
  OutboundEmailDiscordMeta,
} from "@/lib/discord";
import { deliverZohoEmail } from "@/lib/notification-delivery";
import type { EmailAttachment } from "@/lib/zoho-smtp";
import { isOutboundEmailDisabled } from "@/lib/outbound-email";
import {
  isZohoConfigured,
  sendZohoEmail,
  type SendZohoEmailResult,
} from "@/lib/zoho";
import { formatPublicSupportRequestTopic } from "@/lib/public-support/public-support-types";
import { SUPPORT_REQUEST_RESOLVED_MESSAGE_MAX_LENGTH } from "@/lib/support-requests/resolved-email-message";

/** Optional fields from domain libs for outbound email Discord alerts. */
export type OutboundEmailNotificationContext = Pick<
  OutboundEmailDiscordMeta,
  "organizationId" | "organizationSlug" | "surface" | "entityType" | "entityId"
>;

function schoolOutboundDiscord(
  channel: string,
  audience: OutboundEmailAudience,
  schoolName: string,
  ctx?: OutboundEmailNotificationContext,
): OutboundEmailDiscordMeta {
  return {
    channel,
    audience,
    organizationName: schoolName,
    organizationId: ctx?.organizationId,
    organizationSlug: ctx?.organizationSlug,
    surface: ctx?.surface,
    entityType: ctx?.entityType,
    entityId: ctx?.entityId,
  };
}

function prospectOutboundDiscord(channel: string): OutboundEmailDiscordMeta {
  return { channel, audience: "prospect" };
}

export function buildEmailNotificationContext(input: {
  organizationId: string;
  organizationSlug: string;
  surface?: OutboundEmailNotificationContext["surface"];
  entityType?: string;
  entityId?: string;
}): OutboundEmailNotificationContext {
  return {
    organizationId: input.organizationId,
    organizationSlug: input.organizationSlug,
    surface: input.surface,
    entityType: input.entityType,
    entityId: input.entityId,
  };
}

export function messageRecipientAudience(
  portal: "parent" | "teacher" | "admin",
): OutboundEmailAudience {
  if (portal === "admin") return "school_admin";
  if (portal === "teacher") return "teacher";
  return "parent";
}

function formatSelectedDate(dateStr: string) {
  return formatDateOnlyWithWeekdayLabel(dateStr);
}

function firstName(name: string): string {
  return escapeHtml(name.split(" ")[0] || name);
}

/** The visitor's local time as the big line, and Central (our scheduling time) under it when it differs. */
function demoBookingWhenRow(payload: {
  scheduledDate: string;
  scheduledTime: string;
  visitorTimezone?: string;
}): GardenTicketRow {
  const canonicalWhen = `${escapeHtml(formatSelectedDate(payload.scheduledDate))} at ${escapeHtml(payload.scheduledTime)} CT`;
  const visitorTz = payload.visitorTimezone?.trim() || SCHEDULER_TIMEZONE;
  const visitorWhen = formatDemoWhenInTimezone(
    payload.scheduledDate,
    payload.scheduledTime,
    visitorTz,
  );

  if (!visitorWhen || visitorTz === SCHEDULER_TIMEZONE) {
    return { label: "When", valueHtml: canonicalWhen, large: true };
  }
  return {
    label: "When",
    valueHtml: escapeHtml(visitorWhen),
    noteHtml: `${canonicalWhen} (our scheduling time)`,
    large: true,
  };
}

function demoMeetingLinkRow(link: string): GardenTicketRow {
  const safeLink = escapeHtml(link);
  return {
    label: "Meeting link",
    valueHtml: `<a href="${safeLink}" style="color:#2B241D;text-decoration:underline;word-break:break-all;">${safeLink}</a>`,
  };
}

/**
 * Add-to-calendar pills once there is a meeting link. Before that, only the attached invite:
 * its stable UID lets the meeting-link email's invite update the same event, which an event
 * saved from a Google or Outlook link can't be. Nothing when the slot can't be read.
 */
function demoCalendarLinksHtml(payload: {
  scheduledDate: string;
  scheduledTime: string;
  schoolName: string;
  meetingLink?: string | null;
}): string {
  if (!demoCanonicalSlotToInstant(payload.scheduledDate, payload.scheduledTime)) return "";
  const links = demoCalendarLinks(payload);
  if (!links) {
    return gardenParagraph(
      "To add the demo to your calendar, open the invite attached to this email. When we send your meeting link, its invite updates that same event.",
    );
  }
  return gardenCalendarLinks({
    ...links,
    otherNote: "Using Apple Calendar or another app? Open the invite attached to this email.",
  });
}

export function buildDemoBookingConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  roleLabel?: string;
  scheduledDate: string;
  scheduledTime: string;
  visitorTimezone?: string;
  /** The standing call link (DEMO_MEETING_LINK); without it the link follows by hand. */
  meetingLink?: string | null;
}): string {
  const link = payload.meetingLink?.trim() || null;
  const rows: GardenTicketRow[] = [
    demoBookingWhenRow(payload),
    { label: "Length", valueHtml: `${DEMO_CALL_MINUTES}-minute video call` },
    { label: "School / program", valueHtml: escapeHtml(payload.schoolName) },
  ];
  if (payload.roleLabel?.trim()) {
    rows.push({ label: "Where you are today", valueHtml: escapeHtml(payload.roleLabel.trim()) });
  }
  if (link) rows.push(demoMeetingLinkRow(link));

  return composeGardenEmail({
    preheader: link
      ? "Your demo is confirmed. Your meeting link is inside."
      : "Your demo is confirmed. We'll email your meeting link 24 hours before.",
    contentHtml: `
      ${gardenEyebrow("Demo confirmed")}
      ${gardenHeading("You're all set, ", payload.name.split(" ")[0] || payload.name, ".")}
      ${gardenParagraph(
        `Thanks for booking a demo with ${escapeHtml(SITE_NAME)}. We'll show you how it can simplify enrollment, billing, family communication and daily operations for your school.`,
      )}
      ${gardenTicket(rows)}
      ${
        link
          ? `${gardenButton({ label: "Join the demo", href: link })}
      ${gardenNote("<strong>At your demo time, just click the link.</strong> Nothing to install.")}`
          : gardenNote("<strong>We'll email you a meeting link 24 hours before your demo.</strong>")
      }
      ${demoCalendarLinksHtml({ ...payload, meetingLink: link })}
      ${gardenSignOff()}
    `,
  });
}

export function buildHomepageQuestionConfirmationHtml(payload: { name: string }): string {
  return composeEmail({
    footer: "contact",
    preheader: "We received your message.",
    contentHtml: `
      ${emailBadge("Message Received")}
      ${emailHeading(`Thanks for reaching out, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `We received your message and a member of the ${escapeHtml(SITE_NAME)} team will get back to you as soon as we can — usually within one business day.`
      )}
      ${emailParagraph(
        "In the meantime, feel free to explore how MudKitchen helps microschool founders replace the patchwork of tools they're stitching together."
      )}
      ${emailCta({ label: "Explore MudKitchen", href: getRuntimeSiteUrl() })}
      ${emailSignOff()}
    `,
  });
}

export function buildDemoFeedbackConfirmationHtml(payload: {
  name: string;
  schoolName: string;
}): string {
  return composeEmail({
    footer: "contact",
    preheader: "Thanks for your feedback.",
    contentHtml: `
      ${emailBadge("Feedback Received")}
      ${emailHeading(`We appreciate your input, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `Thanks for sharing feedback on the ${escapeHtml(payload.schoolName)} demo. Your perspective helps us build better tools for microschool founders who need one system for enrollment, billing, and daily operations.`
      )}
      ${emailCta({ label: "Book a Demo", href: `${getRuntimeSiteUrl()}/get-started` })}
      ${emailSignOff()}
    `,
  });
}

export async function sendDemoBookingConfirmation(payload: {
  /** demo_requests.id, used for the calendar invite's UID. */
  id?: string;
  name: string;
  email: string;
  schoolName: string;
  role?: string;
  roleLabel?: string;
  scheduledDate: string;
  scheduledTime: string;
  visitorTimezone?: string;
  meetingLink?: string | null;
}): Promise<{ sent: boolean }> {
  if (!(await isZohoConfigured())) return { sent: false };

  const content = buildDemoBookingConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Your ${SITE_NAME} demo is confirmed`,
    content,
    discord: prospectOutboundDiscord("demo_booking_confirmation"),
    attachments: demoBookingIcsAttachments({
      id: payload.id ?? `${payload.scheduledDate}-${payload.scheduledTime.replace(/\W+/g, "")}`,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime,
      schoolName: payload.schoolName,
      meetingLink: payload.meetingLink,
    }),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Demo booking confirmation email failed");
  }
  return { sent: !result.skipped };
}

export type DemoMeetingLinkEmailPayload = {
  id: string;
  name: string;
  email: string;
  schoolName: string;
  scheduledDate: string;
  scheduledTime: string;
  visitorTimezone?: string;
  meetingLink: string;
};

export function demoMeetingLinkEmailSubject(
  payload: Pick<DemoMeetingLinkEmailPayload, "scheduledDate" | "scheduledTime" | "visitorTimezone">,
): string {
  const tz = payload.visitorTimezone?.trim() || SCHEDULER_TIMEZONE;
  const when =
    formatDemoWhenInTimezone(payload.scheduledDate, payload.scheduledTime, tz) ??
    `${formatSelectedDate(payload.scheduledDate)} at ${payload.scheduledTime} CT`;
  return `Your ${SITE_NAME} demo link for ${when}`;
}

export function buildDemoMeetingLinkHtml(payload: DemoMeetingLinkEmailPayload): string {
  const link = payload.meetingLink.trim();

  return composeGardenEmail({
    preheader: "Here's the link for your demo. See you soon.",
    contentHtml: `
      ${gardenEyebrow("Your demo link")}
      ${gardenHeading("See you soon, ", payload.name.split(" ")[0] || payload.name, ".")}
      ${gardenParagraph(
        `Here's the link for your ${escapeHtml(SITE_NAME)} demo. Click it a minute or two before we start. Nothing to install.`,
      )}
      ${gardenTicket([
        demoBookingWhenRow(payload),
        { label: "Length", valueHtml: `${DEMO_CALL_MINUTES}-minute video call` },
        { label: "School / program", valueHtml: escapeHtml(payload.schoolName) },
        demoMeetingLinkRow(link),
      ])}
      ${gardenButton({ label: "Join the demo", href: link })}
      ${demoCalendarLinksHtml({ ...payload, meetingLink: link })}
      ${gardenParagraph(
        "Already added the demo from the invite we sent when you booked? Open the invite attached here and it updates that event with the link, so there's no need to add it again. If the time no longer works, just reply to this email and we'll find another one.",
      )}
      ${gardenSignOff()}
    `,
  });
}

export async function sendDemoMeetingLinkEmail(
  payload: DemoMeetingLinkEmailPayload,
): Promise<SendZohoEmailResult> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Email sending is not configured" };
  }

  return sendZohoEmail({
    toAddress: payload.email,
    subject: demoMeetingLinkEmailSubject(payload),
    content: buildDemoMeetingLinkHtml(payload),
    discord: prospectOutboundDiscord("demo_meeting_link"),
    attachments: demoBookingIcsAttachments({
      id: payload.id,
      scheduledDate: payload.scheduledDate,
      scheduledTime: payload.scheduledTime,
      schoolName: payload.schoolName,
      meetingLink: payload.meetingLink,
      // Above the booking confirmation's, which may already carry the standing link.
      sequence: 2,
    }),
  });
}

export async function sendHomepageQuestionConfirmation(payload: {
  name: string;
  email: string;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildHomepageQuestionConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `We received your message — ${SITE_NAME}`,
    content,
    discord: prospectOutboundDiscord("homepage_question_confirmation"),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Homepage question confirmation email failed");
  }
}

/** First name for headings: emailHeading escapes on its own, so this stays unescaped. */
function plainFirstName(name: string | null | undefined): string {
  const trimmed = name?.trim() ?? "";
  return trimmed.split(/\s+/)[0] || "there";
}

export function customDemoRequestConfirmationSubject(schoolName: string): string {
  return `We got it! Your ${SITE_NAME} preview for ${schoolName} is underway`;
}

export function buildCustomDemoRequestConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  websiteUrl?: string | null;
}): string {
  const school = escapeHtml(payload.schoolName);
  const host = payload.websiteUrl?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const buildStep = host
    ? `We'll pull the logo, colours and programs from <strong>${escapeHtml(host)}</strong> and set everything up for ${school}.`
    : `You didn't share a website, and that's fine. Reply with your logo or a few photos and we'll use them. If not, we'll pick a look that suits ${school}.`;

  return composeEmail({
    footer: "contact",
    preheader: `We're building a private ${SITE_NAME} preview for ${payload.schoolName}. Here's what happens next.`,
    contentHtml: `
      ${emailBadge("Request Received")}
      ${emailHeading(`Thanks, ${plainFirstName(payload.name)}. We got your request!`)}
      ${emailParagraph(
        `We're building a private, clickable ${escapeHtml(SITE_NAME)} preview for <strong>${school}</strong>. It's your own school, not a generic demo: a refreshed school website, the parent app, the teacher portal and the admin portal, all with your name and branding.`,
      )}
      ${emailParagraph(`<strong>Here's what happens next:</strong>`)}
      ${emailNumberedSteps([
        { title: "We build your preview by hand", bodyHtml: buildStep },
        {
          title: "Your link arrives within 2 business days",
          bodyHtml: "We'll email you a private link. No login and nothing to install.",
        },
        {
          title: "Click around on your own time",
          bodyHtml:
            "See enrollment, tuition, parent messages and daily operations the way your families and staff would. When you're ready, book a call right from the preview.",
        },
      ])}
      ${emailParagraph(
        "Want it to feel even more like your school? Just reply to this email with your programs, ages, tuition or your biggest headache right now. We read every reply.",
      )}
      ${emailMutedParagraph("Rather talk it through sooner? Grab a time that works for you.")}
      ${emailCta({ label: "Book a Demo", href: `${getRuntimeSiteUrl()}/get-started` })}
      ${emailContactCard()}
      ${gardenParagraph(`Talk soon,<br><strong style="color:${GARDEN_EMAIL_COLORS.ink};">Julius</strong><br><span style="font-size:14px;">${escapeHtml(SITE_NAME)}</span>`)}
    `,
  });
}

export async function sendCustomDemoRequestConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  websiteUrl?: string | null;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: customDemoRequestConfirmationSubject(payload.schoolName),
    content: buildCustomDemoRequestConfirmationHtml(payload),
    discord: prospectOutboundDiscord("custom_demo_request_confirmation"),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Custom demo request confirmation email failed");
  }
}

/** `lines` must already be sanitized (`sanitizePlanLines`); they are escaped here. */
export function buildFreeToolPlanHtml(payload: {
  name: string | null;
  toolName: string;
  toolPath: string;
  lines: string[];
}): string {
  const blocks: string[][] = [[]];
  for (const line of payload.lines) {
    if (line.trim() === "") {
      if (blocks[blocks.length - 1].length) blocks.push([]);
    } else {
      blocks[blocks.length - 1].push(escapeHtml(line));
    }
  }
  const body = blocks
    .filter((b) => b.length)
    .map((b) => emailParagraph(b.join("<br>")))
    .join("");

  return composeEmail({
    footer: "contact",
    preheader: `Your results from ${payload.toolName}.`,
    contentHtml: `
      ${emailBadge("Your Results")}
      ${emailHeading(`Here's your plan, ${plainFirstName(payload.name)}.`)}
      ${emailMutedParagraph(`You asked us to email your results from ${escapeHtml(payload.toolName)}. A copy is below.`)}
      ${body}
      ${emailCta({ label: "Open the tool again", href: `${getRuntimeSiteUrl()}${payload.toolPath}` })}
      ${emailMutedParagraph(
        `When you're ready to run all of this in one place, we're happy to show you ${escapeHtml(SITE_NAME)}. Just reply to this email.`,
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendFreeToolPlanEmail(payload: {
  name: string | null;
  email: string;
  toolName: string;
  toolPath: string;
  lines: string[];
}): Promise<boolean> {
  if (!(await isZohoConfigured())) return false;

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Your results: ${payload.toolName}`,
    content: buildFreeToolPlanHtml(payload),
    discord: prospectOutboundDiscord("free_tool_plan"),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Free tool plan email failed");
  }
  return true;
}

export function buildPublicSupportRequestConfirmationHtml(payload: {
  name: string;
}): string {
  return composeEmail({
    footer: "contact",
    preheader: "We received your support request.",
    contentHtml: `
      ${emailBadge("Support Request Received")}
      ${emailHeading(`Thanks for reaching out, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `We received your support request and a member of the ${escapeHtml(SITE_NAME)} team will get back to you as soon as we can — usually within one business day.`,
      )}
      ${emailParagraph(
        "If your question is urgent, you can also book a demo to speak with us directly.",
      )}
      ${emailCta({ label: "Book a Demo", href: `${getRuntimeSiteUrl()}/get-started` })}
      ${emailSignOff()}
    `,
  });
}

export async function sendPublicSupportRequestConfirmation(payload: {
  name: string;
  email: string;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildPublicSupportRequestConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `We received your support request — ${SITE_NAME}`,
    content,
    discord: prospectOutboundDiscord("public_support_request_confirmation"),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Public support request confirmation email failed");
  }
}

export async function sendDemoFeedbackConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildDemoFeedbackConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Thanks for your feedback — ${SITE_NAME}`,
    content,
    discord: prospectOutboundDiscord("demo_feedback_confirmation"),
  });

  if (!result.success) {
    throw new Error(result.error ?? "Demo feedback confirmation email failed");
  }
}

const SUPPORT_REQUEST_TOPIC_LABELS: Record<string, string> = {
  general: "General question",
  bug: "Something isn't working",
  "application-forms": "Application forms",
  enrollment: "Enrollment",
  billing: "Billing",
  feature: "Feature request",
  other: "Other",
};

function firstNameFromEmail(email: string): string {
  const local = email.split("@")[0]?.trim() ?? "";
  const token = local.split(/[._+-]/)[0]?.trim();
  if (!token) return "there";
  return escapeHtml(token.charAt(0).toUpperCase() + token.slice(1));
}

export function buildAdminSupportRequestConfirmationHtml(payload: {
  submitterEmail: string;
  schoolName: string;
  topic: string;
}): string {
  const topicLabel =
    SUPPORT_REQUEST_TOPIC_LABELS[payload.topic] ?? payload.topic;
  const greetingName = firstNameFromEmail(payload.submitterEmail);

  const detailRows = [
    { label: "Topic", value: topicLabel },
    { label: "School", value: payload.schoolName },
  ];

  return composeEmail({
    preheader: "We received your support request.",
    contentHtml: `
      ${emailBadge("Support Request Received")}
      ${emailHeading(`Thanks, ${greetingName}.`)}
      ${emailParagraph(
        `We received your support request and will get back to you at ${escapeHtml(payload.submitterEmail)} as soon as we can — usually within one business day.`,
      )}
      ${emailDetailCard(detailRows)}
      ${emailParagraph(
        "If you attached screenshots or files, we have those on our end and will review them with your message.",
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendAdminSupportRequestConfirmation(payload: {
  submitterEmail: string;
  schoolName: string;
  topic: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildAdminSupportRequestConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.submitterEmail,
    subject: `We received your support request — ${SITE_NAME}`,
    content,
    discord: schoolOutboundDiscord(
      "admin_support_request_confirmation",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Admin support request confirmation email failed:", result.error);
  }
}

export function buildSupportRequestResolvedEmailSubject(): string {
  return `Your support request has been resolved — ${SITE_NAME}`;
}

/**
 * Reads the optional `{ message }` body of a send-resolved-email request. No body (or a blank
 * message) means the standard email.
 */
export async function readSupportRequestResolvedMessage(
  request: Request,
): Promise<{ message: string | null } | { error: string }> {
  const text = await request.text().catch(() => "");
  if (!text.trim()) return { message: null };
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { error: "Invalid request body." };
  }
  const raw = (body as { message?: unknown } | null)?.message;
  if (raw == null) return { message: null };
  if (typeof raw !== "string") return { error: "Message must be text." };
  const message = raw.trim();
  if (message.length > SUPPORT_REQUEST_RESOLVED_MESSAGE_MAX_LENGTH) {
    return {
      error: `Message must be ${SUPPORT_REQUEST_RESOLVED_MESSAGE_MAX_LENGTH} characters or fewer.`,
    };
  }
  return { message: message || null };
}

/**
 * The admin's own note for a resolved email (blank lines start new paragraphs), or the standard
 * "we've resolved it" line when there is none. The note is escaped: it is plain text.
 */
function supportRequestResolvedMessageHtml(message?: string | null): string {
  const note = message?.trim();
  if (!note) {
    return emailParagraph(
      `Thanks for reaching out to ${escapeHtml(SITE_NAME)}. We reviewed the support request you submitted and we've resolved it.`,
    );
  }
  return note
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => emailParagraph(escapeHtml(paragraph).replace(/\n/g, "<br />")))
    .join("\n");
}

export function buildAdminSupportRequestResolvedHtml(payload: {
  submitterEmail: string;
  schoolName: string;
  topic: string;
  message?: string | null;
}): string {
  const topicLabel =
    SUPPORT_REQUEST_TOPIC_LABELS[payload.topic] ?? payload.topic;
  const greetingName = firstNameFromEmail(payload.submitterEmail);

  const detailRows = [
    { label: "Topic", value: topicLabel },
    { label: "School", value: payload.schoolName },
  ];

  return composeEmail({
    preheader: "Your support request has been resolved.",
    contentHtml: `
      ${emailBadge("Support Request Resolved")}
      ${emailHeading(`Hi ${greetingName},`)}
      ${supportRequestResolvedMessageHtml(payload.message)}
      ${emailDetailCard(detailRows)}
      ${emailParagraph(
        "If anything still does not look right or you have more questions, reply to this email and we will pick it back up.",
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendAdminSupportRequestResolved(payload: {
  submitterEmail: string;
  schoolName: string;
  topic: string;
  message?: string | null;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<SendZohoEmailResult> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Outbound email is not configured." };
  }

  const content = buildAdminSupportRequestResolvedHtml(payload);
  return sendZohoEmail({
    toAddress: payload.submitterEmail,
    subject: buildSupportRequestResolvedEmailSubject(),
    content,
    discord: schoolOutboundDiscord(
      "admin_support_request_resolved",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

export function buildPublicSupportRequestResolvedHtml(payload: {
  name: string;
  topic: string;
  message?: string | null;
}): string {
  const topicLabel = formatPublicSupportRequestTopic(payload.topic);

  return composeEmail({
    footer: "contact",
    preheader: "Your support request has been resolved.",
    contentHtml: `
      ${emailBadge("Support Request Resolved")}
      ${emailHeading(`Hi ${firstName(payload.name)},`)}
      ${supportRequestResolvedMessageHtml(payload.message)}
      ${emailDetailCard([{ label: "Topic", value: topicLabel }])}
      ${emailParagraph(
        "If anything still does not look right or you have more questions, reply to this email and we will pick it back up.",
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendPublicSupportRequestResolved(payload: {
  name: string;
  email: string;
  topic: string;
  message?: string | null;
}): Promise<SendZohoEmailResult> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Outbound email is not configured." };
  }

  const content = buildPublicSupportRequestResolvedHtml({
    name: payload.name,
    topic: payload.topic,
    message: payload.message,
  });
  return sendZohoEmail({
    toAddress: payload.email,
    subject: buildSupportRequestResolvedEmailSubject(),
    content,
    discord: prospectOutboundDiscord("public_support_request_resolved"),
  });
}

export function buildApplicationSubmittedConfirmationSubject(payload: {
  schoolName: string;
  hasRequiredPostSubmitSteps: boolean;
}): string {
  if (payload.hasRequiredPostSubmitSteps) {
    return `Action needed — application received — ${payload.schoolName}`;
  }
  return `Application received — ${payload.schoolName}`;
}

export function buildApplicationSubmittedConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  formTitle: string;
  applyDashboardUrl: string;
  requiredPostSubmitSteps?: Array<{ title: string }>;
}): string {
  const requiredSteps = payload.requiredPostSubmitSteps ?? [];
  const hasRequiredSteps = requiredSteps.length > 0;

  const requiredStepsSection = hasRequiredSteps
    ? `
      ${emailHeading("Required next step")}
      ${emailParagraph(
        `Your application was received, but ${escapeHtml(payload.schoolName)} still needs you to complete a required step on your apply dashboard:`,
      )}
      ${emailBulletList(requiredSteps.map((step) => step.title))}
    `
    : "";

  const preheader = hasRequiredSteps
    ? `Complete a required step on your apply dashboard for ${payload.schoolName}.`
    : `Your application to ${payload.schoolName} was received.`;

  return composeEmail({
    preheader,
    contentHtml: `
      ${emailBadge(hasRequiredSteps ? "Action needed" : "Application Received")}
      ${requiredStepsSection}
      ${emailHeading(`Thank you, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `We received your application for ${escapeHtml(payload.formTitle)} at ${escapeHtml(payload.schoolName)}. The admissions team will review your submission and follow up with next steps.`,
      )}
      ${emailDetailCard([
        { label: "School", value: payload.schoolName },
        { label: "Application", value: payload.formTitle },
      ])}
      ${emailParagraph(
        "You can check the status of your application anytime from your apply dashboard.",
      )}
      ${emailCta({ label: "View apply dashboard", href: payload.applyDashboardUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendApplicationSubmittedConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  formTitle: string;
  applyDashboardUrl: string;
  requiredPostSubmitSteps?: Array<{ title: string }>;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const requiredPostSubmitSteps = payload.requiredPostSubmitSteps ?? [];
  const content = buildApplicationSubmittedConfirmationHtml({
    ...payload,
    requiredPostSubmitSteps,
  });
  await deliverZohoEmail({
    channel: "Application submitted confirmation",
    toAddress: payload.email,
    subject: buildApplicationSubmittedConfirmationSubject({
      schoolName: payload.schoolName,
      hasRequiredPostSubmitSteps: requiredPostSubmitSteps.length > 0,
    }),
    content,
    discord: schoolOutboundDiscord(
      "application_submitted_confirmation",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

export function buildApplicationAcceptedEnrollmentHtml(payload: {
  name: string;
  schoolName: string;
  formTitle: string;
  studentName?: string;
  enrollmentChecklistUrl: string;
}): string {
  const studentLine = payload.studentName
    ? ` for ${escapeHtml(payload.studentName)}`
    : "";

  return composeEmail({
    preheader: `Your application to ${payload.schoolName} was accepted — continue enrollment.`,
    contentHtml: `
      ${emailBadge("Application Accepted")}
      ${emailHeading(`Congratulations, ${firstName(payload.name)}!`)}
      ${emailParagraph(
        `Great news — your application${studentLine} for ${escapeHtml(payload.formTitle)} at ${escapeHtml(payload.schoolName)} has been accepted.`,
      )}
      ${emailDetailCard([
        { label: "School", value: payload.schoolName },
        { label: "Application", value: payload.formTitle },
        ...(payload.studentName ? [{ label: "Student", value: payload.studentName }] : []),
      ])}
      ${emailParagraph(
        "The next step is to complete your enrollment checklist — agreements, forms, and any required fees.",
      )}
      ${emailCta({
        label: "Continue enrollment checklist",
        href: payload.enrollmentChecklistUrl,
      })}
      ${emailSignOff()}
    `,
  });
}

export async function sendApplicationAcceptedEnrollmentEmail(payload: {
  name: string;
  email: string;
  schoolName: string;
  formTitle: string;
  studentName?: string;
  enrollmentChecklistUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildApplicationAcceptedEnrollmentHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Congratulations — continue enrollment at ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "application_accepted_enrollment",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Application accepted enrollment email failed:", result.error);
  }
}

export function buildDraftApplicationReminderHtml(payload: {
  name: string;
  schoolName: string;
  formTitle: string;
  applyDashboardUrl: string;
  contactEmail: string;
}): string {
  const contactMailto = `mailto:${encodeURIComponent(payload.contactEmail)}`;

  return composeEmail({
    preheader: `${payload.schoolName} would love to see you finish your application.`,
    contentHtml: `
      ${emailBadge("Finish Your Application")}
      ${emailHeading(`We're excited you're applying, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `Thank you for starting your application for ${escapeHtml(payload.formTitle)} at ${escapeHtml(payload.schoolName)}. We're thrilled you're considering joining our community and would love to see you complete your application when you have a few minutes.`,
      )}
      ${emailDetailCard([
        { label: "School", value: payload.schoolName },
        { label: "Application", value: payload.formTitle },
      ])}
      ${emailParagraph(
        "Your progress has been saved — pick up right where you left off whenever you're ready.",
      )}
      ${emailCta({ label: "Continue your application", href: payload.applyDashboardUrl })}
      ${emailParagraph(
        `Have questions or want to meet with someone from the ${escapeHtml(payload.schoolName)} team? We'd be happy to help — reach out at <a href="${contactMailto}" style="color:${GARDEN_EMAIL_COLORS.ink};font-weight:700;text-decoration:underline;">${escapeHtml(payload.contactEmail)}</a>.`,
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendDraftApplicationReminderEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Finish your application — ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "draft_application_reminder",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Draft application reminder email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildIncompleteAdmissionsReminderSubject(payload: {
  schoolName: string;
  hasDraftApplications: boolean;
  hasIncompleteEnrollments: boolean;
}): string {
  if (payload.hasDraftApplications && payload.hasIncompleteEnrollments) {
    return `Reminder: finish your admissions steps — ${payload.schoolName}`;
  }
  if (payload.hasIncompleteEnrollments) {
    return `Reminder: complete your enrollment — ${payload.schoolName}`;
  }
  return `Reminder: finish your application — ${payload.schoolName}`;
}

export function buildIncompleteAdmissionsReminderHtml(payload: {
  name: string;
  schoolName: string;
  contactEmail: string;
  applyDashboardUrl: string;
  draftApplications: Array<{ formTitle: string; applyUrl: string }>;
  incompleteEnrollments: Array<{
    label: string;
    progressLabel: string;
    enrollmentUrl: string;
  }>;
}): string {
  const hasDrafts = payload.draftApplications.length > 0;
  const hasEnrollments = payload.incompleteEnrollments.length > 0;
  const contactMailto = payload.contactEmail
    ? `mailto:${encodeURIComponent(payload.contactEmail)}`
    : null;

  const draftSection = hasDrafts
    ? `
      ${emailHeading("Applications in progress")}
      ${emailParagraph(
        "You started an application but have not submitted it yet. Your progress is saved — pick up where you left off whenever you are ready.",
      )}
      ${emailBulletList(
        payload.draftApplications.map(
          (application) => `${application.formTitle}`,
        ),
      )}
      ${emailCta({
        label: "Continue your application",
        href: payload.draftApplications[0]?.applyUrl ?? payload.applyDashboardUrl,
      })}
    `
    : "";

  const enrollmentSection = hasEnrollments
    ? `
      ${emailHeading("Enrollment checklist")}
      ${emailParagraph(
        "Your enrollment checklist still has steps to complete before your student can be fully enrolled.",
      )}
      ${emailBulletList(
        payload.incompleteEnrollments.map(
          (enrollment) => `${enrollment.label} (${enrollment.progressLabel})`,
        ),
      )}
      ${emailCta({
        label: "Complete enrollment",
        href:
          payload.incompleteEnrollments[0]?.enrollmentUrl ??
          payload.applyDashboardUrl,
      })}
    `
    : "";

  const contactSection = payload.contactEmail && contactMailto
    ? emailParagraph(
        `Questions? Reach out to the ${escapeHtml(payload.schoolName)} team at <a href="${contactMailto}" style="color:${GARDEN_EMAIL_COLORS.ink};font-weight:700;text-decoration:underline;">${escapeHtml(payload.contactEmail)}</a>.`,
      )
    : "";

  const preheader = hasDrafts && hasEnrollments
    ? `${payload.schoolName} — finish your application and enrollment steps.`
    : hasEnrollments
      ? `${payload.schoolName} — complete your enrollment checklist.`
      : `${payload.schoolName} would love to see you finish your application.`;

  return composeEmail({
    preheader,
    contentHtml: `
      ${emailBadge("Friendly Reminder")}
      ${emailHeading(`Hi ${firstName(payload.name)},`)}
      ${emailParagraph(
        `This is a friendly reminder from ${escapeHtml(payload.schoolName)} about outstanding admissions steps for your family.`,
      )}
      ${draftSection}
      ${enrollmentSection}
      ${contactSection}
      ${emailSignOff()}
    `,
  });
}

export async function sendIncompleteAdmissionsReminderEmail(payload: {
  to: string;
  schoolName: string;
  subject: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: payload.subject,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "incomplete_admissions_reminder",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Incomplete admissions reminder email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildPostSubmitRequiredReminderSubject(payload: {
  schoolName: string;
  reminderNumber: number;
}): string {
  if (payload.reminderNumber === 1) {
    return `Reminder: complete your required admissions step — ${payload.schoolName}`;
  }
  return `Second reminder: required admissions step — ${payload.schoolName}`;
}

export function buildPostSubmitRequiredReminderHtml(payload: {
  name: string;
  schoolName: string;
  applyDashboardUrl: string;
  reminderNumber: number;
  applications: Array<{
    label: string;
    formTitle: string;
    stepTitles: string[];
  }>;
}): string {
  const applicationLines = payload.applications.flatMap((application) => {
    const steps = application.stepTitles.join(", ");
    return [`${application.label} — ${application.formTitle}: ${steps}`];
  });

  const preheader =
    payload.reminderNumber === 1
      ? `${payload.schoolName} — please complete your required apply dashboard step.`
      : `${payload.schoolName} — friendly second reminder about your required step.`;

  return composeEmail({
    preheader,
    contentHtml: `
      ${emailBadge("Reminder")}
      ${emailHeading(`Hi ${firstName(payload.name)},`)}
      ${emailParagraph(
        payload.reminderNumber === 1
          ? `This is a reminder from ${escapeHtml(payload.schoolName)} to complete a required step on your apply dashboard after submitting your application.`
          : `We still need you to complete a required step on your apply dashboard for ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailBulletList(applicationLines)}
      ${emailCta({
        label: "View apply dashboard",
        href: payload.applyDashboardUrl,
      })}
      ${emailSignOff()}
    `,
  });
}

export async function sendPostSubmitRequiredReminderEmail(payload: {
  to: string;
  schoolName: string;
  subject: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: payload.subject,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "post_submit_required_reminder",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Post-submit required reminder email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildEnrollmentCompletedConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  studentName: string;
  programName?: string;
  parentPortalUrl: string;
  parentPortalEnabled: boolean;
}): string {
  const portalLabel = payload.parentPortalEnabled
    ? "Open parent portal"
    : "View apply dashboard";
  const portalCopy = payload.parentPortalEnabled
    ? "You can now sign in to your parent portal for billing, messages, calendar, and other family updates."
    : "You can sign in to your apply dashboard to view family details and school updates.";

  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Student", value: payload.studentName },
  ];
  if (payload.programName) {
    details.push({ label: "Program", value: payload.programName });
  }

  return composeEmail({
    preheader: `${payload.studentName} is enrolled at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Enrollment Confirmed")}
      ${emailHeading(`Welcome, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `${escapeHtml(payload.studentName)} is now enrolled at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailParagraph(portalCopy)}
      ${emailMutedParagraph(
        "Family notification emails (applications, billing, messages, and more) go to the addresses in your notification settings. You can update those anytime in the parent portal.",
      )}
      ${emailCta({ label: portalLabel, href: payload.parentPortalUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendEnrollmentCompletedConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  studentName: string;
  programName?: string;
  parentPortalUrl: string;
  parentPortalEnabled: boolean;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildEnrollmentCompletedConfirmationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Enrollment confirmed — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "enrollment_completed_confirmation",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Enrollment completed confirmation email failed:", result.error);
  }
}

export function buildApplicationSubmittedOwnerNotificationHtml(payload: {
  schoolName: string;
  formTitle: string;
  studentName?: string;
  contactName?: string;
  contactEmail?: string;
  programName?: string;
  submittedAtLabel: string;
  submissionAdminUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Application", value: payload.formTitle },
  ];

  if (payload.studentName) {
    details.push({ label: "Student", value: payload.studentName });
  }
  if (payload.contactName) {
    details.push({ label: "Contact", value: payload.contactName });
  }
  if (payload.contactEmail) {
    details.push({ label: "Email", value: payload.contactEmail });
  }
  if (payload.programName) {
    details.push({ label: "Program", value: payload.programName });
  }
  details.push({ label: "Submitted", value: payload.submittedAtLabel });

  return composeEmail({
    preheader: `A new application was submitted to ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("New Application")}
      ${emailHeading("A new application was submitted")}
      ${emailParagraph(
        `A family submitted ${escapeHtml(payload.formTitle)} at ${escapeHtml(payload.schoolName)}. Review the submission in your admissions dashboard.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View submission", href: payload.submissionAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendApplicationSubmittedOwnerNotification(payload: {
  email: string;
  schoolName: string;
  formTitle: string;
  studentName?: string;
  contactName?: string;
  contactEmail?: string;
  programName?: string;
  submittedAtLabel: string;
  submissionAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildApplicationSubmittedOwnerNotificationHtml(payload);
  await deliverZohoEmail({
    channel: "Application submitted owner notification",
    toAddress: payload.email,
    subject: `New application submitted — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "application_submitted_owner_notification",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

function visitEmailDetailRows(
  core: { label: string; value: string }[],
  locationDetails?: SchoolVisitEmailDetailRow[],
): { label: string; value: string }[] {
  return [...core, ...(locationDetails ?? [])];
}

export function buildPostSubmitVisitConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  stepTitle: string;
  scheduledDate: string;
  endDate?: string;
  startTimeSlot: string;
  schedulingMode?: "time_slot" | "whole_day";
  visitDayCount?: number;
  timezoneLabel: string;
  whenLabel: string;
  durationLabel: string;
  applyDashboardUrl: string;
  locationDetails?: SchoolVisitEmailDetailRow[];
}): string {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;

  return composeEmail({
    preheader: `Your ${payload.stepTitle} at ${payload.schoolName} is confirmed.`,
    contentHtml: `
      ${emailBadge("Visit Confirmed")}
      ${emailHeading(`Your ${escapeHtml(payload.stepTitle)} is confirmed, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `Thank you for scheduling with ${escapeHtml(payload.schoolName)}. We look forward to seeing your family.`,
      )}
      ${emailDetailCard(
        visitEmailDetailRows(
          [
            { label: "When", value: when },
            { label: "School", value: payload.schoolName },
            { label: "Duration", value: payload.durationLabel },
          ],
          payload.locationDetails,
        ),
      )}
      ${emailParagraph(
        "You can review your application and any remaining steps from your apply dashboard.",
      )}
      ${emailCta({ label: "View apply dashboard", href: payload.applyDashboardUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildPostSubmitVisitOwnerNotificationHtml(payload: {
  schoolName: string;
  stepTitle: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  studentName?: string;
  contactName?: string;
  contactEmail?: string;
  submissionAdminUrl: string;
}): string {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Visit", value: payload.stepTitle },
    { label: "When", value: when },
    { label: "Duration", value: payload.durationLabel },
  ];

  if (payload.studentName) {
    details.push({ label: "Student", value: payload.studentName });
  }
  if (payload.contactName) {
    details.push({ label: "Contact", value: payload.contactName });
  }
  if (payload.contactEmail) {
    details.push({ label: "Email", value: payload.contactEmail });
  }

  return composeEmail({
    preheader: `A family scheduled a visit at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Visit Scheduled")}
      ${emailHeading("A family scheduled a visit")}
      ${emailParagraph(
        `A family scheduled ${escapeHtml(payload.stepTitle)} at ${escapeHtml(payload.schoolName)}. Review the submission in your admissions dashboard.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View submission", href: payload.submissionAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendPostSubmitVisitOwnerNotification(payload: {
  email: string;
  schoolName: string;
  stepTitle: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  studentName?: string;
  contactName?: string;
  contactEmail?: string;
  submissionAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildPostSubmitVisitOwnerNotificationHtml(payload);
  await deliverZohoEmail({
    channel: "Post-submit visit owner notification",
    toAddress: payload.email,
    subject: `Visit scheduled — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "post_submit_visit_owner_notification",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

export async function sendPostSubmitVisitConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  stepTitle: string;
  scheduledDate: string;
  endDate?: string;
  startTimeSlot: string;
  schedulingMode?: "time_slot" | "whole_day";
  visitDayCount?: number;
  timezoneLabel: string;
  durationMinutes: number;
  whenLabel: string;
  durationLabel: string;
  applyDashboardUrl: string;
  locationDetails?: SchoolVisitEmailDetailRow[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildPostSubmitVisitConfirmationHtml(payload);
  await deliverZohoEmail({
    channel: "Post-submit visit confirmation",
    toAddress: payload.email,
    subject: `${payload.stepTitle} confirmed — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "post_submit_visit_confirmation",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

export function buildPublicCampusTourConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  locationDetails?: SchoolVisitEmailDetailRow[];
}): string {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;
  const contactFooter =
    (payload.locationDetails?.length ?? 0) > 0
      ? "If you need to change your visit, use the contact details above."
      : `If you need to change your visit, contact ${escapeHtml(payload.schoolName)} directly.`;

  return composeEmail({
    preheader: `Your campus tour at ${payload.schoolName} is confirmed.`,
    contentHtml: `
      ${emailBadge("Visit Confirmed")}
      ${emailHeading(`Your campus tour is confirmed, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `Thank you for scheduling with ${escapeHtml(payload.schoolName)}. We look forward to seeing your family.`,
      )}
      ${emailDetailCard(
        visitEmailDetailRows(
          [
            { label: "When", value: when },
            { label: "School", value: payload.schoolName },
            { label: "Duration", value: payload.durationLabel },
          ],
          payload.locationDetails,
        ),
      )}
      ${emailParagraph(contactFooter)}
      ${emailSignOff()}
    `,
  });
}

export async function sendPublicCampusTourConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  locationDetails?: SchoolVisitEmailDetailRow[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildPublicCampusTourConfirmationHtml(payload);
  await deliverZohoEmail({
    channel: "Public campus tour confirmation",
    toAddress: payload.email,
    subject: `Campus tour confirmed — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "public_campus_tour_confirmation",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });
}

export function buildScheduledVisitDayBeforeReminderHtml(payload: {
  name: string;
  schoolName: string;
  stepTitle: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  optionalLink?: { label: string; href: string };
  locationDetails?: SchoolVisitEmailDetailRow[];
}): string {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;
  const linkBlock = payload.optionalLink
    ? emailCta({ label: payload.optionalLink.label, href: payload.optionalLink.href })
    : emailParagraph(
        (payload.locationDetails?.length ?? 0) > 0
          ? "If you need to change your visit, use the contact details above."
          : `If you need to change your visit, contact ${escapeHtml(payload.schoolName)} directly.`,
      );

  return composeEmail({
    preheader: `Reminder: your ${payload.stepTitle} at ${payload.schoolName} is tomorrow.`,
    contentHtml: `
      ${emailBadge("Visit Tomorrow")}
      ${emailHeading(`See you tomorrow, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `This is a friendly reminder about your upcoming ${escapeHtml(payload.stepTitle)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(
        visitEmailDetailRows(
          [
            { label: "When", value: when },
            { label: "School", value: payload.schoolName },
            { label: "Duration", value: payload.durationLabel },
          ],
          payload.locationDetails,
        ),
      )}
      ${linkBlock}
      ${emailSignOff()}
    `,
  });
}

export async function sendScheduledVisitDayBeforeReminderEmail(payload: {
  email: string;
  schoolName: string;
  stepTitle: string;
  name: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  optionalLink?: { label: string; href: string };
  locationDetails?: SchoolVisitEmailDetailRow[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildScheduledVisitDayBeforeReminderHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Scheduled visit day-before reminder",
      toAddress: payload.email,
      subject: `Reminder: ${payload.stepTitle} tomorrow — ${payload.schoolName}`,
      content,
      discord: schoolOutboundDiscord(
        "scheduled_visit_day_before_reminder",
        "parent",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function buildScheduledVisitDayOfReminderHtml(payload: {
  name: string;
  schoolName: string;
  stepTitle: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  optionalLink?: { label: string; href: string };
  locationDetails?: SchoolVisitEmailDetailRow[];
}): string {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;
  const linkBlock = payload.optionalLink
    ? emailCta({ label: payload.optionalLink.label, href: payload.optionalLink.href })
    : emailParagraph(
        (payload.locationDetails?.length ?? 0) > 0
          ? "If you need to change your visit, use the contact details above."
          : `If you need to change your visit, contact ${escapeHtml(payload.schoolName)} directly.`,
      );

  return composeEmail({
    preheader: `Reminder: your ${payload.stepTitle} at ${payload.schoolName} is today.`,
    contentHtml: `
      ${emailBadge("Visit Today")}
      ${emailHeading(`See you today, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `This is a friendly reminder about your ${escapeHtml(payload.stepTitle)} at ${escapeHtml(payload.schoolName)} today.`,
      )}
      ${emailDetailCard(
        visitEmailDetailRows(
          [
            { label: "When", value: when },
            { label: "School", value: payload.schoolName },
            { label: "Duration", value: payload.durationLabel },
          ],
          payload.locationDetails,
        ),
      )}
      ${linkBlock}
      ${emailSignOff()}
    `,
  });
}

export async function sendScheduledVisitDayOfReminderEmail(payload: {
  email: string;
  schoolName: string;
  stepTitle: string;
  name: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel: string;
  optionalLink?: { label: string; href: string };
  locationDetails?: SchoolVisitEmailDetailRow[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildScheduledVisitDayOfReminderHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Scheduled visit day-of reminder",
      toAddress: payload.email,
      subject: `Reminder: ${payload.stepTitle} today — ${payload.schoolName}`,
      content,
      discord: schoolOutboundDiscord(
        "scheduled_visit_day_of_reminder",
        "parent",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export type ScheduledVisitAdminDigestRow = {
  whenLabel: string;
  stepTitle: string;
  contactLabel: string;
  bookingSourceLabel: string;
};

export type ScheduledVisitAdminDigestKind = "weekly" | "day_before" | "day_of";

function scheduledVisitAdminDigestCopy(digestKind: ScheduledVisitAdminDigestKind): {
  heading: string;
  preheader: string;
  body: string;
} {
  switch (digestKind) {
    case "weekly":
      return {
        heading: "Upcoming visits this week",
        preheader: `Scheduled visits coming up at your school.`,
        body: "Here are scheduled admissions visits in the next seven days.",
      };
    case "day_of":
      return {
        heading: "Visits scheduled for today",
        preheader: `Admissions visits today at your school.`,
        body: "Here are admissions visits scheduled for today.",
      };
    default:
      return {
        heading: "Visits scheduled for tomorrow",
        preheader: `Visits tomorrow at your school.`,
        body: "Here are admissions visits scheduled for tomorrow.",
      };
  }
}

export function buildScheduledVisitAdminDigestHtml(payload: {
  schoolName: string;
  digestKind: ScheduledVisitAdminDigestKind;
  scheduleAdminUrl: string;
  rows: ScheduledVisitAdminDigestRow[];
}): string {
  const copy = scheduledVisitAdminDigestCopy(payload.digestKind);
  const preheader = copy.preheader.replace("your school", payload.schoolName);

  const listItems = payload.rows.map((row) => {
    const parts = [
      escapeHtml(row.whenLabel),
      escapeHtml(row.stepTitle),
      escapeHtml(row.contactLabel),
      `(${escapeHtml(row.bookingSourceLabel)})`,
    ];
    return parts.join(" — ");
  });

  return composeEmail({
    preheader,
    contentHtml: `
      ${emailBadge("Visit Reminder")}
      ${emailHeading(`${copy.heading} — ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(copy.body)}
      ${emailBulletList(listItems)}
      ${emailCta({ label: "Open schedule", href: payload.scheduleAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildScheduledVisitAdminDigestSubject(payload: {
  schoolName: string;
  digestKind: ScheduledVisitAdminDigestKind;
}): string {
  switch (payload.digestKind) {
    case "weekly":
      return `Upcoming visits this week — ${payload.schoolName}`;
    case "day_of":
      return `Visits today — ${payload.schoolName}`;
    default:
      return `Visits tomorrow — ${payload.schoolName}`;
  }
}

export async function sendScheduledVisitAdminDigestEmail(payload: {
  email: string;
  schoolName: string;
  digestKind: ScheduledVisitAdminDigestKind;
  scheduleAdminUrl: string;
  rows: ScheduledVisitAdminDigestRow[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildScheduledVisitAdminDigestHtml(payload);
  const subject = buildScheduledVisitAdminDigestSubject({
    schoolName: payload.schoolName,
    digestKind: payload.digestKind,
  });
  try {
    await deliverZohoEmail({
      channel: "Scheduled visit admin digest",
      toAddress: payload.email,
      subject,
      content,
      discord: schoolOutboundDiscord(
        "scheduled_visit_admin_digest",
        "school_admin",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export type StaffHoursWeeklyAdminDigestStaffRow = {
  staffName: string;
  totalLabel: string;
};

export type StaffHoursWeeklyAdminDigestSessionEntry = {
  dateLabel: string;
  timeLabel: string;
  durationLabel: string;
};

export type StaffHoursWeeklyAdminDigestStaffSessions = {
  staffName: string;
  sessions: StaffHoursWeeklyAdminDigestSessionEntry[];
};

export function buildStaffHoursWeeklyAdminDigestSubject(payload: {
  schoolName: string;
}): string {
  return `Staff hours last week — ${payload.schoolName}`;
}

function buildStaffHoursWeeklySessionGroupsHtml(
  groups: StaffHoursWeeklyAdminDigestStaffSessions[],
): string {
  if (groups.length === 0) return "";

  const blocks = groups.map((group) => {
    const sessionLines = group.sessions.map(
      (session) =>
        `${escapeHtml(session.dateLabel)} — ${escapeHtml(session.timeLabel)} (${escapeHtml(session.durationLabel)})`,
    );
    return `${emailDigestSectionHeader(group.staffName)}${emailBulletList(sessionLines)}`;
  });

  return `${emailParagraph("Completed sessions")}${blocks.join("")}`;
}

export function buildStaffHoursWeeklyAdminDigestHtml(payload: {
  schoolName: string;
  weekLabel: string;
  staffHoursAdminUrl: string;
  staffRows: StaffHoursWeeklyAdminDigestStaffRow[];
  staffSessionGroups: StaffHoursWeeklyAdminDigestStaffSessions[];
}): string {
  const staffLines = payload.staffRows.map(
    (row) => `${escapeHtml(row.staffName)} — ${escapeHtml(row.totalLabel)}`,
  );

  return composeEmail({
    preheader: `Staff hours for ${payload.weekLabel} at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Staff hours")}
      ${emailHeading(`Weekly staff hours — ${escapeHtml(payload.schoolName)}`)}
      ${emailMutedParagraph(`Hours logged ${escapeHtml(payload.weekLabel)} (Monday–Saturday).`)}
      ${emailParagraph("Hours by staff")}
      ${emailBulletList(staffLines)}
      ${buildStaffHoursWeeklySessionGroupsHtml(payload.staffSessionGroups)}
      ${emailCta({ label: "Open Staff hours", href: payload.staffHoursAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildStaffHoursAdjustmentRequestedHtml(payload: {
  schoolName: string;
  staffName: string;
  dateLabel: string;
  proposedLabel: string;
  note: string | null;
  reviewUrl: string;
}): string {
  const noteLine = payload.note?.trim()
    ? emailParagraph(`Note: ${escapeHtml(payload.note.trim())}`)
    : "";
  return composeEmail({
    preheader: `${payload.staffName} submitted hour changes for ${payload.dateLabel}.`,
    contentHtml: `
      ${emailBadge("Staff hours")}
      ${emailHeading(`${escapeHtml(payload.staffName)} adjusted their hours.`)}
      ${emailParagraph(
        `${escapeHtml(payload.staffName)} submitted hour changes for ${escapeHtml(payload.dateLabel)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailParagraph(escapeHtml(payload.proposedLabel))}
      ${noteLine}
      ${emailCta({ label: "Review adjustment", href: payload.reviewUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendStaffHoursAdjustmentRequestedEmail(payload: {
  email: string;
  schoolName: string;
  staffName: string;
  dateLabel: string;
  proposedLabel: string;
  note: string | null;
  reviewUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildStaffHoursAdjustmentRequestedHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Staff hours adjustment",
      toAddress: payload.email,
      subject: `${payload.staffName} adjusted hours — ${payload.schoolName}`,
      content,
      discord: schoolOutboundDiscord(
        "staff_hours_adjustment_requested",
        "school_admin",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function buildStaffHoursAdjustmentReviewedHtml(payload: {
  schoolName: string;
  dateLabel: string;
  approved: boolean;
  hoursUrl: string;
}): string {
  const heading = payload.approved
    ? `Your hours for ${payload.dateLabel} were approved.`
    : `Your hours for ${payload.dateLabel} were not approved.`;
  const detail = payload.approved
    ? `Your hour change for ${payload.dateLabel} at ${payload.schoolName} is now on your record.`
    : `Your hour change for ${payload.dateLabel} at ${payload.schoolName} was not approved. The hours already logged for that day are unchanged.`;
  return composeEmail({
    preheader: heading,
    contentHtml: `
      ${emailBadge("Staff hours")}
      ${emailHeading(escapeHtml(heading))}
      ${emailParagraph(escapeHtml(detail))}
      ${emailCta({ label: "View My Hours", href: payload.hoursUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendStaffHoursAdjustmentReviewedEmail(payload: {
  email: string;
  schoolName: string;
  dateLabel: string;
  approved: boolean;
  hoursUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildStaffHoursAdjustmentReviewedHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Staff hours adjustment",
      toAddress: payload.email,
      subject: payload.approved
        ? `Hours approved — ${payload.schoolName}`
        : `Hours not approved — ${payload.schoolName}`,
      content,
      discord: schoolOutboundDiscord(
        payload.approved
          ? "staff_hours_adjustment_approved"
          : "staff_hours_adjustment_denied",
        "teacher",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function buildBulletinSubmissionAdminHtml(payload: {
  schoolName: string;
  authorName: string;
  authorRole: string;
  postTitle: string;
  excerpt: string;
  attachmentCount: number;
  reviewUrl: string;
}): string {
  const who = `${payload.authorName} (${payload.authorRole})`;
  const files =
    payload.attachmentCount > 0
      ? emailParagraph(
          `${payload.attachmentCount} attachment${payload.attachmentCount === 1 ? "" : "s"} included.`,
        )
      : "";
  return composeEmail({
    preheader: `${who} sent "${payload.postTitle}" for the bulletin. It goes live once you approve it.`,
    contentHtml: `
      ${emailBadge("Bulletin")}
      ${emailHeading(`${escapeHtml(who)} sent a bulletin post for review.`)}
      ${emailParagraph(`<strong>${escapeHtml(payload.postTitle)}</strong>`)}
      ${payload.excerpt ? emailParagraph(escapeHtml(payload.excerpt)) : ""}
      ${files}
      ${emailParagraph(
        `Nothing is shared with families or staff at ${escapeHtml(payload.schoolName)} until you approve it.`,
      )}
      ${emailCta({ label: "Review post", href: payload.reviewUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendBulletinSubmissionAdminEmail(payload: {
  email: string;
  schoolName: string;
  authorName: string;
  authorRole: string;
  postTitle: string;
  excerpt: string;
  attachmentCount: number;
  reviewUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildBulletinSubmissionAdminHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Bulletin submission",
      toAddress: payload.email,
      subject: `Bulletin post to review from ${payload.authorName} — ${payload.schoolName}`,
      content,
      discord: schoolOutboundDiscord(
        "bulletin_submission_received",
        "school_admin",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

type BulletinSubmissionReviewedPayload = {
  schoolName: string;
  postTitle: string;
  outcome: "published" | "scheduled" | "declined";
  /** "Tuesday, Dec 9" when scheduled. */
  publishLabel?: string | null;
  declineReason?: string | null;
  portalUrl: string;
};

export function buildBulletinSubmissionReviewedSubject(
  payload: Pick<BulletinSubmissionReviewedPayload, "schoolName" | "outcome">,
): string {
  if (payload.outcome === "declined") return `Bulletin post not approved — ${payload.schoolName}`;
  if (payload.outcome === "scheduled") return `Bulletin post approved — ${payload.schoolName}`;
  return `Your bulletin post is live — ${payload.schoolName}`;
}

export function buildBulletinSubmissionReviewedHtml(
  payload: BulletinSubmissionReviewedPayload,
): string {
  const title = escapeHtml(payload.postTitle);
  const school = escapeHtml(payload.schoolName);
  let heading: string;
  let detail: string;
  let cta: string;
  if (payload.outcome === "declined") {
    heading = "Your bulletin post wasn't approved.";
    detail = `${school} decided not to share "${title}" on the bulletin.`;
    cta = "See your posts";
  } else if (payload.outcome === "scheduled") {
    heading = "Your bulletin post was approved.";
    detail = `"${title}" goes on the ${school} bulletin${
      payload.publishLabel ? ` on ${escapeHtml(payload.publishLabel)}` : " soon"
    }.`;
    cta = "See your posts";
  } else {
    heading = "Your bulletin post is live.";
    detail = `${school} approved "${title}" and it's on the bulletin now.`;
    cta = "View the bulletin";
  }
  const reason =
    payload.outcome === "declined" && payload.declineReason?.trim()
      ? emailParagraph(`Note from the school: ${escapeHtml(payload.declineReason.trim())}`)
      : "";
  return composeEmail({
    preheader: heading,
    contentHtml: `
      ${emailBadge("Bulletin")}
      ${emailHeading(escapeHtml(heading))}
      ${emailParagraph(detail)}
      ${reason}
      ${emailCta({ label: cta, href: payload.portalUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendBulletinSubmissionReviewedEmail(
  payload: BulletinSubmissionReviewedPayload & {
    email: string;
    audience: "parent" | "teacher";
    notificationContext?: OutboundEmailNotificationContext;
  },
): Promise<{ ok: boolean }> {
  const subject = buildBulletinSubmissionReviewedSubject(payload);
  const content = buildBulletinSubmissionReviewedHtml(payload);
  try {
    await deliverZohoEmail({
      channel: "Bulletin submission",
      toAddress: payload.email,
      subject,
      content,
      discord: schoolOutboundDiscord(
        payload.outcome === "declined"
          ? "bulletin_submission_declined"
          : "bulletin_submission_approved",
        payload.audience,
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function sendStaffHoursWeeklyAdminDigestEmail(payload: {
  email: string;
  schoolName: string;
  weekLabel: string;
  staffHoursAdminUrl: string;
  staffRows: StaffHoursWeeklyAdminDigestStaffRow[];
  staffSessionGroups: StaffHoursWeeklyAdminDigestStaffSessions[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  const content = buildStaffHoursWeeklyAdminDigestHtml(payload);
  const subject = buildStaffHoursWeeklyAdminDigestSubject({
    schoolName: payload.schoolName,
  });
  try {
    await deliverZohoEmail({
      channel: "Staff hours weekly digest",
      toAddress: payload.email,
      subject,
      content,
      discord: schoolOutboundDiscord(
        "staff_hours_weekly_admin_digest",
        "school_admin",
        payload.schoolName,
        payload.notificationContext,
      ),
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function buildPaymentReceiptConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  label: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  paymentMethodLabel: string;
  paidAtLabel: string;
  applyDashboardUrl: string;
}): string {
  const detailRows: Array<{ label: string; value: string }> = [
    { label: "School amount", value: formatFeeAmount(payload.amountCents) },
  ];

  if (payload.processingFeeCents && payload.processingFeeCents > 0) {
    detailRows.push({
      label: "Processing fee",
      value: formatFeeAmount(payload.processingFeeCents),
    });
  }

  detailRows.push(
    { label: "Total paid", value: formatFeeAmount(payload.chargedAmountCents) },
    { label: "Payment method", value: payload.paymentMethodLabel },
    { label: "Date paid", value: payload.paidAtLabel },
  );

  return composeEmail({
    preheader: `Your payment receipt for ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment Receipt")}
      ${emailHeading(`Thank you, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `We received your payment for ${escapeHtml(payload.label)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(detailRows)}
      ${emailParagraph(
        "You can review your application and enrollment steps anytime from your apply dashboard.",
      )}
      ${emailCta({ label: "View apply dashboard", href: payload.applyDashboardUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendPaymentReceiptConfirmation(payload: {
  name: string;
  email: string;
  schoolName: string;
  label: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  paymentMethodLabel: string;
  paidAt: string;
  organizationTimeZone: string;
  applyDashboardUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const paidAtLabel = formatInstantDateTimeInTimezone(
    payload.paidAt,
    payload.organizationTimeZone,
  );

  const content = buildPaymentReceiptConfirmationHtml({
    ...payload,
    paidAtLabel,
  });

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Payment receipt — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "admissions_payment_receipt",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Payment receipt confirmation email failed:", result.error);
  }
}

export type TuitionPaymentReceiptLineItem = {
  studentName: string;
  chargeLabel: string;
  amountCents: number;
};

export type TuitionPaymentReceiptLumpSumBreakdown = {
  installmentCents: number;
  futureCents: number;
  redistributed: boolean;
};

/** Custom invoices: what the receipt says the payment was for. */
export type TuitionPaymentReceiptInvoiceDetail = {
  kindLabel: string;
  description?: string | null;
  /** Tuition prepayment: the payment came off the child's tuition. */
  appliedToTuition: boolean;
};

const RECEIPT_PDF_ATTACHED_NOTE = "A PDF copy of this receipt is attached for your records.";

/**
 * Sends with the attachments; if that send fails (for example Zoho refused the upload), sends once
 * more without them, so a family never misses a receipt because of its PDF.
 */
async function sendZohoEmailWithOptionalAttachments(
  opts: Parameters<typeof sendZohoEmail>[0] & { contentWithoutAttachments: string },
): Promise<SendZohoEmailResult> {
  const { contentWithoutAttachments, attachments, ...rest } = opts;
  if (!attachments?.length) {
    return sendZohoEmail({ ...rest, content: contentWithoutAttachments });
  }
  const withAttachments = await sendZohoEmail({ ...rest, attachments });
  if (withAttachments.success) return withAttachments;
  console.warn(
    "Email with attachments failed; retrying without them:",
    withAttachments.error,
  );
  return sendZohoEmail({ ...rest, content: contentWithoutAttachments });
}

export function buildTuitionPaymentReceiptHtml(payload: {
  name: string;
  schoolName: string;
  billingUrl: string;
  paidAtLabel: string;
  paymentMethodLabel: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  studentName?: string | null;
  chargeLabel?: string;
  lumpSumBreakdown?: TuitionPaymentReceiptLumpSumBreakdown;
  combinedLineItems?: TuitionPaymentReceiptLineItem[];
  invoice?: TuitionPaymentReceiptInvoiceDetail | null;
  /** A PDF copy rides along as an attachment. */
  pdfAttached?: boolean;
}): string {
  const isCombined =
    payload.combinedLineItems != null && payload.combinedLineItems.length > 0;
  const invoice = isCombined ? null : (payload.invoice ?? null);

  const detailRows: Array<{ label: string; value: string }> = [];

  if (!isCombined) {
    if (payload.studentName) {
      detailRows.push({ label: "Student", value: payload.studentName });
    }
    if (payload.chargeLabel) {
      detailRows.push({
        label: invoice ? "Invoice" : "Charge",
        value: payload.chargeLabel,
      });
    }
    if (invoice) {
      detailRows.push({ label: "Type", value: invoice.kindLabel });
    }
  }

  detailRows.push({
    label: "School amount",
    value: formatFeeAmount(payload.amountCents),
  });

  if (payload.processingFeeCents && payload.processingFeeCents > 0) {
    detailRows.push({
      label: "Processing fee",
      value: formatFeeAmount(payload.processingFeeCents),
    });
  }

  detailRows.push(
    { label: "Total paid", value: formatFeeAmount(payload.chargedAmountCents) },
    { label: "Payment method", value: payload.paymentMethodLabel },
    { label: "Date paid", value: payload.paidAtLabel },
  );

  const lumpSumHtml =
    payload.lumpSumBreakdown && payload.lumpSumBreakdown.futureCents > 0
      ? `
      ${emailParagraph("Payment breakdown:")}
      ${emailDetailCard([
        {
          label: "Applied",
          value: `${formatFeeAmount(payload.lumpSumBreakdown.installmentCents)} installment · ${formatFeeAmount(payload.lumpSumBreakdown.futureCents)} future`,
        },
      ])}
      ${
        payload.lumpSumBreakdown.redistributed
          ? emailMutedParagraph("Future installments were recalculated.")
          : ""
      }
    `
      : "";

  const combinedHtml = isCombined
    ? `
      ${emailParagraph("Charges paid:")}
      ${emailBulletList(
        payload.combinedLineItems!.map(
          (item) =>
            `${escapeHtml(item.studentName)} — ${escapeHtml(item.chargeLabel)} — ${formatFeeAmount(item.amountCents)}`,
        ),
      )}
    `
    : "";

  const invoiceHtml = invoice
    ? `
      ${
        invoice.description
          ? emailParagraph(escapeHtml(invoice.description).replace(/\n/g, "<br />"))
          : ""
      }
      ${
        invoice.appliedToTuition
          ? emailMutedParagraph(
              `This payment was applied toward ${
                payload.studentName ? `${escapeHtml(payload.studentName)}&rsquo;s` : "your"
              } tuition at ${escapeHtml(payload.schoolName)}. Remaining tuition payments were lowered to match. Keep this receipt for your records.`,
            )
          : ""
      }
    `
    : "";

  return composeEmail({
    preheader: invoice
      ? `Your payment receipt for ${payload.schoolName}.`
      : `Your tuition payment receipt for ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment Receipt")}
      ${emailHeading(`Thank you, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `We received your payment at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(detailRows)}
      ${invoiceHtml}
      ${combinedHtml}
      ${lumpSumHtml}
      ${payload.pdfAttached ? emailMutedParagraph(RECEIPT_PDF_ATTACHED_NOTE) : ""}
      ${emailCta({ label: "View billing", href: payload.billingUrl })}
      ${emailSignOff()}
    `,
  });
}

export type AchBankVerificationLineItem = {
  label: string;
  amountCents: number;
  studentName?: string | null;
};

function achVerificationTimingParagraph(
  microdepositType: string | null,
  arrivalDateLabel: string | null,
): string {
  if (microdepositType === "descriptor_code") {
    const timing = arrivalDateLabel
      ? `Watch for a small Stripe entry on your bank statement around ${arrivalDateLabel}. The description includes a short verification code.`
      : "Watch for a small Stripe entry on your bank statement in the next few business days. The description includes a short verification code.";
    return `${timing} Then use the button below to enter that code. Until you do, your bank payment has not been submitted.`;
  }

  if (microdepositType === "amounts") {
    const timing = arrivalDateLabel
      ? `Two small deposits should appear around ${arrivalDateLabel}.`
      : "Two small deposits should appear in the next few business days.";
    return `${timing} Use the button below to enter both amounts. Until you do, your bank payment has not been submitted.`;
  }

  return "Your bank account still needs verification before the payment can go through. Use the button below to complete verification with Stripe.";
}

export function buildAchBankVerificationHtml(payload: {
  name: string;
  schoolName: string;
  verificationUrl: string;
  portalUrl: string;
  lineItems?: AchBankVerificationLineItem[];
  microdepositType?: string | null;
  arrivalDateLabel?: string | null;
}): string {
  const lineItems = payload.lineItems ?? [];
  const lineItemsHtml =
    lineItems.length > 0
      ? `
      ${emailParagraph("Payment(s) waiting on verification:")}
      ${emailBulletList(
        lineItems.map((item) => {
          const student =
            item.studentName != null && item.studentName.trim()
              ? `${escapeHtml(item.studentName)} — `
              : "";
          return `${student}${escapeHtml(item.label)} — ${formatFeeAmount(item.amountCents)}`;
        }),
      )}
    `
      : "";

  return composeEmail({
    preheader: `Verify your bank account to complete your payment at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Action required")}
      ${emailHeading(`Hi ${firstName(payload.name)},`)}
      ${emailParagraph(
        `You started a bank account payment at ${escapeHtml(payload.schoolName)}, but Stripe still needs you to verify your bank before the payment can go through.`,
      )}
      ${emailParagraph(
        achVerificationTimingParagraph(
          payload.microdepositType ?? null,
          payload.arrivalDateLabel ?? null,
        ),
      )}
      ${lineItemsHtml}
      ${emailCta({ label: "Verify bank account", href: payload.verificationUrl })}
      ${emailMutedParagraph(
        `If you have trouble, you can pay with a card from your MudKitchen portal instead.`,
      )}
      ${emailCta({ label: "Open portal", href: payload.portalUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendAchBankVerificationEmail(payload: {
  email: string;
  name: string;
  schoolName: string;
  verificationUrl: string;
  portalUrl: string;
  lineItems?: AchBankVerificationLineItem[];
  microdepositType?: string | null;
  arrivalDate?: Date | null;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const arrivalDateLabel =
    payload.arrivalDate != null
      ? payload.arrivalDate.toLocaleDateString("en-US", { dateStyle: "long" })
      : null;

  const content = buildAchBankVerificationHtml({
    name: payload.name,
    schoolName: payload.schoolName,
    verificationUrl: payload.verificationUrl,
    portalUrl: payload.portalUrl,
    lineItems: payload.lineItems,
    microdepositType: payload.microdepositType,
    arrivalDateLabel,
  });

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Verify your bank to complete payment — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "ach_bank_verification",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success || result.skipped) {
    return { ok: false };
  }

  return { ok: true };
}

export function buildTuitionAchSettlementFailedHtml(payload: {
  name: string;
  schoolName: string;
  billingUrl: string;
  chargeLabel: string;
  amountCents: number;
  settlementFailure: boolean;
  /** When settlement failed after an optimistic record, whether billing was reopened for payment. */
  chargeReopened?: boolean;
}): string {
  const chargeLabelHtml = escapeHtml(payload.chargeLabel);
  const amountLabel = formatFeeAmount(payload.amountCents);

  let detailParagraph: string;
  let actionParagraph: string;

  if (payload.settlementFailure) {
    if (payload.chargeReopened) {
      detailParagraph =
        `Your bank transfer for ${chargeLabelHtml} (${amountLabel}) did not complete. ` +
        "We updated billing so this charge is open again.";
      actionParagraph =
        "Open billing to pay with a card or a verified bank account.";
    } else {
      detailParagraph =
        `Your bank transfer for ${chargeLabelHtml} (${amountLabel}) did not complete. ` +
        "Billing may still show this charge as paid until your school corrects it.";
      actionParagraph =
        "Open billing to review your balance, or contact your school if you need help.";
    }
  } else {
    detailParagraph =
      `Your bank account payment could not be completed. No tuition was collected for ${chargeLabelHtml} (${amountLabel}).`;
    actionParagraph =
      "Please open billing and pay again with a card or a verified bank account.";
  }

  return composeEmail({
    preheader: `Your tuition bank payment did not go through at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment issue")}
      ${emailHeading(`Hi ${firstName(payload.name)},`)}
      ${emailParagraph(detailParagraph)}
      ${emailParagraph(actionParagraph)}
      ${emailCta({ label: "View billing", href: payload.billingUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionAchSettlementFailedEmail(payload: {
  email: string;
  name: string;
  schoolName: string;
  billingUrl: string;
  chargeLabel: string;
  amountCents: number;
  settlementFailure: boolean;
  chargeReopened?: boolean;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean; error?: string; skipped?: string }> {
  if (!(await isZohoConfigured())) {
    return { ok: false, error: "Zoho is not configured" };
  }

  const content = buildTuitionAchSettlementFailedHtml(payload);

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Bank payment did not go through — ${payload.schoolName}`,
    content,
    sendClass: "transactional",
    discord: schoolOutboundDiscord(
      "tuition_ach_settlement_failed",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (result.success && result.skipped === "unsubscribed") {
    return { ok: true, skipped: "unsubscribed" };
  }

  if (!result.success) {
    const error = result.error ?? "Zoho send failed";
    console.error("Tuition ACH settlement failed email failed:", error);
    return { ok: false, error };
  }

  return { ok: true };
}

export async function sendTuitionPaymentReceiptEmail(payload: {
  email: string;
  schoolName: string;
  name: string;
  billingUrl: string;
  paidAt: string;
  organizationTimeZone: string;
  paymentMethodLabel: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  studentName?: string | null;
  chargeLabel?: string;
  lumpSumBreakdown?: TuitionPaymentReceiptLumpSumBreakdown;
  combinedLineItems?: TuitionPaymentReceiptLineItem[];
  invoice?: TuitionPaymentReceiptInvoiceDetail | null;
  /** PDF copy of the receipt; the email still goes out without it if it can't be attached. */
  pdfAttachment?: EmailAttachment | null;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) return { ok: false };

  const paidAtLabel = formatInstantDateTimeInTimezone(
    payload.paidAt,
    payload.organizationTimeZone,
  );

  const htmlInput = {
    name: payload.name,
    schoolName: payload.schoolName,
    billingUrl: payload.billingUrl,
    paidAtLabel,
    paymentMethodLabel: payload.paymentMethodLabel,
    amountCents: payload.amountCents,
    chargedAmountCents: payload.chargedAmountCents,
    processingFeeCents: payload.processingFeeCents,
    studentName: payload.studentName,
    chargeLabel: payload.chargeLabel,
    lumpSumBreakdown: payload.lumpSumBreakdown,
    combinedLineItems: payload.combinedLineItems,
    invoice: payload.invoice,
  };

  const result = await sendZohoEmailWithOptionalAttachments({
    toAddress: payload.email,
    subject: `Payment receipt — ${payload.schoolName}`,
    content: buildTuitionPaymentReceiptHtml({ ...htmlInput, pdfAttached: Boolean(payload.pdfAttachment) }),
    contentWithoutAttachments: buildTuitionPaymentReceiptHtml(htmlInput),
    attachments: payload.pdfAttachment ? [payload.pdfAttachment] : undefined,
    discord: schoolOutboundDiscord(
      "tuition_payment_receipt",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition payment receipt email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildTuitionAutopayConfirmationHtml(payload: {
  name: string;
  schoolName: string;
  billingUrl: string;
  periodLabel: string;
  paidAtLabel: string;
  paymentMethodLabel: string;
  lineItems: TuitionPaymentReceiptLineItem[];
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  showDisregardNote?: boolean;
  /** A PDF copy rides along as an attachment. */
  pdfAttached?: boolean;
}): string {
  const detailRows: Array<{ label: string; value: string }> = [
    { label: "School amount", value: formatFeeAmount(payload.amountCents) },
  ];
  if (payload.processingFeeCents && payload.processingFeeCents > 0) {
    detailRows.push({
      label: "Processing fee",
      value: formatFeeAmount(payload.processingFeeCents),
    });
  }
  detailRows.push(
    { label: "Total paid", value: formatFeeAmount(payload.chargedAmountCents) },
    { label: "Payment method", value: payload.paymentMethodLabel },
    { label: "Date paid", value: payload.paidAtLabel },
  );

  return composeEmail({
    preheader: `Your ${payload.periodLabel} tuition autopay at ${payload.schoolName} went through.`,
    contentHtml: `
      ${emailBadge("Autopay Confirmation")}
      ${emailHeading(`You're all set for ${escapeHtml(payload.periodLabel)}, ${firstName(payload.name)}.`)}
      ${emailParagraph(
        `Your autopay for ${escapeHtml(payload.periodLabel)} tuition at ${escapeHtml(payload.schoolName)} went through. Here's your receipt.`,
      )}
      ${emailParagraph("Charges paid:")}
      ${emailBulletList(
        payload.lineItems.map(
          (item) =>
            `${item.studentName} — ${item.chargeLabel} — ${formatFeeAmount(item.amountCents)}`,
        ),
      )}
      ${emailDetailCard(detailRows)}
      ${emailMutedParagraph("Bank payments can take 3–4 business days to appear on your statement.")}
      ${
        payload.showDisregardNote
          ? emailMutedParagraph(
              "If you saw an earlier autopay notice, you can disregard it. No action is needed.",
            )
          : ""
      }
      ${payload.pdfAttached ? emailMutedParagraph(RECEIPT_PDF_ATTACHED_NOTE) : ""}
      ${emailCta({ label: "View billing", href: payload.billingUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionAutopayConfirmationEmail(payload: {
  to: string;
  schoolName: string;
  periodLabel: string;
  html: string;
  /** Same email with the PDF; sent instead of `html` when `pdfAttachment` is set. */
  htmlWithPdf?: string;
  pdfAttachment?: EmailAttachment | null;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const withPdf = Boolean(payload.pdfAttachment && payload.htmlWithPdf);
  const result = await sendZohoEmailWithOptionalAttachments({
    toAddress: payload.to,
    subject: `Autopay received — ${payload.periodLabel} tuition — ${payload.schoolName}`,
    content: withPdf ? payload.htmlWithPdf! : payload.html,
    contentWithoutAttachments: payload.html,
    attachments: withPdf ? [payload.pdfAttachment!] : undefined,
    discord: schoolOutboundDiscord(
      "tuition_autopay_confirmation",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition autopay confirmation email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildStripePaymentsReadyHtml(payload: {
  schoolName: string;
  paymentsAdminUrl: string;
}): string {
  return composeEmail({
    preheader: `${payload.schoolName} can now collect application and enrollment fees online.`,
    contentHtml: `
      ${emailBadge("Payments Live")}
      ${emailHeading("You're ready to collect fees")}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} can now accept application and enrollment fees online. Funds from family payments go directly to your school's Stripe account.`,
      )}
      ${emailParagraph(
        "Publish your application form so families can apply and pay. You can view payment history in your admissions dashboard, and manage payouts in your Stripe Express dashboard.",
      )}
      ${emailCta({ label: "Open payments setup", href: payload.paymentsAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendStripePaymentsReadyNotification(payload: {
  email: string;
  schoolName: string;
  paymentsAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildStripePaymentsReadyHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Payments are live — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "stripe_payments_ready",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Stripe payments ready notification email failed:", result.error);
  }
}

export type PaymentReceivedAdminLineItem = {
  label: string;
  amountCents: number;
  studentName?: string | null;
};

export function buildPaymentReceivedAdminNotificationHtml(payload: {
  schoolName: string;
  paymentTypeLabel: string;
  payerLabel: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  paymentMethodLabel: string;
  paidAtLabel: string;
  studentName?: string | null;
  chargeLabel?: string | null;
  lineItems?: PaymentReceivedAdminLineItem[];
  paymentsAdminUrl: string;
  /** Button label; defaults to "View payments". Invoices link to Tuition → Invoices. */
  ctaLabel?: string;
}): string {
  const typeLower = payload.paymentTypeLabel.toLowerCase();
  const typeArticle = /^[aeiou]/.test(typeLower) ? "an" : "a";
  const detailRows: Array<{ label: string; value: string }> = [
    { label: "Payment type", value: payload.paymentTypeLabel },
    { label: "Family / payer", value: payload.payerLabel },
  ];

  if (payload.studentName) {
    detailRows.push({ label: "Student", value: payload.studentName });
  }

  if (payload.chargeLabel && !payload.lineItems?.length) {
    detailRows.push({ label: "Charge", value: payload.chargeLabel });
  }

  detailRows.push(
    { label: "School amount", value: formatFeeAmount(payload.amountCents) },
  );

  if (payload.processingFeeCents && payload.processingFeeCents > 0) {
    detailRows.push({
      label: "Processing fee",
      value: formatFeeAmount(payload.processingFeeCents),
    });
  }

  detailRows.push(
    { label: "Total paid", value: formatFeeAmount(payload.chargedAmountCents) },
    { label: "Payment method", value: payload.paymentMethodLabel },
    { label: "Date paid", value: payload.paidAtLabel },
  );

  const lineItemsHtml =
    payload.lineItems && payload.lineItems.length > 0
      ? emailBulletList(
          payload.lineItems.map(
            (item) =>
              `${escapeHtml(item.studentName ? `${item.studentName} — ` : "")}${escapeHtml(item.label)} — ${formatFeeAmount(item.amountCents)}`,
          ),
        )
      : "";

  return composeEmail({
    preheader: `A family payment was received at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment Received")}
      ${emailHeading("A payment was received")}
      ${emailParagraph(
        `A family completed ${typeArticle} ${escapeHtml(typeLower)} payment at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${lineItemsHtml}
      ${emailDetailCard(detailRows)}
      ${emailCta({ label: payload.ctaLabel ?? "View payments", href: payload.paymentsAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendPaymentReceivedAdminNotification(payload: {
  email: string;
  schoolName: string;
  paymentTypeLabel: string;
  payerLabel: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  paymentMethodLabel: string;
  paidAt: string;
  organizationTimeZone: string;
  studentName?: string | null;
  chargeLabel?: string | null;
  lineItems?: PaymentReceivedAdminLineItem[];
  paymentsAdminUrl: string;
  ctaLabel?: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) return { ok: false };

  const paidAtLabel = formatInstantDateTimeInTimezone(
    payload.paidAt,
    payload.organizationTimeZone,
  );

  const content = buildPaymentReceivedAdminNotificationHtml({
    ...payload,
    paidAtLabel,
  });

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Payment received — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "payment_received_admin_notification",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Payment received admin notification email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildAchBankVerificationAdminNotificationHtml(payload: {
  schoolName: string;
  paymentTypeLabel: string;
  payerLabel: string;
  familyEmailSent: boolean;
  lineItems?: PaymentReceivedAdminLineItem[];
  financesAdminUrl: string;
}): string {
  const familyStatus = payload.familyEmailSent
    ? "We sent the family an email from MudKitchen with a Stripe link to complete verification. No action is needed on your side unless you want to follow up."
    : "We couldn’t confirm the family verification email was delivered. You may want to check in with the family if they haven’t verified yet.";

  const lineItemsHtml =
    payload.lineItems && payload.lineItems.length > 0
      ? emailBulletList(
          payload.lineItems.map(
            (item) =>
              `${escapeHtml(item.studentName ? `${item.studentName} — ` : "")}${escapeHtml(item.label)} — ${formatFeeAmount(item.amountCents)}`,
          ),
        )
      : "";

  return composeEmail({
    preheader: `A family’s ACH payment is waiting on bank verification at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment update")}
      ${emailHeading("ACH payment pending bank verification")}
      ${emailParagraph(
        `${escapeHtml(payload.payerLabel)} started an ACH ${escapeHtml(payload.paymentTypeLabel.toLowerCase())} payment at ${escapeHtml(payload.schoolName)}. The charge isn’t settled yet—the family must verify their bank with Stripe.`,
      )}
      ${emailDetailCard([
        { label: "Family / payer", value: payload.payerLabel },
        { label: "Payment type", value: payload.paymentTypeLabel },
      ])}
      ${lineItemsHtml ? emailParagraph("Affected payment(s):") : ""}
      ${lineItemsHtml}
      ${emailParagraph(familyStatus)}
      ${emailCta({ label: "View transactions", href: payload.financesAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendAchBankVerificationAdminNotification(payload: {
  email: string;
  schoolName: string;
  paymentTypeLabel: string;
  payerLabel: string;
  familyEmailSent: boolean;
  lineItems?: PaymentReceivedAdminLineItem[];
  financesAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ success: boolean; error?: string }> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Zoho not configured" };
  }

  const content = buildAchBankVerificationAdminNotificationHtml(payload);

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `ACH payment pending verification — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "ach_bank_verification_admin_notification",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error(
      "ACH bank verification admin notification email failed:",
      result.error,
    );
  }

  return result;
}

export function buildTuitionPaymentFailedAdminNotificationHtml(payload: {
  schoolName: string;
  payerLabel: string;
  studentName?: string | null;
  chargeLabel: string;
  amountCents: number;
  settlementFailure: boolean;
  chargeReopened?: boolean;
  familyEmailSent: boolean;
  financesAdminUrl: string;
}): string {
  const amountLabel = formatFeeAmount(payload.amountCents);
  const studentLine = payload.studentName
    ? `${escapeHtml(payload.studentName)} — `
    : "";

  let situation: string;
  if (payload.settlementFailure) {
    situation = payload.chargeReopened
      ? "The bank transfer did not settle. Billing was reopened so the family can pay again."
      : "The bank transfer did not settle after we had recorded the payment. Review billing in case the charge still shows paid.";
  } else {
    situation =
      "The family’s bank payment did not complete. No tuition was collected for this charge.";
  }

  const familyStatus = payload.familyEmailSent
    ? "MudKitchen emailed the family with a link to billing."
    : "We did not send the family a failure email yet (for example, billing may still be updating). You may want to follow up.";

  return composeEmail({
    preheader: `A tuition bank payment failed at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Payment issue")}
      ${emailHeading("Tuition bank payment failed")}
      ${emailParagraph(
        `${escapeHtml(payload.payerLabel)} attempted to pay ${studentLine}${escapeHtml(payload.chargeLabel)} (${amountLabel}) at ${escapeHtml(payload.schoolName)}. ${situation}`,
      )}
      ${emailParagraph(familyStatus)}
      ${emailCta({ label: "View transactions", href: payload.financesAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionPaymentFailedAdminNotification(payload: {
  email: string;
  schoolName: string;
  payerLabel: string;
  studentName?: string | null;
  chargeLabel: string;
  amountCents: number;
  settlementFailure: boolean;
  chargeReopened?: boolean;
  familyEmailSent: boolean;
  financesAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ success: boolean; error?: string }> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Zoho not configured" };
  }

  const content = buildTuitionPaymentFailedAdminNotificationHtml(payload);

  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Tuition bank payment failed — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "tuition_payment_failed_admin_notification",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition payment failed admin notification email failed:", result.error);
  }

  return result;
}

export function buildCommitteeJoinRequestAdminNotificationHtml(payload: {
  schoolName: string;
  committeeName: string;
  guardianName: string;
  guardianEmail: string;
  preferredDutyRoleTitle?: string | null;
  grade?: string | null;
  note?: string | null;
  submittedAtLabel: string;
  committeesAdminUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Committee", value: payload.committeeName },
    { label: "Applicant", value: payload.guardianName },
    { label: "Email", value: payload.guardianEmail },
  ];

  if (payload.preferredDutyRoleTitle?.trim()) {
    details.push({
      label: "Preferred role",
      value: payload.preferredDutyRoleTitle.trim(),
    });
  }
  if (payload.grade?.trim()) {
    details.push({ label: "Grade", value: payload.grade.trim() });
  }
  if (payload.note?.trim()) {
    details.push({ label: "Note", value: payload.note.trim() });
  }
  details.push({ label: "Submitted", value: payload.submittedAtLabel });

  return composeEmail({
    preheader: `${payload.guardianName} requested to join ${payload.committeeName}.`,
    contentHtml: `
      ${emailBadge("Committee Join Request")}
      ${emailHeading("A member requested to join a committee")}
      ${emailParagraph(
        `${escapeHtml(payload.guardianName)} requested to join ${escapeHtml(payload.committeeName)} at ${escapeHtml(payload.schoolName)}. Review the request in your committees dashboard.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Review request", href: payload.committeesAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildFridayBranchEnrollmentAdminNotificationHtml(payload: {
  schoolName: string;
  className: string;
  slotTime: string;
  blockLabel: string;
  blockDateRange?: string;
  studentName: string;
  familyName: string;
  guardianName: string;
  guardianEmail: string;
  statusLabel: string;
  submittedAtLabel: string;
  fridayBranchAdminUrl: string;
}): string {
  const scheduleLabel = payload.blockDateRange
    ? `${payload.blockLabel} (${payload.blockDateRange})`
    : payload.blockLabel;

  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Class", value: payload.className },
    { label: "Time", value: payload.slotTime },
    { label: "Block", value: scheduleLabel },
    { label: "Student", value: payload.studentName },
    { label: "Family", value: payload.familyName },
    { label: "Parent", value: payload.guardianName },
    { label: "Email", value: payload.guardianEmail },
    { label: "Status", value: payload.statusLabel },
    { label: "Submitted", value: payload.submittedAtLabel },
  ];

  return composeEmail({
    preheader: `${payload.studentName} signed up for ${payload.className}.`,
    contentHtml: `
      ${emailBadge("Program Sign-up")}
      ${emailHeading("A parent signed up for a program class")}
      ${emailParagraph(
        `${escapeHtml(payload.guardianName)} signed up ${escapeHtml(payload.studentName)} for ${escapeHtml(payload.className)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View Friday Branch", href: payload.fridayBranchAdminUrl })}
      ${emailSignOff()}
    `,
  });
}

function buildFridayBranchRosterTableHtml(
  rows: {
    studentName: string;
    familyName: string;
    grade: string;
    statusLabel: string;
    familyEmail: string;
    familyPhone: string;
  }[],
): string {
  if (rows.length === 0) {
    return emailMutedParagraph("No students are signed up for this class yet.");
  }

  const C = GARDEN_EMAIL_COLORS;
  const font = "Nunito,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  // Three columns so it fits a phone: grade sits under the student, contact under the family.
  const columns = ["Student", "Family", "Status"];
  const header = `<tr>${columns
    .map(
      (label) =>
        `<th align="left" bgcolor="${C.mint}" style="padding:9px 10px;background-color:${C.mint};font-family:${font};font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:${C.forest};border-bottom:2px solid ${C.ink};">${label}</th>`,
    )
    .join("")}</tr>`;

  const small = `display:block;margin-top:2px;font-size:12px;color:${C.soft};`;
  const body = rows
    .map((row, index) => {
      const border = index === rows.length - 1 ? "" : `border-bottom:1px dashed ${C.perforation};`;
      const cell = (html: string, wrap = "word-break:break-word;") =>
        `<td valign="top" style="padding:10px;font-family:${font};font-size:14px;line-height:1.45;color:${C.ink};${wrap}${border}">${html}</td>`;
      const contact = [row.familyEmail, row.familyPhone]
        .filter((value) => value.trim() && value.trim() !== "—")
        .map((value) => `<span style="${small}">${escapeHtml(value)}</span>`)
        .join("");
      return `<tr>${cell(
        `<strong style="font-weight:800;">${escapeHtml(row.studentName)}</strong>${
          row.grade.trim() ? `<span style="${small}">${escapeHtml(row.grade)}</span>` : ""
        }`,
      )}${cell(`${escapeHtml(row.familyName)}${contact}`)}${cell(escapeHtml(row.statusLabel), "white-space:nowrap;")}</tr>`;
    })
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="margin:4px 0 22px;background-color:#FFFFFF;border:2px solid ${C.ink};border-radius:14px;border-collapse:separate;overflow:hidden;">
  ${header}
  ${body}
</table>`;
}

export function buildFridayBranchClassRosterEmailHtml(payload: {
  schoolName: string;
  className: string;
  slotTime: string;
  location: string;
  ageGroup: string;
  teacher: string;
  blockLabel: string;
  blockDateRange: string;
  sentAtLabel: string;
  rows: {
    studentName: string;
    familyName: string;
    grade: string;
    statusLabel: string;
    familyEmail: string;
    familyPhone: string;
  }[];
}): string {
  const scheduleLabel = payload.blockDateRange
    ? `${payload.blockLabel} (${payload.blockDateRange})`
    : payload.blockLabel;

  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Class", value: payload.className },
    { label: "Time", value: payload.slotTime },
    { label: "Location", value: payload.location },
    { label: "Age group", value: payload.ageGroup },
    { label: "Class leader", value: payload.teacher },
    { label: "Block", value: scheduleLabel },
    { label: "Sent", value: payload.sentAtLabel },
  ];

  return composeEmail({
    preheader: `${payload.className} roster for ${payload.slotTime}.`,
    contentHtml: `
      ${emailBadge("Class Roster")}
      ${emailHeading("Friday Branch class roster")}
      ${emailParagraph(
        `Here is the current sign-up roster for ${escapeHtml(payload.className)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${buildFridayBranchRosterTableHtml(payload.rows)}
      ${emailSignOff()}
    `,
  });
}

export async function sendFridayBranchClassRosterEmail(payload: {
  email: string;
  schoolName: string;
  className: string;
  slotTime: string;
  location: string;
  ageGroup: string;
  teacher: string;
  blockLabel: string;
  blockDateRange: string;
  sentAtLabel: string;
  rows: {
    studentName: string;
    familyName: string;
    grade: string;
    statusLabel: string;
    familyEmail: string;
    familyPhone: string;
  }[];
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ success: boolean; error?: string }> {
  if (!(await isZohoConfigured())) {
    return { success: false, error: "Email is not configured." };
  }

  const content = buildFridayBranchClassRosterEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Friday Branch roster — ${payload.className} (${payload.slotTime})`,
    content,
    discord: schoolOutboundDiscord(
      "friday_branch_class_roster",
      "teacher",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}

export async function sendFridayBranchEnrollmentAdminNotification(payload: {
  email: string;
  schoolName: string;
  className: string;
  slotTime: string;
  blockLabel: string;
  blockDateRange?: string;
  studentName: string;
  familyName: string;
  guardianName: string;
  guardianEmail: string;
  statusLabel: string;
  submittedAtLabel: string;
  fridayBranchAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildFridayBranchEnrollmentAdminNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Program sign-up — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "friday_branch_enrollment_admin",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error(
      "Friday Branch enrollment admin notification email failed:",
      result.error,
    );
  }
}

export async function sendCommitteeJoinRequestAdminNotification(payload: {
  email: string;
  schoolName: string;
  committeeName: string;
  guardianName: string;
  guardianEmail: string;
  preferredDutyRoleTitle?: string | null;
  grade?: string | null;
  note?: string | null;
  submittedAtLabel: string;
  committeesAdminUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildCommitteeJoinRequestAdminNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Committee join request — ${payload.schoolName}`,
    content,
    discord: schoolOutboundDiscord(
      "committee_join_request_admin",
      "school_admin",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error(
      "Committee join request admin notification email failed:",
      result.error,
    );
  }
}

export function buildCommitteeTaskAssignedNotificationHtml(payload: {
  schoolName: string;
  committeeName: string;
  taskTitle: string;
  dueDateLabel?: string | null;
  assignerName: string;
  tasksUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Committee", value: payload.committeeName },
    { label: "Task", value: payload.taskTitle },
    { label: "Assigned by", value: payload.assignerName },
  ];

  if (payload.dueDateLabel?.trim()) {
    details.push({ label: "Due date", value: payload.dueDateLabel.trim() });
  }

  return composeEmail({
    preheader: `${payload.assignerName} assigned "${payload.taskTitle}" to you.`,
    contentHtml: `
      ${emailBadge("Committee Task")}
      ${emailHeading("A committee task was assigned to you")}
      ${emailParagraph(
        `${escapeHtml(payload.assignerName)} assigned ${escapeHtml(payload.taskTitle)} on ${escapeHtml(payload.committeeName)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View task", href: payload.tasksUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendCommitteeTaskAssignedNotification(payload: {
  email: string;
  schoolName: string;
  committeeName: string;
  taskTitle: string;
  dueDateLabel?: string | null;
  assignerName: string;
  tasksUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildCommitteeTaskAssignedNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Task assigned — ${payload.committeeName}`,
    content,
    discord: schoolOutboundDiscord(
      "committee_task_assigned",
      "staff",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error(
      "Committee task assigned notification email failed:",
      result.error,
    );
  }
}

export function buildCommitteeMessagePostedNotificationHtml(payload: {
  schoolName: string;
  committeeName: string;
  senderName: string;
  messagePreview: string;
  messagesUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Committee", value: payload.committeeName },
    { label: "From", value: payload.senderName },
    { label: "Message", value: payload.messagePreview },
  ];

  return composeEmail({
    preheader: `New message on ${payload.committeeName}.`,
    contentHtml: `
      ${emailBadge("Committee Message")}
      ${emailHeading("New committee message")}
      ${emailParagraph(
        `${escapeHtml(payload.senderName)} posted in ${escapeHtml(payload.committeeName)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View messages", href: payload.messagesUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendCommitteeMessagePostedNotification(payload: {
  email: string;
  schoolName: string;
  committeeName: string;
  senderName: string;
  messagePreview: string;
  messagesUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildCommitteeMessagePostedNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `New message — ${payload.committeeName}`,
    content,
    discord: schoolOutboundDiscord(
      "committee_message_posted",
      "staff",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Committee message posted notification email failed:", result.error);
  }
}

export function buildCommitteeUnreadCatchUpEmailHtml(payload: {
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  committees: Array<{
    committeeName: string;
    unreadCount: number;
    preview: string;
    senderName: string;
    messagesUrl: string;
  }>;
  totalUnread: number;
}): string {
  const portalLabel = payload.recipientPortal === "teacher" ? "staff" : "family";

  const committeeSections = payload.committees
    .map((committee) => {
      const messagesUrl = committee.messagesUrl.startsWith("http")
        ? committee.messagesUrl
        : `${getRuntimeSiteUrl()}${committee.messagesUrl}`;
      const unreadLabel =
        committee.unreadCount === 1
          ? "1 unread message"
          : `${committee.unreadCount} unread messages`;

      return `
        ${emailDetailCard([
          { label: "Committee", value: escapeHtml(committee.committeeName) },
          { label: "From", value: escapeHtml(committee.senderName) },
          { label: "Unread", value: escapeHtml(unreadLabel) },
          {
            label: "Preview",
            value: escapeHtml(committee.preview.slice(0, 200)),
          },
        ])}
        ${emailCta({ label: "View messages", href: messagesUrl })}
      `;
    })
    .join("");

  const totalLabel =
    payload.totalUnread === 1
      ? "1 unread committee message"
      : `${payload.totalUnread} unread committee messages`;

  return composeEmail({
    preheader: `You have ${totalLabel} at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Committee Messages")}
      ${emailHeading(`Unread committee messages`)}
      ${emailParagraph(
        `You have <strong>${escapeHtml(totalLabel)}</strong> waiting in your ${portalLabel} portal committees. Here is what you may have missed:`,
      )}
      ${committeeSections}
      ${emailSignOff()}
    `,
  });
}

function buildCommitteeUnreadCatchUpSubject(
  schoolName: string,
  committees: Array<{ committeeName: string }>,
): string {
  if (committees.length === 1) {
    return `Unread committee messages — ${committees[0].committeeName}`;
  }
  return `Unread committee messages — ${schoolName}`;
}

export async function sendCommitteeUnreadCatchUpEmail(payload: {
  email: string;
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  committees: Array<{
    committeeName: string;
    unreadCount: number;
    preview: string;
    senderName: string;
    messagesUrl: string;
  }>;
  totalUnread: number;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<boolean> {
  if (payload.committees.length === 0) {
    return false;
  }

  if (!(await isZohoConfigured())) {
    return false;
  }

  const content = buildCommitteeUnreadCatchUpEmailHtml(payload);
  const audience: OutboundEmailAudience =
    payload.recipientPortal === "teacher" ? "teacher" : "parent";
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: buildCommitteeUnreadCatchUpSubject(payload.schoolName, payload.committees),
    content,
    discord: schoolOutboundDiscord(
      "committee_unread_catchup",
      audience,
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Committee unread catch-up email failed:", result.error);
    throw new Error(result.error ?? "Committee unread catch-up email failed");
  }

  return true;
}

export function buildCommitteeUnreadWorkspaceDigestEmailHtml(payload: {
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  committees: Array<{
    committeeName: string;
    sectionLabels: string[];
    sectionPreviews?: Array<{ section: string; label: string; preview: string }>;
    workspaceUrl: string;
    unreadCount: number;
  }>;
  totalUnread: number;
}): string {
  const portalLabel = payload.recipientPortal === "teacher" ? "staff" : "family";

  const committeeSections = payload.committees
    .map((committee) => {
      const workspaceUrl = committee.workspaceUrl.startsWith("http")
        ? committee.workspaceUrl
        : `${getRuntimeSiteUrl()}${committee.workspaceUrl}`;
      const sectionsLabel = committee.sectionLabels.join(" · ");
      const unreadLabel =
        committee.unreadCount === 1
          ? "1 unread update"
          : `${committee.unreadCount} unread updates`;

      const previewRows =
        committee.sectionPreviews?.map((row) => ({
          label: row.label,
          value: escapeHtml(row.preview),
        })) ?? [];

      const detailRows = [
        { label: "Committee", value: escapeHtml(committee.committeeName) },
        { label: "Unread", value: escapeHtml(unreadLabel) },
        ...(previewRows.length > 0
          ? previewRows
          : [{ label: "Sections", value: escapeHtml(sectionsLabel) }]),
      ];

      return `
        ${emailDetailCard(detailRows)}
        ${emailCta({ label: "Open committee", href: workspaceUrl })}
      `;
    })
    .join("");

  const totalLabel =
    payload.totalUnread === 1
      ? "1 unread committee update"
      : `${payload.totalUnread} unread committee updates`;

  return composeEmail({
    preheader: `You have ${totalLabel} at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Committee Updates")}
      ${emailHeading(`Unread committee updates`)}
      ${emailParagraph(
        `You have <strong>${escapeHtml(totalLabel)}</strong> waiting in your ${portalLabel} portal committees:`,
      )}
      ${committeeSections}
      ${emailSignOff()}
    `,
  });
}

function buildCommitteeUnreadWorkspaceDigestSubject(
  schoolName: string,
  committees: Array<{ committeeName: string }>,
): string {
  if (committees.length === 1) {
    return `Unread committee updates — ${committees[0].committeeName}`;
  }
  return `Unread committee updates — ${schoolName}`;
}

export async function sendCommitteeUnreadWorkspaceDigestEmail(payload: {
  email: string;
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  committees: Array<{
    committeeName: string;
    sectionLabels: string[];
    sectionPreviews?: Array<{ section: string; label: string; preview: string }>;
    workspaceUrl: string;
    unreadCount: number;
  }>;
  totalUnread: number;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<boolean> {
  if (payload.committees.length === 0) {
    return false;
  }

  if (!(await isZohoConfigured())) {
    return false;
  }

  const content = buildCommitteeUnreadWorkspaceDigestEmailHtml(payload);
  const audience: OutboundEmailAudience =
    payload.recipientPortal === "teacher" ? "teacher" : "parent";
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: buildCommitteeUnreadWorkspaceDigestSubject(
      payload.schoolName,
      payload.committees,
    ),
    content,
    discord: schoolOutboundDiscord(
      "committee_unread_workspace_digest",
      audience,
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Committee unread workspace digest email failed:", result.error);
    throw new Error(result.error ?? "Committee unread workspace digest email failed");
  }

  return true;
}

export function buildCommitteeWorkspaceUpdateNotificationHtml(payload: {
  schoolName: string;
  committeeName: string;
  updateTitle: string;
  updateSummary: string;
  workspaceUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Committee", value: payload.committeeName },
    { label: "Update", value: payload.updateTitle },
    { label: "Details", value: payload.updateSummary },
  ];

  return composeEmail({
    preheader: `${payload.updateTitle} on ${payload.committeeName}.`,
    contentHtml: `
      ${emailBadge("Committee Update")}
      ${emailHeading(payload.updateTitle)}
      ${emailParagraph(
        `There is a new update in ${escapeHtml(payload.committeeName)} at ${escapeHtml(payload.schoolName)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Open committee", href: payload.workspaceUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendCommitteeWorkspaceUpdateNotification(payload: {
  email: string;
  schoolName: string;
  committeeName: string;
  updateTitle: string;
  updateSummary: string;
  workspaceUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  const content = buildCommitteeWorkspaceUpdateNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `${payload.updateTitle} — ${payload.committeeName}`,
    content,
    discord: schoolOutboundDiscord(
      "committee_workspace_update",
      "staff",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Committee workspace update notification email failed:", result.error);
  }
}

export function buildCommitteeJoinApprovedNotificationHtml(payload: {
  schoolName: string;
  committeeName: string;
  memberName: string;
  committeesUrl: string;
}): string {
  const details = [
    { label: "School", value: payload.schoolName },
    { label: "Committee", value: payload.committeeName },
    { label: "Member", value: payload.memberName },
  ];

  return composeEmail({
    preheader: `You're approved to join ${payload.committeeName}.`,
    contentHtml: `
      ${emailBadge("Committee Approved")}
      ${emailHeading("Your committee request was approved")}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} approved your request to join ${escapeHtml(payload.committeeName)}. You can open your committee workspace in the portal anytime.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Open committee", href: payload.committeesUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendCommitteeJoinApprovedNotification(payload: {
  email: string;
  schoolName: string;
  committeeName: string;
  memberName: string;
  committeesUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildCommitteeJoinApprovedNotificationHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `Committee approved — ${payload.committeeName}`,
    content,
    discord: schoolOutboundDiscord(
      "committee_join_approved",
      "staff",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error(
      "Committee join approved notification email failed:",
      result.error,
    );
  }
}

export function buildCommitteeDailyDigestHtml(payload: {
  schoolName: string;
  recipientName?: string | null;
  recipientKind: "member" | "admin";
  committees: Array<{
    committeeName: string;
    categories: Array<{
      category: string;
      items: Array<{
        title: string;
        actionLabel: string;
        details: string[];
        actorName?: string | null;
        occurredAtLabel: string;
      }>;
      truncatedCount: number;
    }>;
  }>;
  committeesUrl: string;
}): string {
  const greetingName = payload.recipientName?.trim();
  const intro = payload.recipientKind === "admin"
    ? `${escapeHtml(payload.schoolName)} had committee activity in the last day.`
    : greetingName
      ? `Hi ${escapeHtml(greetingName)}, here is what happened in your committees at ${escapeHtml(payload.schoolName)}.`
      : `Here is what happened in your committees at ${escapeHtml(payload.schoolName)}.`;

  const committeeSections = payload.committees
    .map((committee) => {
      const categorySections = committee.categories
        .map((category) => {
          const cards = category.items
            .map((item) => emailDigestActivityCard(item))
            .join("");
          const truncatedNote =
            category.truncatedCount > 0
              ? emailMutedParagraph(
                  `and ${category.truncatedCount} more ${category.category.toLowerCase()} update${category.truncatedCount === 1 ? "" : "s"}`,
                )
              : "";

          return `
            ${emailDigestSectionHeader(category.category)}
            ${cards}
            ${truncatedNote}
          `;
        })
        .join("");

      return `
        ${emailHeading(committee.committeeName)}
        ${categorySections}
      `;
    })
    .join("");

  return composeEmail({
    preheader: `Committee activity update for ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Committee Update")}
      ${emailHeading("Today's committee activity")}
      ${emailParagraph(intro)}
      ${committeeSections}
      ${emailCta({ label: "Open committees", href: payload.committeesUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendCommitteeDailyDigestEmail(payload: {
  email: string;
  schoolName: string;
  recipientName?: string | null;
  recipientKind: "member" | "admin";
  committees: Array<{
    committeeName: string;
    categories: Array<{
      category: string;
      items: Array<{
        title: string;
        actionLabel: string;
        details: string[];
        actorName?: string | null;
        occurredAtLabel: string;
      }>;
      truncatedCount: number;
    }>;
  }>;
  committeesUrl: string;
  subject: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<void> {
  if (!(await isZohoConfigured())) return;

  const content = buildCommitteeDailyDigestHtml(payload);
  const audience: OutboundEmailAudience =
    payload.recipientKind === "admin" ? "school_admin" : "staff";
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: payload.subject,
    content,
    discord: schoolOutboundDiscord(
      "committee_daily_digest",
      audience,
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Committee daily digest email failed:", result.error);
    throw new Error(result.error ?? "Committee daily digest email failed");
  }
}

export function buildTuitionDueReminderHtml(payload: {
  familyName: string;
  schoolName: string;
  dueDate: string;
  totalDue: string;
  chargeLines: string[];
  billingUrl?: string;
}): string {
  const dueDateLabel = formatDateOnlyLongLabel(payload.dueDate);
  return composeEmail({
    preheader: `Tuition payment of ${payload.totalDue} is due ${dueDateLabel}.`,
    contentHtml: `
      ${emailBadge("Tuition Reminder")}
      ${emailHeading(`Upcoming tuition due for ${escapeHtml(payload.familyName)}`)}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} has tuition charges coming due on ${escapeHtml(dueDateLabel)}.`,
      )}
      ${emailDetailCard([
        { label: "Total due", value: payload.totalDue },
        { label: "Due date", value: dueDateLabel },
      ])}
      ${emailParagraph("Charges:")}
      ${emailBulletList(payload.chargeLines)}
      ${payload.billingUrl ? emailCta({ label: "View billing", href: payload.billingUrl }) : ""}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionDueReminderEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Tuition reminder — ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "tuition_due_reminder",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition due reminder email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildTuitionLateFeeHtml(payload: {
  familyName: string;
  schoolName: string;
  totalDue: string;
  chargeLines: string[];
  billingUrl?: string;
}): string {
  return composeEmail({
    preheader: `A late fee of ${payload.totalDue} has been added to your balance.`,
    contentHtml: `
      ${emailBadge("Late Fee")}
      ${emailHeading(`Late fee added for ${escapeHtml(payload.familyName)}`)}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} has added a late fee to your tuition balance because payment was not received by the due date.`,
      )}
      ${emailDetailCard([
        { label: "Late fee total", value: payload.totalDue },
      ])}
      ${emailParagraph("Charges:")}
      ${emailBulletList(payload.chargeLines)}
      ${payload.billingUrl ? emailCta({ label: "View billing", href: payload.billingUrl }) : ""}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionLateFeeEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Late fee notice — ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "tuition_late_fee",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition late fee email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildTuitionInvoiceHtml(payload: {
  familyName: string;
  schoolName: string;
  chargeLabel: string;
  amountDue: string;
  dueDate: string;
  billingUrl: string;
  /** Custom invoices: the admin's note and who it is for. */
  description?: string | null;
  studentName?: string | null;
  customInvoice?: boolean;
}): string {
  const dueDateLabel = formatDateOnlyLongLabel(payload.dueDate);
  const detailRows: Array<{ label: string; value: string }> = [];
  if (payload.studentName) {
    detailRows.push({ label: "Student", value: payload.studentName });
  }
  detailRows.push(
    { label: payload.customInvoice ? "For" : "Charge", value: payload.chargeLabel },
    { label: "Amount due", value: payload.amountDue },
    { label: "Due date", value: dueDateLabel },
  );
  const descriptionHtml = payload.description
    ? emailParagraph(escapeHtml(payload.description).replace(/\n/g, "<br />"))
    : "";
  return composeEmail({
    preheader: `${payload.chargeLabel} — ${payload.amountDue} due ${dueDateLabel}.`,
    contentHtml: `
      ${emailBadge(payload.customInvoice ? "Invoice" : "Tuition Invoice")}
      ${emailHeading(`Invoice for ${escapeHtml(payload.familyName)}`)}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} sent you ${payload.customInvoice ? "an invoice" : "a tuition invoice"}. Sign in to your parent portal to review and pay online.`,
      )}
      ${emailDetailCard(detailRows)}
      ${descriptionHtml}
      ${emailCta({ label: "View and pay", href: payload.billingUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionInvoiceEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  // With outbound email turned off, sendZohoEmail skips the send and reports success;
  // don't let the config check turn that into "the email service didn't accept it".
  if (!isOutboundEmailDisabled() && !(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Invoice from ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "tuition_invoice",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition invoice email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildTuitionAutopayFailedHtml(payload: {
  familyName: string;
  schoolName: string;
  chargeLabel: string;
  amountDue: string;
  billingUrl: string;
  errorMessage?: string;
}): string {
  return composeEmail({
    preheader: `Autopay could not process ${payload.chargeLabel}.`,
    contentHtml: `
      ${emailBadge("Autopay Failed")}
      ${emailHeading(`We couldn't process autopay for ${escapeHtml(payload.familyName)}`)}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} tried to charge your saved payment method for tuition, but the payment did not go through.`,
      )}
      ${emailDetailCard([
        { label: "Charge", value: payload.chargeLabel },
        { label: "Amount", value: payload.amountDue },
      ])}
      ${
        payload.errorMessage
          ? emailParagraph(
              `Reason: ${escapeHtml(payload.errorMessage)}. Please update your card or pay manually.`,
            )
          : emailParagraph("Please update your card or pay manually before the due date.")
      }
      ${emailCta({ label: "Manage billing", href: payload.billingUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildTuitionAutopayUpcomingHtml(payload: {
  familyName: string;
  schoolName: string;
  chargeDate: string;
  totalDue: string;
  chargeLines: string[];
  billingUrl?: string;
}): string {
  const chargeDateLabel = formatDateOnlyLongLabel(payload.chargeDate);
  return composeEmail({
    preheader: `Autopay will process ${payload.totalDue} tomorrow.`,
    contentHtml: `
      ${emailBadge("Autopay Reminder")}
      ${emailHeading(`Autopay scheduled for ${escapeHtml(payload.familyName)}`)}
      ${emailParagraph(
        `${escapeHtml(payload.schoolName)} will charge your saved payment method tomorrow (${escapeHtml(chargeDateLabel)}) for the tuition below.`,
      )}
      ${emailDetailCard([
        { label: "Total", value: payload.totalDue },
        { label: "Charge date", value: chargeDateLabel },
      ])}
      ${emailParagraph("Charges:")}
      ${emailBulletList(payload.chargeLines)}
      ${payload.billingUrl ? emailCta({ label: "View billing", href: payload.billingUrl }) : ""}
      ${emailParagraph(
        "To update your card or turn off autopay, visit billing before tomorrow.",
      )}
      ${emailSignOff()}
    `,
  });
}

export async function sendTuitionAutopayUpcomingEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Autopay reminder — ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "tuition_autopay_upcoming",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition autopay upcoming email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export async function sendTuitionAutopayFailedEmail(payload: {
  to: string;
  schoolName: string;
  html: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Autopay failed — ${payload.schoolName}`,
    content: payload.html,
    discord: schoolOutboundDiscord(
      "tuition_autopay_failed",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Tuition autopay failed email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildNewMessageEmailHtml(payload: {
  schoolName: string;
  senderName: string;
  preview: string;
  threadUrl: string;
}): string {
  const absoluteUrl = payload.threadUrl.startsWith("http")
    ? payload.threadUrl
    : `${getRuntimeSiteUrl()}${payload.threadUrl}`;

  return composeEmail({
    preheader: `New message from ${payload.senderName}`,
    contentHtml: `
      ${emailBadge("New Message")}
      ${emailHeading(`You have a new message at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `<strong>${escapeHtml(payload.senderName)}</strong> sent you a message:`,
      )}
      ${emailDetailCard([
        {
          label: "Preview",
          value: escapeHtml(payload.preview.slice(0, 200)),
        },
      ])}
      ${emailCta({ label: "View conversation", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendNewMessageEmail(payload: {
  email: string;
  schoolName: string;
  senderName: string;
  preview: string;
  threadUrl: string;
  recipientAudience?: OutboundEmailAudience;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildNewMessageEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `New message from ${payload.senderName} — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "new_message",
      payload.recipientAudience ?? "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("New message email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildUnreadMessagesDigestEmailHtml(payload: {
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  threads: Array<{
    unreadCount: number;
    preview: string;
    senderName: string;
    threadUrl: string;
  }>;
  totalUnread: number;
  messagesUrl: string;
}): string {
  const portalLabel = payload.recipientPortal === "teacher" ? "staff" : "family";
  const absoluteInboxUrl = payload.messagesUrl.startsWith("http")
    ? payload.messagesUrl
    : `${getRuntimeSiteUrl()}${payload.messagesUrl}`;

  const threadSections = payload.threads
    .map((thread) => {
      const threadUrl = thread.threadUrl.startsWith("http")
        ? thread.threadUrl
        : `${getRuntimeSiteUrl()}${thread.threadUrl}`;
      const unreadLabel =
        thread.unreadCount === 1
          ? "1 unread message"
          : `${thread.unreadCount} unread messages`;

      return `
        ${emailDetailCard([
          { label: "From", value: escapeHtml(thread.senderName) },
          {
            label: "Unread",
            value: escapeHtml(unreadLabel),
          },
          {
            label: "Preview",
            value: escapeHtml(thread.preview.slice(0, 200)),
          },
        ])}
        ${emailCta({ label: "Open conversation", href: threadUrl })}
      `;
    })
    .join("");

  const totalLabel =
    payload.totalUnread === 1
      ? "1 unread message"
      : `${payload.totalUnread} unread messages`;

  return composeEmail({
    preheader: `You still have ${totalLabel} at ${payload.schoolName}.`,
    contentHtml: `
      ${emailBadge("Message Reminder")}
      ${emailHeading(`Unread messages at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `You still have <strong>${escapeHtml(totalLabel)}</strong> waiting in your ${portalLabel} portal. Here is what you may have missed:`,
      )}
      ${threadSections}
      ${emailCta({ label: "Open messages", href: absoluteInboxUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendUnreadMessagesDigestEmail(payload: {
  email: string;
  schoolName: string;
  recipientPortal: "parent" | "teacher";
  threads: Array<{
    threadId: string;
    unreadCount: number;
    preview: string;
    senderName: string;
    threadUrl: string;
  }>;
  totalUnread: number;
  messagesUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<boolean> {
  if (payload.threads.length === 0) {
    return false;
  }

  if (!(await isZohoConfigured())) {
    return false;
  }

  const html = buildUnreadMessagesDigestEmailHtml(payload);
  const audience: OutboundEmailAudience =
    payload.recipientPortal === "teacher" ? "teacher" : "parent";
  const result = await sendZohoEmail({
    toAddress: payload.email,
    subject: `You still have unread messages — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "unread_messages_digest",
      audience,
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Unread messages digest email failed:", result.error);
    return false;
  }

  return true;
}

export function buildStudentDocumentSharedEmailHtml(payload: {
  schoolName: string;
  studentFirstName: string;
  documentTitle: string;
  categoryLabel: string;
  sharedByName: string | null;
  documentUrl: string;
}): string {
  const absoluteUrl = payload.documentUrl.startsWith("http")
    ? payload.documentUrl
    : `${getRuntimeSiteUrl()}${payload.documentUrl}`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "Student", value: payload.studentFirstName },
    { label: "Document", value: payload.documentTitle },
    { label: "Type", value: payload.categoryLabel },
  ];
  if (payload.sharedByName) {
    details.push({ label: "Shared by", value: payload.sharedByName });
  }

  return composeEmail({
    preheader: `${payload.schoolName} shared ${payload.documentTitle} for ${payload.studentFirstName}`,
    contentHtml: `
      ${emailBadge("New Document")}
      ${emailHeading(`A document for ${escapeHtml(payload.studentFirstName)} from ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `The school shared <strong>${escapeHtml(payload.documentTitle)}</strong> with your family. Open it in the parent portal to read it, and let the school know you've read it.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Open document", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendStudentDocumentSharedEmail(payload: {
  to: string;
  schoolName: string;
  studentFirstName: string;
  documentTitle: string;
  categoryLabel: string;
  sharedByName: string | null;
  documentUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean; error?: string }> {
  if (!(await isZohoConfigured())) {
    return { ok: false, error: "Zoho is not configured" };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `New document for ${payload.studentFirstName} — ${payload.schoolName}`,
    content: buildStudentDocumentSharedEmailHtml(payload),
    discord: schoolOutboundDiscord(
      "student_document_shared",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    return { ok: false, error: result.error ?? "Zoho send failed" };
  }

  return { ok: true };
}

export function buildTeacherParentFormPublishedEmailHtml(payload: {
  schoolName: string;
  publisherName: string;
  formTitle: string;
  dueDate?: string | null;
  studentNames?: string[];
  formUrl: string;
}): string {
  const absoluteUrl = payload.formUrl.startsWith("http")
    ? payload.formUrl
    : `${getRuntimeSiteUrl()}${payload.formUrl}`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "Form", value: payload.formTitle },
    { label: "From", value: payload.publisherName },
  ];

  if (payload.dueDate) {
    details.push({ label: "Due", value: formatDateOnlyLongLabel(payload.dueDate) });
  }

  if (payload.studentNames && payload.studentNames.length > 0) {
    details.push({
      label: "Students",
      value: payload.studentNames.join(", "),
    });
  }

  return composeEmail({
    preheader: `${payload.publisherName} posted a form for you to sign`,
    contentHtml: `
      ${emailBadge("Form to Sign")}
      ${emailHeading(`A form is ready to sign at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `<strong>${escapeHtml(payload.publisherName)}</strong> posted <strong>${escapeHtml(payload.formTitle)}</strong> for your family to review and sign.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Sign form", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTeacherParentFormPublishedEmail(payload: {
  to: string;
  schoolName: string;
  publisherName: string;
  formTitle: string;
  dueDate?: string | null;
  studentNames?: string[];
  formUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildTeacherParentFormPublishedEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Form to sign — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "teacher_parent_form_published",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Teacher parent form published email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

export function buildTeacherParentFormResponseSignedEmailHtml(payload: {
  schoolName: string;
  familyName: string;
  formTitle: string;
  formUrl: string;
}): string {
  const absoluteUrl = payload.formUrl.startsWith("http")
    ? payload.formUrl
    : `${getRuntimeSiteUrl()}${payload.formUrl}`;

  return composeEmail({
    preheader: `${payload.familyName} signed ${payload.formTitle}`,
    contentHtml: `
      ${emailBadge("Form Signed")}
      ${emailHeading(`A family signed your form at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `<strong>${escapeHtml(payload.familyName)}</strong> signed <strong>${escapeHtml(payload.formTitle)}</strong>.`,
      )}
      ${emailDetailCard([
        { label: "School", value: payload.schoolName },
        { label: "Family", value: payload.familyName },
        { label: "Form", value: payload.formTitle },
      ])}
      ${emailCta({ label: "View form", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendTeacherParentFormResponseSignedEmail(payload: {
  to: string;
  schoolName: string;
  familyName: string;
  formTitle: string;
  formUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildTeacherParentFormResponseSignedEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Form signed — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "teacher_parent_form_response_signed",
      "teacher",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    console.error("Teacher parent form response signed email failed:", result.error);
    return { ok: false };
  }

  return { ok: true };
}

const BULLETIN_EMAIL_EXCERPT_MAX = 280;

export function truncateBulletinBodyExcerpt(body: string, maxLen = BULLETIN_EMAIL_EXCERPT_MAX): string {
  const trimmed = body.replace(/\s+/g, " ").trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1)}…`;
}

export function buildBulletinPublishedEmailHtml(payload: {
  schoolName: string;
  postTitle: string;
  audienceLabel: string;
  excerpt: string;
  attachmentCount: number;
  portalUrl: string;
  publisherName?: string | null;
}): string {
  const absoluteUrl = payload.portalUrl.startsWith("http")
    ? payload.portalUrl
    : `${getRuntimeSiteUrl()}${payload.portalUrl}`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "Announcement", value: payload.postTitle },
    { label: "Audience", value: payload.audienceLabel },
  ];

  if (payload.publisherName?.trim()) {
    details.push({ label: "Posted by", value: payload.publisherName.trim() });
  }

  if (payload.attachmentCount > 0) {
    details.push({
      label: "Attachments",
      value: `${payload.attachmentCount} file${payload.attachmentCount === 1 ? "" : "s"}`,
    });
  }

  const excerptBlock = payload.excerpt
    ? emailParagraph(escapeHtml(payload.excerpt))
    : "";

  return composeEmail({
    preheader: `New announcement at ${payload.schoolName}: ${payload.postTitle}`,
    contentHtml: `
      ${emailBadge("New Announcement")}
      ${emailHeading(`New bulletin post at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `<strong>${escapeHtml(payload.postTitle)}</strong> was just posted on the school bulletin.`,
      )}
      ${emailDetailCard(details)}
      ${excerptBlock}
      ${emailCta({ label: "View bulletin", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendBulletinPublishedEmail(payload: {
  to: string;
  schoolName: string;
  postTitle: string;
  audienceLabel: string;
  excerpt: string;
  attachmentCount: number;
  portalUrl: string;
  publisherName?: string | null;
  recipientAudience?: OutboundEmailAudience;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildBulletinPublishedEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `New announcement — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "bulletin_published",
      payload.recipientAudience ?? "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    return { ok: false };
  }

  return { ok: true };
}

export function buildNewsletterPublishedEmailHtml(payload: {
  schoolName: string;
  editionTitle: string;
  weekLabel: string;
  newsletterUrl: string;
}): string {
  const absoluteUrl = payload.newsletterUrl.startsWith("http")
    ? payload.newsletterUrl
    : `${getRuntimeSiteUrl()}${payload.newsletterUrl}`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "Newsletter", value: payload.editionTitle },
    { label: "Week", value: payload.weekLabel },
  ];

  return composeEmail({
    preheader: `${payload.schoolName} published a newsletter for ${payload.weekLabel}`,
    contentHtml: `
      ${emailBadge("Newsletter")}
      ${emailHeading(`New newsletter from ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `Your school published <strong>${escapeHtml(payload.editionTitle)}</strong> for ${escapeHtml(payload.weekLabel)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Read newsletter", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendNewsletterPublishedEmail(payload: {
  to: string;
  schoolName: string;
  editionTitle: string;
  weekLabel: string;
  newsletterUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildNewsletterPublishedEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `New newsletter — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "school_newsletter_published",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    return { ok: false };
  }

  return { ok: true };
}

export function buildGalleryPhotosUploadedEmailHtml(payload: {
  schoolName: string;
  uploaderName: string;
  photoCount: number;
  photoDateLabel: string;
  photosUrl: string;
}): string {
  const absoluteUrl = payload.photosUrl.startsWith("http")
    ? payload.photosUrl
    : `${getRuntimeSiteUrl()}${payload.photosUrl}`;

  const countLabel =
    payload.photoCount === 1 ? "1 photo" : `${payload.photoCount} photos`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "Uploaded by", value: payload.uploaderName },
    { label: "Photos", value: countLabel },
    { label: "Date", value: payload.photoDateLabel },
  ];

  return composeEmail({
    preheader: `${payload.uploaderName} added ${countLabel} at ${payload.schoolName}`,
    contentHtml: `
      ${emailBadge("New Photos")}
      ${emailHeading(`New photos at ${escapeHtml(payload.schoolName)}`)}
      ${emailParagraph(
        `<strong>${escapeHtml(payload.uploaderName)}</strong> uploaded <strong>${escapeHtml(countLabel)}</strong> for ${escapeHtml(payload.photoDateLabel)}.`,
      )}
      ${emailDetailCard(details)}
      ${emailCta({ label: "View photos", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export function buildClassroomSignupReminderEmailHtml(payload: {
  schoolName: string;
  teacherName: string;
  signupTitle: string;
  message: string;
  deadlineLabel: string | null;
  signupUrl: string;
}): string {
  const absoluteUrl = payload.signupUrl.startsWith("http")
    ? payload.signupUrl
    : `${getRuntimeSiteUrl()}${payload.signupUrl}`;

  const details: { label: string; value: string }[] = [
    { label: "School", value: payload.schoolName },
    { label: "From", value: payload.teacherName },
    { label: "Signup", value: payload.signupTitle },
    ...(payload.deadlineLabel ? [{ label: "Sign up by", value: payload.deadlineLabel }] : []),
  ];

  const messageHtml = escapeHtml(payload.message.trim()).replace(/\n/g, "<br />");

  return composeEmail({
    preheader: `${payload.teacherName} is asking for help with "${payload.signupTitle}"`,
    contentHtml: `
      ${emailBadge("Classroom Signup")}
      ${emailHeading(`Can you help with ${escapeHtml(payload.signupTitle)}?`)}
      ${emailParagraph(messageHtml)}
      ${emailDetailCard(details)}
      ${emailCta({ label: "Sign up", href: absoluteUrl })}
      ${emailSignOff()}
    `,
  });
}

export async function sendClassroomSignupReminderEmail(payload: {
  to: string;
  schoolName: string;
  teacherName: string;
  signupTitle: string;
  message: string;
  deadlineLabel: string | null;
  signupUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `Reminder: ${payload.signupTitle} — ${payload.schoolName}`,
    content: buildClassroomSignupReminderEmailHtml(payload),
    discord: schoolOutboundDiscord(
      "classroom_signup_reminder",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  return { ok: result.success };
}

export async function sendGalleryPhotosUploadedEmail(payload: {
  to: string;
  schoolName: string;
  uploaderName: string;
  photoCount: number;
  photoDateLabel: string;
  photosUrl: string;
  notificationContext?: OutboundEmailNotificationContext;
}): Promise<{ ok: boolean }> {
  if (!(await isZohoConfigured())) {
    return { ok: false };
  }

  const html = buildGalleryPhotosUploadedEmailHtml(payload);
  const result = await sendZohoEmail({
    toAddress: payload.to,
    subject: `New photos — ${payload.schoolName}`,
    content: html,
    discord: schoolOutboundDiscord(
      "school_gallery_photos_uploaded",
      "parent",
      payload.schoolName,
      payload.notificationContext,
    ),
  });

  if (!result.success) {
    return { ok: false };
  }

  return { ok: true };
}
