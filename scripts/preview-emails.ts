import { config } from "dotenv";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

config({ path: resolve(process.cwd(), ".env.local") });
import {
  buildApplicationAcceptedEnrollmentHtml,
  buildBulletinPublishedEmailHtml,
  buildApplicationSubmittedConfirmationHtml,
  buildApplicationSubmittedOwnerNotificationHtml,
  buildCommitteeDailyDigestHtml,
  buildCommitteeJoinApprovedNotificationHtml,
  buildCommitteeJoinRequestAdminNotificationHtml,
  buildCommitteeUnreadCatchUpEmailHtml,
  buildCommitteeUnreadWorkspaceDigestEmailHtml,
  buildFridayBranchClassRosterEmailHtml,
  buildFridayBranchEnrollmentAdminNotificationHtml,
  buildDraftApplicationReminderHtml,
  buildIncompleteAdmissionsReminderHtml,
  buildCustomDemoRequestConfirmationHtml,
  buildDemoBookingConfirmationHtml,
  buildDemoMeetingLinkHtml,
  buildDemoFeedbackConfirmationHtml,
  buildEnrollmentCompletedConfirmationHtml,
  buildHomepageQuestionConfirmationHtml,
  buildNewMessageEmailHtml,
  buildUnreadMessagesDigestEmailHtml,
  buildPaymentReceiptConfirmationHtml,
  buildPaymentReceivedAdminNotificationHtml,
  buildPostSubmitRequiredReminderHtml,
  buildPostSubmitVisitConfirmationHtml,
  buildPostSubmitVisitOwnerNotificationHtml,
  buildPublicCampusTourConfirmationHtml,
  buildScheduledVisitAdminDigestHtml,
  buildStaffHoursWeeklyAdminDigestHtml,
  buildScheduledVisitDayBeforeReminderHtml,
  buildScheduledVisitDayOfReminderHtml,
  buildTeacherParentFormPublishedEmailHtml,
  buildTeacherParentFormResponseSignedEmailHtml,
  buildTuitionAutopayUpcomingHtml,
  buildTuitionDueReminderHtml,
  buildTuitionLateFeeHtml,
  buildTuitionAutopayConfirmationHtml,
  buildAchBankVerificationHtml,
  buildAchBankVerificationAdminNotificationHtml,
  buildTuitionPaymentReceiptHtml,
  buildAdminSupportRequestConfirmationHtml,
  buildAdminSupportRequestResolvedHtml,
  buildBulletinSubmissionAdminHtml,
  buildBulletinSubmissionReviewedHtml,
  buildClassroomSignupReminderEmailHtml,
  buildCommitteeMessagePostedNotificationHtml,
  buildCommitteeTaskAssignedNotificationHtml,
  buildCommitteeWorkspaceUpdateNotificationHtml,
  buildFreeToolPlanHtml,
  buildGalleryPhotosUploadedEmailHtml,
  buildNewsletterPublishedEmailHtml,
  buildPublicSupportRequestConfirmationHtml,
  buildPublicSupportRequestResolvedHtml,
  buildStaffHoursAdjustmentRequestedHtml,
  buildStaffHoursAdjustmentReviewedHtml,
  buildStripePaymentsReadyHtml,
  buildStudentDocumentSharedEmailHtml,
  buildTuitionAchSettlementFailedHtml,
  buildTuitionAutopayFailedHtml,
  buildTuitionInvoiceHtml,
  buildTuitionPaymentFailedAdminNotificationHtml,
} from "../src/lib/emails";
import { writeEmailPreviewGallery } from "./lib/email-preview-gallery";
import {
  buildSupabaseConfirmSignupOtpHtml,
  buildSupabaseMagicLinkOtpHtml,
  SUPABASE_CONFIRM_SIGNUP_SUBJECT,
  SUPABASE_MAGIC_LINK_SUBJECT,
} from "../src/lib/supabase-auth-emails";
import { appendUnsubscribeFooter } from "../src/lib/outbound-email-unsubscribe";
import { emailLocationWithMapsLinks } from "../src/lib/email-layout";
import { PRODUCTION_SITE_URL } from "../src/lib/site";

const PREVIEW_RECIPIENT_EMAIL = "preview@example.com";

const sampleVisitAddress = "742 Evergreen Terrace, Springfield, IL 62701";
const sampleVisitLocationDetails = [
  {
    label: "Location",
    value: sampleVisitAddress,
    valueHtml: emailLocationWithMapsLinks(sampleVisitAddress),
  },
  { label: "Phone", value: "Admissions: (555) 123-4567" },
  { label: "Email", value: "hello@rootedmeadows.org" },
];

const outDir = join(process.cwd(), ".email-previews");
const supabaseTemplatesDir = join(process.cwd(), "supabase/email-templates");

mkdirSync(outDir, { recursive: true });
mkdirSync(supabaseTemplatesDir, { recursive: true });

const sampleToken = "482916";

/** Every email is drawn in the light-only Garden look (src/lib/email-garden-layout.ts). */
function assertGardenEmail(html: string, label: string): void {
  if (!html.includes('bgcolor="#F7F1E7"')) {
    throw new Error(`${label} is missing the Garden cream page`);
  }
  if (!html.includes('content="light"')) {
    throw new Error(`${label} must declare color-scheme: light`);
  }
  if (html.includes("prefers-color-scheme: dark")) {
    throw new Error(`${label} still has the old dark-mode styles`);
  }
  if (/box-shadow/i.test(html)) {
    throw new Error(`${label} uses box-shadow, which Outlook and Gmail drop`);
  }
  if (/opacity:\s*0\.[0-9]/.test(html.replace(/opacity:0;color:transparent/g, ""))) {
    throw new Error(`${label} fades text with opacity; use the soft colour instead`);
  }
}

const previewSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? PRODUCTION_SITE_URL;
const previewSiteLogoPath = `${previewSiteUrl.replace(/^https?:\/\//, "")}/images/Logo.png`;
const productionLogoUrl = `${PRODUCTION_SITE_URL}/images/Logo.png`;

function assertSupabaseDashboardExport(html: string, label: string): void {
  if (html.includes("localhost")) {
    throw new Error(`${label} must not contain localhost URLs`);
  }
  if (!html.includes(productionLogoUrl)) {
    throw new Error(`${label} missing production logo URL: ${productionLogoUrl}`);
  }
}

const supabaseMagicLinkExport = buildSupabaseMagicLinkOtpHtml(
  undefined,
  PRODUCTION_SITE_URL,
);
const supabaseConfirmSignupExport = buildSupabaseConfirmSignupOtpHtml(
  undefined,
  PRODUCTION_SITE_URL,
);

writeFileSync(
  join(supabaseTemplatesDir, "magic-link.html"),
  supabaseMagicLinkExport,
  "utf8",
);
writeFileSync(
  join(supabaseTemplatesDir, "confirm-signup.html"),
  supabaseConfirmSignupExport,
  "utf8",
);

writeFileSync(
  join(supabaseTemplatesDir, "subjects.txt"),
  [
    "Supabase email template subjects (paste into dashboard Subject field)",
    "",
    "Magic Link:",
    SUPABASE_MAGIC_LINK_SUBJECT,
    "",
    "Confirm signup:",
    SUPABASE_CONFIRM_SIGNUP_SUBJECT,
    "",
  ].join("\n"),
  "utf8",
);

