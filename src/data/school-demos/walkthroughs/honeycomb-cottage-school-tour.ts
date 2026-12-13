import type { DemoPhoneScreen, DemoWalkthroughStep } from "./shared";

/**
 * Honeycomb Cottage School's product tour (`/demo/honeycomb-tour`): shared with the school by a
 * friend, so there are no booking shortcuts or snapshot links; it ends on the same "Ready for
 * next steps?" step as the outreach demos. Steps follow how Honeycomb runs: the registration
 * questionnaire and waiting lists, a one-year commitment with a six-week trial, $320 on the 1st,
 * festivals, Treasuring Childhood evenings, the weekly Home Lesson and the parent volunteers.
 * The phone steps are real screenshots of the MudKitchen app, set up as Honeycomb on a local
 * test school with fictional families (scripts/seed-honeycomb-showcase-local.ts).
 */
const APP = (name: string) => `/images/demo/honeycombcottageschool/app/${name}.webp`;

const PARENT_SCREENS: DemoPhoneScreen[] = [
  {
    src: APP("parent-home"),
    title: "Home",
    alt: "Honeycomb Cottage School's family app home screen, with new messages, bulletins and the Home Lesson",
  },
  {
    src: APP("parent-calendar"),
    title: "Calendar",
    alt: "Honeycomb's calendar in the family app, with the Winter Faire on December 17",
  },
  {
    src: APP("parent-event"),
    title: "Winter Faire",
    alt: "The Advent Winter Faire event in the family app: Thursday, December 17, 9:00 AM to 1:30 PM in the cottage",
  },
  {
    src: APP("parent-newsletters"),
    title: "Home Lesson",
    alt: "The Home Lesson newsletter in the family app",
  },
  {
    src: APP("parent-photos"),
    title: "Photos",
    alt: "Class photos in the family app",
  },
  {
    src: APP("parent-messages"),
    title: "Messages",
    alt: "Messages with a Honeycomb teacher in the family app",
  },
  {
    src: APP("parent-billing"),
    title: "Tuition",
    alt: "Tuition and payments in the family app",
  },
];

const VOLUNTEER_SCREENS: DemoPhoneScreen[] = [
  {
    src: APP("parent-committees"),
    title: "Committees",
    alt: "Honeycomb's committees in the family app: Festival Committee, Play Yard & Garden and Yearbook",
  },
  {
    src: APP("parent-committee-tasks"),
    title: "Festival Committee",
    alt: "The Festival Committee's Winter Faire tasks in the family app",
  },
  {
    src: APP("parent-signups"),
    title: "Classroom sign-ups",
    alt: "Classroom sign-ups in the family app: Winter Faire helpers and Nourishing meal helpers",
  },
  {
    src: APP("parent-signup"),
    title: "Winter Faire helpers",
    alt: "The Winter Faire helpers sign-up in the family app, with its roles and open spots",
  },
  {
    src: APP("parent-bulletin"),
    title: "Bulletin",
    alt: "A Winter Faire bulletin post in the family app",
  },
];

const TEACHER_SCREENS: DemoPhoneScreen[] = [
  {
    src: APP("teacher-home"),
    title: "Today",
    alt: "A Honeycomb teacher's home screen in the staff app",
  },
  {
    src: APP("teacher-attendance"),
    title: "Roll call",
    alt: "Thursday's roll call in the staff app, with drop-off and pick-up times",
  },
  {
    src: APP("teacher-photos"),
    title: "Class photos",
    alt: "Class photos in the staff app",
  },
  {
    src: APP("teacher-students"),
    title: "My students",
    alt: "A teacher's class list in the staff app",
  },
  {
    src: APP("teacher-calendar"),
    title: "Calendar",
    alt: "Honeycomb's calendar in the staff app",
  },
  {
    src: APP("teacher-messages"),
    title: "Messages",
    alt: "A teacher's message threads with families in the staff app",
  },
  {
    src: APP("teacher-committee"),
    title: "Festival Committee",
    alt: "The Festival Committee in the staff app",
  },
  {
    src: APP("teacher-hours"),
    title: "My hours",
    alt: "A teacher's clocked hours in the staff app",
  },
];

const ADMIN_SCREENS: DemoPhoneScreen[] = [
  {
    src: APP("admin-dashboard"),
    title: "Dashboard",
    alt: "Honeycomb's admin dashboard in the app",
  },
  {
    src: APP("admin-admissions"),
    title: "Questionnaires",
    alt: "Registration questionnaires and enrollments in the admin app",
  },
  {
    src: APP("admin-submission"),
    title: "A family",
    alt: "One family's application in the admin app, with Accept, Decline and its progress",
  },
  {
    src: APP("admin-messages"),
    title: "Messages",
    alt: "Messages in the admin app",
  },
  {
    src: APP("admin-bulletin"),
    title: "Bulletin",
    alt: "Honeycomb's bulletin posts in the admin app",
  },
  {
    src: APP("admin-schedule"),
    title: "Schedule",
    alt: "Honeycomb's schedule in the admin app, with the Winter Faire and Winter Break",
  },
  {
    src: APP("admin-staff"),
    title: "Staff",
    alt: "Honeycomb's staff list in the admin app",
  },
  {
    src: APP("admin-classrooms"),
    title: "Classrooms",
    alt: "Honeycomb's classrooms in the admin app: Snapdragon, Lupine, Sunflower and 7th Grade",
  },
  {
    src: APP("admin-committees"),
    title: "Committees",
    alt: "Honeycomb's committees in the admin app",
  },
];

