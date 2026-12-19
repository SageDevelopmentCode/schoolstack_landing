import type { DemoPhoneScreen, DemoWalkthroughStep } from "./shared";

/**
 * Micah's Mission School's product tour (`/demo/micahs-mission-tour`), retold after the
 * Dec 18 2026 meeting with Dr. Em around what she said she needs: applications, registration,
 * student records and the Impact Report all come off paper; tuition paid by checks, cash,
 * Venmo and PayPal moves to card, bank and autopay; teacher hours and transcripts stop meaning
 * paperwork and the file room; one text reaches every family; and everyone is on one platform.
 * It still follows how Micah's runs: three programs (and dyslexia support), a Mississippi
 * homeschool step at enrollment, $5,000 semesters, Sponsor a Student, skills and Student
 * Summaries, the fundraisers and the faith-filled school day.
 *
 * Ten steps are concepts (`preview: "concept"`): new features we'd build for Micah's,
 * labelled as concepts in the frame. Everything else is the real product. The phone steps are
 * real screenshots of the MudKitchen app set up as Micah's on a local test school with
 * fictional families (scripts/seed-micahs-mission-showcase-local.ts).
 *
 * Since we've already met, the tour ends on a meeting recap (`preview: "recap"`, in
 * src/components/demo/recaps) instead of a booking step: what we heard, how MudKitchen helps,
 * and her founding Plus price.
 */
const APP = (name: string) => `/images/demo/micahsmissionschool/app/${name}.webp`;

const PARENT_SCREENS: DemoPhoneScreen[] = [
  { src: APP("parent-home"), title: "Home", alt: "Micah's Mission's family app home screen, with messages, bulletins and what's next" },
  { src: APP("parent-calendar"), title: "Calendar", alt: "Micah's calendar in the family app, with weekly chapel and the Christmas program" },
  { src: APP("parent-event"), title: "Christmas program", alt: "The Christmas program event in the family app" },
  { src: APP("parent-messages"), title: "Messages", alt: "Messages with a Micah's teacher in the family app" },
  { src: APP("parent-photos"), title: "Photos", alt: "Class photos in the family app" },
  { src: APP("parent-billing"), title: "Tuition", alt: "Semester tuition and payments in the family app" },
  { src: APP("parent-committees"), title: "Committees", alt: "Micah's committees in the family app: Fundraising, Chapel & Camp and more" },
];

const TEACHER_SCREENS: DemoPhoneScreen[] = [
  { src: APP("teacher-home"), title: "Today", alt: "A Micah's teacher's home screen in the staff app" },
  { src: APP("teacher-attendance"), title: "Roll call", alt: "Roll call in the staff app" },
  { src: APP("teacher-students"), title: "My students", alt: "A teacher's student list in the staff app" },
  { src: APP("teacher-photos"), title: "Class photos", alt: "Class photos in the staff app" },
  { src: APP("teacher-messages"), title: "Messages", alt: "A teacher's message threads with families in the staff app" },
  { src: APP("teacher-hours"), title: "My hours", alt: "A teacher's clocked hours in the staff app" },
];

const ADMIN_SCREENS: DemoPhoneScreen[] = [
  { src: APP("admin-dashboard"), title: "Dashboard", alt: "Micah's admin dashboard in the app" },
  { src: APP("admin-admissions"), title: "Applications", alt: "Applications and enrollments in the admin app" },
  { src: APP("admin-submission"), title: "A family", alt: "One family's application in the admin app, with Accept and Decline" },
  { src: APP("admin-messages"), title: "Messages", alt: "Messages in the admin app" },
  { src: APP("admin-bulletin"), title: "Bulletin", alt: "Micah's bulletin posts in the admin app" },
  { src: APP("admin-schedule"), title: "Schedule", alt: "Micah's schedule in the admin app" },
  { src: APP("admin-staff"), title: "Staff", alt: "Micah's staff list in the admin app" },
];

