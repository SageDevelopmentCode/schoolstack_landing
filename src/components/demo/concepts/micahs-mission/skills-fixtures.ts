/**
 * Shared fixtures for the skills concepts (tracker, Student Summary, education plan, impact).
 * Everything here is made up for the demo: Josiah Carter and every classmate are fictional.
 * The school-wide 2025-26 numbers are from Micah's Mission's published Impact Report.
 *
 * The format follows the school's own hand-made "Student Summary": a skills library by
 * subject and course, Fairwinds-style statuses, a Daily Living rubric scored out of 10, the
 * "Learning Full-Circle" columns, and two data windows a year.
 */

/* ------------------------------------------------------------------ */
/* Statuses                                                            */
/* ------------------------------------------------------------------ */

export type SkillStatus = "not-introduced" | "introduced" | "progressing" | "mastered" | "reteach" | "reteach-2";

export const SKILL_STATUSES: { id: SkillStatus; label: string; short: string }[] = [
  { id: "not-introduced", label: "Not introduced", short: "Not yet" },
  { id: "introduced", label: "Introduced", short: "Introduced" },
  { id: "progressing", label: "Progressing", short: "Progressing" },
  { id: "mastered", label: "Mastered", short: "Mastered" },
  { id: "reteach", label: "Re-teach", short: "Re-teach" },
  { id: "reteach-2", label: "Re-teach x 2", short: "Re-teach x 2" },
];

/** The five chips a teacher taps (a second Re-teach becomes "Re-teach x 2" on its own). */
export const TAP_STATUSES: SkillStatus[] = ["not-introduced", "introduced", "progressing", "mastered", "reteach"];

export function statusLabel(status: SkillStatus): string {
  return SKILL_STATUSES.find((s) => s.id === status)?.label ?? status;
}

/** "Taught" means it has been introduced at least once. */
export function isTaught(status: SkillStatus): boolean {
  return status !== "not-introduced";
}

/** Goal progress weight for a status (Mastered counts in full). */
export const STATUS_WEIGHT: Record<SkillStatus, number> = {
  "not-introduced": 0,
  introduced: 0.25,
  progressing: 0.6,
  mastered: 1,
  reteach: 0.2,
  "reteach-2": 0.15,
};

/* ------------------------------------------------------------------ */
/* How it was taught                                                   */
/* ------------------------------------------------------------------ */

export type TaughtWay = "see" | "hear" | "do";

export const TAUGHT_WAYS: { id: TaughtWay; label: string; hint: string }[] = [
  { id: "see", label: "See", hint: "Visually" },
  { id: "hear", label: "Hear", hint: "Auditorily" },
  { id: "do", label: "Do", hint: "Kinesthetically" },
];

/* ------------------------------------------------------------------ */
/* Skills library                                                      */
/* ------------------------------------------------------------------ */

export type SubjectId = "ela" | "math";

export type Skill = {
  id: string;
  subject: SubjectId;
  /** The course heading on the summary ("LETRS", "Fractions"). */
  course: string;
  name: string;
  /** Donut area on the summary ("Phonics", "Skip Counting"). */
  area: string;
  /** Grade levels the library has this skill at. */
  levels: string[];
};

export const SUBJECTS: { id: SubjectId; label: string; long: string; areas: string[] }[] = [
  { id: "ela", label: "ELA", long: "English Language Arts", areas: ["Reading Foundations", "Writing", "Phonics"] },
  { id: "math", label: "Math", long: "Math", areas: ["Skip Counting", "Time", "Patterns", "Number Patterns"] },
];

const L = (...levels: string[]) => levels;

