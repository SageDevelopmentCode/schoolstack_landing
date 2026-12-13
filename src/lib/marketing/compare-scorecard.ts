import { comparePath } from "@/lib/marketing/compare";
import { RIVALS } from "@/lib/marketing/features/rivals";
import type { CompareCell, RivalId, Source } from "@/lib/marketing/features/types";
import { FOUNDING_OFFER_OPEN, fromPriceToday, getPlan, setupFeeToday } from "@/lib/marketing/pricing";

/*
 * The at-a-glance scorecard on /compare: every platform, the questions microschool founders ask
 * first. Rows are phrased so a tick is good for the school. Every claim about another company
 * comes from that company's own website (research in docs/features-research/rival-*.md and
 * scorecard-existing-rivals.md). Where another platform does better, it's marked that way.
 */

export type ScorecardColumnId = "mudkitchen" | RivalId;
export type ScorecardRow = { label: string; cells: Record<ScorecardColumnId, CompareCell> };

const RIVAL_ORDER: RivalId[] = ["schoolcues", "sycamore", "gradelink", "brightwheel", "playground", "transparent-classroom"];

export const SCORECARD_COLUMNS: { id: ScorecardColumnId; name: string; href?: string }[] = [
  { id: "mudkitchen", name: "MudKitchen" },
  ...RIVAL_ORDER.map((id) => {
    const rival = RIVALS.find((r) => r.id === id);
    if (!rival) throw new Error(`Unknown rival: ${id}`);
    return { id, name: rival.name, href: comparePath(id) };
  }),
];

const NOT_LISTED = "Not listed";

/* ---------- Sources (each company's own site) ---------- */

const SC_PRICING: Source = { label: "SchoolCues: pricing for microschools", url: "https://www.schoolcues.com/pricing/microschools" };
const SC_PRICING_HUB: Source = { label: "SchoolCues: pricing", url: "https://www.schoolcues.com/pricing" };
const SC_MICRO: Source = { label: "SchoolCues: micro-school management software", url: "https://www.schoolcues.com/micro-schools" };
const SC_WEBSITE: Source = { label: "SchoolCues: school website", url: "https://www.schoolcues.com/school-website" };
const SC_APP: Source = { label: "SchoolCues help: get the app", url: "https://help.schoolcues.com/get-started/getting-started/get-the-app" };
const SC_REPORT_CARDS: Source = { label: "SchoolCues help: issue report cards", url: "https://help.schoolcues.com/administrators/grading/issue-report-cards" };

const SYC_PRICING: Source = { label: "Sycamore: pricing", url: "https://sycamoreleaf.com/pricing/" };
const SYC_PRODUCT: Source = { label: "Sycamore: Sycamore School", url: "https://sycamoreleaf.com/products/sycamore-school/" };
const SYC_PAYMENTS: Source = { label: "Sycamore: Sycamore Payments", url: "https://sycamoreleaf.com/products/sycamore-payments/" };
const SYC_WEBSITES: Source = { label: "Sycamore: school websites", url: "https://sycamoreleaf.com/solutions/school-websites/" };
const SYC_APP: Source = { label: "Sycamore: mobile app", url: "https://sycamoreleaf.com/products/mobile-app/" };
const SYC_TIMECARDS: Source = { label: "Sycamore Academy: Timecard Manager", url: "https://academy.sycamoreleaf.com/courses/timecard-mgr/" };

const GL_PRICING: Source = { label: "Gradelink: pricing calculator", url: "https://gradelink.com/pricing-calculator/" };
const GL_DEMO: Source = { label: "Gradelink: student information system for private schools", url: "https://gradelink.com/demo-b/" };
const GL_TRIAL: Source = { label: "Gradelink: try it now", url: "https://gradelink.com/try-it-now/" };
const GL_ENROLLMENT: Source = { label: "Gradelink: online enrollment", url: "https://gradelink.com/online-enrollment/" };
const GL_BILLING: Source = {
  label: "Gradelink help: tuition billing overview",
  url: "https://gradelink.freshdesk.com/en/support/solutions/articles/6000251693-tuition-billing-overview",
};
const GL_FAQ: Source = { label: "Gradelink: FAQs", url: "https://gradelink.com/faqs/" };
const GL_FEATURES: Source = { label: "Gradelink: features", url: "https://gradelink.com/features/" };

