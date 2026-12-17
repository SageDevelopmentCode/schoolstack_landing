/**
 * Content from Micah's Mission's own 2025-26 Impact Report (Dr. Emily Harber Williams), for
 * the site's numbers, frameworks and Impact page. School-wide numbers only, exactly as
 * published; no student is named. The report's parent testimonial is left out on purpose
 * until the family agrees. Typos in the report are corrected ("resilience", "Education").
 */
import { PHOTO } from "./content";

export const REPORT_PHOTO = (name: string) => PHOTO(`report-${name}`);

export type Stat = { value: number; prefix?: string; suffix?: string; label: string; note?: string };

/** The headline numbers (report pages 06, 07, 09 and 10). */
export const HEADLINE_STATS: Stat[] = [
  { value: 82, label: "Students served", note: "3% more than last year" },
  { value: 8, label: "Graduates", note: "In white caps and gowns" },
  { value: 3, label: "Accepted into college", note: "From the class of 2026" },
  { value: 86, suffix: "%", label: "Accuracy of mastery", note: "Kindergarten to 7th grade" },
];

export const MORE_STATS: Stat[] = [
  { value: 12, label: "Water Walkers at camp" },
  { value: 8, label: "Civil Air Patrol cadets" },
  { value: 4, label: "STRONG Award graduates" },
  { value: 71, suffix: "%", label: "Cadets leveled up in PT" },
];

/** "Across the academics" (page 07). */
export const ACADEMICS = [
  { band: "K to 7th", growth: 11, mastery: 86 },
  { band: "8th to 12th", growth: 3, mastery: 85 },
];

/** "82 students served" (page 06). */
export const YEAR_HIGHLIGHTS = [
  "3% increase in enrollment",
  "8 graduates",
  "4 graduates received the Natalie McMillian “STRONG” Award",
  "3 graduates accepted into college",
  "3 students moved on to Hinds to complete the GED program",
  "Accredited by the Middle States Association Commissions on Elementary and Secondary Schools",
];

export type WheelNode = { key: string; title: string; body: string; color: string };

/**
 * Their core-values wheel (page 05): seven sails around "Anchored in Purpose, Sailing Toward
 * Growth", inside a ring that reads Step out of the boat / Build the boat / Raise the sails.
 * Node bodies are short readings of their whole-child model.
 */
export const ANCHORED = {
  eyebrow: "Core values",
  title: "Anchored in purpose.",
  titleAccent: "Sailing toward growth.",
  quote: "Education is not just about filling minds with facts, but inspiring hearts with integrity, compassion, and the power of collaboration.",
  quoteCite: "Inspired by Einstein, Plutarch and Aristotle",
  center: ["Anchored in", "Purpose,", "Sailing Toward", "Growth"],
  ring: [
    { label: "Step out of the boat", value: "Integrity" },
    { label: "Build the boat", value: "Compassion" },
    { label: "Raise the sails", value: "Collaboration" },
  ],
  nodes: [
    { key: "climate", title: "Overall School Climate", body: "A fun, warm and safe place where every student is seen and heard. Laughing is a must.", color: "#F4A9A0" },
    { key: "data", title: "Gather Data", body: "Fall and Spring data windows show what each student has mastered, and where to bridge the gap.", color: "#9CC9B5" },
    { key: "growth", title: "Target Growth Areas", body: "Each student's next skills, taught visually, auditorily and kinesthetically, at their own pace.", color: "#F7CF63" },
    { key: "emotional", title: "Emotional Health", body: "Group sessions with counselors and teachers, circles of control, painting and volunteering.", color: "#F5A766" },
    { key: "intellectual", title: "Intellectual Health", body: "Hybrid Homeschool, Private Microschool, reading readiness, Pre-ETS work skills and daily living.", color: "#8FB4DC" },
    { key: "physical", title: "Physical Health", body: "Civil Air Patrol PT, physical education, yoga and calisthenics, games, walking and running.", color: "#C9A98A" },
    { key: "spiritual", title: "Spiritual Health", body: "Devotions, journaling, chapel, summer camp, scripture and prayer.", color: "#A8CF96" },
  ] satisfies WheelNode[],
};