const previews = [
  {
    filename: "demo-booking.html",
    html: buildDemoBookingConfirmationHtml({
      name: "Jane Smith",
      schoolName: "Oak Grove Microschool",
      roleLabel: "Exploring or starting a microschool",
      scheduledDate: "2026-06-20",
      scheduledTime: "10:00 AM",
    }),
    checks: [
      "Demo confirmed",
      "You're all set",
      "Where you are today",
      "meeting link 24 hours before",
      "open the invite attached to this email",
      "trymudkitchen.com/images/Logo.png",
    ],
  },
  {
    filename: "demo-booking-other-timezone.html",
    html: buildDemoBookingConfirmationHtml({
      name: "Jane Smith",
      schoolName: "Oak Grove Microschool",
      scheduledDate: "2026-12-05",
      scheduledTime: "8:00 PM",
      visitorTimezone: "America/New_York",
    }),
    checks: ["9:00 PM EST", "8:00 PM CT", "(our scheduling time)"],
  },
  {
    filename: "demo-booking-with-link.html",
    html: buildDemoBookingConfirmationHtml({
      name: "Jane Smith",
      schoolName: "Oak Grove Microschool",
      scheduledDate: "2026-06-20",
      scheduledTime: "10:00 AM",
      meetingLink: "https://meet.google.com/abc-defg-hij",
    }),
    checks: [
      "Your meeting link is inside",
      "Meeting link",
      "https://meet.google.com/abc-defg-hij",
      "Join the demo",
      "just click the link",
      "Add to Google Calendar",
      "calendar.google.com/calendar/render?action=TEMPLATE",
      "outlook.live.com/calendar/0/deeplink/compose",
      "location=https%3A%2F%2Fmeet.google.com%2Fabc-defg-hij",
    ],
  },
  {
    filename: "demo-meeting-link.html",
    html: buildDemoMeetingLinkHtml({
      id: "00000000-0000-4000-8000-000000000000",
      name: "Jane Smith",
      email: "jane@example.com",
      schoolName: "Oak Grove Microschool",
      scheduledDate: "2026-12-05",
      scheduledTime: "8:00 PM",
      visitorTimezone: "America/New_York",
      meetingLink: "https://meet.google.com/abc-defg-hij",
    }),
    checks: [
      "Your demo link",
      "Join the demo",
      "https://meet.google.com/abc-defg-hij",
      "9:00 PM EST",
      "(our scheduling time)",
      "Add to Outlook",
    ],
  },
  {
    filename: "homepage-question.html",
    html: buildHomepageQuestionConfirmationHtml({ name: "Alex Rivera" }),
    checks: ["Message Received", "Thanks for reaching out", "Explore MudKitchen"],
  },
  {
    filename: "custom-demo-request.html",
    html: buildCustomDemoRequestConfirmationHtml({
      name: "Maria Lopez",
      schoolName: "Willow Creek Microschool",
      websiteUrl: "https://willowcreekmicroschool.com",
    }),
    checks: [
      "Request Received",
      "We got your request",
      "willowcreekmicroschool.com",
      "within 2 business days",
      "/get-started",
      "julius@trymudkitchen.com",
      "(562) 332-4687",
      "sms:+15623324687",
      "instagram.com/trymudkitchen",
      "facebook.com/profile.php?id=61594823257049",
      "/images/email/instagram.png",
    ],
  },
  {
    filename: "custom-demo-request-no-website.html",
    html: buildCustomDemoRequestConfirmationHtml({
      name: "Maria Lopez",
      schoolName: "Willow Creek Microschool",
      websiteUrl: null,
    }),
    checks: ["Request Received", "You didn't share a website", "(562) 332-4687"],
  },
  {
    filename: "demo-feedback.html",
    html: buildDemoFeedbackConfirmationHtml({
      name: "Sam Chen",
      schoolName: "Athena Microacademy",
    }),
    checks: ["Feedback Received", "We appreciate your input", "Book a Demo", "/get-started"],
  },
  {
    filename: "application-submitted.html",
    html: buildApplicationSubmittedConfirmationHtml({
      name: "Maria Lopez",
      schoolName: "Rooted Meadows",
      formTitle: "2026–27 Enrollment Application",
      applyDashboardUrl: "https://trymudkitchen.com/apply/rooted-meadows",
    }),
    checks: [
      "Application Received",
      "Thank you",
      "View apply dashboard",
      "Rooted Meadows",
    ],
  },
  {
    filename: "application-submitted-required-post-submit.html",
    html: buildApplicationSubmittedConfirmationHtml({
      name: "Amanda Landeen",
      schoolName: "Rooted Meadows Waldorf School",
      formTitle: "Rooted Meadows 2026 Application",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      requiredPostSubmitSteps: [{ title: "Observation day" }],
    }),
    checks: [
      "Action needed",
      "Required next step",
      "Observation day",
      "View apply dashboard",
    ],
  },
  {
    filename: "post-submit-required-reminder-1.html",
    html: buildPostSubmitRequiredReminderHtml({
      name: "Amanda Landeen",
      schoolName: "Rooted Meadows Waldorf School",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      reminderNumber: 1,
      applications: [
        {
          label: "Levi Landeen",
          formTitle: "Rooted Meadows 2026 Application",
          stepTitles: ["Observation day"],
        },
      ],
    }),
    checks: [
      "Reminder",
      "required step on your apply dashboard",
      "Levi Landeen",
      "Observation day",
      "View apply dashboard",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "post-submit-required-reminder-2.html",
    html: buildPostSubmitRequiredReminderHtml({
      name: "Amanda Landeen",
      schoolName: "Rooted Meadows Waldorf School",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      reminderNumber: 2,
      applications: [
        {
          label: "Levi Landeen",
          formTitle: "Rooted Meadows 2026 Application",
          stepTitles: ["Observation day"],
        },
        {
          label: "Maggie Landeen",
          formTitle: "Rooted Meadows 2026 Application",
          stepTitles: ["Observation day"],
        },
      ],
    }),
    checks: [
      "Reminder",
      "We still need you",
      "Maggie Landeen",
      "View apply dashboard",
    ],
  },
  {
    filename: "application-accepted-enrollment.html",
    html: buildApplicationAcceptedEnrollmentHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows Waldorf School",
      formTitle: "Rooted Meadows 2026 Application",
      studentName: "Autumn Evensen",
      enrollmentChecklistUrl:
        "https://trymudkitchen.com/school/rooted-meadows/apply/700bd103-0daa-47d2-8cd9-810029e4db8c/enrollment",
    }),
    checks: [
      "Application Accepted",
      "Congratulations",
      "Autumn Evensen",
      "Continue enrollment checklist",
      "Rooted Meadows Waldorf School",
      "/school/rooted-meadows/apply/",
      "/enrollment",
    ],
  },
  {
    filename: "draft-application-reminder.html",
    html: buildDraftApplicationReminderHtml({
      name: "Maria Lopez",
      schoolName: "Rooted Meadows",
      formTitle: "2026–27 Enrollment Application",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      contactEmail: "admissions@rootedmeadows.com",
    }),
    checks: [
      "Finish Your Application",
      "We're excited you're applying",
      "Continue your application",
      "admissions@rootedmeadows.com",
      "Rooted Meadows",
    ],
  },
  {
    filename: "incomplete-admissions-reminder-application.html",
    html: buildIncompleteAdmissionsReminderHtml({
      name: "Maria Lopez",
      schoolName: "Rooted Meadows",
      contactEmail: "admissions@rootedmeadows.com",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      draftApplications: [
        {
          formTitle: "2026–27 Enrollment Application",
          applyUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
        },
      ],
      incompleteEnrollments: [],
    }),
    checks: [
      "Friendly Reminder",
      "Applications in progress",
      "Continue your application",
      "admissions@rootedmeadows.com",
      "Rooted Meadows",
      "2026–27 Enrollment Application",
    ],
  },
  {
    filename: "incomplete-admissions-reminder-enrollment.html",
    html: buildIncompleteAdmissionsReminderHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows",
      contactEmail: "admissions@rootedmeadows.com",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      draftApplications: [],
      incompleteEnrollments: [
        {
          label: "Autumn Evensen — Grade 1",
          progressLabel: "3/8 complete",
          enrollmentUrl:
            "https://trymudkitchen.com/school/rooted-meadows/apply/700bd103-0daa-47d2-8cd9-810029e4db8c/enrollment",
        },
      ],
    }),
    checks: [
      "Friendly Reminder",
      "Enrollment checklist",
      "Complete enrollment",
      "Autumn Evensen — Grade 1",
      "3/8 complete",
      "admissions@rootedmeadows.com",
      "Rooted Meadows",
    ],
  },
  {
    filename: "incomplete-admissions-reminder-both.html",
    html: buildIncompleteAdmissionsReminderHtml({
      name: "Maria Lopez",
      schoolName: "Rooted Meadows",
      contactEmail: "admissions@rootedmeadows.com",
      applyDashboardUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
      draftApplications: [
        {
          formTitle: "2026–27 Enrollment Application",
          applyUrl: "https://trymudkitchen.com/school/rooted-meadows/apply",
        },
      ],
      incompleteEnrollments: [
        {
          label: "Sofia Lopez — Kindergarten",
          progressLabel: "1/6 complete",
          enrollmentUrl:
            "https://trymudkitchen.com/school/rooted-meadows/apply/a1b2c3d4-e5f6-7890-abcd-ef1234567890/enrollment",
        },
      ],
    }),
    checks: [
      "Friendly Reminder",
      "Applications in progress",
      "Enrollment checklist",
      "Continue your application",
      "Complete enrollment",
      "2026–27 Enrollment Application",
      "Sofia Lopez — Kindergarten",
      "Rooted Meadows",
    ],
  },
  {
    filename: "enrollment-confirmed.html",
    html: buildEnrollmentCompletedConfirmationHtml({
      name: "Rachael Sparhawk",
      schoolName: "Rooted Meadows",
      studentName: "Olivia Sparhawk",
      programName: "Grade 1",
      parentPortalEnabled: true,
      parentPortalUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/portal",
    }),
    checks: [
      "Enrollment Confirmed",
      "Welcome, Rachael",
      "Olivia Sparhawk",
      "Grade 1",
      "Open parent portal",
      "notification settings",
      "/school/rooted-meadows/parent/portal",
    ],
  },
  {
    filename: "enrollment-confirmed-apply-fallback.html",
    html: buildEnrollmentCompletedConfirmationHtml({
      name: "Maria Lopez",
      schoolName: "Oak Grove Microschool",
      studentName: "Sofia Lopez",
      parentPortalEnabled: false,
      parentPortalUrl: "https://trymudkitchen.com/school/oak-grove/apply",
    }),
    checks: [
      "Enrollment Confirmed",
      "View apply dashboard",
      "apply dashboard",
      "/school/oak-grove/apply",
    ],
  },
  {
    filename: "payment-receipt.html",
    html: buildPaymentReceiptConfirmationHtml({
      name: "David Kim",
      schoolName: "Rooted Meadows",
      label: "Application fee",
      amountCents: 7500,
      chargedAmountCents: 7725,
      processingFeeCents: 225,
      paymentMethodLabel: "Visa",
      paidAtLabel: "July 27, 2026 at 2:30 PM CDT",
      applyDashboardUrl: "https://trymudkitchen.com/apply/rooted-meadows",
    }),
    checks: ["Payment Receipt", "Thank you", "$77.25", "View apply dashboard"],
  },
  {
    filename: "tuition-reminder.html",
    html: buildTuitionDueReminderHtml({
      familyName: "Nguyen",
      schoolName: "Rooted Meadows",
      dueDate: "2026-08-01",
      totalDue: "$450.00",
      chargeLines: ["Tuition — August ($400.00)", "Materials fee ($50.00)"],
      billingUrl: "https://trymudkitchen.com/parent/billing",
    }),
    checks: [
      "Tuition Reminder",
      "Total due",
      "August 1, 2026",
      "View billing",
      "Materials fee",
    ],
  },
  {
    filename: "tuition-autopay-upcoming.html",
    html: buildTuitionAutopayUpcomingHtml({
      familyName: "Thompson Family",
      schoolName: "Rooted Meadows Waldorf School",
      chargeDate: "2026-10-01",
      totalDue: "$1,440.00",
      chargeLines: [
        "Oct Tuition — $720.00",
        "Oct Tuition — $720.00",
      ],
      billingUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
    }),
    checks: [
      "Autopay Reminder",
      "saved payment method tomorrow",
      "October 1, 2026",
      "Oct Tuition",
      "View billing",
      "turn off autopay",
    ],
  },
  {
    filename: "tuition-payment-receipt-standard.html",
    html: buildTuitionPaymentReceiptHtml({
      name: "Jon Cecilia",
      schoolName: "Rooted Meadows",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      paidAtLabel: "August 8, 2026 at 2:30 PM CDT",
      paymentMethodLabel: "Card",
      amountCents: 72000,
      chargedAmountCents: 74182,
      processingFeeCents: 2182,
      studentName: "Jon",
      chargeLabel: "Aug Tuition",
    }),
    checks: [
      "Payment Receipt",
      "Thank you",
      "Jon",
      "Aug Tuition",
      "$720.00",
      "$741.82",
      "View billing",
    ],
  },
  {
    filename: "tuition-payment-receipt-lump-sum.html",
    html: buildTuitionPaymentReceiptHtml({
      name: "Jon Cecilia",
      schoolName: "Rooted Meadows",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      paidAtLabel: "August 8, 2026 at 3:00 PM CDT",
      paymentMethodLabel: "Card",
      amountCents: 500000,
      chargedAmountCents: 514550,
      processingFeeCents: 14550,
      studentName: "Jon",
      chargeLabel: "Aug Tuition",
      lumpSumBreakdown: {
        installmentCents: 72000,
        futureCents: 428000,
        redistributed: true,
      },
    }),
    checks: [
      "Payment breakdown",
      "$720.00 installment",
      "$4,280.00 future",
      "Future installments were recalculated",
    ],
  },
  {
    filename: "tuition-payment-receipt-combined.html",
    html: buildTuitionPaymentReceiptHtml({
      name: "Cecilia Family",
      schoolName: "Rooted Meadows",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      paidAtLabel: "August 8, 2026 at 4:00 PM CDT",
      paymentMethodLabel: "Card",
      amountCents: 144000,
      chargedAmountCents: 148364,
      processingFeeCents: 4364,
      combinedLineItems: [
        {
          studentName: "Caleb",
          chargeLabel: "Aug Tuition",
          amountCents: 72000,
        },
        {
          studentName: "Jon",
          chargeLabel: "Aug Tuition",
          amountCents: 72000,
        },
      ],
    }),
    checks: [
      "Charges paid",
      "Caleb",
      "Jon",
      "$1,483.64",
      "View billing",
    ],
  },
  {
    filename: "tuition-payment-receipt-bank.html",
    html: buildTuitionPaymentReceiptHtml({
      name: "Jon Cecilia",
      schoolName: "Rooted Meadows",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      paidAtLabel: "August 8, 2026 at 5:00 PM CDT",
      paymentMethodLabel: "ACH",
      amountCents: 72000,
      chargedAmountCents: 72500,
      processingFeeCents: 500,
      studentName: "Jon",
      chargeLabel: "Aug Tuition",
    }),
    checks: ["ACH", "$5.00", "Processing fee", "$725.00"],
  },
  {
    filename: "ach-bank-verification-tuition.html",
    html: buildAchBankVerificationHtml({
      name: "Hayley Calvert",
      schoolName: "Rooted Meadows",
      verificationUrl: "https://payments.stripe.com/microdeposit/pacs_live_example",
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      microdepositType: "descriptor_code",
      arrivalDateLabel: "October 5, 2026",
      lineItems: [
        { label: "Sep Tuition", amountCents: 72500, studentName: "Arrow" },
        { label: "Oct Tuition", amountCents: 72500, studentName: "Arrow" },
      ],
    }),
    checks: [
      "Action required",
      "Verify bank account",
      "verification code",
      "Sep Tuition",
      "Open portal",
    ],
  },
  {
    filename: "ach-bank-verification-admin-tuition.html",
    html: buildAchBankVerificationAdminNotificationHtml({
      schoolName: "Rooted Meadows",
      paymentTypeLabel: "Tuition",
      payerLabel: "Hayley Calvert",
      familyEmailSent: true,
      lineItems: [
        { label: "Sep Tuition", amountCents: 72000, studentName: "Arrow" },
        { label: "Oct Tuition", amountCents: 72000, studentName: "Arrow" },
      ],
      financesAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/finances/transactions",
    }),
    checks: [
      "Payment update",
      "pending bank verification",
      "No action is needed",
      "View transactions",
      "Sep Tuition",
    ],
  },
  {
    filename: "tuition-autopay-confirmation.html",
    html: buildTuitionAutopayConfirmationHtml({
      name: "Amelia Thompson",
      schoolName: "Rooted Meadows Waldorf School",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      periodLabel: "October",
      paidAtLabel: "October 1, 2026 at 9:00 AM CDT",
      paymentMethodLabel: "Bank account (ACH)",
      lineItems: [
        { studentName: "Maggie Thompson", chargeLabel: "Oct Tuition", amountCents: 72000 },
        { studentName: "Nina Thompson", chargeLabel: "Oct Tuition", amountCents: 72000 },
      ],
      amountCents: 144000,
      chargedAmountCents: 145000,
      processingFeeCents: 1000,
      showDisregardNote: true,
    }),
    checks: [
      "Autopay Confirmation",
      "all set for October",
      "Maggie Thompson",
      "Nina Thompson",
      "$1,450.00",
      "View billing",
    ],
  },
  {
    filename: "late-fee.html",
    html: buildTuitionLateFeeHtml({
      familyName: "Nguyen",
      schoolName: "Rooted Meadows",
      totalDue: "$50.00",
      chargeLines: ["Late fee — August 2026 — $50.00"],
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
    }),
    checks: ["Late Fee", "late fee", "View billing", "$50.00"],
  },
  {
    filename: "new-message.html",
    html: buildNewMessageEmailHtml({
      schoolName: "Rooted Meadows",
      senderName: "Jane Smith",
      preview: "Can we reschedule the shadow day to next Tuesday?",
      threadUrl: "/school/rooted-meadows/parent/messages?thread=abc-123",
    }),
    checks: [
      "New Message",
      "You have a new message at Rooted Meadows",
      "Jane Smith",
      "Can we reschedule the shadow day",
      "View conversation",
      "/school/rooted-meadows/parent/messages?thread=abc-123",
    ],
  },
  {
    filename: "unread-messages-digest.html",
    html: buildUnreadMessagesDigestEmailHtml({
      schoolName: "Rooted Meadows",
      recipientPortal: "parent",
      totalUnread: 3,
      messagesUrl: "/school/rooted-meadows/parent/messages",
      threads: [
        {
          unreadCount: 2,
          preview: "Can we reschedule the shadow day to next Tuesday?",
          senderName: "Jane Smith",
          threadUrl: "/school/rooted-meadows/parent/messages?thread=abc-123",
        },
        {
          unreadCount: 1,
          preview: "Thanks — we will see you at pickup.",
          senderName: "Rooted Meadows Office",
          threadUrl: "/school/rooted-meadows/parent/messages?thread=def-456",
        },
      ],
    }),
    checks: [
      "Message Reminder",
      "Unread messages at Rooted Meadows",
      "2 unread messages",
      "Open messages",
      "/school/rooted-meadows/parent/messages",
    ],
  },
  {
    filename: "admin-application-submitted.html",
    html: buildApplicationSubmittedOwnerNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      formTitle: "2026–27 Enrollment Application",
      studentName: "Olivia Sparhawk",
      contactName: "Rachael Sparhawk",
      contactEmail: "rachael@example.com",
      programName: "Grade 1",
      submittedAtLabel: "August 29, 2026 at 2:30 PM CDT",
      submissionAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/submissions?application=app-1",
    }),
    checks: [
      "New Application",
      "A new application was submitted",
      "Olivia Sparhawk",
      "Rachael Sparhawk",
      "View submission",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "admin-payment-received.html",
    html: buildPaymentReceivedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentTypeLabel: "Tuition",
      payerLabel: "Sparhawk Family",
      amountCents: 42000,
      chargedAmountCents: 42339,
      processingFeeCents: 339,
      paymentMethodLabel: "ACH",
      paidAtLabel: "August 29, 2026 at 2:47 PM CDT",
      studentName: "Olivia Sparhawk",
      chargeLabel: "Aug Tuition",
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/payments",
    }),
    checks: [
      "Payment Received",
      "A payment was received",
      "Sparhawk Family",
      "Olivia Sparhawk",
      "View payments",
      "423.39",
    ],
  },
  {
    filename: "admin-payment-received-combined.html",
    html: buildPaymentReceivedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentTypeLabel: "Tuition",
      payerLabel: "Thompson Family",
      amountCents: 144000,
      chargedAmountCents: 145000,
      processingFeeCents: 1000,
      paymentMethodLabel: "ACH",
      paidAtLabel: "August 29, 2026 at 2:52 PM CDT",
      lineItems: [
        {
          studentName: "Maggie Thompson",
          label: "Aug Tuition",
          amountCents: 72000,
        },
        {
          studentName: "Nina Thompson",
          label: "Aug Tuition",
          amountCents: 72000,
        },
      ],
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/payments",
    }),
    checks: [
      "Payment Received",
      "Maggie Thompson",
      "Nina Thompson",
      "1,450.00",
      "View payments",
    ],
  },
  {
    filename: "admin-visit-scheduled.html",
    html: buildPostSubmitVisitOwnerNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      stepTitle: "Schedule shadow / observation days",
      whenLabel: "Wed, August 26 (1 school day)",
      timezoneLabel: "Central Time",
      durationLabel: "1 school day",
      studentName: "Student Evensen",
      contactName: "Holly Evensen",
      contactEmail: "parent@example.com",
      submissionAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/submissions?application=app-1",
    }),
    checks: [
      "Visit Scheduled",
      "A family scheduled a visit",
      "Holly Evensen",
      "parent@example.com",
      "Student Evensen",
      "View submission",
    ],
  },
  {
    filename: "post-submit-visit-confirmation.html",
    html: buildPostSubmitVisitConfirmationHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows Waldorf School",
      stepTitle: "Schedule shadow / observation days",
      scheduledDate: "2026-08-26",
      startTimeSlot: "09:00",
      timezoneLabel: "Central Time",
      whenLabel: "Wed, August 26 (1 school day)",
      durationLabel: "1 school day",
      applyDashboardUrl:
        "https://trymudkitchen.com/school/rooted-meadows/apply/app-1",
      locationDetails: sampleVisitLocationDetails,
    }),
    checks: [
      "Visit Confirmed",
      "shadow / observation days",
      "742 Evergreen Terrace",
      "Google Maps",
      "maps.apple.com",
      "View apply dashboard",
    ],
  },
  {
    filename: "public-campus-tour-confirmation.html",
    html: buildPublicCampusTourConfirmationHtml({
      name: "Jordan Lee",
      schoolName: "Rooted Meadows Waldorf School",
      whenLabel: "Wed, August 26 at 10:00 AM",
      timezoneLabel: "Central Time",
      durationLabel: "45 minutes",
      locationDetails: sampleVisitLocationDetails,
    }),
    checks: [
      "Visit Confirmed",
      "campus tour is confirmed",
      "Wed, August 26 at 10:00 AM",
      "45 minutes",
      "contact details above",
      "742 Evergreen Terrace",
      "google.com/maps",
      "Apple Maps",
    ],
  },
  {
    filename: "scheduled-visit-day-before-reminder.html",
    html: buildScheduledVisitDayBeforeReminderHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows Waldorf School",
      stepTitle: "Campus tour",
      whenLabel: "Tue, September 29 at 10:00 AM",
      timezoneLabel: "Central Time",
      durationLabel: "45 minutes",
      locationDetails: sampleVisitLocationDetails,
      optionalLink: {
        label: "View apply dashboard",
        href: "https://trymudkitchen.com/school/rooted-meadows/apply/app-1",
      },
    }),
    checks: [
      "Visit Tomorrow",
      "See you tomorrow",
      "Campus tour",
      "View apply dashboard",
      "742 Evergreen Terrace",
      "Google Maps",
      "maps.apple.com",
    ],
  },
  {
    filename: "scheduled-visit-day-of-reminder.html",
    html: buildScheduledVisitDayOfReminderHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows Waldorf School",
      stepTitle: "Campus tour",
      whenLabel: "Tue, September 29 at 10:00 AM",
      timezoneLabel: "Central Time",
      durationLabel: "45 minutes",
      locationDetails: sampleVisitLocationDetails,
      optionalLink: {
        label: "View apply dashboard",
        href: "https://trymudkitchen.com/school/rooted-meadows/apply/app-1",
      },
    }),
    checks: [
      "Visit Today",
      "See you today",
      "Campus tour",
      "742 Evergreen Terrace",
      "google.com/maps",
      "Apple Maps",
    ],
  },
  {
    filename: "scheduled-visit-admin-weekly-digest.html",
    html: buildScheduledVisitAdminDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      digestKind: "weekly",
      scheduleAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/schedule?tab=visits",
      rows: [
        {
          whenLabel: "Tue, September 29 at 10:00 AM",
          stepTitle: "Campus tour",
          contactLabel: "Holly Evensen",
          bookingSourceLabel: "Post-submit",
        },
      ],
    }),
    checks: [
      "Upcoming visits this week",
      "Open schedule",
      "Campus tour",
    ],
  },
  {
    filename: "scheduled-visit-admin-day-before-digest.html",
    html: buildScheduledVisitAdminDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      digestKind: "day_before",
      scheduleAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/schedule?tab=visits",
      rows: [
        {
          whenLabel: "Tue, September 29 at 10:00 AM",
          stepTitle: "Family interview",
          contactLabel: "Jordan Lee",
          bookingSourceLabel: "Public",
        },
      ],
    }),
    checks: [
      "Visits scheduled for tomorrow",
      "Family interview",
      "Open schedule",
    ],
  },
  {
    filename: "scheduled-visit-admin-day-of-digest.html",
    html: buildScheduledVisitAdminDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      digestKind: "day_of",
      scheduleAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/schedule?tab=visits",
      rows: [
        {
          whenLabel: "Tue, September 29 at 10:00 AM",
          stepTitle: "Schedule shadow / observation days",
          contactLabel: "Holly Evensen",
          bookingSourceLabel: "Application",
        },
        {
          whenLabel: "Tue, September 29 at 2:00 PM",
          stepTitle: "Campus tour",
          contactLabel: "Jordan Lee",
          bookingSourceLabel: "Public",
        },
      ],
    }),
    checks: [
      "Visits scheduled for today",
      "shadow / observation",
      "Campus tour",
      "Open schedule",
    ],
  },
  {
    filename: "admin-staff-hours-weekly-digest.html",
    html: buildStaffHoursWeeklyAdminDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      weekLabel: "Mar 2, 2026 – Mar 7, 2026",
      staffHoursAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/my_school/staff_hours",
      staffRows: [
        {
          staffName: "Ms. Taylor Reyes",
          totalLabel: "32h 15m",
        },
        {
          staffName: "Julius Cecilia",
          totalLabel: "8h 30m",
        },
      ],
      staffSessionGroups: [
        {
          staffName: "Ms. Taylor Reyes",
          sessions: [
            {
              dateLabel: "Tuesday, March 3",
              timeLabel: "8:00 AM – 12:30 PM",
              durationLabel: "4h 30m",
            },
            {
              dateLabel: "Wednesday, March 4",
              timeLabel: "8:15 AM – 3:45 PM",
              durationLabel: "7h 30m",
            },
          ],
        },
        {
          staffName: "Julius Cecilia",
          sessions: [
            {
              dateLabel: "Thursday, March 5",
              timeLabel: "9:00 AM – 1:30 PM",
              durationLabel: "4h 30m",
            },
          ],
        },
      ],
    }),
    checks: [
      "Staff hours",
      "Weekly staff hours",
      "Hours by staff",
      "Completed sessions",
      "Open Staff hours",
      "Ms. Taylor Reyes",
      "32h 15m",
      "Tuesday, March 3",
      "Julius Cecilia",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "bulletin-published-parent.html",
    html: buildBulletinPublishedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      postTitle: "Picture day next Tuesday",
      audienceLabel: "School-wide",
      excerpt:
        "Students should wear their class colors and bring a labeled water bottle. Photos will be outdoors if weather permits.",
      attachmentCount: 2,
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/parent",
      publisherName: "Alex Admin",
    }),
    checks: [
      "New Announcement",
      "Picture day next Tuesday",
      "School-wide",
      "2 files",
      "Alex Admin",
      "View bulletin",
      "/school/rooted-meadows/parent",
    ],
  },
  {
    filename: "bulletin-published-teacher.html",
    html: buildBulletinPublishedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      postTitle: "Staff meeting moved to 3pm",
      audienceLabel: "Teachers only",
      excerpt: "We will review the field trip roster and carpool assignments.",
      attachmentCount: 0,
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/teacher",
      publisherName: "Julius Cecilia",
    }),
    checks: [
      "New Announcement",
      "Staff meeting moved to 3pm",
      "Teachers only",
      "View bulletin",
      "/school/rooted-meadows/teacher",
    ],
  },
  {
    filename: "teacher-parent-form-published.html",
    html: buildTeacherParentFormPublishedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      publisherName: "Ms. Taylor Reyes",
      formTitle: "Field Trip Permission Slip",
      dueDate: "2026-09-30",
      studentNames: ["Olivia Sparhawk", "Noah Sparhawk"],
      formUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/forms_documents?form=form-1",
    }),
    checks: [
      "Form to Sign",
      "Ms. Taylor Reyes",
      "Field Trip Permission Slip",
      "Olivia Sparhawk",
      "Sign form",
      "forms_documents?form=form-1",
    ],
  },
  {
    filename: "teacher-parent-form-response-signed.html",
    html: buildTeacherParentFormResponseSignedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      familyName: "Sparhawk Family",
      formTitle: "Field Trip Permission Slip",
      formUrl:
        "https://trymudkitchen.com/school/rooted-meadows/teacher/forms_documents?form=form-1",
    }),
    checks: [
      "Form Signed",
      "Sparhawk Family",
      "Field Trip Permission Slip",
      "View form",
      "teacher/forms_documents?form=form-1",
    ],
  },
  {
    filename: "admin-friday-branch-class-roster.html",
    html: buildFridayBranchClassRosterEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      className: "Nature Journaling",
      slotTime: "9:00 AM",
      location: "The Meadow",
      ageGroup: "K–3",
      teacher: "Ms. Rivera",
      blockLabel: "Fall Block",
      blockDateRange: "Sep 5 – Nov 21",
      sentAtLabel: "September 18, 2026 at 3:15 PM MDT",
      rows: [
        {
          studentName: "Autumn Evensen",
          familyName: "Evensen Family",
          grade: "3rd",
          statusLabel: "Signed up",
          familyEmail: "holly@example.com",
          familyPhone: "(555) 555-0101",
        },
        {
          studentName: "River Calvert",
          familyName: "Calvert Family",
          grade: "2nd",
          statusLabel: "Waitlisted",
          familyEmail: "hayley@example.com",
          familyPhone: "—",
        },
      ],
    }),
    checks: [
      "Class Roster",
      "Nature Journaling",
      "The Meadow",
      "Autumn Evensen",
      "holly@example.com",
      "Waitlisted",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "admin-friday-branch-enrollment.html",
    html: buildFridayBranchEnrollmentAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      className: "Nature Journaling",
      slotTime: "9:00 AM",
      blockLabel: "Fall Block",
      blockDateRange: "Sep 5 – Nov 21",
      studentName: "Autumn Evensen",
      familyName: "Evensen Family",
      guardianName: "Holly Evensen",
      guardianEmail: "holly@example.com",
      statusLabel: "Signed up",
      submittedAtLabel: "September 17, 2026 at 3:15 PM MDT",
      fridayBranchAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/my_school/friday_branch?class=class-1",
    }),
    checks: [
      "Program Sign-up",
      "Holly Evensen",
      "Autumn Evensen",
      "Nature Journaling",
      "9:00 AM",
      "View Friday Branch",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "committee-join-approved-parent.html",
    html: buildCommitteeJoinApprovedNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Farm Connection & Development Committee",
      memberName: "Holly Evensen",
      committeesUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/committees?committee=committee-1&tab=mine",
    }),
    checks: [
      "Committee Approved",
      "Your committee request was approved",
      "Holly Evensen",
      "Farm Connection",
      "Open committee",
      "Rooted Meadows Waldorf School",
      "/school/rooted-meadows/parent/committees",
    ],
  },
  {
    filename: "committee-join-approved-teacher.html",
    html: buildCommitteeJoinApprovedNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Farm Connection & Development Committee",
      memberName: "Ms. Taylor Reyes",
      committeesUrl:
        "https://trymudkitchen.com/school/rooted-meadows/teacher/committees?committee=committee-1&tab=mine",
    }),
    checks: [
      "Committee Approved",
      "Ms. Taylor Reyes",
      "Open committee",
      "/school/rooted-meadows/teacher/committees",
    ],
  },
  {
    filename: "committee-unread-workspace-digest-parent.html",
    html: buildCommitteeUnreadWorkspaceDigestEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      recipientPortal: "parent",
      totalUnread: 3,
      committees: [
        {
          committeeName: "Farm Connection & Development Committee",
          sectionLabels: ["Messages", "Tasks"],
          sectionPreviews: [
            {
              section: "messages",
              label: "Messages",
              preview: "School Admin: Reminder — farm work day this Saturday at 9am.",
            },
            {
              section: "tasks",
              label: "Tasks",
              preview: "Bring gloves for work day (due Oct 4, 2026)",
            },
          ],
          unreadCount: 2,
          workspaceUrl:
            "https://trymudkitchen.com/school/rooted-meadows/parent/committees?committee=committee-1&section=messages",
        },
      ],
    }),
    checks: [
      "Committee Updates",
      "Unread committee updates",
      "Messages",
      "Tasks",
      "farm work day",
      "Open committee",
    ],
  },
  {
    filename: "committee-unread-catchup-parent.html",
    html: buildCommitteeUnreadCatchUpEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      recipientPortal: "parent",
      totalUnread: 2,
      committees: [
        {
          committeeName: "Farm Connection & Development Committee",
          unreadCount: 2,
          senderName: "School Admin",
          preview: "Reminder: farm work day this Saturday at 9am.",
          messagesUrl:
            "https://trymudkitchen.com/school/rooted-meadows/parent/committees?committee=committee-1&section=messages",
        },
      ],
    }),
    checks: [
      "Committee Messages",
      "Unread committee messages",
      "Farm Connection",
      "View messages",
      "School Admin",
    ],
  },
  {
    filename: "committee-daily-digest-member.html",
    html: buildCommitteeDailyDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      recipientName: "Holly Evensen",
      recipientKind: "member",
      committeesUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/committees?tab=mine",
      committees: [
        {
          committeeName: "Farm Connection & Development Committee",
          categories: [
            {
              category: "Tasks",
              items: [
                {
                  title: "Order compost",
                  actionLabel: "Added",
                  details: ["Status: Open", "Friday, September 26, 2026"],
                  actorName: "Ms. Taylor Reyes",
                  occurredAtLabel: "Yesterday at 3:15 PM",
                },
              ],
              truncatedCount: 0,
            },
            {
              category: "Messages",
              items: [
                {
                  title: "Can someone cover setup?",
                  actionLabel: "Posted",
                  details: [],
                  actorName: "Holly Evensen",
                  occurredAtLabel: "Today at 8:12 AM",
                },
              ],
              truncatedCount: 0,
            },
          ],
        },
      ],
    }),
    checks: [
      "Committee Update",
      "Today's committee activity",
      "Holly Evensen",
      "Farm Connection",
      "Tasks",
      "Messages",
      "Order compost",
      "Can someone cover setup?",
      "By Ms. Taylor Reyes",
      "Open committees",
    ],
  },
  {
    filename: "committee-daily-digest-member-multi.html",
    html: buildCommitteeDailyDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      recipientName: "Holly Evensen",
      recipientKind: "member",
      committeesUrl:
        "https://trymudkitchen.com/school/rooted-meadows/parent/committees?tab=mine",
      committees: [
        {
          committeeName: "Farm Connection & Development Committee",
          categories: [
            {
              category: "Tasks",
              items: [
                {
                  title: "Order compost",
                  actionLabel: "Added",
                  details: ["Status: Open", "Friday, September 26, 2026"],
                  actorName: "Ms. Taylor Reyes",
                  occurredAtLabel: "Yesterday at 3:15 PM",
                },
              ],
              truncatedCount: 0,
            },
            {
              category: "Messages",
              items: [
                {
                  title: "Can someone cover setup?",
                  actionLabel: "Posted",
                  details: [],
                  actorName: "Holly Evensen",
                  occurredAtLabel: "Today at 8:12 AM",
                },
              ],
              truncatedCount: 0,
            },
          ],
        },
        {
          committeeName: "Garden Committee",
          categories: [
            {
              category: "Calendar",
              items: [
                {
                  title: "Fall planting day",
                  actionLabel: "Added",
                  details: [
                    "Saturday, September 27, 2026",
                    "Time: 10:00 AM",
                    "Location: School garden",
                  ],
                  actorName: "Julius Cecilia",
                  occurredAtLabel: "Yesterday at 4:30 PM",
                },
              ],
              truncatedCount: 0,
            },
            {
              category: "Members",
              items: [
                {
                  title: "Holly Evensen",
                  actionLabel: "Invited",
                  details: ["Member"],
                  actorName: "Julius Cecilia",
                  occurredAtLabel: "Yesterday at 2:40 PM",
                },
              ],
              truncatedCount: 0,
            },
          ],
        },
      ],
    }),
    checks: [
      "Committee Update",
      "Rooted Meadows Waldorf School",
      "Holly Evensen",
      "Farm Connection",
      "Garden Committee",
      "Tasks",
      "Messages",
      "Calendar",
      "Members",
      "Order compost",
      "Can someone cover setup?",
      "Fall planting day",
      "Open committees",
    ],
  },
  {
    filename: "committee-daily-digest-admin.html",
    html: buildCommitteeDailyDigestHtml({
      schoolName: "Rooted Meadows Waldorf School",
      recipientKind: "admin",
      committeesUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/committees",
      committees: [
        {
          committeeName: "Farm Connection & Development Committee",
          categories: [
            {
              category: "Members",
              items: [
                {
                  title: "Holly Evensen",
                  actionLabel: "Invited",
                  details: ["Member"],
                  actorName: "Julius Cecilia",
                  occurredAtLabel: "Yesterday at 2:40 PM",
                },
              ],
              truncatedCount: 0,
            },
            {
              category: "Calendar",
              items: [
                {
                  title: "Harvest festival planning meeting",
                  actionLabel: "Added",
                  details: [
                    "Saturday, September 27, 2026",
                    "Time: 9:00 AM",
                    "Location: Main hall",
                  ],
                  actorName: "Ms. Taylor Reyes",
                  occurredAtLabel: "Yesterday at 3:15 PM",
                },
              ],
              truncatedCount: 0,
            },
          ],
        },
      ],
    }),
    checks: [
      "Committee Update",
      "Rooted Meadows Waldorf School",
      "Members",
      "Calendar",
      "Holly Evensen",
      "Harvest festival planning meeting",
      "Location: Main hall",
      "Open committees",
      "/school/rooted-meadows/admin/committees",
    ],
  },
  {
    filename: "admin-committee-join-request.html",
    html: buildCommitteeJoinRequestAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Farm Connection & Development Committee",
      guardianName: "Holly Evensen",
      guardianEmail: "holly@example.com",
      preferredDutyRoleTitle: "Community Outreach Lead",
      grade: "3rd",
      note: "Farm to table nutritionist and owner of regenerative farm",
      submittedAtLabel: "September 10, 2026 at 3:15 PM MDT",
      committeesAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/committees",
    }),
    checks: [
      "Committee Join Request",
      "Holly Evensen",
      "Farm Connection",
      "Community Outreach Lead",
      "Review request",
      "Rooted Meadows Waldorf School",
    ],
  },
  {
    filename: "free-tool-plan.html",
    html: buildFreeToolPlanHtml({
      name: "Jane Smith",
      toolName: "Tuition Planner",
      toolPath: "/tuition-planner",
      lines: [
        "Tuition per student: $9,500 / year",
        "Students needed to break even: 14",
        "",
        "Biggest lever: fill the 3 open seats in the upper group.",
      ],
    }),
    checks: ["Your Results", "Tuition Planner", "Students needed to break even: 14", "Open the tool again"],
  },
  {
    filename: "public-support-request.html",
    html: buildPublicSupportRequestConfirmationHtml({ name: "Jane Smith" }),
    checks: ["Support Request Received", "Jane", "Book a Demo"],
  },
  {
    filename: "public-support-resolved.html",
    html: buildPublicSupportRequestResolvedHtml({
      name: "Jane Smith",
      topic: "billing",
      message: "We turned on autopay reminders for your school. Families will see them 3 days before each charge.",
    }),
    checks: ["Jane", "autopay reminders"],
  },
  {
    filename: "admin-support-request.html",
    html: buildAdminSupportRequestConfirmationHtml({
      submitterEmail: "director@rootedmeadows.org",
      schoolName: "Rooted Meadows Waldorf School",
      topic: "billing",
    }),
    checks: ["Rooted Meadows Waldorf School"],
  },
  {
    filename: "admin-support-resolved.html",
    html: buildAdminSupportRequestResolvedHtml({
      submitterEmail: "director@rootedmeadows.org",
      schoolName: "Rooted Meadows Waldorf School",
      topic: "billing",
      message: "The late fee now starts 5 days after the due date, as you asked.",
    }),
    checks: ["Rooted Meadows Waldorf School", "late fee now starts 5 days"],
  },
  {
    filename: "admin-stripe-payments-ready.html",
    html: buildStripePaymentsReadyHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentsAdminUrl: "https://trymudkitchen.com/school/rooted-meadows/admin/finances",
    }),
    checks: ["Rooted Meadows Waldorf School", "/school/rooted-meadows/admin/finances"],
  },
  {
    filename: "tuition-invoice.html",
    html: buildTuitionInvoiceHtml({
      familyName: "Evensen Family",
      schoolName: "Rooted Meadows Waldorf School",
      chargeLabel: "January tuition",
      amountDue: "$1,250.00",
      dueDate: "2027-01-05",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      studentName: "Maya Evensen",
    }),
    checks: ["Tuition Invoice", "Evensen Family", "January tuition", "$1,250.00", "Maya Evensen", "View and pay"],
  },
  {
    filename: "tuition-invoice-custom.html",
    html: buildTuitionInvoiceHtml({
      familyName: "Evensen Family",
      schoolName: "Rooted Meadows Waldorf School",
      chargeLabel: "Spring field trip",
      amountDue: "$85.00",
      dueDate: "2027-03-01",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      description: "Bus and entry to the Thinkery for the whole class.\nLunch is packed from home.",
      customInvoice: true,
    }),
    checks: ["Invoice", "Spring field trip", "$85.00", "Bus and entry to the Thinkery"],
  },
  {
    filename: "tuition-autopay-failed.html",
    html: buildTuitionAutopayFailedHtml({
      familyName: "Evensen Family",
      schoolName: "Rooted Meadows Waldorf School",
      chargeLabel: "January tuition",
      amountDue: "$1,250.00",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      errorMessage: "Your card was declined.",
    }),
    checks: ["January tuition", "$1,250.00", "Your card was declined."],
  },
  {
    filename: "tuition-ach-settlement-failed.html",
    html: buildTuitionAchSettlementFailedHtml({
      name: "Holly Evensen",
      schoolName: "Rooted Meadows Waldorf School",
      billingUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/billing",
      chargeLabel: "January tuition",
      amountCents: 125000,
      settlementFailure: true,
      chargeReopened: true,
    }),
    checks: ["January tuition", "$1,250.00"],
  },
  {
    filename: "admin-tuition-payment-failed.html",
    html: buildTuitionPaymentFailedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      payerLabel: "Holly Evensen",
      studentName: "Maya Evensen",
      chargeLabel: "January tuition",
      amountCents: 125000,
      settlementFailure: true,
      chargeReopened: true,
      familyEmailSent: true,
      financesAdminUrl: "https://trymudkitchen.com/school/rooted-meadows/admin/finances",
    }),
    checks: ["Holly Evensen", "January tuition", "$1,250.00"],
  },
  {
    filename: "admin-staff-hours-adjustment-requested.html",
    html: buildStaffHoursAdjustmentRequestedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      staffName: "Taylor Reyes",
      dateLabel: "Tuesday, Dec 9",
      proposedLabel: "8:00 AM – 3:30 PM (7h 30m), was 8:00 AM – 2:30 PM",
      note: "Stayed for parent pickup after the field trip.",
      reviewUrl: "https://trymudkitchen.com/school/rooted-meadows/admin/staff-hours",
    }),
    checks: ["Taylor Reyes adjusted their hours.", "Tuesday, Dec 9", "Stayed for parent pickup", "Review adjustment"],
  },
  {
    filename: "staff-hours-adjustment-approved.html",
    html: buildStaffHoursAdjustmentReviewedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      dateLabel: "Tuesday, Dec 9",
      approved: true,
      hoursUrl: "https://trymudkitchen.com/school/rooted-meadows/teacher/my-hours",
    }),
    checks: ["were approved", "View My Hours"],
  },
  {
    filename: "staff-hours-adjustment-denied.html",
    html: buildStaffHoursAdjustmentReviewedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      dateLabel: "Tuesday, Dec 9",
      approved: false,
      hoursUrl: "https://trymudkitchen.com/school/rooted-meadows/teacher/my-hours",
    }),
    checks: ["were not approved", "are unchanged"],
  },
  {
    filename: "admin-bulletin-submission.html",
    html: buildBulletinSubmissionAdminHtml({
      schoolName: "Rooted Meadows Waldorf School",
      authorName: "Holly Evensen",
      authorRole: "Parent",
      postTitle: "Lost and found: blue rain jacket",
      excerpt: "Left on the playground Friday afternoon. Size 8, has a name tag inside.",
      attachmentCount: 1,
      reviewUrl: "https://trymudkitchen.com/school/rooted-meadows/admin/bulletin",
    }),
    checks: ["Holly Evensen (Parent)", "Lost and found: blue rain jacket", "1 attachment included.", "Review post"],
  },
  {
    filename: "bulletin-submission-published.html",
    html: buildBulletinSubmissionReviewedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      postTitle: "Lost and found: blue rain jacket",
      outcome: "published",
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/bulletin",
    }),
    checks: ["Your bulletin post is live.", "View the bulletin"],
  },
  {
    filename: "bulletin-submission-scheduled.html",
    html: buildBulletinSubmissionReviewedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      postTitle: "Lost and found: blue rain jacket",
      outcome: "scheduled",
      publishLabel: "Tuesday, Dec 16",
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/bulletin",
    }),
    checks: ["Your bulletin post was approved.", "Tuesday, Dec 16"],
  },
  {
    filename: "bulletin-submission-declined.html",
    html: buildBulletinSubmissionReviewedHtml({
      schoolName: "Rooted Meadows Waldorf School",
      postTitle: "Bake sale flyer",
      outcome: "declined",
      declineReason: "We already have a bake sale post up this week.",
      portalUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/bulletin",
    }),
    checks: ["Note from the school", "See your posts"],
  },
  {
    filename: "newsletter-published.html",
    html: buildNewsletterPublishedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      editionTitle: "Winter Spiral Walk",
      weekLabel: "Week of December 15",
      newsletterUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/newsletters",
    }),
    checks: ["Winter Spiral Walk", "Read newsletter"],
  },
  {
    filename: "gallery-photos-uploaded.html",
    html: buildGalleryPhotosUploadedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      uploaderName: "Ms. Taylor Reyes",
      photoCount: 12,
      photoDateLabel: "Friday, December 12",
      photosUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/photos",
    }),
    checks: ["Ms. Taylor Reyes", "View photos"],
  },
  {
    filename: "classroom-signup-reminder.html",
    html: buildClassroomSignupReminderEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      teacherName: "Ms. Taylor Reyes",
      signupTitle: "Winter festival volunteers",
      message: "We still need two helpers for the lantern table.",
      deadlineLabel: "Friday, December 19",
      signupUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/signups",
    }),
    checks: ["Winter festival volunteers", "two helpers for the lantern table", "Sign up"],
  },
  {
    filename: "student-document-shared.html",
    html: buildStudentDocumentSharedEmailHtml({
      schoolName: "Rooted Meadows Waldorf School",
      studentFirstName: "Maya",
      documentTitle: "Fall progress report",
      categoryLabel: "Progress report",
      sharedByName: "Ms. Taylor Reyes",
      documentUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/children",
    }),
    checks: ["Maya", "Fall progress report", "Open document"],
  },
  {
    filename: "committee-message-posted.html",
    html: buildCommitteeMessagePostedNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Harvest Festival Committee",
      senderName: "Holly Evensen",
      messagePreview: "Can someone bring a second folding table on Saturday?",
      messagesUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/committees",
    }),
    checks: ["Harvest Festival Committee", "Holly Evensen", "second folding table"],
  },
  {
    filename: "committee-task-assigned.html",
    html: buildCommitteeTaskAssignedNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Harvest Festival Committee",
      taskTitle: "Order pumpkins for the patch",
      dueDateLabel: "October 3",
      assignerName: "Holly Evensen",
      tasksUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/committees",
    }),
    checks: ["Order pumpkins for the patch", "October 3"],
  },
  {
    filename: "committee-workspace-update.html",
    html: buildCommitteeWorkspaceUpdateNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      committeeName: "Harvest Festival Committee",
      updateTitle: "New volunteer schedule",
      updateSummary: "The setup crew now starts at 8 AM instead of 9.",
      workspaceUrl: "https://trymudkitchen.com/school/rooted-meadows/parent/committees",
    }),
    checks: ["New volunteer schedule", "setup crew now starts at 8 AM"],
  },
  {
    filename: "supabase-magic-link-otp.html",
    includeUnsubscribeFooter: false,
    html: buildSupabaseMagicLinkOtpHtml(sampleToken, previewSiteUrl),
    checks: [
      "Sign In",
      "Your sign-in code to continue",
      sampleToken,
      previewSiteLogoPath,
    ],
  },
  {
    filename: "supabase-confirm-signup-otp.html",
    includeUnsubscribeFooter: false,
    html: buildSupabaseConfirmSignupOtpHtml(sampleToken, previewSiteUrl),
    checks: [
      "Verify Email",
      "Confirm your email",
      sampleToken,
      previewSiteLogoPath,
    ],
  },
];

