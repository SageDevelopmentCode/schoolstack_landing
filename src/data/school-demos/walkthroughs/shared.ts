/**
 * Walkthrough step types and the steps every demo shares. Each school's steps live in
 * their own file here so a demo page only ships its own walkthrough.
 */

export type DemoWalkthroughIcon =
  | "globe"
  | "calendarDays"
  | "layoutDashboard"
  | "gitBranch"
  | "link"
  | "clipboardCheck"
  | "creditCard"
  | "clipboardList"
  | "messageCircle"
  | "badgePercent"
  | "users"
  | "heart"
  | "smartphone";

export type DemoWalkthroughAdminPage = "myschool" | "committees";

export type DemoWalkthroughCommitteeAdminView =
  | "list"
  | "detail"
  | "signup"
  | "archive";

export type DemoWalkthroughCommitteeSection =
  | "home"
  | "about"
  | "resources"
  | "calendar"
  | "tasks"
  | "messages"
  | "members"
  | "settings";

export type DemoWalkthroughMySchoolTab =
  | "students"
  | "programs"
  | "staff"
  | "classrooms"
  | "tuition";

export type DemoWalkthroughAdmissionsTab = "flows" | "submissions";

export type DemoWalkthroughParentTab = "enrollment" | "home" | "billing" | "committees";

export type DemoWalkthroughTeacherTab =
  | "dashboard"
  | "students"
  | "hours"
  | "messages"
  | "calendar"
  | "feed"
  | "attendance"
  | "payroll"
  | "forms";

export type DemoWalkthroughPreview =
  | "website"
  | "application"
  | "observation"
  | "admin"
  | "parent"
  | "teacher"
  | "contact"
  | "mobile"
  | "phone"
  | "concept"
  | "recap";

/**
 * A new-feature concept mockup (`preview: "concept"`): a Garden-styled flow that isn't in
 * the product yet, labelled as a concept in the frame. Each id is built per school and looked
 * up in `src/components/demo/concepts/registry.ts` as `${config.slug}:${id}`.
 */
export type DemoConceptId =
  | "sponsor-tuition-admin"
  | "sponsor-tuition-parent"
  | "fundraiser-events"
  | "learning-profile"
  | "homeschool-records"
  | "skills-tracker"
  | "student-summary"
  | "education-plan"
  | "impact-dashboard"
  | "mass-text";

/** Whose view a concept is drawn in: sets the frame tint and the step label. */
export type DemoConceptRole = "admin" | "parent" | "teacher";

/** One real app screenshot on a `preview: "phone"` step (iPhone, 1206×2622). */
export interface DemoPhoneScreen {
  src: string;
  /** Short screen name, shown as a chip: "Calendar". */
  title: string;
  alt: string;
}