export const SKILLS: Skill[] = [
  // ELA
  { id: "nouns", subject: "ela", course: "Parts of Speech", name: "Nouns", area: "Writing", levels: L("1st", "2nd", "3rd") },
  { id: "verbs", subject: "ela", course: "Parts of Speech", name: "Verbs", area: "Writing", levels: L("1st", "2nd", "3rd") },
  { id: "synonyms", subject: "ela", course: "Synonyms & Antonyms", name: "Synonyms", area: "Reading Foundations", levels: L("2nd", "3rd", "4th") },
  { id: "antonyms", subject: "ela", course: "Synonyms & Antonyms", name: "Antonyms", area: "Reading Foundations", levels: L("2nd", "3rd", "4th") },
  { id: "homophones", subject: "ela", course: "Homonyms & Homophones", name: "Homophones (to, too, two)", area: "Reading Foundations", levels: L("3rd", "4th") },
  { id: "blends", subject: "ela", course: "LETRS", name: "Blends", area: "Phonics", levels: L("1st", "2nd", "3rd") },
  { id: "digraphs", subject: "ela", course: "LETRS", name: "Digraphs (sh, ch, th)", area: "Phonics", levels: L("1st", "2nd", "3rd") },
  { id: "short-vowels", subject: "ela", course: "LETRS", name: "Short a, e, i, o, u", area: "Phonics", levels: L("K", "1st", "2nd") },
  { id: "capitalization", subject: "ela", course: "Writing", name: "Capitalization", area: "Writing", levels: L("1st", "2nd", "3rd", "4th") },
  { id: "punctuation", subject: "ela", course: "Writing", name: "Punctuation", area: "Writing", levels: L("1st", "2nd", "3rd", "4th") },
  { id: "lit-main-idea", subject: "ela", course: "Comprehension: Literature", name: "Characters and setting", area: "Reading Foundations", levels: L("2nd", "3rd", "4th") },
  { id: "info-features", subject: "ela", course: "Comprehension: Informational Text", name: "Text features", area: "Reading Foundations", levels: L("3rd", "4th", "5th") },
  { id: "short-stories", subject: "ela", course: "Short Stories", name: "Retell a short story", area: "Reading Foundations", levels: L("2nd", "3rd", "4th") },
  // Math
  { id: "add-sub", subject: "math", course: "Addition & Subtraction", name: "Add and subtract within 100", area: "Skip Counting", levels: L("1st", "2nd", "3rd") },
  { id: "mult-div", subject: "math", course: "Multiplication & Division", name: "Skip count by 2s, 5s, 10s", area: "Skip Counting", levels: L("2nd", "3rd") },
  { id: "number-patterns", subject: "math", course: "Number Patterns", name: "Continue a number pattern", area: "Number Patterns", levels: L("2nd", "3rd", "4th") },
  { id: "fractions", subject: "math", course: "Fractions", name: "Halves, thirds, fourths", area: "Number Patterns", levels: L("2nd", "3rd") },
  { id: "fractions-decimals", subject: "math", course: "Fractions & Decimals", name: "Tenths as decimals", area: "Number Patterns", levels: L("4th", "5th") },
  { id: "patterns", subject: "math", course: "Patterns", name: "Shape and color patterns", area: "Patterns", levels: L("K", "1st", "2nd") },
  { id: "shapes", subject: "math", course: "Properties of Shapes", name: "Sides and corners", area: "Patterns", levels: L("1st", "2nd", "3rd") },
  { id: "algebra", subject: "math", course: "Algebra", name: "Find the missing number", area: "Number Patterns", levels: L("3rd", "4th") },
  { id: "coordinates", subject: "math", course: "Coordinate Geometry", name: "Plot a point on a grid", area: "Patterns", levels: L("4th", "5th") },
  { id: "symmetry", subject: "math", course: "Transformation & Symmetry", name: "Lines of symmetry", area: "Patterns", levels: L("3rd", "4th") },
  { id: "time", subject: "math", course: "Time", name: "Tell time to 5 minutes", area: "Time", levels: L("2nd", "3rd") },
  { id: "customary", subject: "math", course: "Customary System", name: "Inches, feet, cups", area: "Time", levels: L("2nd", "3rd", "4th") },
  { id: "metric", subject: "math", course: "Metric System", name: "Centimeters and liters", area: "Time", levels: L("3rd", "4th") },
  { id: "data", subject: "math", course: "Display and Interpret Data", name: "Read a bar graph", area: "Skip Counting", levels: L("2nd", "3rd", "4th") },
];

export function skillById(id: string): Skill {
  const skill = SKILLS.find((s) => s.id === id);
  if (!skill) throw new Error(`Unknown skill ${id}`);
  return skill;
}

export function coursesFor(subject: SubjectId): string[] {
  return Array.from(new Set(SKILLS.filter((s) => s.subject === subject).map((s) => s.course)));
}

/* ------------------------------------------------------------------ */
/* Josiah Carter (fictional throughline student)                        */
/* ------------------------------------------------------------------ */