for (const preview of previews) {
  const includesUnsubscribeFooter = preview.includeUnsubscribeFooter !== false;
  const htmlForFile = includesUnsubscribeFooter
    ? appendUnsubscribeFooter(preview.html, PREVIEW_RECIPIENT_EMAIL)
    : preview.html;

  writeFileSync(join(outDir, preview.filename), htmlForFile, "utf8");

  const checks = [...preview.checks];
  if (includesUnsubscribeFooter && process.env.EMAIL_UNSUBSCRIBE_SECRET) {
    checks.push("Unsubscribe from non-essential emails");
  }

  for (const check of checks) {
    if (!htmlForFile.includes(check)) {
      throw new Error(`${preview.filename} missing expected content: ${check}`);
    }
  }

  assertGardenEmail(htmlForFile, preview.filename);

  console.log(`✓ ${preview.filename}`);
}

assertGardenEmail(supabaseMagicLinkExport, "magic-link.html");
assertGardenEmail(supabaseConfirmSignupExport, "confirm-signup.html");
assertSupabaseDashboardExport(supabaseMagicLinkExport, "magic-link.html");
assertSupabaseDashboardExport(supabaseConfirmSignupExport, "confirm-signup.html");

if (!supabaseMagicLinkExport.includes("{{ .Token }}")) {
  throw new Error("magic-link.html export missing {{ .Token }}");
}
if (!supabaseConfirmSignupExport.includes("{{ .Token }}")) {
  throw new Error("confirm-signup.html export missing {{ .Token }}");
}

console.log("✓ supabase/email-templates/magic-link.html");
console.log("✓ supabase/email-templates/confirm-signup.html");
console.log("✓ supabase/email-templates/subjects.txt");
writeEmailPreviewGallery(
  outDir,
  previews.map((preview) => preview.filename),
);
console.log("✓ index.html (gallery of every email)");
console.log(`\nPreview files written to ${outDir}`);
console.log(`Open ${join(outDir, "index.html")} to see them all.`);

if (!process.env.EMAIL_UNSUBSCRIBE_SECRET) {
  console.warn(
    "EMAIL_UNSUBSCRIBE_SECRET not set; unsubscribe footer omitted from previews",
  );
}