export interface DemoWalkthroughStep {
  id: string;
  title: string;
  description: string;
  talkingPoint?: string;
  previewHint?: string;
  previewHintDelayMs?: number;
  /** Overrides the step card's "try this" line (for steps a school's demo makes interactive). */
  tryThis?: string;
  preview?: DemoWalkthroughPreview;
  scrollTarget?: "top" | "form";
  initialAdmissionsTab?: DemoWalkthroughAdmissionsTab;
  initialSelectedLeadId?: string;
  initialSelectedLeadStatus?: string;
  initialSelectedLeadApplicationSectionIndex?: number;
  initialSelectedFlowId?: string;
  initialParentTab?: DemoWalkthroughParentTab;
  initialTeacherTab?: DemoWalkthroughTeacherTab;
  initialSelectedTeacherStudentId?: string;
  openInitialTeacherStudentDetailDelayMs?: number;
  animateNewSubmission?: boolean;
  autoSendEnrollmentLink?: boolean;
  autoSendEnrollmentLinkDelayMs?: number;
  openInitialLeadDetail?: boolean;
  hideLeadDetailEnrollmentAction?: boolean;
  highlightSendEnrollmentLeadId?: string;
  parentEnrollmentVariant?: "prototype";
  initialAdminPage?: DemoWalkthroughAdminPage;
  initialMySchoolTab?: DemoWalkthroughMySchoolTab;
  initialSelectedTuitionFamilyId?: string;
  openInitialTuitionAdjustModal?: boolean;
  openInitialTuitionAdjustModalDelayMs?: number;
  billingChildIds?: readonly ("emma" | "jake" | "liam")[];
  initialCommitteeId?: string;
  initialCommitteeSection?: DemoWalkthroughCommitteeSection;
  initialCommitteeAdminView?: DemoWalkthroughCommitteeAdminView;
  openCreateCommitteeModal?: boolean;
  openCreateCommitteeModalDelayMs?: number;
  highlightCreateWorkspace?: boolean;
  openSendAugustSignupModal?: boolean;
  openSendAugustSignupModalDelayMs?: number;
  openArchiveCommitteeModal?: boolean;
  /** Parent enrollment step: stop on the registration fee and let the visitor pay (no checkout). */
  interactivePayment?: boolean;
  contactPanelVariant?: "schedule" | "feedback";
  /** `preview: "phone"`: real screenshots of the school's app, in order. */
  phoneScreens?: DemoPhoneScreen[];
  /** `preview: "phone"`: whose app it is (names the carousel and tints the backdrop). */
  phoneApp?: "parent" | "teacher" | "admin";
  /** `preview: "phone"`: show the App Store / Google Play badges (the last phone step). */
  phoneStoreBadges?: boolean;
  /** `preview: "concept"`: which concept mockup to show (see `DemoConceptId`). */
  concept?: DemoConceptId;
  /** `preview: "concept"`: whose view it is (frame tint and label). Default "admin". */
  conceptRole?: DemoConceptRole;
  icon: DemoWalkthroughIcon;
}

/** The MudKitchen app screenshots step. Every walkthrough has it, just before contact. */
export function createMobileAppWalkthroughStep(): DemoWalkthroughStep {
  return {
    id: "mobile-app",
    title: "Everything in your pocket",
    description:
      "Families, teachers, and admins get the MudKitchen app: messaging, tuition, enrollment, attendance, and admissions in one place.",
    talkingPoint:
      "Parents pay tuition and message teachers, teachers take attendance from the classroom floor, and admins review admissions — all from their phones.",
    preview: "mobile",
    icon: "smartphone",
  };
}

/** Admin "tuition at a glance": the real Garden Tuition page on fixtures. Every standard walkthrough has it, after the parent pays. */
export function createAdminTuitionWalkthroughStep(): DemoWalkthroughStep {
  return {
    id: "admin-tuition",
    title: "Your tuition at a glance",
    description: "See who has paid this month, and set a different amount for one family.",
    preview: "admin",
    initialAdminPage: "myschool",
    initialMySchoolTab: "tuition",
    icon: "badgePercent",
  };
}

/** Parent volunteer committees: the real Garden Committees page on the school's generic committee fixtures. */
export function createCommitteesWalkthroughStep(): DemoWalkthroughStep {
  return {
    id: "committees",
    title: "Parent volunteers, organized",
    description: "Event, garden and fundraising committees each get their own tasks, files, dates and messages.",
    preview: "admin",
    initialAdminPage: "committees",
    tryThis: "Open a task and move it along.",
    icon: "users",
  };
}

/** Teacher messages: the teacher portal's Messages tab. Every standard walkthrough has it, after attendance. */
export function createTeacherMessagesWalkthroughStep(): DemoWalkthroughStep {
  return {
    id: "teacher-messages",
    title: "Teachers and families, in one thread",
    description: "Class updates and reminders go straight from the teacher to each family.",
    preview: "teacher",
    initialTeacherTab: "messages",
    icon: "messageCircle",
  };
}
