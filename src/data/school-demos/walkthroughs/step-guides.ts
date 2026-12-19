import type { DemoWalkthroughStep } from "./shared";

/**
 * The short card shown on each demo step: what the founder is looking at, and one thing to
 * try. Keep both to a short line. Only point "try" at controls that work in the demo (pay,
 * roll call and form submit buttons are disabled previews, unless a step opts in and sets its
 * own `tryThis`).
 */
export type DemoStepGuide = {
  what: string;
  tryThis?: string;
};

/** Labels from the school's own website demo, so "try" names the real button. */
export type DemoStepGuideLabels = {
  /** The website's nav button (always visible at the top), which jumps to the inquiry form. */
  navCta: string;
  /** The inquiry form's submit button. */
  submitLabel: string;
};

const GUIDES: Record<string, (labels: DemoStepGuideLabels) => DemoStepGuide> = {
  discover: ({ navCta }) => ({
    what: "Your website, with inquiries wired straight into MudKitchen.",
    tryThis: `Tap “${navCta}” at the top.`,
  }),
  inquiry: ({ submitLabel }) => ({
    what: "Every inquiry lands in your admin, not an inbox.",
    tryThis: `Fill it in and tap “${submitLabel}”, then Next.`,
  }),
  "view-lead": () => ({
    what: "New inquiries show up here with the family’s details.",
  }),
  "send-application-link": () => ({
    what: "Accepting a family sends them their enrollment checklist.",
  }),
  "parent-enrollment": () => ({
    what: "Families finish forms, agreements and fees in one checklist.",
  }),
  "parent-pays-tuition": () => ({
    what: "Parents see what’s due and pay, or turn on autopay.",
    // The walkthrough family has one child, so point at the schedule, not child tabs.
    tryThis: "Tap “View full schedule” to see every payment.",
  }),
  "teacher-attendance": () => ({
    what: "Teachers mark attendance from the class roster.",
    tryThis: "Tap Not marked to see who’s left.",
  }),
  "teacher-hours": () => ({
    what: "Teachers clock in and out, and you approve any changes.",
  }),
  "admin-tuition": () => ({
    what: "Every family's tuition and this month's payments in one list.",
    tryThis: "Open a family to see their payments.",
  }),
  committees: () => ({
    what: "Each committee gets its own tasks, files, dates and messages.",
  }),
  "teacher-messages": () => ({
    what: "Teachers message families straight from their own portal.",
  }),
  // Every `preview: "phone"` step (real app screenshots).
  phone: () => ({
    what: "Real screens from the MudKitchen app, set up as your school.",
    tryThis: "Tap a screen name under the phone to jump to it.",
  }),
  // `preview: "concept"` steps, by concept id (new-feature mockups, labelled as concepts).
  "concept:sponsor-tuition-admin": () => ({
    what: "Sponsor gifts applied straight to a family's semester bill.",
    tryThis: "Pick a student, drag the slider, then tap “Apply sponsorship”.",
  }),
  "concept:sponsor-tuition-parent": () => ({
    what: "The family sees the sponsor's share and pays only the rest.",
    tryThis: "Tap “Pay $2,000” to pay the remaining balance.",
  }),
  "concept:fundraiser-events": () => ({
    what: "Every fundraiser's sponsors, teams and goal in one place.",
    tryThis: "Open the Golf Scramble and tap “Add sponsor”.",
  }),
  "concept:learning-profile": () => ({
    what: "How each child learns best, kept for staff only.",
    tryThis: "Add a “What worked today” note and save it.",
  }),
  "concept:homeschool-records": () => ({
    what: "Homeschool records and transcripts, kept as the year goes.",
    tryThis: "Open a student and tap “Generate portfolio”.",
  }),
  "concept:skills-tracker": () => ({
    what: "Tap a skill's status; MudKitchen saves who and when.",
    tryThis: "Tap Josiah, then ELA, then Blends. Pick a status and Save.",
  }),
  "concept:student-summary": () => ({
    what: "Your Student Summary, built from what teachers marked.",
    tryThis: "Pick a student and a window, then tap “Generate summary”.",
  }),
  "concept:education-plan": () => ({
    what: "A plan whose goals fill in from the latest skill marks.",
    tryThis: "Tap “Send for signature” and sign as Danielle.",
  }),
  "concept:impact-dashboard": () => ({
    what: "Your impact numbers, counted from your own records.",
    tryThis: "Switch to 2025-26, open “How we got this”, then export a card.",
  }),
  "concept:mass-text": () => ({
    what: "One text to every family, a program or a committee.",
    tryThis: "Pick a program, start from a template, then tap “Send text”.",
  }),
  "mobile-app": () => ({
    what: "The same tools in the MudKitchen app for families, staff and admins.",
    tryThis: "Tap the arrows to flip through the screens.",
  }),
};

/** Step 2 has many ids (`inquire`, `discovery-call`, `schedule-tour`, …); they're all the inquiry form. */
function guideKey(step: DemoWalkthroughStep): string {
  if (GUIDES[step.id]) return step.id;
  if (step.preview === "concept" && step.concept) return `concept:${step.concept}`;
  if (step.preview === "phone") return "phone";
  if ((step.preview ?? "website") === "website" && step.scrollTarget === "form") return "inquiry";
  return step.id;
}

/** The guide for a step, or null (the contact and recap steps speak for themselves). `previewHint` overrides `what`. */
export function getStepGuide(
  step: DemoWalkthroughStep | undefined,
  labels: DemoStepGuideLabels,
): DemoStepGuide | null {
  if (!step || step.preview === "recap") return null;
  const build = Object.prototype.hasOwnProperty.call(GUIDES, guideKey(step)) ? GUIDES[guideKey(step)] : null;
  const guide = build ? build(labels) : null;
  const tryThis = step.tryThis ?? guide?.tryThis;
  if (step.previewHint) return { what: step.previewHint, tryThis };
  return guide ? { ...guide, tryThis } : null;
}
