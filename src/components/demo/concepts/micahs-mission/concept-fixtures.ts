/*
 * Fixtures for Micah's Mission concept mockups (`/demo/micahs-mission-tour`).
 *
 * Every family, student, sponsor, donor and volunteer here is FICTIONAL. Only the school's
 * own public facts are real: its semesters ($5,000 / $5,000 / $2,000), its programs, its
 * Sponsor-a-Student giving levels ($50 a day, $1,000 a month) and its fundraiser sponsor
 * tiers. Dates are SAMPLE dates for 2026–27 (today in the demo is mid-December 2026):
 * confirm them in the meeting.
 *
 * Sensitivity (see src/data/outreach/micahs-mission-school.ts): the fund is shown as
 * "Sponsor a Student" and its story is never told; no diagnoses appear anywhere; records
 * copy is a helper, not legal advice.
 */

/* ------------------------------------------------------------------ */
/* Shared                                                              */
/* ------------------------------------------------------------------ */

export const MICAH_SEMESTERS = [
  { id: "fall-2026", label: "Fall 2026", cents: 500_000, due: "Aug 4, 2026" },
  { id: "spring-2027", label: "Spring 2027", cents: 500_000, due: "Jan 4, 2027" },
  { id: "summer-2027", label: "Summer 2027", cents: 200_000, due: "May 24, 2027" },
] as const;

/** The semester concept A sponsors: it's mid-December, so Fall is paid and Spring is next. */
export const SPONSOR_SEMESTER = MICAH_SEMESTERS[1];

/** Their own giving levels, from the Sponsor a Student page. */
export const SPONSOR_DAY_CENTS = 5_000;
export const SPONSOR_MONTH_CENTS = 100_000;

export function usd(cents: number, opts: { cents?: boolean } = {}): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : 0,
  });
}

/* ------------------------------------------------------------------ */
/* A. Sponsored tuition                                                */
/* ------------------------------------------------------------------ */

export type SponsorStatus = "needs" | "partial" | "sponsored";

export type SponsorStudent = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  program: string;
  family: string;
  /** What the family asked the fund to cover this semester. */
  requestedCents: number;
  /** Already covered by a sponsor this semester. */
  sponsoredCents: number;
  /** How the request reached the school (never a diagnosis or a story). */
  referral: string;
};

export const SPONSOR_STUDENTS: SponsorStudent[] = [
  {
    id: "josiah-carter",
    firstName: "Josiah",
    lastName: "Carter",
    grade: "4th grade",
    program: "Private Microschool",
    family: "Carter family",
    requestedCents: 300_000,
    sponsoredCents: 0,
    referral: "Asked at enrollment",
  },
  {
    id: "amaya-brooks",
    firstName: "Amaya",
    lastName: "Brooks",
    grade: "7th grade",
    program: "Hybrid Homeschool",
    family: "Brooks family",
    requestedCents: 500_000,
    sponsoredCents: 0,
    referral: "Asked at enrollment",
  },
  {
    id: "eli-thompson",
    firstName: "Eli",
    lastName: "Thompson",
    grade: "2nd grade",
    program: "Private Microschool",
    family: "Thompson family",
    requestedCents: 250_000,
    sponsoredCents: 0,
    referral: "Family request, Nov 18",
  },
  {
    id: "nevaeh-robinson",
    firstName: "Nevaeh",
    lastName: "Robinson",
    grade: "10th grade",
    program: "Hybrid Homeschool",
    family: "Robinson family",
    requestedCents: 200_000,
    sponsoredCents: 100_000,
    referral: "Asked at enrollment",
  },
  {
    id: "caleb-wright",
    firstName: "Caleb",
    lastName: "Wright",
    grade: "6th grade",
    program: "Online Learning",
    family: "Wright family",
    requestedCents: 150_000,
    sponsoredCents: 150_000,
    referral: "Family request, Oct 2",
  },
];

export function sponsorStatus(student: { requestedCents: number; sponsoredCents: number }): SponsorStatus {
  if (student.sponsoredCents <= 0) return "needs";
  return student.sponsoredCents >= student.requestedCents ? "sponsored" : "partial";
}

/** The Sponsor a Student fund this school year. */
export const SPONSOR_FUND = {
  raisedCents: 1_845_000,
  givenCents: 650_000,
  donorCount: 37,
} as const;