export const JOSIAH = {
  id: "josiah",
  firstName: "Josiah",
  lastName: "Carter",
  gradeLevel: "4th grade",
  functionalLevel: "3rd grade",
  program: "Private Microschool",
  classroom: "Harbor Room",
  teacher: "Grace Holloway",
  guardian: "Danielle Carter",
  guardianEmail: "danielle.carter@example.com",
  family: "Carter family",
} as const;

export type SkillMark = {
  status: SkillStatus;
  score?: number;
  taught?: TaughtWay[];
  note?: string;
  by: string;
  when: string;
};

/** Josiah's marks before the tracker's scripted save (Blends is still Progressing). */
export const JOSIAH_MARKS: Record<string, SkillMark> = {
  nouns: { status: "mastered", score: 92, taught: ["see", "do"], by: "Grace Holloway", when: "Sep 22" },
  verbs: { status: "mastered", score: 88, taught: ["see", "hear"], by: "Grace Holloway", when: "Oct 1" },
  synonyms: { status: "progressing", score: 64, by: "Grace Holloway", when: "Nov 12" },
  antonyms: { status: "mastered", score: 90, by: "Grace Holloway", when: "Nov 19" },
  homophones: { status: "introduced", by: "Grace Holloway", when: "Dec 8" },
  blends: { status: "progressing", score: 72, taught: ["see", "hear"], by: "Ms. Harper", when: "Dec 4" },
  digraphs: { status: "reteach", score: 48, taught: ["hear"], by: "Ms. Harper", when: "Dec 9" },
  "short-vowels": { status: "progressing", score: 70, taught: ["hear", "do"], by: "Ms. Harper", when: "Dec 2" },
  capitalization: { status: "mastered", score: 95, by: "Grace Holloway", when: "Oct 14" },
  punctuation: { status: "progressing", score: 68, by: "Grace Holloway", when: "Dec 1" },
  "lit-main-idea": { status: "introduced", by: "Grace Holloway", when: "Dec 10" },
  "info-features": { status: "not-introduced", by: "", when: "" },
  "short-stories": { status: "introduced", by: "Grace Holloway", when: "Nov 30" },
  "add-sub": { status: "progressing", score: 74, taught: ["do"], by: "Grace Holloway", when: "Dec 7" },
  "mult-div": { status: "mastered", score: 90, taught: ["hear", "do"], by: "Grace Holloway", when: "Oct 20" },
  "number-patterns": { status: "mastered", score: 86, by: "Grace Holloway", when: "Nov 4" },
  fractions: { status: "introduced", by: "Grace Holloway", when: "Dec 14" },
  "fractions-decimals": { status: "not-introduced", by: "", when: "" },
  patterns: { status: "mastered", score: 100, by: "Grace Holloway", when: "Sep 10" },
  shapes: { status: "progressing", score: 66, by: "Grace Holloway", when: "Nov 18" },
  algebra: { status: "not-introduced", by: "", when: "" },
  coordinates: { status: "not-introduced", by: "", when: "" },
  symmetry: { status: "introduced", by: "Grace Holloway", when: "Dec 3" },
  time: { status: "reteach-2", score: 40, taught: ["see", "do"], by: "Grace Holloway", when: "Dec 11" },
  customary: { status: "progressing", score: 62, by: "Grace Holloway", when: "Nov 24" },
  metric: { status: "not-introduced", by: "", when: "" },
  data: { status: "mastered", score: 84, by: "Grace Holloway", when: "Oct 28" },
};

/** The mark the tracker's script saves (and the later concepts show as the latest). */
export const BLENDS_SCRIPTED = {
  status: "mastered" as SkillStatus,
  score: 85,
  taught: ["do"] as TaughtWay[],
  note: "Built blends with letter tiles, then read 17 of 20 blend words on his own.",
  by: "Grace Holloway",
  when: "Wed Dec 16, 10:42 AM",
};

/** Josiah's marks after the tracker's save: what the Student Summary and the plan read. */
export const JOSIAH_MARKS_LATEST: Record<string, SkillMark> = {
  ...JOSIAH_MARKS,
  blends: { ...BLENDS_SCRIPTED, when: "Dec 16" },
};

