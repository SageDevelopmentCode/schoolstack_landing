import type { FaqItem } from "@/lib/faq";

/*
 * MudKitchen pricing: the one source of truth for /pricing, the home pricing section,
 * the FAQ and llms.txt. Change a price here and every page follows.
 *
 * Plans are picked by what a school needs; the price inside a plan depends on the school's
 * size band (enrolled students), not a per-student meter.
 */

export const PRICING_PATH = "/pricing";
/** Last time prices or plan contents changed (sitemap lastModified). */
export const PRICING_UPDATED = "2026-12-13";
export const TRY_FREE_PATH = "/try";

export type PlanId = "starter" | "plus" | "premium";
export type BandId = "small" | "medium" | "large" | "xl";

export type PricingBand = {
  id: BandId;
  /** Short label for the size picker. */
  label: string;
  /** Long label for sentences and tables. */
  long: string;
};

export const PRICING_BANDS: readonly PricingBand[] = [
  { id: "small", label: "Up to 25", long: "up to 25 students" },
  { id: "medium", label: "26–60", long: "26 to 60 students" },
  { id: "large", label: "61–120", long: "61 to 120 students" },
  { id: "xl", label: "120+", long: "more than 120 students" },
];

export const DEFAULT_BAND: BandId = "small";

/** Monthly price in US dollars per band; `null` = talk to us. */
export type BandPrices = Record<BandId, number | null>;

export type PricingPlan = {
  id: PlanId;
  name: string;
  /** Who it's for, one line. */
  tagline: string;
  prices: BandPrices;
  /** One-time setup fee in US dollars; 0 = self-serve, no fee. */
  setupFee: number;
  /** Same price at every size (no band). */
  flat?: boolean;
  /** The plan the page steers toward (the one forest panel). */
  featured?: boolean;
  /** Sticker taped to the top of the card, e.g. "Most popular". */
  badge?: string;
  includesLead?: string;
  includes: readonly string[];
  cta: { label: string; href: "try" | "demo" };
};

/*
 * Founding schools. `prices` and `setupFee` below are the STANDARD prices: what schools pay
 * once the founding spots are gone, so the crossed-out price on the page is a real price.
 * The first FOUNDING_SCHOOL_LIMIT schools on Plus or Premium pay 25% less for as long as they
 * stay, and half the setup fee. Starter has no founding price.
 * When the founding spots are full, set FOUNDING_OFFER_OPEN to false: every page, the
 * calculator and the scorecard then show the standard price.
 */
export const FOUNDING_OFFER_OPEN = true;
/** Founding schools: this share off, kept for as long as the school stays. */
export const FOUNDING_DISCOUNT = 0.25;
/** Founding schools: this share off the one-time setup fee. */
export const FOUNDING_SETUP_DISCOUNT = 0.5;
export const FOUNDING_SCHOOL_LIMIT = 25;

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For founders opening a school or filling seats: take inquiries, tours and applications in one place.",
    prices: { small: 19, medium: 19, large: 19, xl: 19 },
    setupFee: 0,
    flat: true,
    includes: [
      "Programs and application forms",
      "Applications inbox",
      "Tours and visits",
      "Application fees",
      "School schedule",
      "Newsletters",
    ],
    cta: { label: "Start on Starter", href: "try" },
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "Every part of MudKitchen, for running the whole school in one place.",
    prices: { small: 159, medium: 239, large: 359, xl: null },
    setupFee: 799,
    featured: true,
    badge: "Most popular",
    includesLead: "Everything in Starter, and",
    includes: [
      "Enrollment checklists and e-signed agreements",
      "Student and family records",
      "Tuition, autopay, payment plans and late fees",
      "Finances: every payment in one place",
      "Messages, bulletin, calendar and photos",
      "Attendance and pickup",
      "Staff portal, app and time clock",
      "The full app for families, staff and admins",
      "School website, built for you",
      "Guided setup and data import",
    ],
    cta: { label: "Book a demo", href: "demo" },
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "Everything in Plus, with our team doing the busywork alongside you.",
    prices: { small: 345, medium: 479, large: 665, xl: null },
    setupFee: 1599,
    includesLead: "Everything in Plus, and",
    includes: [
      "Same-business-day replies and a direct line to us",
      "Website edits done for you, as many as you need",
      "Help sending newsletters and setting up each term",
      "Staff training and a full data migration",
      "A quarterly operations review",
      "Several locations under one login",
    ],
    cta: { label: "Book a demo", href: "demo" },
  },
];

