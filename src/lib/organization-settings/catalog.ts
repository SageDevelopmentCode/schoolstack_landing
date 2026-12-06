import {
  ROOTED_MEADOWS_ADMIN_COLORS,
  ROOTED_MEADOWS_ADMIN_LOGO,
} from "@/data/school-demos/rootedmeadows-admin-demo";
import type {
  ApplyAuthEntryOption,
  BrandingFieldDef,
  FeatureDef,
  OrganizationBranding,
  OrganizationFeatures,
  ParentOnboardingItem,
} from "./types";

export const DEFAULT_BRANDING: OrganizationBranding = {
  colors: { ...ROOTED_MEADOWS_ADMIN_COLORS },
  logo: {
    src: ROOTED_MEADOWS_ADMIN_LOGO.src,
    alt: ROOTED_MEADOWS_ADMIN_LOGO.alt,
    width: ROOTED_MEADOWS_ADMIN_LOGO.width,
    height: ROOTED_MEADOWS_ADMIN_LOGO.height,
  },
  typography: {
    headingFont: "",
    bodyFont: "",
  },
};

export const BRANDING_FIELDS: BrandingFieldDef[] = [
  {
    path: "colors.accent",
    label: "Primary accent",
    type: "color",
    group: "Primary / accent",
  },
  {
    path: "colors.accentBright",
    label: "Accent bright",
    type: "color",
    group: "Primary / accent",
  },
  {
    path: "colors.accentMid",
    label: "Accent mid",
    type: "color",
    group: "Primary / accent",
  },
  {
    path: "colors.accentDark",
    label: "Accent dark",
    type: "color",
    group: "Primary / accent",
  },
  {
    path: "colors.accentLight",
    label: "Accent light",
    type: "color",
    group: "Primary / accent",
  },
  {
    path: "colors.accentGlow",
    label: "Accent glow",
    type: "color",
    group: "Primary / accent",
  },
  { path: "colors.bg", label: "Background", type: "color", group: "Surfaces" },
  { path: "colors.border", label: "Border", type: "color", group: "Surfaces" },
  {
    path: "colors.borderStrong",
    label: "Border strong",
    type: "color",
    group: "Surfaces",
  },
  {
    path: "colors.textPrimary",
    label: "Text primary",
    type: "color",
    group: "Text",
  },
  {
    path: "colors.textSecondary",
    label: "Text secondary",
    type: "color",
    group: "Text",
  },
  {
    path: "colors.clay",
    label: "Clay accent",
    type: "color",
    group: "Secondary / clay",
  },
  {
    path: "colors.clayBg",
    label: "Clay background",
    type: "color",
    group: "Secondary / clay",
  },
  {
    path: "colors.clayBorder",
    label: "Clay border",
    type: "color",
    group: "Secondary / clay",
  },
  {
    path: "colors.secondaryBtnBorder",
    label: "Secondary button border",
    type: "color",
    group: "Secondary / clay",
  },
  { path: "logo.src", label: "Logo URL", type: "text", group: "Logo" },
  { path: "logo.alt", label: "Logo alt text", type: "text", group: "Logo" },
  { path: "logo.width", label: "Logo width", type: "number", group: "Logo" },
  { path: "logo.height", label: "Logo height", type: "number", group: "Logo" },
  {
    path: "typography.headingFont",
    label: "Heading font",
    type: "text",
    group: "Typography",
  },
  {
    path: "typography.bodyFont",
    label: "Body font",
    type: "text",
    group: "Typography",
  },
];