export type SponsorDonor = { id: string; name: string; note: string; cents: number; when: string };

/** Recent gifts (fictional donors). */
export const SPONSOR_RECENT_GIFTS: SponsorDonor[] = [
  { id: "g1", name: "Anonymous", note: "Sponsor a month", cents: 100_000, when: "Dec 12" },
  { id: "g2", name: "The Whitfield family", note: "Sponsor a week", cents: 25_000, when: "Dec 9" },
  { id: "g3", name: "Grace Fellowship Sunday class", note: "October Sponsor-a-Student Month", cents: 180_000, when: "Nov 1" },
  { id: "g4", name: "Delta Title Co.", note: "Sponsor a day", cents: 5_000, when: "Oct 28" },
];

/** Who a sponsorship can be credited to. */
export const SPONSOR_SOURCES = [
  { id: "anonymous", label: "Anonymous sponsor", email: null },
  { id: "whitfield", label: "The Whitfield family", email: "the.whitfields@example.com" },
  { id: "grace", label: "Grace Fellowship Sunday class", email: "office@gracefellowship.example" },
  { id: "delta", label: "Delta Title Co.", email: "giving@deltatitle.example" },
] as const;
export type SponsorSourceId = (typeof SPONSOR_SOURCES)[number]["id"];

/** The family on the parent side of concept A (matches the admin script: $3,000 for Josiah). */
export const SPONSORED_FAMILY = {
  familyName: "Carter",
  guardianName: "Danielle Carter",
  email: "danielle.carter@example.com",
  student: { firstName: "Josiah", lastName: "Carter", grade: "4th grade", program: "Private Microschool" },
  semesterCents: SPONSOR_SEMESTER.cents,
  sponsorCents: 300_000,
  bank: "Checking ending 6011",
  card: "Visa ending 4417",
} as const;

/* ------------------------------------------------------------------ */
/* B. Fundraiser events                                                */
/* ------------------------------------------------------------------ */

export type SponsorTierId = "diamond" | "platinum" | "gold" | "bronze" | "hole";

export type SponsorTier = { id: SponsorTierId; label: string; cents: number; perk: string };

/** Their golf scramble sponsor levels. */
export const GOLF_TIERS: SponsorTier[] = [
  { id: "diamond", label: "Diamond", cents: 100_000, perk: "Banner at check-in, a team of 4, logo on the shirt" },
  { id: "platinum", label: "Platinum", cents: 50_000, perk: "Cart signs, a team of 4" },
  { id: "gold", label: "Gold", cents: 40_000, perk: "Sign at the 18th green, 2 players" },
  { id: "bronze", label: "Bronze", cents: 10_000, perk: "Name on the sponsor board" },
  { id: "hole", label: "Hole", cents: 10_000, perk: "A sign at one hole" },
];

export type EventSponsor = {
  id: string;
  name: string;
  tier: SponsorTierId;
  status: "paid" | "pledged";
  placement: string;
  contact: string;
};

export const GOLF_SPONSORS: EventSponsor[] = [
  { id: "s1", name: "Delta Title Co.", tier: "diamond", status: "paid", placement: "Check-in banner", contact: "giving@deltatitle.example" },
  { id: "s2", name: "Magnolia Hardware", tier: "platinum", status: "paid", placement: "Cart signs", contact: "owner@magnoliahw.example" },
  { id: "s3", name: "Bluff City Bakery", tier: "gold", status: "pledged", placement: "18th green", contact: "hello@bluffcitybakery.example" },
  { id: "s4", name: "Warren Family Dental", tier: "gold", status: "paid", placement: "18th green", contact: "office@warrendental.example" },
  { id: "s5", name: "Riverside Realty", tier: "platinum", status: "paid", placement: "Cart signs", contact: "team@riversiderealty.example" },
  { id: "s6", name: "The Whitfield family", tier: "bronze", status: "paid", placement: "Sponsor board", contact: "the.whitfields@example.com" },
  { id: "s7", name: "Crawford Street Coffee", tier: "hole", status: "pledged", placement: "Hole 7", contact: "brew@crawfordcoffee.example" },
  { id: "s8", name: "Pecan Grove Insurance", tier: "hole", status: "paid", placement: "Hole 12", contact: "agent@pecangrove.example" },
  { id: "s9", name: "Mount Zion Men's Fellowship", tier: "bronze", status: "pledged", placement: "Sponsor board", contact: "men@mountzion.example" },
];