export function getPlan(id: PlanId): PricingPlan {
  const plan = PRICING_PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** Founding price, rounded to whole dollars. */
export function foundingPrice(price: number): number {
  return Math.round(price * (1 - FOUNDING_DISCOUNT));
}

/** Founding setup fee, rounded down to whole dollars ($799 → $399). */
export function foundingSetupFee(fee: number): number {
  return Math.floor(fee * (1 - FOUNDING_SETUP_DISCOUNT));
}

/** Plus and Premium have a founding price; Starter doesn't. */
export function hasFoundingPrice(plan: PricingPlan): boolean {
  return plan.setupFee > 0;
}

/** True when the page shows this plan's founding price next to the crossed-out standard one. */
export function showsFoundingPrice(plan: PricingPlan): boolean {
  return FOUNDING_OFFER_OPEN && hasFoundingPrice(plan);
}

/** What a school signing up today pays a month: the founding price while the offer is open. */
export function priceToday(plan: PricingPlan, band: BandId): number | null {
  const price = plan.prices[band];
  return price !== null && showsFoundingPrice(plan) ? foundingPrice(price) : price;
}

/** The one-time setup fee a school signing up today pays. */
export function setupFeeToday(plan: PricingPlan): number {
  return showsFoundingPrice(plan) ? foundingSetupFee(plan.setupFee) : plan.setupFee;
}

function listedPrices(plan: PricingPlan, today: boolean): number[] {
  return PRICING_BANDS.map((b) => (today ? priceToday(plan, b.id) : plan.prices[b.id])).filter((v): v is number => typeof v === "number");
}

/** Lowest standard price for a plan (the "from" price). */
export function fromPrice(plan: PricingPlan): number {
  return Math.min(...listedPrices(plan, false));
}

/** Lowest price a school signing up today pays for a plan. */
export function fromPriceToday(plan: PricingPlan): number {
  return Math.min(...listedPrices(plan, true));
}

const ALL_LISTED_PRICES = PRICING_PLANS.flatMap((p) => listedPrices(p, true));
export const PRICING_LOW_PRICE = Math.min(...ALL_LISTED_PRICES);
export const PRICING_HIGH_PRICE = Math.max(...ALL_LISTED_PRICES);

export function formatPrice(price: number): string {
  return `$${price.toLocaleString("en-US")}`;
}

/* ------------------------------------------------------------------ */
/* Page copy                                                          */
/* ------------------------------------------------------------------ */

export const PRICING_HERO_COPY = {
  eyebrow: "Pricing",
  headlineLead: "Simple prices.",
  headlineAccent: "No contract.",
  body: "Starter is self-serve. Plus and Premium are priced by school size, with a one-time setup fee to get you running. Month to month, no fee on tuition.",
  bandQuestion: "How many students are enrolled?",
  perMonth: "/mo",
  anySize: "Any school size",
  noSetupFee: "No setup fee",
  setupFee: "setup",
  talkToUs: "Let’s talk",
  talkToUsBody: "For more than 120 students, we’ll set a price with you.",
  foundingBadge: "Now accepting founding schools",
  foundingBody: `${Math.round(FOUNDING_DISCOUNT * 100)}% off for life and half-off setup, for our first ${FOUNDING_SCHOOL_LIMIT} schools.`,
  foundingSticker: `${Math.round(FOUNDING_DISCOUNT * 100)}% off`,
  foundingStickerWhy: "founding school",
  foundingPriceLabel: `Founding price, ${Math.round(FOUNDING_DISCOUNT * 100)}% off for life`,
  standardPrice: "Standard price",
  foundingSetup: "founding setup, half off",
} as const;

export const PRICING_COMPARE_COPY = {
  headlineLead: "What’s in",
  headlineAccent: "each plan",
  body: "Plus and Premium have every feature. Premium adds our team’s time.",
  featureColumn: "Feature",
} as const;

export type PlanMark = true | false | string;

/** "$399 founding ($799)" while the founding offer is open, else "$799". */
function setupFeeMark(plan: PricingPlan): string {
  return showsFoundingPrice(plan)
    ? `${formatPrice(setupFeeToday(plan))} founding (${formatPrice(plan.setupFee)})`
    : formatPrice(plan.setupFee);
}

export type PricingCompareRow = {
  label: string;
  marks: Record<PlanId, PlanMark>;
};

export type PricingCompareGroup = { heading: string; rows: readonly PricingCompareRow[] };

const ALL: Record<PlanId, PlanMark> = { starter: true, plus: true, premium: true };
const FULL: Record<PlanId, PlanMark> = { starter: false, plus: true, premium: true };
const PREMIUM_ONLY: Record<PlanId, PlanMark> = { starter: false, plus: false, premium: true };

export const PRICING_COMPARE_GROUPS: readonly PricingCompareGroup[] = [
  {
    heading: "Admissions and enrollment",
    rows: [
      { label: "Programs, application forms and applications inbox", marks: ALL },
      { label: "Tours, visits and application fees", marks: ALL },
      { label: "Enrollment checklists and e-signed agreements", marks: FULL },
      { label: "Student and family records", marks: FULL },
    ],
  },
  {
    heading: "Tuition and billing",
    rows: [
      { label: "Tuition plans, autopay and payment plans", marks: FULL },
      { label: "Late fees and payment reminders", marks: FULL },
      { label: "Finances: transactions and revenue", marks: FULL },
    ],
  },
  {
    heading: "Families",
    rows: [
      { label: "Newsletters", marks: ALL },
      { label: "Parent portal and app: billing, children, forms and documents", marks: FULL },
      { label: "Messages, bulletin, calendar and photos", marks: FULL },
    ],
  },
  {
    heading: "The school day",
    rows: [
      { label: "Attendance and pickup", marks: FULL },
      { label: "Classrooms, committees and classroom signups", marks: FULL },
      { label: "Staff portal, app and time clock", marks: FULL },
    ],
  },
  {
    heading: "Support and service",
    rows: [
      { label: "Support replies", marks: { starter: "2 business days", plus: "Next business day", premium: "Same business day" } },
      { label: "Direct line to our team", marks: PREMIUM_ONLY },
      { label: "Setup and data import", marks: { starter: "Self-serve", plus: "Done with you", premium: "Full migration" } },
      { label: "One-time setup fee", marks: { starter: "None", plus: setupFeeMark(getPlan("plus")), premium: setupFeeMark(getPlan("premium")) } },
      { label: "Staff training sessions", marks: PREMIUM_ONLY },
      { label: "School website, built for you", marks: FULL },
      { label: "Website edits", marks: { starter: false, plus: "On request", premium: "Done for you" } },
      { label: "Help with newsletters and term setup", marks: PREMIUM_ONLY },
      { label: "Quarterly operations review", marks: PREMIUM_ONLY },
      { label: "Several locations under one login", marks: PREMIUM_ONLY },
    ],
  },
];

export const PRICING_RULES_COPY = {
  headlineLead: "The fine print,",
  headlineAccent: "in plain words",
  body: "No surprises later. This is how billing works for every school.",
} as const;

export type PricingRule = { emoji: string; title: string; body: string };

const starter = getPlan("starter");
const plus = getPlan("plus");
const premium = getPlan("premium");
const STARTER_PRICE = starter.prices.small as number;

export const PRICING_RULES: readonly PricingRule[] = [
  {
    emoji: "📅",
    title: "Month to month",
    body: "No contract and no cancellation fee. Cancel any time, and export your data whenever you want.",
  },
  {
    emoji: "🛠️",
    title: "Setup, done for you",
    body: `Starter is self-serve with no setup fee. On Plus (${formatPrice(plus.setupFee)}) and Premium (${formatPrice(premium.setupFee)}) we import your families, set up your tuition and build your website. You pay it once, and founding schools pay half.`,
  },
  {
    emoji: "💳",
    title: "Stripe at cost",
    body: "MudKitchen takes no cut of tuition. Payments cost Stripe’s own rate: 2.9% + 30¢ by card, 0.8% by bank (at most $5).",
  },
  {
    emoji: "🧮",
    title: "How we count students",
    body: "We count enrolled students on the 1st of the month. Applicants and waitlisted families don’t count. You only move up a size after two months in a row over its limit, and we tell you first.",
  },
  {
    emoji: "☀️",
    title: "Closed for summer?",
    body: `Drop to Starter (${formatPrice(STARTER_PRICE)}/mo) for any month you’re closed. Everything is kept, and applications keep coming in.`,
  },
  {
    emoji: "🔒",
    title: "Your price stays put",
    body: "Your price never goes up while you stay on your plan.",
  },
  {
    emoji: "🌼",
    title: "Founding schools",
    body: `Our first ${FOUNDING_SCHOOL_LIMIT} schools on Plus or Premium get ${Math.round(FOUNDING_DISCOUNT * 100)}% off for as long as they stay, and half off setup. After that, new schools pay the standard price.`,
  },
];

/* ------------------------------------------------------------------ */
/* How it compares: only facts from each vendor's own pricing page.   */
/* ------------------------------------------------------------------ */

export const PRICING_MARKET_CHECKED = "December 2026";

/** Student counts a visitor can pick in the calculator. */
export const PRICING_CALC_STUDENTS = [10, 25, 50, 100] as const;
export const PRICING_CALC_DEFAULT_STUDENTS = 25;
/** Yearly tuition per student the calculator starts with. */
export const PRICING_CALC_DEFAULT_TUITION = 10000;

/** Which size band a student count falls in. */
export function bandForStudents(students: number): BandId {
  if (students <= 25) return "small";
  if (students <= 60) return "medium";
  if (students <= 120) return "large";
  return "xl";
}

/**
 * Sycamore School, from https://sycamoreleaf.com/pricing/ (checked December 2026):
 * $4 per student per month, onboarding from $2,500, 18-month minimum contract.
 * Cards 3.9% + 30¢ (Stripe: 2.9% + 30¢). Bank 1.8% capped at $5 plus a 1% uncapped
 * banking fee (Stripe: 0.8% capped at $5). So every tuition dollar costs at least
 * 1% more to collect, whether families pay by card or bank.
 */
export const SYCAMORE = {
  name: "Sycamore School",
  perStudentMonthly: 4,
  setup: 2500,
  minimumMonths: 18,
  extraPaymentFeeRate: 0.01,
  source: "https://sycamoreleaf.com/pricing/",
} as const;

/**
 * Gradelink, from its own price calculator (checked December 2026): the student information
 * system is $99 / $121 / $164 / $210 a month up to 25 / 50 / 100 / 150 active students; setup
 * is $3 a student with a $299 minimum. Admissions (EnrollMe) is an add-on at $5 a student a
 * year, $249 minimum, plus $497 setup. "Gradelink is a Subscription - Not a Contract."
 * Payments through PaySimple: card 3.00% + $0.32, ACH 0.50% + $0.50. Websites are a separate
 * product ($77 a month plus setup).
 */
export const GRADELINK_SOURCE = "https://gradelink.com/pricing-calculator/";

export const GRADELINK = {
  name: "Gradelink",
  setupPerStudent: 3,
  setupMinimum: 299,
  admissionsPerStudentYearly: 5,
  admissionsMinimumYearly: 249,
  admissionsSetup: 497,
  source: GRADELINK_SOURCE,
} as const;

const GRADELINK_TIERS: [maxStudents: number, monthly: number][] = [
  [25, 99],
  [50, 121],
  [100, 164],
  [150, 210],
];

/** Gradelink's published monthly price at a student count; null above the tiers we track. */
export function gradelinkMonthly(students: number): number | null {
  return GRADELINK_TIERS.find(([max]) => students <= max)?.[1] ?? null;
}

export function gradelinkSetup(students: number): number {
  return Math.max(GRADELINK.setupMinimum, GRADELINK.setupPerStudent * students);
}

export function gradelinkAdmissionsYearly(students: number): number {
  return Math.max(GRADELINK.admissionsMinimumYearly, GRADELINK.admissionsPerStudentYearly * students);
}

/**
 * SchoolCues, from https://www.schoolcues.com/pricing/microschools and /pricing/small-schools
 * (checked December 2026). Unify is the plan with admissions, online enrollment and the
 * website, so it's the one to set against Plus: $149 / $179 / $209 a month for 1–10 / 11–20 /
 * 21–30 students; above 30 only "from $239/mo for 40 students" is published. Every plan is a
 * 12-month commitment paid once a year; no setup fees. Cards 3% + 30¢ (Stripe: 2.9% + 30¢),
 * bank 0.8% up to $5 with a 50¢ minimum (Stripe's bank rate without the minimum). The extra
 * depends on how families pay, and a bank-only school pays almost nothing more, so none is counted.
 */
export const SCHOOLCUES = {
  name: "SchoolCues",
  plan: "Unify",
  setup: 0,
  minimumMonths: 12,
  source: "https://www.schoolcues.com/pricing/microschools",
  largerSchoolsSource: "https://www.schoolcues.com/pricing/small-schools",
} as const;

/** SchoolCues Unify's monthly price; `atLeast` = only a starting price is published. */
export function schoolcuesMonthly(students: number): { price: number; atLeast: boolean } {
  if (students <= 10) return { price: 149, atLeast: false };
  if (students <= 20) return { price: 179, atLeast: false };
  if (students <= 30) return { price: 209, atLeast: false };
  return { price: 239, atLeast: true };
}

export type CostVendor = "mudkitchen" | "schoolcues" | "sycamore";

export type CostBreakdown = {
  setup: number;
  subscription: number;
  /** Payment fees above Stripe's own rate. */
  extraPaymentFees: number;
  total: number;
  /** Only a starting price is published, so the real total may be higher. */
  atLeast?: boolean;
};

/** Plus at this size, at the price a school signing up today pays (founding while open). */
function plusMonthly(students: number): number | null {
  return priceToday(plus, bandForStudents(students));
}

function vendorMonthly(vendor: CostVendor, students: number): { price: number; atLeast: boolean } | null {
  if (vendor === "mudkitchen") {
    const price = plusMonthly(students);
    return price === null ? null : { price, atLeast: false };
  }
  if (vendor === "schoolcues") return schoolcuesMonthly(students);
  return { price: SYCAMORE.perStudentMonthly * students, atLeast: false };
}

function breakdown(setup: number, subscription: number, extraPaymentFees: number, atLeast = false): CostBreakdown {
  const total = setup + subscription + extraPaymentFees;
  return atLeast ? { setup, subscription, extraPaymentFees, total, atLeast } : { setup, subscription, extraPaymentFees, total };
}

/** Setup + 12 months + payment fees above Stripe's rate. */
export function firstYearCost(vendor: CostVendor, students: number, tuition: number): CostBreakdown | null {
  const monthly = vendorMonthly(vendor, students);
  if (monthly === null) return null;
  if (vendor === "mudkitchen") return breakdown(setupFeeToday(plus), monthly.price * 12, 0);
  if (vendor === "schoolcues") return breakdown(SCHOOLCUES.setup, monthly.price * 12, 0, monthly.atLeast);
  const fees = Math.round(students * Math.max(0, tuition) * SYCAMORE.extraPaymentFeeRate);
  return breakdown(SYCAMORE.setup, monthly.price * 12, fees);
}

/** What you've signed up to pay before you're free to leave: setup + the shortest term. */
export function dayOneCommitment(vendor: CostVendor, students: number): CostBreakdown | null {
  const monthly = vendorMonthly(vendor, students);
  if (monthly === null) return null;
  if (vendor === "mudkitchen") return breakdown(setupFeeToday(plus), monthly.price, 0);
  if (vendor === "schoolcues") return breakdown(SCHOOLCUES.setup, monthly.price * SCHOOLCUES.minimumMonths, 0, monthly.atLeast);
  return breakdown(SYCAMORE.setup, monthly.price * SYCAMORE.minimumMonths, 0);
}

export type VendorReceipt = {
  vendor: CostVendor;
  /** Monthly price (a starting price when `atLeast`). */
  monthly: number;
  setup: number;
  extraPaymentFees: number;
  firstYear: number;
  /** Shortest term you can sign up for. */
  term: string;
  /** Setup plus the shortest term: what you owe before you can leave. */
  owedBeforeLeaving: number;
  /** Only a starting price is published, so the real numbers may be higher. */
  atLeast: boolean;
};

const VENDOR_TERMS: Record<CostVendor, string> = {
  mudkitchen: "Month to month",
  schoolcues: `${SCHOOLCUES.minimumMonths} months, paid upfront`,
  sycamore: `${SYCAMORE.minimumMonths}-month minimum`,
};

/** One vendor's receipt for the calculator: the first year line by line, then the contract. */
export function vendorReceipt(vendor: CostVendor, students: number, tuition: number): VendorReceipt | null {
  const monthly = vendorMonthly(vendor, students);
  const year = firstYearCost(vendor, students, tuition);
  const day = dayOneCommitment(vendor, students);
  if (!monthly || !year || !day) return null;
  return {
    vendor,
    monthly: monthly.price,
    setup: year.setup,
    extraPaymentFees: year.extraPaymentFees,
    firstYear: year.total,
    term: VENDOR_TERMS[vendor],
    owedBeforeLeaving: day.total,
    atLeast: monthly.atLeast,
  };
}

export function formatDollars(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export const PRICING_MARKET_COPY = {
  headlineLead: "How that",
  headlineAccent: "compares",
  body: "Plus against SchoolCues and Sycamore, two all-in-one school platforms with admissions in the plan and their prices on their own websites. Pick your size and tuition to see your own numbers.",
  studentsQuestion: "Students enrolled",
  tuitionLabel: "Yearly tuition per student",
  receipt: {
    monthly: "Monthly",
    setup: "Setup",
    extraPaymentFees: "Extra payment fees",
    feesNotes: { mudkitchen: "Stripe’s own rate", schoolcues: "near Stripe’s rate", sycamore: "1% of tuition" },
    vendors: {
      mudkitchen: { name: "MudKitchen", plan: FOUNDING_OFFER_OPEN ? "Plus, founding price" : "Plus" },
      schoolcues: { name: SCHOOLCUES.name, plan: `${SCHOOLCUES.plan} plan` },
      sycamore: { name: SYCAMORE.name, plan: "Every module" },
    },
    firstYear: "First year",
    term: "Contract",
    owedBeforeLeaving: "Minimum commitment",
    lowest: "Lowest first year",
    from: "from",
  },
  foundingNote: FOUNDING_OFFER_OPEN
    ? `MudKitchen shows the founding price (first ${FOUNDING_SCHOOL_LIMIT} schools).`
    : "",
  atLeastPrefix: "at least",
  atLeastNote: "SchoolCues only publishes a starting price above 30 students.",
  savingsLead: "You’d keep",
  savingsTail: "in your first year compared with Sycamore.",
  feesCaption: "Sycamore charges at least 1 point over Stripe’s card and bank rates, so we add 1% of your tuition.",
  termsTitle: "Side by side",
  termsCaption: "Every cell comes from each company’s own website.",
  othersNote:
    "Childcare apps such as Famly ($49 a month for up to 30 children) and record keepers such as Transparent Classroom ($2 per child a month) cost less. They’re built for daycare centers and classroom records, and neither lists a school website.",
  othersLinks: [
    { name: "Famly", href: "https://www.famly.co/us/pricing" },
    { name: "Transparent Classroom", href: "https://www.transparentclassroom.com/pricing?locale=en" },
  ],
  checked: `Checked ${PRICING_MARKET_CHECKED}. Prices change; follow the links.`,
  compareLink: "See every comparison, feature by feature",
  sourceLabel: "Source",
  cta: "Book a demo",
} as const;

export const PRICING_TERMS_VENDORS = [
  { id: "mudkitchen", name: FOUNDING_OFFER_OPEN ? "MudKitchen Plus, founding" : "MudKitchen Plus", source: undefined },
  { id: "schoolcues", name: `${SCHOOLCUES.name} ${SCHOOLCUES.plan}`, source: SCHOOLCUES.source },
  { id: "sycamore", name: SYCAMORE.name, source: SYCAMORE.source },
  { id: "gradelink", name: "Gradelink", source: GRADELINK_SOURCE },
] as const;

export type TermsVendorId = (typeof PRICING_TERMS_VENDORS)[number]["id"];
export type TermsCell = string | true;
export type TermsRow = { label: string; cells: Record<TermsVendorId, TermsCell> };

export const PRICING_NOT_LISTED = "Not listed";

/** The side-by-side grid at a student count. `true` = included. */
export function pricingTermsRows(students: number): TermsRow[] {
  const plusPrice = plusMonthly(students);
  const gradelink = gradelinkMonthly(students);
  const schoolcues = schoolcuesMonthly(students);
  return [
    {
      label: `Monthly price, ${students} students`,
      cells: {
        mudkitchen: plusPrice === null ? PRICING_HERO_COPY.talkToUs : `${formatPrice(plusPrice)}/mo`,
        schoolcues: `${schoolcues.atLeast ? "From " : ""}${formatPrice(schoolcues.price)}/mo`,
        sycamore: `${formatDollars(SYCAMORE.perStudentMonthly * students)}/mo`,
        gradelink: gradelink === null ? PRICING_NOT_LISTED : `${formatPrice(gradelink)}/mo`,
      },
    },
    {
      label: "Setup",
      cells: { mudkitchen: formatDollars(setupFeeToday(plus)), schoolcues: "None", sycamore: `From ${formatDollars(SYCAMORE.setup)}`, gradelink: formatDollars(gradelinkSetup(students)) },
    },
    {
      label: "Shortest term",
      cells: { mudkitchen: "Month to month", schoolcues: "12 months, paid upfront", sycamore: `${SYCAMORE.minimumMonths} months`, gradelink: "Month to month" },
    },
    {
      label: "Card payments",
      cells: { mudkitchen: "2.9% + 30¢", schoolcues: "3% + 30¢", sycamore: "3.9% + 30¢", gradelink: "3% + 32¢" },
    },
    {
      label: "Bank payments",
      cells: { mudkitchen: "0.8%, at most $5", schoolcues: "0.8%, $0.50 to $5", sycamore: "1.8%, at most $5, plus 1%", gradelink: "0.5% + 50¢" },
    },
    { label: "Admissions", cells: { mudkitchen: true, schoolcues: true, sycamore: true, gradelink: `Add-on: ${formatDollars(gradelinkAdmissionsYearly(students))}/yr + ${formatDollars(GRADELINK.admissionsSetup)} setup` } },
    { label: "Tuition billing", cells: { mudkitchen: true, schoolcues: true, sycamore: true, gradelink: true } },
    { label: "Parent app or portal", cells: { mudkitchen: true, schoolcues: true, sycamore: true, gradelink: true } },
    { label: "Attendance", cells: { mudkitchen: true, schoolcues: true, sycamore: true, gradelink: true } },
    {
      label: "School website",
      cells: { mudkitchen: "Built for you", schoolcues: "Customizable website", sycamore: "Extra: about $9K + $200/mo", gradelink: "Extra: $77/mo + setup" },
    },
  ];
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                */
/* ------------------------------------------------------------------ */

function bandPriceSentence(plan: PricingPlan, today = false): string {
  const parts = PRICING_BANDS.filter((b) => plan.prices[b.id] !== null).map(
    (b) => `${formatPrice((today ? priceToday(plan, b.id) : plan.prices[b.id]) as number)} a month for ${b.long}`,
  );
  return parts.join(", ");
}

const FOUNDING_SENTENCE = FOUNDING_OFFER_OPEN
  ? ` MudKitchen is now accepting founding schools: the first ${FOUNDING_SCHOOL_LIMIT} schools on Plus or Premium get ${Math.round(FOUNDING_DISCOUNT * 100)}% off for as long as they stay and half off setup, so Plus is ${bandPriceSentence(plus, true)}, with a ${formatPrice(setupFeeToday(plus))} setup fee.`
  : "";

export const PRICING_SUMMARY = `MudKitchen has three plans. Starter covers inquiries, tours, applications, application fees and newsletters for ${formatPrice(STARTER_PRICE)} a month at any size. Plus has every feature: enrollment, student records, tuition billing with autopay, the parent portal and app, messages, attendance, the staff portal and time clock, and a school website built for you: ${bandPriceSentence(plus)}. Premium adds same-business-day support, website edits and newsletter help done for you, staff training, a quarterly operations review and several locations under one login: ${bandPriceSentence(premium)}. Schools with more than 120 students get a custom price. Starter has no setup fee; Plus has a one-time ${formatPrice(plus.setupFee)} setup fee and Premium ${formatPrice(premium.setupFee)}, covering data import, tuition setup and the website.${FOUNDING_SENTENCE} Every plan is month to month, and MudKitchen takes no cut of tuition payments.`;

/** The short answer for visible FAQs. PRICING_SUMMARY (every band) stays for llms.txt. */
export const PRICING_SHORT_SUMMARY =
  `Starter is ${formatPrice(STARTER_PRICE)} a month. Plus is from ${formatPrice(fromPrice(plus))} a month and Premium from ${formatPrice(fromPrice(premium))}, by school size, plus a one-time setup fee.` +
  (FOUNDING_OFFER_OPEN
    ? ` Our first ${FOUNDING_SCHOOL_LIMIT} founding schools get ${Math.round(FOUNDING_DISCOUNT * 100)}% off for life and half-off setup: Plus from ${formatPrice(fromPriceToday(plus))}, setup ${formatPrice(setupFeeToday(plus))}.`
    : "") +
  " Month to month, no cut of tuition.";

export const PRICING_FAQ: FaqItem[] = [
  { question: "How much does MudKitchen cost?", answer: PRICING_SHORT_SUMMARY },
  {
    question: "Can we see it before we sign up?",
    answer: "Yes. Book a demo and we'll walk through MudKitchen with your school's own programs and tuition. Starter you can sign up for on your own at trymudkitchen.com/try.",
  },
  {
    question: "Is there a contract?",
    answer:
      "No. Every plan is month to month. There's no cancellation fee, and you can export your data whenever you want.",
  },
  {
    question: "Is there a setup fee?",
    answer: `Starter has none: you set it up yourself. Plus has a one-time ${formatPrice(plus.setupFee)} setup fee and Premium ${formatPrice(premium.setupFee)}. For that we import your families, set up your tuition and build your school website with you; Premium adds a full data migration and staff training. You pay it once, and founding schools get half off: ${formatPrice(foundingSetupFee(plus.setupFee))} on Plus and ${formatPrice(foundingSetupFee(premium.setupFee))} on Premium.`,
  },
  {
    question: "Does MudKitchen take a cut of tuition payments?",
    answer:
      "No. Tuition and fees are paid through Stripe at Stripe's own rate: 2.9% + 30¢ by card and 0.8% by bank, at most $5. MudKitchen adds nothing on top, and your school receives the full amount it charged.",
  },
  {
    question: "What's the difference between Plus and Premium?",
    answer:
      "The software is the same: both have every feature. Premium adds our team's time: replies the same business day and a direct line to us, website edits and newsletter help done for you, help setting up each term, staff training, a full data migration, a quarterly operations review, and several locations under one login.",
  },
  {
    question: "How do you count students?",
    answer:
      "We count students enrolled on the 1st of each month. Applicants and waitlisted families don't count. You only move up to the next size after two months in a row over its limit, and we tell you before your price changes. If enrollment drops, your price drops with it.",
  },
  {
    question: "What happens over the summer?",
    answer: `Drop to Starter (${formatPrice(STARTER_PRICE)} a month) for any month your school is closed. Everything stays where it is, and families can keep applying for next year.`,
  },
  {
    question: "What is the founding school price?",
    answer: `Our first ${FOUNDING_SCHOOL_LIMIT} schools on Plus or Premium get ${Math.round(FOUNDING_DISCOUNT * 100)}% off for as long as they stay, and half off setup. For example, Plus for up to 25 students is ${formatPrice(foundingPrice(plus.prices.small as number))} a month instead of ${formatPrice(plus.prices.small as number)}, and setup is ${formatPrice(foundingSetupFee(plus.setupFee))} instead of ${formatPrice(plus.setupFee)}. Your founding price stays as long as your school does. Once the founding spots are gone, new schools pay the standard price.`,
  },
  {
    question: "Can we change plans later?",
    answer:
      "Yes, any time. Start on Starter while you fill seats and move to Plus when families start paying tuition, or move to Premium when you want more help. Your data stays the same.",
  },
  {
    question: "What if we have more than 120 students?",
    answer: "Book a demo and we'll set a price with you based on how your school runs.",
  },
];

export const PRICING_FAQ_COPY = {
  eyebrow: "FAQ",
  heading: "Questions about pricing",
  sub: "Straight answers about what MudKitchen costs and how billing works.",
} as const;

/** Home pricing section: short version of the plans. */
export const HOME_PRICING_COPY = {
  body: "Start with admissions while you fill seats, then switch on the whole school. Prices are published, they depend on how many students you have, and every plan is month to month.",
  seeAll: "See full pricing",
  from: "from",
  perMonth: "/mo",
  standardPrice: "Standard price",
  foundingNote: `Founding schools: ${Math.round(FOUNDING_DISCOUNT * 100)}% off for life and half-off setup. First ${FOUNDING_SCHOOL_LIMIT} only.`,
  promises: ["Month to month", "Setup done for you", "No cut of tuition"],
} as const;