export const DEFAULT_FEATURES: OrganizationFeatures = {
  admin: {
    dashboard: true,
    admissions: true,
    my_school: true,
    communication: true,
    committees: true,
    schedule: true,
    messages: true,
    bulletin: false,
    photos: true,
    finances: false,
    marketing: false,
    notifications: true,
  },
  teacher: {
    dashboard: true,
    my_students: true,
    classroom_signups: true,
    my_hours: true,
    messages: true,
    calendar: true,
    attendance: true,
    feed: false,
    payroll: false,
    forms_documents: true,
    committees: true,
    newsletters: true,
  },
  parent: {
    portal: true,
    billing: true,
    messages: true,
    calendar: true,
    attendance: true,
    feed: false,
    children: true,
    committees: false,
    classroom_signups: true,
    forms_documents: true,
    newsletters: true,
    curriculum: false,
    supply_list: false,
    teaching_schedule: false,
    friday_branch: false,
  },
  parent_home: {
    friday_branch: false,
  },
  observation_booking: true,
  homeschool_drop_in: false,
  staff_hours_adjustments_require_approval: true,
  bulletin_family_submissions: false,
  bulletin_staff_submissions: false,
};

export const DEFAULT_APPLY_AUTH_ENTRY_OPTIONS: ApplyAuthEntryOption[] = [
  {
    id: "apply",
    type: "apply",
    enabled: true,
    label: "Start your application",
    description: "New here? Start your application.",
  },
  {
    id: "schedule_campus_tour",
    type: "schedule_campus_tour",
    enabled: false,
    label: "Schedule a tour of campus",
    description: "Meet with faculty and learn more about our school.",
  },
];

export const DEFAULT_PARENT_ONBOARDING_ITEMS: ParentOnboardingItem[] = [
  {
    id: "pay_tuition",
    label: "Pay your tuition",
    icon: "credit-card",
    target: "billing",
  },
  {
    id: "upload_child_photos",
    label: "Upload profile pictures for your children",
    icon: "users",
    target: "children",
  },
  {
    id: "update_child_health",
    label: "Update your child's health profile",
    icon: "heart-pulse",
    target: "health",
  },
  {
    id: "authorized_pickup",
    label: "Set your authorized pickup list",
    icon: "user-check",
    target: "pickup",
  },
  {
    id: "message_teacher",
    label: "Message your teacher",
    icon: "message-square",
    target: "messages",
  },
  {
    id: "join_committee",
    label: "Join a committee",
    icon: "heart",
    target: "committees",
  },
];

