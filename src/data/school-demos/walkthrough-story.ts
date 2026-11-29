/**
 * The story the /demo/<slug> walkthrough tells, built once on the server (page.tsx) and passed
 * down so every step agrees:
 * - one family, from the admin's new lead (step 3) through enrollment (5) and tuition (6);
 * - the school's real tuition where we know it (config `tuition`, else a program's "$X/yr");
 * The founder a letter went to (step 9) is loaded separately, only for `?via=letter` visitors
 * (src/app/demo/[slug]/letter-greeting.ts), so their name isn't in the public page.
 */
import type { DemoSubmissionLead } from "@/components/demo/shared/demo-submissions-mapper";
import type { DemoProgram, SchoolWebsiteDemoConfig } from "./types";

/** The admin's new lead in steps 3–4 (`l0` in every school's demo leads). */
export const DEMO_WALKTHROUGH_LEAD_ID = "l0";

export type DemoWalkthroughFamily = {
  guardianName: string;
  guardianFirstName: string;
  email: string;
  studentName: string;
  studentFirstName: string;
  /** "8th Grade", "Age 4", or null when the lead didn't say. */
  grade: string | null;
};

export type DemoWalkthroughTuition = {
  /** The program the price came from, or null for the generic default. */
  programName: string | null;
  /** Full year on the family's plan (after any plan discount), before funding. */
  annualCents: number;
  /** "Monthly plan", "10-month plan". */
  planLabel: string;
  payments: number;
  /** A state program paying part of tuition to the school (TEFA). */
  funding: { name: string; amountCents: number; paidThrough: string | null } | null;
};

export type DemoWalkthroughLetter = {
  founderName: string;
  founderFirstName: string;
  /** "Athena", as the founder would say it. */
  shortSchoolName: string;
};

export type DemoWalkthroughStory = {
  family: DemoWalkthroughFamily | null;
  tuition: DemoWalkthroughTuition;
};