/** Holes still open for a Hole sponsor's sign. */
export const OPEN_HOLES = [2, 4, 9, 11, 15, 16];

export type GolfTeam = { id: string; name: string; players: string[] };

export const GOLF_TEAM_SLOTS = 18;

export const GOLF_TEAMS: GolfTeam[] = [
  { id: "t1", name: "Delta Title Co.", players: ["Ray Lofton", "Marcus Hale", "Ben Ortiz", "Clay Pruitt"] },
  { id: "t2", name: "Magnolia Hardware", players: ["Tom Ashby", "Jerome Banks", "Will Tate", "Andre Moss"] },
  { id: "t3", name: "Riverside Realty", players: ["Kim Lowry", "Dana Price", "Shawn Ellis", "Rob Kemp"] },
  { id: "t4", name: "The Fore Fathers", players: ["Greg Whitfield", "Luke Whitfield", "Sam Doyle"] },
  { id: "t5", name: "Bogey Brothers", players: ["Isaac Bell", "Nate Bell"] },
  { id: "t6", name: "Grace Fellowship", players: ["Pastor Jim Reed", "Carl Simms", "Owen Ford", "Matt Lyle"] },
];

export type FundraiserEvent = {
  id: "golf" | "horse" | "october";
  name: string;
  /** Sample dates: their site lists no current year. */
  when: string;
  where: string;
  goalCents: number;
  raisedCents: number;
  sponsorCount: number;
  status: string;
  tint: string;
};

export function sponsorTotalCents(sponsors: EventSponsor[]): number {
  return sponsors.reduce((sum, s) => sum + (GOLF_TIERS.find((t) => t.id === s.tier)?.cents ?? 0), 0);
}

/** Team entry fees already paid toward the golf goal (fictional). */
export const GOLF_ENTRY_FEES_CENTS = 410_000;

export const FUNDRAISERS: FundraiserEvent[] = [
  {
    id: "golf",
    name: "4-Man Golf Scramble",
    when: "Sat, Jul 17, 2027 · 8:00 AM shotgun start",
    where: "Course to be confirmed",
    goalCents: 1_500_000,
    raisedCents: GOLF_ENTRY_FEES_CENTS + sponsorTotalCents(GOLF_SPONSORS),
    sponsorCount: GOLF_SPONSORS.length,
    status: "Taking sponsors",
    tint: "bg-[var(--sf-mint)]",
  },
  {
    id: "horse",
    name: "Horse Show",
    when: "Sat, Sep 18, 2027",
    where: "Venue to be confirmed",
    goalCents: 800_000,
    raisedCents: 150_000,
    sponsorCount: 3,
    status: "Planning",
    tint: "bg-[var(--sf-butter)]",
  },
  {
    id: "october",
    name: "Sponsor-a-Student Month",
    when: "October 2027",
    where: "Online and at church partners",
    goalCents: 1_000_000,
    raisedCents: 0,
    sponsorCount: 0,
    status: "Opens Sep 1",
    tint: "bg-[var(--sf-sky)]",
  },
];

export type CommitteeTask = { id: string; title: string; who: string; due: string; done: boolean };

/** Tasks from the Fundraising Committee's board (fictional volunteers). */
export const GOLF_TASKS: CommitteeTask[] = [
  { id: "k1", title: "Confirm the course and the date", who: "Ray Lofton", due: "Jan 15", done: true },
  { id: "k2", title: "Send sponsor letters to last year's sponsors", who: "Tanya Greer", due: "Jan 31", done: true },
  { id: "k3", title: "Order hole signs (6 still open)", who: "Marcus Hale", due: "Jun 1", done: false },
  { id: "k4", title: "Lunch for 72 players", who: "Bluff City Bakery", due: "Jul 10", done: false },
  { id: "k5", title: "Door prizes and the raffle table", who: "Tanya Greer", due: "Jul 10", done: false },
  { id: "k6", title: "Volunteer shifts for check-in", who: "Open", due: "Jul 1", done: false },
];

/* ------------------------------------------------------------------ */
/* C. Learning profile                                                 */
/* ------------------------------------------------------------------ */

export type LearningStudent = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  program: string;
  classroom: string;
  family: string;
  /** Has a learning profile filled in. */
  profile: boolean;
};