export const FEATURE_CATALOG: FeatureDef[] = [
  {
    portal: "admin",
    key: "dashboard",
    label: "Dashboard",
    description: "Admin home overview",
  },
  {
    portal: "admin",
    key: "admissions",
    label: "Admissions",
    description: "Application pipeline and enrollment flows",
  },
  {
    portal: "admin",
    key: "my_school",
    label: "My School",
    description:
      "School profile, students, attendance, programs, staff, staff hours, classrooms, tuition",
  },
  {
    portal: "admin",
    key: "communication",
    label: "Communication",
    description: "Newsletters, committees, and family and staff messaging",
  },
  {
    portal: "admin",
    key: "committees",
    label: "Committees",
    description: "Parent committee workspaces",
  },
  {
    portal: "admin",
    key: "schedule",
    label: "Schedule",
    description: "School calendar, events, and availability",
  },
  {
    portal: "admin",
    key: "messages",
    label: "Messages",
    description: "Family and staff messaging",
  },
  {
    portal: "admin",
    key: "bulletin",
    label: "Bulletin",
    description: "Announcements and flyers for families and staff",
  },
  {
    portal: "admin",
    key: "photos",
    label: "Photos",
    description: "School photos and albums for families",
  },
  {
    portal: "admin",
    key: "finances",
    label: "Finances",
    description: "Budget, revenue, expenses, payroll",
  },
  {
    portal: "admin",
    key: "marketing",
    label: "Marketing",
    description: "Campaigns and outreach tools",
  },
  {
    portal: "admin",
    key: "notifications",
    label: "Alerts",
    description: "Email alerts for applications, payments, and visits",
  },
  {
    portal: "teacher",
    key: "dashboard",
    label: "Dashboard",
    description: "Teacher home overview",
  },
  {
    portal: "teacher",
    key: "my_students",
    label: "My Students",
    description: "Student roster and profiles",
  },
  {
    portal: "teacher",
    key: "classroom_signups",
    label: "Classroom signups",
    description: "Parent volunteer signups for classroom events",
  },
  {
    portal: "teacher",
    key: "forms_documents",
    label: "Forms",
    description: "Family forms for classroom signatures",
  },
  {
    portal: "teacher",
    key: "messages",
    label: "Messages",
    description: "Parent and staff messaging",
  },
  {
    portal: "teacher",
    key: "calendar",
    label: "Calendar",
    description: "Events and schedule",
  },
  {
    portal: "teacher",
    key: "my_hours",
    label: "My Hours",
    description: "Time tracking and hours log",
  },
  {
    portal: "teacher",
    key: "attendance",
    label: "Attendance",
    description: "Daily attendance tracking",
  },
  {
    portal: "teacher",
    key: "committees",
    label: "Committees",
    description: "Volunteer committee participation",
  },
  {
    portal: "teacher",
    key: "newsletters",
    label: "Newsletters",
    description: "Published school newsletters to read",
  },
  {
    portal: "teacher",
    key: "feed",
    label: "Feed",
    description: "School activity feed",
  },
  {
    portal: "teacher",
    key: "payroll",
    label: "Payroll",
    description: "Pay stubs and earnings",
  },
  {
    portal: "parent",
    key: "portal",
    label: "Home",
    description: "Parent home overview",
  },
  {
    portal: "parent",
    key: "billing",
    label: "Billing / tuition",
    description: "Pay tuition and view invoices",
  },
  {
    portal: "parent",
    key: "messages",
    label: "Messages",
    description: "School messaging",
  },
  {
    portal: "parent",
    key: "calendar",
    label: "Calendar / events",
    description: "School calendar and events",
  },
  {
    portal: "parent",
    key: "attendance",
    label: "Attendance",
    description: "Child attendance history",
  },
  {
    portal: "parent",
    key: "feed",
    label: "School feed",
    description: "Photos and updates",
  },
  {
    portal: "parent",
    key: "children",
    label: "My children",
    description: "Child profiles and details",
  },
  {
    portal: "parent",
    key: "classroom_signups",
    label: "Classroom signups",
    description: "Respond to teacher volunteer requests",
  },
  {
    portal: "parent",
    key: "forms_documents",
    label: "Forms & Documents",
    description: "View and sign forms from your child's teachers",
  },
  {
    portal: "parent",
    key: "newsletters",
    label: "Newsletters",
    description: "Weekly school newsletters from your admin",
  },
  {
    portal: "parent",
    key: "committees",
    label: "Committees",
    description: "Volunteer committee participation",
  },
  {
    portal: "parent",
    key: "curriculum",
    label: "Curriculum",
    description: "Co-op program portal only — curriculum guide (PDF)",
  },
  {
    portal: "parent",
    key: "supply_list",
    label: "Supply list",
    description:
      "Co-op program portal only — shared supply list and sign-ups (auto-enabled with co-op mode)",
  },
  {
    portal: "parent",
    key: "teaching_schedule",
    label: "Teaching schedule",
    description:
      "Co-op program portal only — teaching week schedule and volunteer sign-ups (auto-enabled with co-op mode)",
  },
  {
    portal: "parent",
    key: "friday_branch",
    label: "Friday Branch",
    description:
      "Friday BRANCH enrichment program — school-wide parent portal tab",
  },
  {
    portal: "additional",
    key: "observation_booking",
    label: "Observation booking",
    description: "Schedule classroom observation visits",
  },
  {
    portal: "additional",
    key: "homeschool_drop_in",
    label: "Homeschool drop-in",
    description: "Homeschool drop-in program module",
  },
];

export const PORTAL_LABELS: Record<string, string> = {
  admin: "Admin portal",
  teacher: "Teacher portal",
  parent: "Parent portal",
  additional: "Additional",
};

export const KNOWN_FEATURE_ROOT_KEYS = new Set(["admin", "teacher", "parent"]);

export const CATALOG_ADDITIONAL_KEYS = new Set(
  FEATURE_CATALOG.filter((f) => f.portal === "additional").map((f) => f.key),
);