const GRADELINK_CELLS = {
  builtFor: { value: "Private K-12 schools", mark: "partial", source: GL_DEMO },
  prices: { value: "Yes, price calculator", mark: "yes", source: GL_PRICING },
  setup: { value: "$3 a student, $299 minimum", mark: "no", source: GL_PRICING },
  term: { value: "Yes, cancel any time", mark: "yes", source: GL_PRICING },
  trial: { value: "Demo account with sample data", mark: "partial", source: GL_TRIAL },
  fees: { value: "3% + 32¢", mark: "partial", source: GL_PRICING },
  admissions: { value: "Paid add-on, plus $497 setup", mark: "partial", source: GL_ENROLLMENT },
  billing: { value: "Yes, autopay through PaySimple", mark: "yes", source: GL_BILLING },
  website: { value: "Extra: $77/mo + setup", mark: "partial", source: GL_PRICING },
  app: { value: "Parents and students only", mark: "partial", source: GL_FAQ },
  gradebook: { value: "Yes, the core of it", mark: "yes", source: GL_PRICING },
  timeClock: { value: NOT_LISTED, mark: "unknown", source: GL_FEATURES },
} satisfies Record<string, CompareCell>;

const BW_HOME: Source = { label: "Brightwheel home page", url: "https://mybrightwheel.com/" };
const BW_PRICING: Source = { label: "Brightwheel: pricing", url: "https://mybrightwheel.com/pricing" };
const BW_TERMS: Source = { label: "Brightwheel: terms of service", url: "https://mybrightwheel.com/terms/" };
const BW_FEES: Source = {
  label: "Brightwheel help: service fees for payers",
  url: "https://help.mybrightwheel.com/en/articles/12805195-why-am-i-being-charged-service-fees-for-payers",
};
const BW_ADMISSIONS: Source = {
  label: "Brightwheel help: admissions features",
  url: "https://help.mybrightwheel.com/en/articles/6143589-overview-of-brightwheel-admissions-features",
};
const BW_BILLING: Source = {
  label: "Brightwheel help: billing settings",
  url: "https://help.mybrightwheel.com/en/articles/5599596-customize-your-billing-experience-in-settings",
};
const BW_PROGRESS: Source = {
  label: "Brightwheel help: learning progress reports",
  url: "https://help.mybrightwheel.com/en/articles/13415506-share-student-learning-progress-reports-with-families",
};
const BW_TIMECARDS: Source = { label: "Brightwheel help: staff timecards", url: "https://help.mybrightwheel.com/en/articles/1546574-add-manage-staff-timecards" };

const PG_FOR: Source = { label: "Playground: built for", url: "https://www.tryplayground.com/for" };
const PG_LLMS: Source = { label: "Playground: llms.txt", url: "https://www.tryplayground.com/llms.txt" };
const PG_BILLING: Source = { label: "Playground help: billing settings", url: "https://help.tryplayground.com/en/articles/6267221-configure-billing-settings" };
const PG_ENROLLMENT: Source = { label: "Playground help: enrollment overview", url: "https://help.tryplayground.com/en/articles/9702730-enrollment-overview" };
const PG_WEBSITES: Source = { label: "Playground: websites", url: "https://www.tryplayground.com/solutions/websites" };
const PG_APP: Source = { label: "Playground help: guardian app overview", url: "https://help.tryplayground.com/en/articles/5356813-guardian-app-overview" };
const PG_ASSESSMENTS: Source = {
  label: "Playground help: student assessments",
  url: "https://help.tryplayground.com/en/articles/7939126-student-assessments-activity-observations",
};
const PG_STAFF_HOURS: Source = { label: "Playground help: staff hours for teachers", url: "https://help.tryplayground.com/en/articles/9441159-staff-hours-for-teachers" };