function textResponse(lead: DemoSubmissionLead, keys: string[]): string | null {
  for (const key of keys) {
    const value = lead.responses[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function splitName(name: string): { first: string; last: string } {
  const [first = name, ...rest] = name.trim().split(/\s+/);
  return { first, last: rest.join(" ") };
}

/** The family behind the walkthrough's new lead, or null when the school has no such lead. */
export function resolveDemoWalkthroughFamily(
  leads: readonly DemoSubmissionLead[],
): DemoWalkthroughFamily | null {
  const lead = leads.find((candidate) => candidate.id === DEMO_WALKTHROUGH_LEAD_ID);
  if (!lead) return null;
  const guardian = splitName(lead.name);
  const rawStudent =
    lead.childName?.trim() || textResponse(lead, ["f32", "f5", "f18", "f23"]) || "Sam";
  // Some leads only give the child's first name ("Sofia"); they share the parent's surname.
  const studentName =
    rawStudent.includes(" ") || !guardian.last ? rawStudent : `${rawStudent} ${guardian.last}`;
  return {
    guardianName: lead.name,
    guardianFirstName: guardian.first,
    email: lead.email,
    studentName,
    studentFirstName: splitName(studentName).first,
    grade: textResponse(lead, ["f33", "f7"]),
  };
}

/** TEFA pays an accredited private school $10,474 per child for 2026–27 (educationfreedom.texas.gov). */
const TEFA_PRIVATE_SCHOOL_CENTS = 1_047_400;

/** Used when a school lists no yearly price: 10 payments of $1,250. */
const DEFAULT_ANNUAL_CENTS = 1_250_000;
const DEFAULT_PAYMENTS = 10;

const YEARLY_PRICE_RE =
  /\$\s?(\d{1,3}(?:,\d{3})+|\d{3,6})(?:\.\d{2})?\s*(?:\/\s*(?:yr|year)\b|(?:a|per)\s+(?:school\s+)?year\b)/i;

function yearlyPriceCents(program: DemoProgram): number | null {
  for (const detail of program.details) {
    const match = YEARLY_PRICE_RE.exec(detail);
    if (match) return Number(match[1].replace(/,/g, "")) * 100;
  }
  return null;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** The website program the family picked, or the first one with a yearly price. */
function pricedProgram(
  config: SchoolWebsiteDemoConfig,
  programHint: string | null,
): { program: DemoProgram; annualCents: number } | null {
  const priced = config.programs.items
    .map((program) => ({ program, annualCents: yearlyPriceCents(program) }))
    .filter((entry): entry is { program: DemoProgram; annualCents: number } =>
      entry.annualCents !== null,
    );
  if (priced.length === 0) return null;
  const hint = programHint ? normalize(programHint) : "";
  const matched = hint
    ? priced.find(({ program }) => {
        const title = normalize(program.title);
        return title === hint || title.includes(hint) || hint.includes(title);
      })
    : undefined;
  return matched ?? priced[0];
}

/** Texas schools that take TEFA say so on their site (badges, FAQ, marquee). */
function mentionsTefa(config: SchoolWebsiteDemoConfig): boolean {
  return /\bTEFA\b/.test(JSON.stringify(config));
}

export function resolveDemoWalkthroughTuition(
  config: SchoolWebsiteDemoConfig,
  programHint: string | null = null,
): DemoWalkthroughTuition {
  const configured = config.tuition;
  if (configured && configured.plans.length > 0) {
    const plan = configured.plans[0];
    const discount = plan.discountPercent ?? 0;
    const annualCents = Math.round(configured.annual * 100 * (1 - discount / 100));
    return {
      programName: configured.program,
      annualCents,
      planLabel: `${plan.label} plan`,
      payments: plan.payments,
      funding: configured.funding
        ? {
            name: configured.funding.name,
            amountCents: Math.min(configured.funding.amount * 100, annualCents),
            paidThrough: configured.funding.paidThrough ?? null,
          }
        : null,
    };
  }

  const priced = pricedProgram(config, programHint);
  const annualCents = priced?.annualCents ?? DEFAULT_ANNUAL_CENTS;
  // Only against the school's own price (never the default), and only when TEFA covers part
  // of it: a smaller tuition (pre-K, part-time) may follow other rules.
  const funding =
    priced && mentionsTefa(config) && annualCents > TEFA_PRIVATE_SCHOOL_CENTS
      ? { name: "TEFA", amountCents: TEFA_PRIVATE_SCHOOL_CENTS, paidThrough: "Odyssey" }
      : null;
  return {
    programName: priced?.program.title ?? null,
    annualCents,
    planLabel: `${DEFAULT_PAYMENTS}-month plan`,
    payments: DEFAULT_PAYMENTS,
    funding,
  };
}

/**
 * Split a whole-dollar total into `count` payments of whole dollars that add up exactly: equal
 * payments with a smaller last one (11 × $544 + $542 = $6,526), as schools bill it and as the
 * portal shows it (whole dollars). Falls back to cents for totals that aren't whole dollars.
 */
export function splitIntoPayments(totalCents: number, count: number): number[] {
  const n = Math.max(1, Math.floor(count));
  if (totalCents % 100 === 0) {
    const dollars = totalCents / 100;
    const each = Math.ceil(dollars / n);
    const last = dollars - each * (n - 1);
    if (last > 0) {
      return Array.from({ length: n }, (_, index) => (index === n - 1 ? last : each) * 100);
    }
  }
  return splitCentsEvenly(totalCents, n);
}

/** Split `totalCents` into `count` payments that add up exactly (earlier ones take the extra cents). */
export function splitCentsEvenly(totalCents: number, count: number): number[] {
  const n = Math.max(1, Math.floor(count));
  const base = Math.floor(totalCents / n);
  const extra = totalCents - base * n;
  return Array.from({ length: n }, (_, index) => base + (index < extra ? 1 : 0));
}