export const honeycombCottageSchoolTourWalkthrough: DemoWalkthroughStep[] = [
  {
    id: "discover",
    title: "Your website, in your own words",
    description: "Honeycomb's photos, watercolors and words in a calm new site, with your festival year.",
    icon: "globe",
    scrollTarget: "top",
  },
  {
    id: "inquire",
    title: "The registration questionnaire, built in",
    description: "Families fill in your questionnaire on your site, and full classes keep a waiting list.",
    icon: "clipboardList",
    scrollTarget: "form",
  },
  {
    id: "view-lead",
    title: "Every questionnaire in one place",
    description: "Each questionnaire lands in your admin, sorted by class, beside its waiting list.",
    preview: "admin",
    initialAdmissionsTab: "submissions",
    animateNewSubmission: true,
    icon: "layoutDashboard",
  },
  {
    id: "send-application-link",
    title: "After the family meeting, start enrollment",
    description: "Once you've met both parents, accept the family and they get their enrollment checklist.",
    preview: "admin",
    icon: "link",
    initialSelectedLeadId: "l0",
    autoSendEnrollmentLink: true,
  },
  {
    id: "parent-enrollment",
    title: "Families enroll online",
    description: "One checklist for the one-year commitment, six-week trial, forms and fees.",
    preview: "parent",
    initialParentTab: "enrollment",
    interactivePayment: true,
    tryThis: "When the fee comes up, tap Pay.",
    icon: "clipboardCheck",
  },
  {
    id: "parent-pays-tuition",
    title: "Tuition on the 1st, on autopay",
    description: "Families see all nine $320 payments, pay by card or bank, and keep every receipt.",
    preview: "parent",
    initialParentTab: "billing",
    icon: "creditCard",
  },
  {
    id: "admin-tuition",
    title: "Your tuition at a glance",
    description: "See who has paid this month, and set a different amount for one family.",
    preview: "admin",
    initialAdminPage: "myschool",
    initialMySchoolTab: "tuition",
    icon: "badgePercent",
  },
  {
    id: "committees",
    title: "The hands: parent volunteers",
    description: "Festival and classroom committees get their own tasks, files, dates and messages.",
    preview: "admin",
    initialAdminPage: "committees",
    tryThis: "Open a task and move it along.",
    icon: "users",
  },
  {
    id: "teacher-attendance",
    title: "Roll call, Tuesday to Thursday",
    description: "Teachers take roll for their class in a few taps.",
    preview: "teacher",
    initialTeacherTab: "attendance",
    icon: "clipboardList",
  },
  {
    id: "teacher-messages",
    title: "Teachers and families, in one thread",
    description: "Home Lesson notes and festival reminders go straight from the teacher to each family.",
    preview: "teacher",
    initialTeacherTab: "messages",
    icon: "messageCircle",
  },
  {
    id: "family-app",
    title: "The family app",
    description: "Families carry Honeycomb in their pocket: calendar, Home Lesson, photos, messages and tuition.",
    preview: "phone",
    phoneApp: "parent",
    phoneScreens: PARENT_SCREENS,
    icon: "smartphone",
  },
  {
    id: "volunteer-app",
    title: "Volunteering from their phones",
    description: "Parents join committees, claim festival tasks and sign up to help, right from the app.",
    preview: "phone",
    phoneApp: "parent",
    phoneScreens: VOLUNTEER_SCREENS,
    icon: "users",
  },
  {
    id: "teacher-app",
    title: "The teacher app",
    description: "Teachers clock in, take roll, share photos and message families, without a laptop.",
    preview: "phone",
    phoneApp: "teacher",
    phoneScreens: TEACHER_SCREENS,
    icon: "smartphone",
  },
  {
    id: "admin-app",
    title: "Your school, from your phone",
    description: "See what needs you, review questionnaires and answer families from anywhere.",
    preview: "phone",
    phoneApp: "admin",
    phoneScreens: ADMIN_SCREENS,
    phoneStoreBadges: true,
    icon: "heart",
  },
  {
    id: "get-in-touch",
    title: "Ready for next steps?",
    description: "Schedule a meeting, or email or call us to talk through this concept.",
    preview: "contact",
    icon: "calendarDays",
  },
];