const TC_HOME: Source = { label: "Transparent Classroom home page", url: "https://www.transparentclassroom.com/" };
const TC_PRICING: Source = { label: "Transparent Classroom: pricing", url: "https://www.transparentclassroom.com/pricing" };
const TC_TRIAL: Source = { label: "Transparent Classroom: free trial", url: "https://www.transparentclassroom.com/trial?locale=en" };
const TC_ONESPOT: Source = {
  label: "Transparent Classroom help: Onespot partnership",
  url: "https://transparent-classroom.helpscoutdocs.com/article/452-onespot-transparent-classroom-partnership",
};
const TC_APPLICATIONS: Source = { label: "Transparent Classroom help: applications", url: "https://transparent-classroom.helpscoutdocs.com/article/52-applications-overview" };
const TC_APP: Source = {
  label: "Transparent Classroom help: sharing with parents in the mobile app",
  url: "https://transparent-classroom.helpscoutdocs.com/article/40-share-with-parents-using-our-mobile-app",
};
const TC_CONFERENCE: Source = {
  label: "Transparent Classroom help: conference reports",
  url: "https://transparent-classroom.helpscoutdocs.com/article/80-generating-conference-report-drafts",
};
const TC_ATTENDANCE: Source = { label: "Transparent Classroom help: attendance overview", url: "https://transparent-classroom.helpscoutdocs.com/article/77-attendance-overview" };

const plus = getPlan("plus");
const starter = getPlan("starter");
/** Plus as a school signing up today pays it (the founding price while that offer is open). */
const founding = FOUNDING_OFFER_OPEN ? " founding" : "";