export type ModelSpot = { key: string; group: "sail" | "hull" | "water"; title: string; body: string };

/** Their Project-based Assessment Model, drawn as a sailboat (Student Summary). */
export const PBL_MODEL = {
  eyebrow: "How we learn",
  title: "Project-based,",
  titleAccent: "from the anchor up.",
  lead: "Every project sails the same way: what anchors a student drives them forward, inquiry and research carry the work, and the sails are where they build, reflect and present.",
  caption: "What anchors us drives us forward, so lean in and embrace it.",
  spots: [
    { key: "feedback", group: "sail", title: "Feedback, revision, presentation", body: "Students share their work, take feedback and revise, then present it to an audience." },
    { key: "reflection", group: "sail", title: "Project reflection", body: "What worked, what was hard, and how I am better today than I was yesterday." },
    { key: "development", group: "sail", title: "Development", body: "The project grows step by step, with the teacher alongside." },
    { key: "build", group: "sail", title: "Brainstorming, designing, building", body: "Hands-on making: kitchen, garden, classroom and community projects." },
    { key: "inquiry", group: "hull", title: "Inquiry & research", body: "Every project starts with a real question, and carries the whole voyage." },
    { key: "prior", group: "water", title: "Prior knowledge", body: "We start from what each student already knows." },
    { key: "strengths", group: "water", title: "Strengths", body: "Strengths-based, always: we build on what each student does well." },
    { key: "career", group: "water", title: "Career goals", body: "Projects point toward life after Micah's: Pre-ETS, internships and work." },
  ] satisfies ModelSpot[],
};

/** "Learning Full-Circle to Serve Full-Circle" (Student Summary). */
export const FULL_CIRCLE = [
  {
    key: "social",
    title: "Social-Emotional",
    where: "Small groups, whole groups and outside activities",
    skills: ["Teamwork", "Self-control"],
  },
  {
    key: "daily",
    title: "Daily Living Skills",
    where: "Kitchen, gardening and classroom space",
    skills: ["Safety first", "Clean area"],
  },
  {
    key: "spiritual",
    title: "Spiritual",
    where: "Reflection on how to be better today than I was yesterday",
    skills: ["Fruits of the Spirit", "Character development"],
  },
];

export type YearPhoto = { src: string; alt: string; caption: string; w: number; h: number };

/** A year at Micah's, in photos from the report. */
export const YEAR_PHOTOS: YearPhoto[] = [
  { src: REPORT_PHOTO("graduates-2026"), alt: "The class of 2026 in white caps and gowns with their teachers in the chapel", caption: "Graduation", w: 1400, h: 632 },
  { src: REPORT_PHOTO("pbl-garden"), alt: "Two students potting seedlings in a bowl of soil", caption: "Project-based learning", w: 472, h: 512 },
  { src: REPORT_PHOTO("camp-lake"), alt: "Students standing in the lake at Camp Wesley Pines", caption: "Water Walkers", w: 654, h: 424 },
  { src: REPORT_PHOTO("cap-awards"), alt: "Civil Air Patrol cadets in uniform holding award certificates", caption: "Civil Air Patrol", w: 639, h: 535 },
  { src: REPORT_PHOTO("pbl-poster"), alt: "Two students on the floor working on a colorful solar system poster", caption: "Science", w: 629, h: 596 },
  { src: REPORT_PHOTO("chapel-guitar"), alt: "A guest leading chapel with an acoustic guitar", caption: "Chapel", w: 459, h: 522 },
  { src: REPORT_PHOTO("field-trip"), alt: "Students and teachers on a sports field wearing ribbons", caption: "Field day", w: 709, h: 366 },
  { src: REPORT_PHOTO("ropes-climb"), alt: "A student in a helmet climbing the ropes course", caption: "Summer camp", w: 556, h: 477 },
  { src: REPORT_PHOTO("dance-friends"), alt: "Students and a teacher posing together in the gym", caption: "Friends", w: 532, h: 847 },
  { src: REPORT_PHOTO("sel-group"), alt: "Students in a group session in a room painted with planets", caption: "Boys & Girls Group", w: 1019, h: 476 },
];

