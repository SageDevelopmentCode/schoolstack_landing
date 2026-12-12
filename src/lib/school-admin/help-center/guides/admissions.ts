import type { HelpGuideRequirements, HelpGuideStepTemplate, WebHelpGuideTemplate } from "../types";

type StepAction = NonNullable<HelpGuideStepTemplate["action"]>;

const PROGRAMS: HelpGuideRequirements = {
  admin: { admissions: true },
  adminPath: { feature: "admissions", subtab: "programs" },
};
const FLOWS: HelpGuideRequirements = {
  admin: { admissions: true },
  adminPath: { feature: "admissions", subtab: "flows" },
};
const SUBMISSIONS: HelpGuideRequirements = {
  admin: { admissions: true },
  adminPath: { feature: "admissions", subtab: "submissions" },
};
const PAYMENTS: HelpGuideRequirements = {
  admin: { admissions: true },
  adminPath: { feature: "admissions", subtab: "payments" },
};

const OPEN_PROGRAMS: StepAction = {
  label: "Open Programs",
  path: { feature: "admissions", subtab: "programs" },
};
const OPEN_FLOWS: StepAction = {
  label: "Open Enrollment flows",
  path: { feature: "admissions", subtab: "flows" },
};
const OPEN_SUBMISSIONS: StepAction = {
  label: "Open Submissions",
  path: { feature: "admissions", subtab: "submissions" },
};
const OPEN_PAYMENTS: StepAction = {
  label: "Open Payments",
  path: { feature: "admissions", subtab: "payments" },
};
const OPEN_SHADOW_DAYS: StepAction = {
  label: "Open Shadow days",
  path: { feature: "schedule", query: "tab=shadow" },
};