export const COMPARE_SCORECARD: ScorecardRow[] = [
  {
    label: "Built for microschools",
    cells: {
      mudkitchen: { value: "Yes, built in a microschool", mark: "yes" },
      schoolcues: { value: "Yes, has a microschool plan", mark: "yes", source: SC_MICRO },
      sycamore: { value: "Independent K-12, microschools included", mark: "partial", source: SYC_PRODUCT },
      gradelink: GRADELINK_CELLS.builtFor,
      brightwheel: { value: "Childcare centers and preschools", mark: "no", source: BW_HOME },
      playground: { value: "Child care programs", mark: "no", source: PG_FOR },
      "transparent-classroom": { value: "Montessori schools", mark: "partial", source: TC_HOME },
    },
  },
  {
    label: "Prices on its website",
    cells: {
      mudkitchen: { value: `Yes, $${starter.prices.small}, or Plus from $${fromPriceToday(plus)}/mo${founding}`, mark: "yes" },
      schoolcues: { value: "Yes, by student count", mark: "yes", source: SC_PRICING },
      sycamore: { value: "Yes, $4 per student", mark: "yes", source: SYC_PRICING },
      gradelink: GRADELINK_CELLS.prices,
      brightwheel: { value: "No, request pricing", mark: "no", source: BW_PRICING },
      playground: { value: "No, custom pricing", mark: "no", source: PG_LLMS },
      "transparent-classroom": { value: "Yes, $2 per child", mark: "yes", source: TC_PRICING },
    },
  },
  {
    label: "No setup fee",
    cells: {
      mudkitchen: { value: `None on Starter, $${setupFeeToday(plus)}${founding} on Plus`, mark: "partial" },
      schoolcues: { value: "No setup fees", mark: "yes", source: SC_PRICING },
      sycamore: { value: "Onboarding from $2,500", mark: "no", source: SYC_PRICING },
      gradelink: GRADELINK_CELLS.setup,
      brightwheel: { value: NOT_LISTED, mark: "unknown", source: BW_PRICING },
      playground: { value: NOT_LISTED, mark: "unknown", source: PG_LLMS },
      "transparent-classroom": { value: NOT_LISTED, mark: "unknown", source: TC_PRICING },
    },
  },
  {
    label: "Month to month, no contract",
    cells: {
      mudkitchen: { value: "Yes, cancel any time", mark: "yes" },
      schoolcues: { value: "12 months, paid upfront", mark: "no", source: SC_PRICING_HUB },
      sycamore: { value: "18-month minimum", mark: "no", source: SYC_PRICING },
      gradelink: GRADELINK_CELLS.term,
      brightwheel: { value: "Monthly or annual, auto-renews", mark: "partial", source: BW_TERMS },
      playground: { value: NOT_LISTED, mark: "unknown", source: PG_LLMS },
      "transparent-classroom": { value: "Yes, no contracts", mark: "yes", source: TC_TRIAL },
    },
  },
  {
    label: "Free trial",
    cells: {
      mudkitchen: { value: `No, Starter is $${starter.prices.small}/mo`, mark: "no" },
      schoolcues: { value: "Yes, 30 days", mark: "yes", source: SC_PRICING },
      sycamore: { value: "No-cost evaluation on request", mark: "partial", source: SYC_PRICING },
      gradelink: GRADELINK_CELLS.trial,
      brightwheel: { value: NOT_LISTED, mark: "unknown", source: BW_PRICING },
      playground: { value: NOT_LISTED, mark: "unknown", source: PG_LLMS },
      "transparent-classroom": { value: "Yes, free trial", mark: "yes", source: TC_TRIAL },
    },
  },
  {
    label: "Card fees at Stripe’s rate",
    cells: {
      mudkitchen: { value: "Yes, 2.9% + 30¢, no markup", mark: "yes" },
      schoolcues: { value: "3% + 30¢", mark: "partial", source: SC_PRICING },
      sycamore: { value: "3.9% + 30¢, plus 1% on bank", mark: "no", source: SYC_PAYMENTS },
      gradelink: GRADELINK_CELLS.fees,
      brightwheel: { value: "Card rate not published", mark: "unknown", source: BW_FEES },
      playground: { value: "Rates not published", mark: "unknown", source: PG_BILLING },
      "transparent-classroom": { value: "Through Onespot, rate not listed", mark: "unknown", source: TC_ONESPOT },
    },
  },
  {
    label: "Admissions in the main plan",
    cells: {
      mudkitchen: { value: "Yes, on every plan", mark: "yes" },
      schoolcues: { value: "Top plan (Unify) only", mark: "partial", source: SC_PRICING },
      sycamore: { value: "Yes, in the $4 plan", mark: "yes", source: SYC_PRICING },
      gradelink: GRADELINK_CELLS.admissions,
      brightwheel: { value: "Yes, admissions and waitlist", mark: "yes", source: BW_ADMISSIONS },
      playground: { value: "Yes, applications and waitlists", mark: "yes", source: PG_ENROLLMENT },
      "transparent-classroom": { value: "Yes, online applications", mark: "yes", source: TC_APPLICATIONS },
    },
  },
  {
    label: "Tuition billing with autopay",
    cells: {
      mudkitchen: { value: "Yes, card or bank", mark: "yes" },
      schoolcues: { value: "Yes, every plan", mark: "yes", source: SC_PRICING },
      sycamore: { value: "Yes, recurring and autopay", mark: "yes", source: SYC_PAYMENTS },
      gradelink: GRADELINK_CELLS.billing,
      brightwheel: { value: "Yes, autopay can be required", mark: "yes", source: BW_BILLING },
      playground: { value: "Yes, autopay can be required", mark: "yes", source: PG_BILLING },
      "transparent-classroom": { value: "Through Onespot, a partner", mark: "unknown", source: TC_ONESPOT },
    },
  },
  {
    label: "School website built for you",
    cells: {
      mudkitchen: { value: "Yes, included on Plus", mark: "yes" },
      schoolcues: { value: "Unify only, you build it", mark: "partial", source: SC_WEBSITE },
      sycamore: { value: "Extra: about $9K + $200/mo", mark: "partial", source: SYC_WEBSITES },
      gradelink: GRADELINK_CELLS.website,
      brightwheel: { value: NOT_LISTED, mark: "unknown", source: BW_HOME },
      playground: { value: "Yes, managed websites", mark: "yes", source: PG_WEBSITES },
      "transparent-classroom": { value: NOT_LISTED, mark: "unknown", source: TC_HOME },
    },
  },
  {
    label: "iPhone and Android app",
    cells: {
      mudkitchen: { value: "Yes, families, staff and admins", mark: "yes" },
      schoolcues: { value: "Yes, some admin tools iPhone-only", mark: "yes", source: SC_APP },
      sycamore: { value: "Yes, since January 2026", mark: "yes", source: SYC_APP },
      gradelink: GRADELINK_CELLS.app,
      brightwheel: { value: "Yes, App Store and Google Play", mark: "yes", source: BW_HOME },
      playground: { value: "Yes, iOS and Android", mark: "yes", source: PG_APP },
      "transparent-classroom": { value: "Yes, a parent app", mark: "yes", source: TC_APP },
    },
  },
  {
    label: "Gradebook and report cards",
    cells: {
      mudkitchen: { value: "No", mark: "no" },
      schoolcues: { value: "Yes, Manage plan and up", mark: "yes", source: SC_REPORT_CARDS },
      sycamore: { value: "Yes, custom report cards", mark: "yes", source: SYC_PRODUCT },
      gradelink: GRADELINK_CELLS.gradebook,
      brightwheel: { value: "Progress reports, no gradebook", mark: "partial", source: BW_PROGRESS },
      playground: { value: "Milestones, no report cards", mark: "partial", source: PG_ASSESSMENTS },
      "transparent-classroom": { value: "Conference reports, no gradebook", mark: "partial", source: TC_CONFERENCE },
    },
  },
  {
    label: "Staff time clock",
    cells: {
      mudkitchen: { value: "Yes, web or the app", mark: "yes" },
      schoolcues: { value: NOT_LISTED, mark: "unknown", source: SC_PRICING },
      sycamore: { value: "Yes, web or kiosk", mark: "yes", source: SYC_TIMECARDS },
      gradelink: GRADELINK_CELLS.timeClock,
      brightwheel: { value: "Yes, staff timecards", mark: "yes", source: BW_TIMECARDS },
      playground: { value: "Yes, app or tablet PIN", mark: "yes", source: PG_STAFF_HOURS },
      "transparent-classroom": { value: NOT_LISTED, mark: "unknown", source: TC_ATTENDANCE },
    },
  },
];