export const LEARNING_STUDENTS: LearningStudent[] = [
  { id: "josiah", firstName: "Josiah", lastName: "Carter", grade: "4th grade", program: "Private Microschool", classroom: "Harbor Room", family: "Carter family", profile: true },
  { id: "eli", firstName: "Eli", lastName: "Thompson", grade: "2nd grade", program: "Private Microschool", classroom: "Harbor Room", family: "Thompson family", profile: true },
  { id: "ruby", firstName: "Ruby", lastName: "Sandoval", grade: "3rd grade", program: "Private Microschool", classroom: "Harbor Room", family: "Sandoval family", profile: true },
  { id: "micah", firstName: "Malachi", lastName: "Dunn", grade: "5th grade", program: "Hybrid Homeschool", classroom: "Lighthouse Room", family: "Dunn family", profile: false },
  { id: "amaya", firstName: "Amaya", lastName: "Brooks", grade: "7th grade", program: "Hybrid Homeschool", classroom: "Lighthouse Room", family: "Brooks family", profile: true },
  { id: "tess", firstName: "Tessa", lastName: "Pruitt", grade: "8th grade", program: "Hybrid Homeschool", classroom: "Lighthouse Room", family: "Pruitt family", profile: false },
];

export type LearningWay = { id: string; label: string; hint: string };

export const LEARNING_WAYS: LearningWay[] = [
  { id: "seeing", label: "Seeing it", hint: "Visual" },
  { id: "hearing", label: "Hearing it", hint: "Auditory" },
  { id: "doing", label: "Doing it", hint: "Hands-on" },
];

/** Supports, never labels: what staff do, not what a child "has". */
export const SUPPORT_OPTIONS = [
  "Extended time",
  "Read-aloud for tests",
  "Movement breaks",
  "Chunked tasks",
  "Seat near the board",
  "Directions one step at a time",
  "Fidget tools",
  "Quiet space to reset",
] as const;

export const JOSIAH_PROFILE = {
  ways: ["seeing", "doing"],
  supports: ["Extended time", "Read-aloud for tests", "Movement breaks", "Chunked tasks"],
  helps: [
    "A heads-up two minutes before a change",
    "Starting with a quick win",
    "A joke first: he warms up laughing",
    "Bead line and blocks for math",
  ],
  avoid: [
    "Reading aloud in front of the group without warning",
    "Timed worksheets",
    "Long lists of directions at once",
  ],
  /** Their "Choose your word" tradition: a Fruit of the Spirit, with a verse (KJV). */
  word: "Joy",
  scripture: "“The joy of the LORD is your strength.”",
  reference: "Nehemiah 8:10",
  program: {
    name: "Structured reading (phonics)",
    schedule: "Mon · Wed · Fri, 9:00 to 10:00",
    progress: "Year 1 of 2",
  },
  updated: "Dec 9 by Ms. Harper",
} as const;

export type LearningNote = { id: string; date: string; author: string; text: string; shared: boolean };

export const JOSIAH_NOTES: LearningNote[] = [
  {
    id: "n1",
    date: "Dec 11",
    author: "Ms. Harper",
    text: "Read 2 decodable pages on his own after we tapped out the sounds first.",
    shared: true,
  },
  {
    id: "n2",
    date: "Dec 8",
    author: "Mr. Lewis",
    text: "A movement break halfway through science kept him with us to the end.",
    shared: false,
  },
  {
    id: "n3",
    date: "Dec 3",
    author: "Ms. Harper",
    text: "Chunking the spelling list into 3 cards worked much better than the full list.",
    shared: false,
  },
];

/** The note the concept's script types. */
export const SCRIPTED_NOTE =
  "Counting on the bead line helped him finish all 10 subtraction problems.";

/* ------------------------------------------------------------------ */
/* D. Mississippi homeschool records                                   */
/* ------------------------------------------------------------------ */

/** The school's own yearly goal; families should check current Mississippi requirements. */
export const DAYS_GOAL = 180;

export type RecordsStudent = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  program: string;
  family: string;
  /** Certificate of Enrollment: filed date, or null. */
  certificateFiled: string | null;
  /** Days attended by month, Aug → Dec (fed by roll call). */
  days: { month: string; days: number; schoolDays: number }[];
  portfolio: number;
  test: string | null;
};

