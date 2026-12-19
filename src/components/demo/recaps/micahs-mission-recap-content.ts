/**
 * Copy for Micah's Mission's meeting recap (the last step of `/demo/micahs-mission-tour`, and
 * the PDF at /demo/micahs-mission-tour/recap), from Julius's notes on the Dec 18 2026 meeting
 * with Dr. Em. Prices are NOT here: the page reads them from src/lib/marketing/pricing.ts so
 * they stay in step with /pricing.
 *
 * Anything MudKitchen doesn't do yet (skills tracking, one text, Sponsor a Student) is said in
 * the future tense: "we'll build", "we'll add". Committees and volunteer signups are shipped.
 * After changing this copy, re-run `npm run export:recap-pdf` so the PDF matches.
 */

export const RECAP_META = {
  eyebrow: "Micah’s Mission × MudKitchen · Dec 18, 2026",
  lead: "What we heard, and",
  accent: "how we’d help",
  intro: "Our conversation on one page, and the plan we’d start Micah’s on.",
  columnHeard: "In your words",
  columnHelps: "What MudKitchen does",
};

export type RecapRow = { id: string; heard: string; helps: string };

export const RECAP_ROWS: RecapRow[] = [
  {
    id: "paper",
    heard: "Applications and registration packets are on paper. When you travel, teachers have to find the files.",
    helps:
      "Each program gets its own application link. Fees are paid online, and contracts and liability forms are signed electronically and filed to each family.",
  },
  {
    id: "tuition",
    heard: "Tuition comes by check, cash, Venmo and PayPal, with invoices made by hand and no autopay.",
    helps:
      "Card or bank through Stripe, with autopay, reminders and late fees. Checks and cash are recorded too, and we take no cut of tuition.",
  },
  {
    id: "binders",
    heard: "Progress, absences and grades live in teachers’ binders, so transcripts and the Impact Report are slow.",
    helps:
      "Attendance from roll call is on record for every student, and we’ll build skills tracking with you that feeds your transcripts and Impact Report.",
  },
  {
    id: "groupme",
    heard: "Day-to-day messages run through GroupMe and personal phones.",
    helps:
      "Messages, announcements, newsletters, a shared calendar and class photos, all in one place, and we’ll add one text to every family.",
  },
  {
    id: "help",
    heard: "You’d like your oldest to help from home with invoices, acceptance letters and emails.",
    helps: "Everything is online and you choose who sees what, so help never needs the filing cabinet.",
  },
  {
    id: "sponsor",
    heard: "Sponsor a Student is in the works.",
    helps: "We’ll build Sponsor a Student with you, so sponsor amounts come straight off each family’s bill.",
  },
];

export type RecapPortal = { id: "admin" | "teacher" | "family"; title: string; items: string[] };

/** Shipped only (see src/data/outreach/mudkitchen-capabilities.ts); seven each keeps the cards even. */
export const RECAP_PORTALS: RecapPortal[] = [
  {
    id: "admin",
    title: "School admin",
    items: [
      "Applications, tours and enrollment",
      "Tuition plans, autopay and discounts",
      "Finances: every payment in one place",
      "Student and family records",
      "Messages, announcements and newsletters",
      "Committees and volunteer signups",
      "Permissions: who sees what",
    ],
  },
  {
    id: "teacher",
    title: "Teachers",
    items: [
      "Their students and classrooms",
      "Roll call in a few taps",
      "Clock in and out; you approve changes",
      "Messages with families",
      "Class photos for families",
      "The school calendar",
      "Forms, documents and classroom signups",
    ],
  },
  {
    id: "family",
    title: "Families",
    items: [
      "Apply, sign forms and pay tuition",
      "Autopay, payment plans and billing history",
      "Their child’s info, attendance and pickup",
      "Check-in and pickup alerts",
      "Messages, announcements and newsletters",
      "The calendar and class photos",
      "Volunteer signups",
    ],
  },
];

export const RECAP_PORTALS_FOOTER = "On the web, and in the iPhone and Android app.";

/** About 95 students puts Micah's in the 61–120 size. */
export const RECAP_STUDENTS = 95;

export const RECAP_PLAN_TERMS = [
  "Month to month",
  "No annual contract",
  "No cancellation fee",
];

/** One line per plan in the compare row. */
export const RECAP_PLAN_BLURBS = {
  starter: "Inquiries, tours and applications",
  plus: "Run the whole school in one place",
  premium: "Plus, with our team doing the busywork",
} as const;

export const RECAP_PLUS_INCLUDES = [
  "Online applications, tours and application fees",
  "Enrollment checklists and e-signed agreements",
  "Student and family records",
  "Tuition, autopay, payment plans and late fees",
  "Finances: every payment in one place",
  "Messages, announcements, calendar, photos and newsletters",
  "Attendance and pickup",
  "Staff portal, app and time clock",
  "Classrooms, committees and volunteer signups",
  "The full app for families, staff and admins",
  "Guided setup and data import",
  "Your school website, built for you",
];

export const RECAP_PREMIUM_EXTRAS = [
  "Same-business-day replies and a direct line to us",
  "Website edits done for you, as many as you need",
  "Staff training for your teachers",
  "A full data migration: we move your families, students and records in",
];

export const RECAP_WEBSITE = {
  title: "Your website, always up to date",
  body: "We build it as part of Plus. Step 1 of your MudKitchen tour is the first draft, made from your Impact Report. Send any change, even daily, and it’s done within 1–2 business days.",
};