/** Earlier marks on Blends, newest first (the tracker adds today's on top). */
export const BLENDS_HISTORY: { id: string; status: SkillStatus; score?: number; by: string; when: string; note?: string }[] = [
  { id: "b3", status: "progressing", score: 72, by: "Ms. Harper", when: "Dec 4", note: "Strong with bl and st; still mixing up fl and fr." },
  { id: "b2", status: "reteach", score: 45, by: "Ms. Harper", when: "Nov 6", note: "Re-taught with sound boxes." },
  { id: "b1", status: "introduced", by: "Grace Holloway", when: "Sep 29" },
];

/** Share of taught skills that are mastered, for one subject. */
export function subjectMastery(marks: Record<string, SkillMark>, subject: SubjectId) {
  const skills = SKILLS.filter((s) => s.subject === subject);
  const taught = skills.filter((s) => isTaught(marks[s.id]?.status ?? "not-introduced"));
  const mastered = taught.filter((s) => marks[s.id]?.status === "mastered");
  return { taught: taught.length, mastered: mastered.length, total: skills.length, pct: taught.length ? Math.round((mastered.length / taught.length) * 100) : 0 };
}

/** Per-area breakdown for the summary donuts ("percentages are based upon skills taught"). */
export function areaBreakdown(marks: Record<string, SkillMark>, subject: SubjectId) {
  const meta = SUBJECTS.find((s) => s.id === subject)!;
  const taughtSkills = SKILLS.filter((s) => s.subject === subject && isTaught(marks[s.id]?.status ?? "not-introduced"));
  return meta.areas.map((area) => {
    const inArea = taughtSkills.filter((s) => s.area === area);
    const mastered = inArea.filter((s) => marks[s.id]?.status === "mastered").length;
    return {
      area,
      taught: inArea.length,
      mastered,
      share: taughtSkills.length ? inArea.length / taughtSkills.length : 0,
      pct: inArea.length ? Math.round((mastered / inArea.length) * 100) : 0,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Supports (accommodations): never labels, the same list as the profile */
/* ------------------------------------------------------------------ */

export const ACCOMMODATION_SUBJECTS = ["ELA", "Math", "Science", "History"] as const;

export type Accommodation = { id: string; label: string; plain: string; subjects: Record<(typeof ACCOMMODATION_SUBJECTS)[number], boolean> };

const ALL = { ELA: true, Math: true, Science: true, History: true };

export const JOSIAH_ACCOMMODATIONS: Accommodation[] = [
  { id: "time", label: "Allow student to use extended time", plain: "Extended time", subjects: ALL },
  { id: "read", label: "Read aloud to student", plain: "Read-aloud for tests", subjects: { ELA: false, Math: true, Science: true, History: true } },
  { id: "breaks", label: "Movement breaks", plain: "Movement breaks", subjects: ALL },
  { id: "chunk", label: "Chunk assignments into short parts", plain: "Chunked tasks", subjects: { ELA: true, Math: true, Science: false, History: true } },
  { id: "cool", label: "Cool off spot", plain: "Quiet space to reset", subjects: ALL },
];

/* ------------------------------------------------------------------ */
/* Rubric: Daily Living Real-World (each task out of 10)                 */
/* ------------------------------------------------------------------ */

export type RubricTask = { id: string; task: string; subjects: string; score: number };

export const JOSIAH_RUBRIC: RubricTask[] = [
  { id: "sitting", task: "Appropriate Sitting", subjects: "Social-Emotional", score: 8 },
  { id: "drawing", task: "Drawing/Pre-Writing", subjects: "ELA, Art", score: 7 },
  { id: "consumer", task: "Consumer Math", subjects: "Math", score: 6 },
  { id: "body", task: "Body Parts ID (Receptive)", subjects: "Science", score: 9 },
  { id: "fine", task: "Fine Motor Skills", subjects: "Art, Writing", score: 7 },
  { id: "gross", task: "Gross Motor Skills", subjects: "PE", score: 9 },
  { id: "directions", task: "One-Step Directions for Daily Skills", subjects: "Daily Living", score: 8 },
  { id: "eye", task: "Eye Contact", subjects: "Social-Emotional", score: 7 },
  { id: "advocacy", task: "Self-Advocacy", subjects: "Social-Emotional", score: 6 },
  { id: "refusal", task: "Refusal to complete tasks", subjects: "Behavior (10 = rarely refuses)", score: 8 },
];

export function rubricAverage(tasks: { score: number }[]): number {
  if (!tasks.length) return 0;
  return Math.round((tasks.reduce((sum, t) => sum + t.score, 0) / tasks.length) * 10) / 10;
}

export const RUBRIC_TEACHER_NOTE =
  "Josiah follows one-step directions in the kitchen and garden without reminders. Next: asking for help before he gets stuck.";

/* ------------------------------------------------------------------ */
/* Learning Full-Circle to Serve Full-Circle                            */
/* ------------------------------------------------------------------ */

export type CircleLevel = "emerging" | "growing" | "consistent";

export const CIRCLE_LEVELS: { id: CircleLevel; label: string }[] = [
  { id: "emerging", label: "Emerging" },
  { id: "growing", label: "Growing" },
  { id: "consistent", label: "Consistent" },
];

export const FULL_CIRCLE: { id: string; title: string; where: string; items: { id: string; label: string; level: CircleLevel }[] }[] = [
  {
    id: "social",
    title: "Social-Emotional",
    where: "Small groups, whole groups & outside activities",
    items: [
      { id: "teamwork", label: "Teamwork", level: "consistent" },
      { id: "self-control", label: "Self-control", level: "growing" },
    ],
  },
  {
    id: "daily",
    title: "Daily Living Skills",
    where: "Kitchen, gardening & classroom space",
    items: [
      { id: "safety", label: "Safety first", level: "consistent" },
      { id: "clean", label: "Clean area", level: "growing" },
    ],
  },
  {
    id: "spiritual",
    title: "Spiritual",
    where: "Reflection on how to be better today than I was yesterday",
    items: [
      { id: "fruits", label: "Fruits of the Spirit", level: "growing" },
      { id: "character", label: "Character development", level: "consistent" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Data windows                                                        */
/* ------------------------------------------------------------------ */

export const DATA_WINDOWS = {
  fall: { label: "Semester I", range: "Aug 15 to Oct 8", note: "Data is collected during the first 40 days of school.", closed: "Oct 8" },
  spring: { label: "Semester II", range: "Apr 6 to Apr 30", note: "The last month of spring semester, with the final student PBL Assessment.", opens: "Apr 6" },
} as const;

export const SCHOOL_CONTACT = { phone: "601-218-8245", email: "info@micahsmissionschool.org" } as const;

/* ------------------------------------------------------------------ */
/* Classmates (fictional) for batch runs and drill-downs                */
/* ------------------------------------------------------------------ */

export type Classmate = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  band: "K-7" | "8-12";
  functional: string;
  program: "Private Microschool" | "Hybrid Homeschool" | "Online Learning";
  /** % of taught skills mastered, Fall window. */
  ela: number;
  math: number;
  /** Rubric average out of 10. */
  rubric: number;
  /** Days present of days so far (roll call). */
  present: number;
};

/** 14 students with summaries this year: Josiah plus 13 classmates. All fictional. */
export const CLASSMATES: Classmate[] = [
  { id: "josiah", firstName: "Josiah", lastName: "Carter", grade: "4th", band: "K-7", functional: "3rd", program: "Private Microschool", ela: 42, math: 40, rubric: 7.5, present: 78 },
  { id: "eli", firstName: "Eli", lastName: "Thompson", grade: "2nd", band: "K-7", functional: "2nd", program: "Private Microschool", ela: 52, math: 47, rubric: 8.1, present: 80 },
  { id: "ruby", firstName: "Ruby", lastName: "Sandoval", grade: "3rd", band: "K-7", functional: "2nd", program: "Private Microschool", ela: 41, math: 36, rubric: 7.2, present: 76 },
  { id: "isaiah", firstName: "Isaiah", lastName: "Bennett", grade: "K", band: "K-7", functional: "K", program: "Private Microschool", ela: 60, math: 58, rubric: 6.8, present: 79 },
  { id: "zoe", firstName: "Zoe", lastName: "Mitchell", grade: "1st", band: "K-7", functional: "1st", program: "Private Microschool", ela: 55, math: 61, rubric: 8.4, present: 81 },
  { id: "hannah", firstName: "Hannah", lastName: "Greer", grade: "3rd", band: "K-7", functional: "3rd", program: "Private Microschool", ela: 63, math: 50, rubric: 8.8, present: 82 },
  { id: "malachi", firstName: "Malachi", lastName: "Dunn", grade: "5th", band: "K-7", functional: "4th", program: "Hybrid Homeschool", ela: 44, math: 39, rubric: 7.0, present: 74 },
  { id: "caleb", firstName: "Caleb", lastName: "Wright", grade: "6th", band: "K-7", functional: "5th", program: "Hybrid Homeschool", ela: 48, math: 45, rubric: 7.6, present: 77 },
  { id: "amaya", firstName: "Amaya", lastName: "Brooks", grade: "7th", band: "K-7", functional: "7th", program: "Hybrid Homeschool", ela: 71, math: 66, rubric: 9.0, present: 82 },
  { id: "tessa", firstName: "Tessa", lastName: "Pruitt", grade: "8th", band: "8-12", functional: "7th", program: "Hybrid Homeschool", ela: 58, math: 49, rubric: 8.2, present: 79 },
  { id: "nevaeh", firstName: "Nevaeh", lastName: "Robinson", grade: "9th", band: "8-12", functional: "8th", program: "Online Learning", ela: 62, math: 54, rubric: 8.5, present: 80 },
  { id: "jaylen", firstName: "Jaylen", lastName: "Price", grade: "10th", band: "8-12", functional: "9th", program: "Online Learning", ela: 57, math: 52, rubric: 7.9, present: 75 },
  { id: "gabriel", firstName: "Gabriel", lastName: "Owens", grade: "11th", band: "8-12", functional: "11th", program: "Private Microschool", ela: 69, math: 63, rubric: 8.7, present: 81 },
  { id: "leah", firstName: "Leah", lastName: "Sims", grade: "12th", band: "8-12", functional: "12th", program: "Private Microschool", ela: 74, math: 68, rubric: 9.1, present: 82 },
];

/** School days so far in 2026-27 (Aug 12 to Dec 16), for attendance. */
export const SCHOOL_DAYS_SO_FAR = 82;

/* ------------------------------------------------------------------ */
/* Impact (school-wide)                                                 */
/* ------------------------------------------------------------------ */

export type ImpactYear = "2026-27" | "2025-26";

export type ImpactNumbers = {
  served: number;
  servedNote: string;
  /** Growth Fall to Spring, by band. Null when Spring isn't in yet. */
  growth: { band: "K-7" | "8-12"; growth: number | null; accuracy: number; fall: number | null }[];
  mastery: { subject: string; pct: number }[] | null;
  graduates: { total: number; college: number; ged: number; strong: number } | null;
  attendance: number | null;
  milestones: { id: string; label: string; value: number; note: string }[];
};

/** 2025-26: the school's published Impact Report. 2026-27: made up for the demo, Fall window only. */
export const IMPACT: Record<ImpactYear, ImpactNumbers> = {
  "2025-26": {
    served: 82,
    servedNote: "3% increase in enrollment",
    growth: [
      { band: "K-7", growth: 11, accuracy: 86, fall: null },
      { band: "8-12", growth: 3, accuracy: 85, fall: null },
    ],
    mastery: null,
    graduates: { total: 8, college: 3, ged: 3, strong: 4 },
    attendance: null,
    milestones: [
      { id: "campers", label: "Campers", value: 12, note: "Camp Wesley Pines" },
      { id: "baptism", label: "Baptism", value: 1, note: "At Camp Wesley Pines" },
      { id: "cadets", label: "Cadets", value: 8, note: "Civil Air Patrol" },
      { id: "senior", label: "Senior members", value: 3, note: "Civil Air Patrol" },
    ],
  },
  "2026-27": {
    served: 86,
    servedNote: "Enrolled so far this year",
    growth: [
      { band: "K-7", growth: null, accuracy: 0, fall: 72 },
      { band: "8-12", growth: null, accuracy: 0, fall: 76 },
    ],
    mastery: [
      { subject: "ELA", pct: 54 },
      { subject: "Math", pct: 49 },
      { subject: "Science", pct: 58 },
      { subject: "History", pct: 61 },
    ],
    graduates: null,
    attendance: 94,
    milestones: [
      { id: "cadets", label: "Cadets", value: 9, note: "Civil Air Patrol" },
      { id: "senior", label: "Senior members", value: 3, note: "Civil Air Patrol" },
      { id: "campers", label: "Camp signups", value: 0, note: "Camp Wesley Pines opens Mar 1" },
    ],
  },
};

export const IMPACT_COLORS = { harbor: "#D9ECF2", gold: "#F2B33D", navy: "#1E3A55" } as const;