const MONTHS = ["Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const SCHOOL_DAYS = [12, 21, 22, 17, 9];

function daysFor(pattern: number[]): RecordsStudent["days"] {
  return MONTHS.map((month, i) => ({ month, days: pattern[i] ?? 0, schoolDays: SCHOOL_DAYS[i] }));
}

export const RECORDS_STUDENTS: RecordsStudent[] = [
  {
    id: "amaya",
    firstName: "Amaya",
    lastName: "Brooks",
    grade: "7th grade",
    program: "Hybrid Homeschool",
    family: "Brooks family",
    certificateFiled: "Sep 4",
    days: daysFor([12, 20, 22, 16, 9]),
    portfolio: 18,
    test: "Spring 2026 · Stanford 10",
  },
  {
    id: "malachi",
    firstName: "Malachi",
    lastName: "Dunn",
    grade: "5th grade",
    program: "Hybrid Homeschool",
    family: "Dunn family",
    certificateFiled: "Sep 11",
    days: daysFor([11, 21, 20, 17, 8]),
    portfolio: 14,
    test: null,
  },
  {
    id: "tessa",
    firstName: "Tessa",
    lastName: "Pruitt",
    grade: "8th grade",
    program: "Hybrid Homeschool",
    family: "Pruitt family",
    certificateFiled: null,
    days: daysFor([12, 19, 21, 15, 9]),
    portfolio: 9,
    test: null,
  },
  {
    id: "nevaeh",
    firstName: "Nevaeh",
    lastName: "Robinson",
    grade: "10th grade",
    program: "Hybrid Homeschool",
    family: "Robinson family",
    certificateFiled: "Aug 28",
    days: daysFor([12, 21, 21, 16, 9]),
    portfolio: 22,
    test: "Spring 2026 · Iowa Assessments",
  },
  {
    id: "caleb",
    firstName: "Caleb",
    lastName: "Wright",
    grade: "6th grade",
    program: "Online Learning",
    family: "Wright family",
    certificateFiled: "Sep 14",
    days: daysFor([10, 20, 22, 17, 7]),
    portfolio: 11,
    test: null,
  },
];

export function daysAttended(student: RecordsStudent): number {
  return student.days.reduce((sum, m) => sum + m.days, 0);
}

export type PortfolioItem = {
  id: string;
  title: string;
  subject: string;
  date: string;
  kind: "Work sample" | "Project photo" | "Reading log";
  tint: string;
};

export const SUBJECTS = ["Reading", "Language arts", "Math", "Science", "Social studies", "Bible", "Life skills"] as const;

/** Amaya's portfolio (fictional work). */
export const AMAYA_PORTFOLIO: PortfolioItem[] = [
  { id: "p1", title: "Persuasive essay: Should the river walk get lights?", subject: "Language arts", date: "Nov 20", kind: "Work sample", tint: "bg-[var(--sf-butter)]" },
  { id: "p2", title: "Ratios quiz, 18 of 20", subject: "Math", date: "Nov 14", kind: "Work sample", tint: "bg-[var(--sf-sky)]" },
  { id: "p3", title: "Vicksburg siege map project", subject: "Social studies", date: "Nov 6", kind: "Project photo", tint: "bg-[var(--sf-peach)]" },
  { id: "p4", title: "Plant cell model", subject: "Science", date: "Oct 24", kind: "Project photo", tint: "bg-[var(--sf-mint)]" },
  { id: "p5", title: "Reading log: Fall novels (6 books)", subject: "Reading", date: "Oct 31", kind: "Reading log", tint: "bg-[var(--sf-lav)]" },
  { id: "p6", title: "Memory verse journal", subject: "Bible", date: "Oct 17", kind: "Work sample", tint: "bg-[var(--sf-butter)]" },
  { id: "p7", title: "Love of Cooking: cornbread for 12", subject: "Life skills", date: "Oct 9", kind: "Project photo", tint: "bg-[var(--sf-peach)]" },
  { id: "p8", title: "Integers unit test", subject: "Math", date: "Sep 26", kind: "Work sample", tint: "bg-[var(--sf-sky)]" },
];

export const PORTFOLIO_STAGES = [
  "Adding 79 days of attendance",
  "Adding 18 work samples by subject",
  "Adding test results",
  "Laying out the pages",
] as const;