/** "Expanding our Resource Center" (pages 11 and 12). */
export const RESOURCE_CENTER = {
  eyebrow: "Expanding our Resource Center",
  title: "Learning skills.",
  titleAccent: "Serving others.",
  sips: {
    name: "Safe Harbor Sips",
    kicker: "Coffee truck",
    body: "Safe Harbor Sips empowers young adults with disabilities through meaningful workforce training, hands-on learning and real-world experience that build confidence, independence, employability and purpose: hospitality, culinary, customer service, entrepreneurship and life skills.",
    tagline: "Learning skills · Serving others · Building independence",
    verse: "For we are what he has made us, created in Christ Jesus for good works, which God prepared beforehand so that we may walk in them.",
    verseRef: "Ephesians 2:10",
  },
  table: {
    name: "Micah's Table",
    kicker: "Gathered in faith. Nourished in hope.",
    body: "Where meals become ministry, hope builds resilience, and families grow together.",
    values: ["Relationships", "Compassion", "Acceptance", "Grace"],
  },
};

/** Socio-emotional and spiritual learning, and Civil Air Patrol (pages 08 to 10). */
export const BEYOND = {
  sel: {
    title: "Socio-emotional learning",
    quote: "The function of education is to teach one to think intensively and to think critically. Intelligence plus character: that is the goal of true education.",
    cite: "Martin Luther King, Jr.",
    items: ["Learning across the grades, once a month", "Internships: one day each semester", "Boys & Girls Group with Grace Christian Counseling Center"],
    photo: REPORT_PHOTO("sel-group"),
    photoAlt: "Students in a group session in a room painted with planets",
  },
  spiritual: {
    title: "Spiritual learning",
    quote: "Our steps are made firm by the Lord.",
    cite: "Psalm 37:23–24",
    items: ["Water Walkers at Camp Wesley Pines: 12 campers, 1 baptism", "Chapel with Crawford Street UMC and Crossway Church", "Vision casting for Micah's Table"],
    photo: REPORT_PHOTO("camp-lake"),
    photoAlt: "Students standing in the lake at Camp Wesley Pines",
  },
  cap: {
    title: "Civil Air Patrol",
    counts: "8 cadets · 3 senior members",
    values: ["Integrity", "Volunteer service", "Excellence", "Respect"],
    items: [
      "73% of cadets represented",
      "2026 Quality Cadet Unit Award",
      "3 encampment graduates",
      "71% leveled up in physical training",
      "1 encampment cadre staff: Deputy Commander in Logistics, led PT games",
      "MS Encampment Senior Member Award",
      "Squadron Chaplain earned Chaplain Corps status",
    ],
    photo: REPORT_PHOTO("cap-awards"),
    photoAlt: "Civil Air Patrol cadets in uniform holding award certificates",
  },
};

/** The report's giving page (page 13). */
export const GIVING = {
  legacy: {
    tag: "#raisethesails",
    title: "Legacy giving",
    goal: 200000,
    partner: "The Methodist Foundation",
    body: "Legacy giving provides sustainability, so students can keep exploring how they will leave their legacy after Micah's.",
  },
  yearly: {
    tag: "#buildtheboat",
    title: "Yearly giving",
    kicker: "Tax credit opportunity",
    body: "Give through a Scholarship Granting Organization (SGO) and receive a Mississippi tax credit.",
    options: [
      { label: "Individual at home", value: "$1,700", note: "Full annual credit" },
      { label: "Individual at work", value: "$32.70 a week", note: "$1,700 full annual credit, $0 change in take-home pay" },
    ],
    fund: "Magnolia Legacy Fund",
  },
  monthly: {
    tag: "#stepoutoftheboat",
    title: "Monthly giving",
    kicker: "Every student fully funded",
    costs: [
      { term: "Fall semester", amount: "$5,000" },
      { term: "Spring semester", amount: "$5,000" },
      { term: "Summer semester", amount: "$2,000" },
    ],
  },
};