export type ScorecardStrength = { vendor: string; title: string; body: string; source: Source };

/** Honest "where others are stronger" cards. */
export const SCORECARD_STRENGTHS: ScorecardStrength[] = [
  {
    vendor: "SchoolCues",
    title: "A free trial and gradebooks",
    body: "30 days free before you pay, and gradebooks and report cards from its Manage plan.",
    source: SC_PRICING,
  },
  {
    vendor: "Gradelink",
    title: "Gradebooks, transcripts, no contract",
    body: "A full student information system from $99 a month, month to month, if grades come first.",
    source: GL_PRICING,
  },
  {
    vendor: "Sycamore School",
    title: "Every module, one price",
    body: "$4 per student a month with every module included, for bigger K-12 schools that want one system.",
    source: SYC_PRICING,
  },
  {
    vendor: "Transparent Classroom",
    title: "Montessori records for $2 a child",
    body: "Made for Montessori classrooms at $2 per child a month, charged only for children enrolled.",
    source: TC_PRICING,
  },
];

export const SCORECARD_COPY = {
  headlineLead: "Every platform,",
  headlineAccent: "row by row.",
  body: "The questions microschool founders ask first, for every platform we compare. A tick is good for your school, and where another platform does better, we say so.",
  caption: "MudKitchen compared with six school platforms on price, terms and what's included",
  rowHeader: "Question",
  scrollHint: "scroll sideways for every platform →",
  strengthsTitle: "Where others are stronger",
  strengthsBody: "No platform wins every row. If one of these matters most to your school, it may be the better fit.",
  checked:
    "SchoolCues, Sycamore and Gradelink checked December 2026; Brightwheel, Playground and Transparent Classroom checked November and December 2026, all from each company’s own website. Details change, so follow the links to confirm.",
  sources: "Sources",
} as const;
