import {
  createAdminTuitionWalkthroughStep,
  createCommitteesWalkthroughStep,
  createMobileAppWalkthroughStep,
  createTeacherMessagesWalkthroughStep,
  type DemoWalkthroughStep,
} from "./shared";

export const actonAcademyPittsburghWalkthroughPlaceholder: DemoWalkthroughStep[] = [
  {
    id: "discover",
    title: "Parents discover your school",
    description:
      "Families find Acton Academy Pittsburgh online and explore learner-driven education, studio pathways, and scholarships in Wexford.",
    icon: "globe",
    scrollTarget: "top",
  },
  {
    id: "inquire",
    title: "Parents book a call",
    description:
      "Parents submit the inquiry form to schedule a conversation about studio fit and Pre-K–8 enrollment.",
    icon: "calendarDays",
    scrollTarget: "form",
  },
  {
    id: "view-lead",
    title: "View the inquiry in your admin",
    description:
      "The book-a-call inquiry appears in your admin dashboard for follow-up.",
    preview: "admin",
    initialAdmissionsTab: "submissions",
    animateNewSubmission: true,
    icon: "layoutDashboard",
  },
  {
    id: "send-application-link",
    title: "Start enrollment",
    description:
      "After the campus tour and learner visit, accept the application and send the family their enrollment checklist.",
    preview: "admin",
    icon: "link",
    initialSelectedLeadId: "l0",
    autoSendEnrollmentLink: true,
  },
  {
    id: "parent-enrollment",
    title: "Parents complete enrollment",
    description:
      "Families complete the enrollment checklist and submit required forms.",
    preview: "parent",
    initialParentTab: "enrollment",
    interactivePayment: true,
    tryThis: "When the fee comes up, tap Pay.",
    icon: "clipboardCheck",
  },
  {
    id: "parent-pays-tuition",
    title: "Families manage tuition",
    description:
      "Families track enrollment steps and manage tuition payments from the parent portal.",
    preview: "parent",
    initialParentTab: "billing",
    icon: "creditCard",
  },
  createAdminTuitionWalkthroughStep(),
  createCommitteesWalkthroughStep(),
  {
    id: "teacher-attendance",
    title: "Guides take attendance",
    description:
      "Studio guides log daily attendance for Spark, Elementary, and Middle School rosters.",
    preview: "teacher",
    initialTeacherTab: "attendance",
    icon: "clipboardList",
  },
  createTeacherMessagesWalkthroughStep(),
  createMobileAppWalkthroughStep(),
  {
    id: "get-in-touch",
    title: "Ready for next steps?",
    description:
      "Schedule a meeting, or email or call us to talk through this concept.",
    talkingPoint:
      "Pick a time on the calendar, or reach out directly — we'd love to walk through how this could work for Acton Academy Pittsburgh.",
    preview: "contact",
    icon: "calendarDays",
  },
];
