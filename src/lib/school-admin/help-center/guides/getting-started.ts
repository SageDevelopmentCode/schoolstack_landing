import type { WebHelpGuideTemplate } from "../types";

export const gettingStartedGuides: WebHelpGuideTemplate[] = [
  {
    id: "complete-setup-checklist",
    platform: "web",
    topic: "Getting started",
    title: "Finish your setup checklist",
    summary:
      "Use the Setup progress card on your Dashboard to get from a new account to taking applications.",
    keywords: ["setup", "onboarding", "getting started", "go live", "checklist", "launch"],
    // The Setup progress card only shows on paid plans (shouldShowSetup).
    requiredFeatures: { admin: { dashboard: true }, paidOnly: true },
    steps: [
      {
        title: "Find Setup progress on Today",
        description:
          "On the Dashboard's Today tab, the Setup progress card shows how many steps are left to go-live. The step marked Next is the one to do now.",
        action: { label: "Open Dashboard", path: { feature: "dashboard" } },
      },
      {
        title: "Set up programs and Stripe",
        description:
          "Click Set up programs to add what families apply to, then Connect Stripe so you can collect application and enrollment fees.",
      },
      {
        title: "Create your apply form and checklist",
        description:
          "Create your apply form is the form families fill out to apply. Create enrollment checklist sets the steps accepted families complete.",
      },
      {
        title: "Go live",
        description:
          "Once both are published, share your apply link. The step is done when your first submission arrives, and the card goes away.",
      },
    ],
  },
  {
    id: "create-programs",
    platform: "web",
    topic: "Getting started",
    title: "Create a program",
    summary:
      "Programs are the enrollment periods families apply to, like a school year or summer session.",
    keywords: ["program", "create program", "grade", "school year", "summer camp", "new program"],
    requiredFeatures: {
      admin: { admissions: true },
      adminPath: { feature: "admissions", subtab: "programs" },
    },
    steps: [
      {
        title: "Open Programs",
        description: "Go to Admissions → Programs and click New program.",
        action: { label: "Open Programs", path: { feature: "admissions", subtab: "programs" } },
        shot: "web/create-programs-1",
      },
      {
        title: "Fill in the program details",
        description:
          "Add a Program name and pick a Type. Start date, End date and Capacity are optional.",
      },
      {
        title: "Set the status",
        description:
          "Choose Open when families can apply. Use Draft while you're still setting it up.",
      },
      {
        title: "Create it, then link a form",
        description:
          "Click Create program. Then go to Enrollment Flows to link an application form to it.",
        action: { label: "Open Enrollment flows", path: { feature: "admissions", subtab: "flows" } },
      },
    ],
  },
  {
    id: "tour-dashboard",
    platform: "web",
    topic: "Getting started",
    title: "Find your way around the Dashboard",
    summary:
      "The Dashboard has four tabs: Today, Journey, Activity and Guides.",
    keywords: ["dashboard", "home", "today", "journey", "activity", "overview", "refresh"],
    requiredFeatures: { admin: { dashboard: true } },
    steps: [
      {
        title: "Start with Today",
        description:
          "Today's focus lists what needs your attention, with your key numbers, attendance and staff hours below. Click a number to open the page behind it.",
        action: { label: "Open Dashboard", path: { feature: "dashboard" } },
        shot: "web/tour-dashboard-1",
      },
      {
        title: "Use Journey to jump by stage",
        description:
          "Pick Prospects, Applicants, Enrolling or Enrolled to see where those families are and where to go next.",
      },
      {
        title: "Check Activity and Quick actions",
        description:
          "Activity shows recent school activity. Quick actions has shortcuts like Review submissions and Copy application link.",
      },
      {
        title: "Open Guides for help",
        description:
          "Guides shows new features and step-by-step how-to guides. Click a guide to read it right there.",
      },
      {
        title: "Refresh for the latest numbers",
        description:
          "Click the refresh button at the top right. The time next to it shows when the numbers were last updated.",
      },
    ],
  },
  {
    id: "get-help",
    platform: "web",
    topic: "Getting started",
    title: "Get help from our team",
    summary:
      "Send us a question or problem from any page, or browse the how-to guides first.",
    keywords: ["help", "support", "contact", "bug", "question", "feature request", "guides"],
    steps: [
      {
        title: "Click Need help?",
        description:
          "It's at the bottom of the sidebar, under Notifications. The Get help dialog opens.",
        shot: "web/get-help-1",
      },
      {
        title: "Check the how-to guides",
        description:
          "Looking for step-by-step help? Click View how-to guides at the top of the dialog.",
        action: { label: "Open how-to guides", path: { feature: "documentation" } },
      },
      {
        title: "Pick a topic",
        description:
          "Under What's it about?, choose a topic such as Something isn't working, Application forms or Billing.",
      },
      {
        title: "Describe it and add screenshots",
        description:
          "Under What happened?, say what you tried and what happened instead. Under Show us, add up to 5 screenshots or files.",
      },
      {
        title: "Click Submit request",
        description: "We'll follow up by email. The page you're on is included automatically.",
      },
    ],
  },
];