export const micahsMissionTourWalkthrough: DemoWalkthroughStep[] = [
  {
    id: "discover",
    title: "Your website, in your own words",
    description: "Built from your Impact Report: harbor blue, the gold sailboat and your numbers. Every step after this lives on the same platform.",
    icon: "globe",
    scrollTarget: "top",
  },
  {
    id: "inquire",
    title: "Applications, off paper",
    description: "Families apply online for any program and tell you how their child learns. No packet to print, mail or file.",
    icon: "clipboardList",
    scrollTarget: "form",
  },
  {
    id: "view-lead",
    title: "Every application in one place",
    description: "Each application lands in your admin with the program and the family's note. Nothing to file, nothing misplaced.",
    preview: "admin",
    initialAdmissionsTab: "submissions",
    animateNewSubmission: true,
    icon: "layoutDashboard",
  },
  {
    id: "send-application-link",
    title: "Accept, and registration starts",
    description: "Accept the family and their registration checklist goes out. No forms to send home.",
    preview: "admin",
    icon: "link",
    initialSelectedLeadId: "l0",
    autoSendEnrollmentLink: true,
  },
  {
    id: "parent-enrollment",
    title: "Registration forms, signed online",
    description: "Forms, the enrollment agreement, the Mississippi homeschool step and the fee, in one checklist. Nothing to scan or file.",
    preview: "parent",
    initialParentTab: "enrollment",
    interactivePayment: true,
    tryThis: "When the fee comes up, tap Pay.",
    icon: "clipboardCheck",
  },
  {
    id: "parent-pays-tuition",
    title: "Tuition, without chasing payments",
    description: "Families pay Fall and Spring by card or bank, or turn on autopay. No invoices to send, no checks to chase.",
    talkingPoint:
      "Instead of checks, cash, Venmo and PayPal, every family pays the same way, and autopay takes it on the due date. A check someone still hands you is recorded in the same ledger.",
    preview: "parent",
    initialParentTab: "billing",
    icon: "creditCard",
  },
  {
    id: "sponsor-tuition-admin",
    title: "Sponsor a Student, straight to the bill",
    description: "Apply a sponsor's gift to a student's semester, and the family owes only the rest.",
    preview: "concept",
    concept: "sponsor-tuition-admin",
    conceptRole: "admin",
    icon: "heart",
  },
  {
    id: "sponsor-tuition-parent",
    title: "What a sponsored family sees",
    description: "The sponsor's share on the bill, and one balance left to pay.",
    preview: "concept",
    concept: "sponsor-tuition-parent",
    conceptRole: "parent",
    icon: "creditCard",
  },
  {
    id: "admin-tuition",
    title: "Who's paid, without a spreadsheet",
    description: "Card, bank, check and cash in one ledger: who has paid this semester, who's sponsored, who needs a nudge.",
    preview: "admin",
    initialAdminPage: "myschool",
    initialMySchoolTab: "tuition",
    tryThis: "Open Whitfield, then Schedule, and tap Mark paid to record a check.",
    icon: "badgePercent",
  },
  {
    id: "learning-profile",
    title: "Every child's file, off the shelf",
    description: "How each student learns best and the supports that help, online for staff instead of in a paper file.",
    preview: "concept",
    concept: "learning-profile",
    conceptRole: "teacher",
    icon: "users",
  },
  {
    id: "skills-tracker",
    title: "Mark skills as you teach",
    description: "Tap a status on the phone, and every mark is saved for reports. No paper checklists.",
    preview: "concept",
    concept: "skills-tracker",
    conceptRole: "teacher",
    tryThis: "Tap Josiah, then ELA, then a skill, and mark it.",
    icon: "clipboardCheck",
  },
  {
    id: "student-summary",
    title: "Student Summaries, built for you",
    description: "Your Student Summary format, filled in from what teachers marked. Nothing to re-type into Canva.",
    preview: "concept",
    concept: "student-summary",
    conceptRole: "admin",
    icon: "clipboardList",
  },
  {
    id: "education-plan",
    title: "Education plans that update themselves",
    description: "Goals linked to skills, supports saved once, signed online.",
    preview: "concept",
    concept: "education-plan",
    conceptRole: "admin",
    icon: "clipboardCheck",
  },
  {
    id: "teacher-hours",
    title: "Teacher hours, off the timesheet",
    description: "Teachers clock in and out on their phone, you approve changes, and each person's totals are ready for payroll.",
    preview: "teacher",
    initialTeacherTab: "hours",
    icon: "clipboardList",
  },
  {
    id: "homeschool-records",
    title: "Records and transcripts, on file",
    description: "Certificates, days attended, portfolios and transcripts, ready without a trip to the file room.",
    preview: "concept",
    concept: "homeschool-records",
    conceptRole: "admin",
    tryThis: "Open a high schooler, then Transcript, then Generate transcript.",
    icon: "clipboardCheck",
  },
  {
    id: "committees",
    title: "The Fundraising Committee",
    description: "Parents and Mr. Dee plan the golf tournament and horse show with tasks, dates and messages.",
    preview: "admin",
    initialAdminPage: "committees",
    tryThis: "Open a task and move it along.",
    icon: "users",
  },
  {
    id: "fundraiser-events",
    title: "Fundraisers with sponsors",
    description: "Every fundraiser's sponsors, tiers and goal, in one place.",
    preview: "concept",
    concept: "fundraiser-events",
    conceptRole: "admin",
    tryThis: "Open the golf tournament and add a sponsor.",
    icon: "badgePercent",
  },
  {
    id: "impact-dashboard",
    title: "Your Impact Report, counted for you",
    description: "Growth, mastery and milestones counted from your records, not tallied from paper. Ready for Canva.",
    preview: "concept",
    concept: "impact-dashboard",
    conceptRole: "admin",
    tryThis: "Switch the year, or open How we got this on a chart.",
    icon: "layoutDashboard",
  },
  {
    id: "teacher-messages",
    title: "Teachers and families, in one thread",
    description: "Notes about the day go straight from the teacher to each family.",
    preview: "teacher",
    initialTeacherTab: "messages",
    icon: "messageCircle",
  },
  {
    id: "mass-text",
    title: "One text to every family",
    description: "Pick all families, a program or a committee, write once, and it goes out as a text.",
    preview: "concept",
    concept: "mass-text",
    conceptRole: "admin",
    tryThis: "Pick a program, start from a template, then Send text.",
    icon: "messageCircle",
  },
  {
    id: "family-app",
    title: "One app for families",
    description: "Calendar, messages, photos, forms and tuition in one app, instead of paper, email and Venmo.",
    preview: "phone",
    phoneApp: "parent",
    phoneScreens: PARENT_SCREENS,
    icon: "smartphone",
  },
  {
    id: "teacher-app",
    title: "One app for teachers",
    description: "Teachers take roll, clock their hours, share photos and message families, without a laptop or a timesheet.",
    preview: "phone",
    phoneApp: "teacher",
    phoneScreens: TEACHER_SCREENS,
    icon: "smartphone",
  },
  {
    id: "admin-app",
    title: "Everyone, on one platform",
    description: "Applications, records, tuition, hours and messages in one place, and on your phone wherever you are.",
    preview: "phone",
    phoneApp: "admin",
    phoneScreens: ADMIN_SCREENS,
    phoneStoreBadges: true,
    icon: "heart",
  },
  {
    id: "meeting-recap",
    title: "What we heard, and your plan",
    description: "Your pains, how MudKitchen helps, and the founding price for Micah's.",
    preview: "recap",
    icon: "heart",
  },
];