export const admissionsGuides: WebHelpGuideTemplate[] = [
  /* ---------------------------------------------------------------- */
  /* Programs                                                          */
  /* ---------------------------------------------------------------- */
  {
    id: "edit-delete-program",
    platform: "web",
    topic: "Admissions",
    title: "Edit or delete a program",
    summary: "Change a program's name, dates, status or capacity, or remove one you no longer need.",
    keywords: ["edit program", "delete program", "rename program", "close program", "capacity", "program status"],
    requiredFeatures: PROGRAMS,
    steps: [
      {
        title: "Pick the program",
        description: "Go to Admissions → Programs and click the program in the list.",
        action: OPEN_PROGRAMS,
      },
      {
        title: "Edit Program details",
        description:
          "Change the name, type, status, dates or capacity on the Program details tab, then click Save.",
      },
      {
        title: "Stop new applications",
        description:
          "Set Status to Waitlist, Full or Closed instead of deleting. Only Open means families can apply.",
      },
      {
        title: "Delete if you need to",
        description:
          "Click Delete at the top right of the program, then Delete program. This can't be undone, and programs linked to applications can't be deleted.",
      },
    ],
  },
  {
    id: "program-family-portal",
    platform: "web",
    topic: "Admissions",
    title: "See a program's family portal",
    summary: "Check which parent portal features families in a program see, and preview it.",
    keywords: ["parent portal", "family portal", "portal configuration", "preview portal", "program portal", "features"],
    requiredFeatures: PROGRAMS,
    steps: [
      {
        title: "Open the program",
        description: "Go to Admissions → Programs and click the program.",
        action: OPEN_PROGRAMS,
      },
      {
        title: "Open Portal configuration",
        description:
          "Click the Portal configuration tab. Parent portal features lists what families in this program see.",
        shot: "web/program-family-portal-2",
      },
      {
        title: "Check which portal it uses",
        description:
          "Most programs use the main parent portal with your school-wide features. A separate program portal is turned on by MudKitchen.",
      },
      {
        title: "Preview the portal",
        description:
          "If the program has its own portal, click Preview to see the Parent portal preview. Click Close when you're done.",
      },
    ],
  },
  {
    id: "coop-program-tools",
    platform: "web",
    topic: "Admissions",
    title: "Run a co-op program",
    summary:
      "Co-op programs get extra tabs for curriculum, a supply list, a teaching schedule and families.",
    keywords: ["co-op", "coop", "supply list", "teaching schedule", "curriculum", "parent teachers"],
    requiredFeatures: PROGRAMS,
    steps: [
      {
        title: "Open the co-op program",
        description:
          "Go to Admissions → Programs and click the program. The co-op tabs appear once MudKitchen turns on co-op mode for it.",
        action: OPEN_PROGRAMS,
      },
      {
        title: "Upload the curriculum guide",
        description:
          "On Co-op curriculum, drop a PDF or click Choose file. Families see it on the Curriculum tab of their portal.",
      },
      {
        title: "Build the supply list",
        description: "On Supply list, click Add supply item for each thing families need to bring.",
      },
      {
        title: "Plan the teaching schedule",
        description:
          "On Teaching schedule, click Add teaching week and set who teaches or assists that week.",
      },
      {
        title: "Check each family",
        description:
          "On Families, click a family to see their supplies and teaching weeks. Use Manage supply list or Manage teaching schedule to fill gaps.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Payments                                                          */
  /* ---------------------------------------------------------------- */
  {
    id: "connect-stripe",
    platform: "web",
    topic: "Admissions",
    title: "Connect Stripe for payments",
    summary:
      "Connect your school's Stripe account so families can pay application and enrollment fees.",
    keywords: ["stripe", "payments", "connect stripe", "credit card", "fees", "payouts", "bank"],
    requiredFeatures: PAYMENTS,
    steps: [
      {
        title: "Open Payments",
        description: "Go to Admissions → Payments. The Stripe Connect card shows where you are.",
        action: OPEN_PAYMENTS,
      },
      {
        title: "Click Connect Stripe",
        description:
          "Stripe opens for secure onboarding. It takes a few minutes; you'll verify identity and payout details.",
      },
      {
        title: "Come back and check",
        description:
          "When you return, the card shows Payments are live once charges and payouts are enabled.",
      },
    ],
  },
  {
    id: "stripe-status-test-mode",
    platform: "web",
    topic: "Admissions",
    title: "Check Stripe status and test mode",
    summary: "See whether payments are ready, finish missing Stripe steps, and test checkout safely.",
    keywords: ["stripe status", "test mode", "test card", "charges enabled", "payouts", "stripe setup"],
    requiredFeatures: PAYMENTS,
    steps: [
      {
        title: "Read the status chip",
        description:
          "On Payments, the chip shows Active, In progress or Not connected. The checklist below shows each Stripe step.",
        action: OPEN_PAYMENTS,
      },
      {
        title: "Finish what's missing",
        description:
          "If it says Finish Stripe setup, click Continue in Stripe and complete the details Stripe asks for.",
      },
      {
        title: "Refresh the status",
        description: "Click Check status to pull the latest from Stripe.",
      },
      {
        title: "Test with Stripe test cards",
        description:
          "In Stripe test mode, use Stripe test cards when you try checkout. No real money moves.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Enrollment flows: overview                                        */
  /* ---------------------------------------------------------------- */
  {
    id: "pin-program-flows",
    platform: "web",
    topic: "Admissions",
    title: "Pin programs on Enrollment flows",
    summary: "Keep the programs you work on most at the top of Enrollment flows.",
    keywords: ["pin", "star", "favorite", "order", "sort programs", "enrollment flows"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open Enrollment flows",
        description: "Each program has its own card.",
        action: OPEN_FLOWS,
      },
      {
        title: "Click the star",
        description:
          "Click the star at the top right of a program's card to pin it to the top. Click it again to unpin.",
        shot: "web/pin-program-flows-2",
      },
      {
        title: "Know who sees it",
        description:
          "Pinned programs show first for every admin at your school, oldest pin first. The rest stay in alphabetical order.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Application form                                                  */
  /* ---------------------------------------------------------------- */
  {
    id: "build-publish-apply-form",
    platform: "web",
    topic: "Admissions",
    title: "Build and publish your application",
    summary: "Create the application families fill out to apply, one stage at a time.",
    keywords: ["application form", "apply form", "build form", "publish", "questions", "enrollment flows"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open the program's application",
        description:
          "On Enrollment flows, click the Application box on the program's card. If it says No form selected, click it to set one up.",
        action: OPEN_FLOWS,
      },
      {
        title: "Work through each stage",
        description:
          "Go through Basics, Questions, Fees & agreements, After submit and Review & publish. Use Next at the bottom to move on.",
        shot: "web/build-publish-apply-form-2",
      },
      {
        title: "Add steps and questions",
        description:
          "In Questions, click Add step for each page of the application, then Add question on each step.",
      },
      {
        title: "Publish",
        description:
          "Click Publish at the top. If it says Fix … to publish instead, click it to jump to what still needs work.",
      },
    ],
  },
  {
    id: "reorder-reuse-steps",
    platform: "web",
    topic: "Admissions",
    title: "Reorder or reuse application steps",
    summary: "Change the order of application steps, or copy a step from another application.",
    keywords: ["reorder steps", "move step", "reuse step", "copy step", "duplicate", "drag"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open the Questions stage",
        description:
          "Open the program's application from Enrollment flows and click Questions. Application steps are listed on the left.",
        action: OPEN_FLOWS,
        shot: "web/reorder-reuse-steps-1",
      },
      {
        title: "Click Reorder",
        description:
          "Drag steps to change the order families see on the application.",
      },
      {
        title: "Reuse a step",
        description:
          "Select a step, click Reuse step, choose another application and pick a step. Click Use this step to copy it in.",
      },
      {
        title: "Save your changes",
        description: "Click Save draft, or Save changes if the application is already live.",
      },
    ],
  },
  {
    id: "configure-application-fee",
    platform: "web",
    topic: "Admissions",
    title: "Charge an application fee",
    summary: "Collect a fee that families pay before they can submit.",
    keywords: ["application fee", "fee", "charge", "payment", "stripe", "cost to apply"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open Fees & agreements",
        description:
          "Open the program's application from Enrollment flows and click the Fees & agreements stage.",
        action: OPEN_FLOWS,
      },
      {
        title: "Turn on the fee",
        description:
          "Under Do you want to charge an application fee?, tick Yes, charge an application fee.",
        shot: "web/configure-application-fee-2",
      },
      {
        title: "Name it and set the amount",
        description:
          "Give the fee a name and enter the amount in US dollars. Families pay on the final review screen.",
      },
      {
        title: "Connect Stripe first",
        description:
          "You can't publish a form with a fee until Stripe is connected. Click Set up payments if you see the warning.",
        action: { label: "Open Payments", path: { feature: "admissions", subtab: "payments" } },
      },
    ],
  },
  {
    id: "parent-acknowledgments-agreements",
    platform: "web",
    topic: "Admissions",
    title: "Add agreements families must accept",
    summary:
      "Ask families to tick agreements before they submit, or to sign agreements during enrollment.",
    keywords: ["acknowledgment", "agreement", "consent", "terms", "signature", "policy", "checkbox"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open Fees & agreements",
        description: "Open the program's application from Enrollment flows and click Fees & agreements.",
        action: OPEN_FLOWS,
      },
      {
        title: "Click Add acknowledgment",
        description:
          "Under What must families agree to before they submit?, add each statement. Each one is a checkbox on the final review screen.",
      },
      {
        title: "Use the checklist for signatures",
        description:
          "For agreements families sign after acceptance, add an Agreement or Agreement PDF item to the enrollment checklist.",
      },
      {
        title: "Offer different versions",
        description:
          "On an agreement item, choose Manage agreement options to give staff versions to pick when they start enrollment.",
      },
    ],
  },
  {
    id: "add-post-submit-steps",
    platform: "web",
    topic: "Admissions",
    title: "Add steps for after families apply",
    summary:
      "Ask families to book a campus tour, family interview or shadow day after they submit.",
    keywords: ["post-submit", "tour", "interview", "shadow day", "observation day", "next steps", "after submit"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open After submit",
        description:
          "On Enrollment flows, click the program's Post-submit steps box. The builder opens at After submit.",
        action: OPEN_FLOWS,
      },
      {
        title: "Open times or days first",
        description:
          "Click Set tour & interview times or Set shadow days. You need open times before you can add a step.",
      },
      {
        title: "Click Add step",
        description:
          "Under What should families do after they submit?, click Add step and choose a campus tour, family interview or shadow / observation days.",
        shot: "web/add-post-submit-steps-3",
      },
      {
        title: "Mark it required if needed",
        description:
          "Tick Required before enrollment. Families then get an Action needed email listing the step, with a link to their apply dashboard.",
      },
      {
        title: "Know about reminders",
        description:
          "If a required step isn't booked, we send up to 2 reminders: 1 day, then 2 or more days after they submit.",
      },
    ],
  },
  {
    id: "observation-days-no-open-days",
    platform: "web",
    topic: "Admissions",
    title: "Fix No open days for shadow visits",
    summary:
      "Open shadow days so families can book the observation day your application asks for.",
    keywords: ["no open days", "shadow day", "observation day", "can't book", "availability", "needs attention"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Spot the warning",
        description:
          "On Enrollment flows, a No open days chip means families can't book an observation day yet. Needs attention counts it too.",
        action: OPEN_FLOWS,
        shot: "web/observation-days-no-open-days-1",
      },
      {
        title: "Open shadow days",
        description:
          "Click Review in Needs attention to open After submit, then Set shadow days. Or go to Schedule → Shadow days.",
        action: OPEN_SHADOW_DAYS,
      },
      {
        title: "Open one day per family",
        description:
          "Pick a date and click Open this day. Each date can be booked by one family, then it disappears for others.",
      },
      {
        title: "Open dates before you share",
        description:
          "Families who submit with no open dates see an empty calendar but still get Action needed emails.",
      },
      {
        title: "Check the warning cleared",
        description:
          "Go back to Enrollment flows. The No open days chip is gone once a future date is open.",
      },
    ],
  },
  {
    id: "preview-unpublish-apply-form",
    platform: "web",
    topic: "Admissions",
    title: "Preview or unpublish your application",
    summary: "See the application as families do, or take it offline.",
    keywords: ["preview", "unpublish", "take offline", "close applications", "duplicate", "test form"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open the application",
        description: "On Enrollment flows, click the Application box on the program's card.",
        action: OPEN_FLOWS,
      },
      {
        title: "Click Preview",
        description: "Preview is at the top of the builder. It shows the form as families see it.",
      },
      {
        title: "Unpublish from the menu",
        description:
          "Click the ⋯ button, choose Unpublish, then confirm. Families can no longer start this form, and your edits are kept.",
      },
      {
        title: "Duplicate for a big change",
        description: "Choose Duplicate in the same menu to make an editable draft copy.",
      },
    ],
  },
  {
    id: "share-apply-link",
    platform: "web",
    topic: "Admissions",
    title: "Share your apply link",
    summary: "Copy your public apply link and send it to families.",
    keywords: ["apply link", "share", "application link", "url", "website", "copy link"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Publish your application first",
        description: "The link only works once the application is published.",
        action: OPEN_FLOWS,
      },
      {
        title: "Copy the link",
        description:
          "On the Dashboard's Activity tab, click Copy application link under Quick actions. Or in the builder, click ⋯ → Copy apply link.",
        action: { label: "Open Activity", path: { feature: "dashboard", query: "tab=activity" } },
        shot: "web/share-apply-link-2",
      },
      {
        title: "Share it with families",
        description:
          "Put it on your website, in emails or on social media. It's the same link for every family; parents choose their program inside the application.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Enrollment checklist                                              */
  /* ---------------------------------------------------------------- */
  {
    id: "build-publish-checklist",
    platform: "web",
    topic: "Admissions",
    title: "Build and publish an enrollment checklist",
    summary: "Set up the steps accepted families complete before they're enrolled.",
    keywords: ["enrollment checklist", "checklist", "after acceptance", "documents", "forms", "publish"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open After acceptance",
        description:
          "On Enrollment flows, click the program's After acceptance box. If it says Mark enrolled directly, click it to create a checklist.",
        action: OPEN_FLOWS,
      },
      {
        title: "Add checklist items",
        description:
          "Click Add item and choose an Agreement, Form, File upload, Payment or Acknowledgment.",
      },
      {
        title: "Edit each item",
        description: "Click an item to change what families see. Use Preview to check it.",
      },
      {
        title: "Publish",
        description:
          "Click Publish. Accepted families get this checklist when you start their enrollment.",
      },
    ],
  },
  {
    id: "checklist-from-template",
    platform: "web",
    topic: "Admissions",
    title: "Add checklist items from templates",
    summary: "Start checklist items from ready-made templates like a photo release or health form.",
    keywords: ["template", "photo release", "enrollment agreement", "immunization", "health form", "checklist item"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open the checklist",
        description: "On Enrollment flows, click the program's After acceptance box.",
        action: OPEN_FLOWS,
      },
      {
        title: "Click Add item",
        description:
          "Under Suggested templates, pick one, like Standard Enrollment Agreement, Photo Release Form or Pay Registration Fee.",
        shot: "web/checklist-from-template-2",
      },
      {
        title: "Make it yours",
        description:
          "The template is added as a normal item. Click it to change the wording, then save or publish.",
      },
    ],
  },
  {
    id: "link-checklist-to-program",
    platform: "web",
    topic: "Admissions",
    title: "Link a checklist to a program",
    summary: "Each program can have one enrollment checklist, and it needs a program to publish.",
    keywords: ["link checklist", "program", "assign checklist", "enrollment checklist", "after acceptance"],
    requiredFeatures: FLOWS,
    steps: [
      {
        title: "Open the checklist",
        description: "On Enrollment flows, click the After acceptance box on the program's card.",
        action: OPEN_FLOWS,
      },
      {
        title: "Choose the program",
        description:
          "Use the Program dropdown at the top of the checklist. Families can't enroll until a program is selected.",
      },
      {
        title: "Save or publish",
        description:
          "Click Publish, or Save changes if it's already live. The program's card now shows the checklist.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Submissions                                                       */
  /* ---------------------------------------------------------------- */
  {
    id: "review-submissions",
    platform: "web",
    topic: "Admissions",
    title: "Review application submissions",
    summary: "See every application in one list, filter it, and open one to review.",
    keywords: ["submissions", "applications", "applicants", "review", "filter", "list"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open Submissions",
        description:
          "The tiles show All applications, In progress, Ready to review and Enrolled learners. Click one to filter.",
        action: OPEN_SUBMISSIONS,
        shot: "web/review-submissions-1",
      },
      {
        title: "Filter the list",
        description: "Use the status chips, and the form chips if you have more than one form.",
      },
      {
        title: "Open an application",
        description:
          "Click a row, or the Review button in Needs attention, to open it. The panel has Overview, Family portal access, History and Payments tabs.",
      },
    ],
  },
  {
    id: "see-started-applications",
    platform: "web",
    topic: "Admissions",
    title: "See families who started applying",
    summary: "Families show up in Submissions as soon as they start, before they submit.",
    keywords: ["in progress", "started", "draft", "unfinished", "applying", "abandoned"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Click In progress",
        description:
          "On Submissions, click the In progress tile. These families signed in with an emailed code but haven't submitted yet.",
        action: OPEN_SUBMISSIONS,
        shot: "web/see-started-applications-1",
      },
      {
        title: "Check how far they got",
        description: "Their status reads Applying, and the Progress bar shows how much they've filled in.",
      },
      {
        title: "Follow up if needed",
        description:
          "Open the application to see their contact email. They move to Ready to review when they submit.",
      },
    ],
  },
  {
    id: "accept-decline-application",
    platform: "web",
    topic: "Admissions",
    title: "Accept or decline an application",
    summary: "Move an application through your review with the Decision buttons.",
    keywords: ["accept", "decline", "reject", "under review", "observation", "withdraw", "decision"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "On Submissions, click the family's row.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Use the Decision buttons",
        description:
          "On Overview, click Mark under review, Schedule observation, Accept or Decline.",
        shot: "web/accept-decline-application-2",
      },
      {
        title: "Accept to start enrollment",
        description:
          "If the program has a published checklist, Accept opens Start enrollment so you can send it right away.",
      },
      {
        title: "Undo or withdraw",
        description:
          "After accepting, use Return to submitted, Withdraw or Decline from the ⋯ menu in Enrollment.",
      },
    ],
  },
  {
    id: "view-application-answers-pdf",
    platform: "web",
    topic: "Admissions",
    title: "View answers or download a PDF",
    summary: "Read a family's full application or save it as a PDF.",
    keywords: ["answers", "pdf", "download", "print", "application form", "responses"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "On Submissions, click the family's row.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Find the Application form card",
        description:
          "It's on Overview. Once enrollment has started, it moves to the Application form tab.",
      },
      {
        title: "View or download",
        description:
          "Click View application answers to read everything, or Download PDF to save a copy.",
      },
    ],
  },
  {
    id: "post-submit-notes-files",
    platform: "web",
    topic: "Admissions",
    title: "Track tours, interviews and shadow days",
    summary: "See which post-submit steps a family has booked, and keep internal notes on them.",
    keywords: ["post-application steps", "tour", "interview", "notes", "files", "mark complete", "shadow day"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open Post-application steps",
        description:
          "Open the application from Submissions. Post-application steps on Overview shows what's scheduled and what isn't.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Mark a step complete",
        description:
          "If the family did it outside MudKitchen, click Mark complete. You can add internal notes and files.",
      },
      {
        title: "Add notes and files",
        description:
          "On a scheduled step, click Notes & files. They're internal to your team only.",
      },
      {
        title: "Undo if needed",
        description:
          "Click Undo on a step you marked complete. The family can schedule it again in their portal.",
      },
    ],
  },
  {
    id: "start-enrollment",
    platform: "web",
    topic: "Admissions",
    title: "Start enrollment for an accepted student",
    summary: "Send the enrollment checklist to a family you've accepted.",
    keywords: ["start enrollment", "enrollment checklist", "accepted", "enroll", "send checklist"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the accepted application",
        description: "On Submissions, click the family's row. The program needs a published checklist.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Click Start enrollment",
        description: "It's in the Enrollment section on Overview.",
      },
      {
        title: "Pick options and confirm",
        description:
          "If an item has versions, pick the right one. Click Start enrollment; the family now has a checklist to complete.",
        shot: "web/start-enrollment-3",
      },
    ],
  },
  {
    id: "mark-enrolled",
    platform: "web",
    topic: "Admissions",
    title: "Mark a student as enrolled",
    summary: "Enroll a student directly, for example when paperwork was handled offline.",
    keywords: ["mark enrolled", "enrolled", "skip checklist", "offline", "enroll student"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "On Submissions, open an accepted or enrolling application.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Choose Mark as enrolled",
        description:
          "Click Mark as enrolled in Enrollment, or find it in the ⋯ menu next to Start enrollment.",
      },
      {
        title: "Pick how to handle the checklist",
        description:
          "Complete checklist and record payments marks every step done and records fees. Enroll only just changes the status.",
        shot: "web/mark-enrolled-3",
      },
    ],
  },
  {
    id: "add-second-parent",
    platform: "web",
    topic: "Admissions",
    title: "Add a second parent or guardian",
    summary: "Give another parent sign-in access to the same family portal.",
    keywords: ["second parent", "add parent", "guardian", "spouse", "co-parent", "portal access"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "On Submissions, click the family's row.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Open Family portal access",
        description: "Click the Family portal access tab, then Add parent.",
        shot: "web/add-second-parent-2",
      },
      {
        title: "Enter their details",
        description:
          "Add their first name, last name and email, then click Add access.",
      },
      {
        title: "Tell them how to sign in",
        description:
          "They sign in at your apply page with that email and a one-time code.",
      },
    ],
  },
  {
    id: "remove-guardian-access",
    platform: "web",
    topic: "Admissions",
    title: "Remove a parent's portal access",
    summary: "Stop an added parent from signing in to a family's portal.",
    keywords: ["remove parent", "remove access", "guardian", "revoke", "portal access"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open Family portal access",
        description: "Open the application from Submissions and click the Family portal access tab.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Remove the added parent",
        description:
          "Click Remove access next to a parent marked Added parent, then confirm. The Primary contact can't be removed here.",
      },
    ],
  },
  {
    id: "view-submission-payments",
    platform: "web",
    topic: "Admissions",
    title: "See payments for an application",
    summary: "See application fees and enrollment charges for one family.",
    keywords: ["payments", "fees", "application fee", "deposit", "paid", "charges"],
    requiredFeatures: SUBMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "On Submissions, click the family's row.",
        action: OPEN_SUBMISSIONS,
      },
      {
        title: "Open the Payments tab",
        description:
          "See what's Collected and Pending. Each payment shows what the family paid, the method and the type.",
      },
      {
        title: "See all payments",
        description: "For every family at once, open the History tab on Admissions → Payments.",
        action: OPEN_PAYMENTS,
      },
    ],
  },
];
