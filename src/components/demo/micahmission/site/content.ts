/**
 * Copy and pictures for Micah's Mission's bespoke website (walkthrough step 1): the home
 * page and the blocks the inner pages reuse.
 *
 * Every fact here is from micahsmissionschool.org (Home, About Us, Enrollment, Services,
 * Step Out of the Boat, Fundraisers, Sponsor a Student, Contact) and their two model
 * diagrams; shared facts are read from `micahs-mission-school.ts`. Scripture is quoted
 * from the King James Version. Nothing here is a MudKitchen feature claim.
 */
import { MICAH_PHOTO, micahsMissionSchoolConfig as CONFIG } from "@/data/school-demos/micahs-mission-school";

export const PHOTO = MICAH_PHOTO;
export const LOGO = CONFIG.logo;

/** Section ids on the home page. */
export const SECTION_IDS = {
  pillars: "pillars",
  word: "word",
  /** "programs" so the shell's "Explore our programs" lands here. */
  programs: "programs",
  model: "model",
  /** "signature" so the shared "Our story" buttons land on Meet Dr. Em. */
  founder: "signature",
  sponsor: "sponsor",
} as const;

export const HERO = {
  eyebrow: CONFIG.hero.eyebrow,
  schoolName: "Micah's Mission",
  schoolSuffix: "School, Inc.",
  headline: CONFIG.hero.headline,
  tagline: CONFIG.hero.tagline ?? "",
  lead: CONFIG.hero.subheadline,
  chips: ["K–12", "Vicksburg, MS", "Faith-based 501(c)(3)"],
  primaryCta: CONFIG.hero.primaryCta,
  secondaryCta: CONFIG.hero.secondaryCta,
  photos: [
    { src: PHOTO("graduation"), alt: "Micah's Mission graduates in white caps and gowns with their teachers in the chapel" },
    { src: PHOTO("horse-show-hug"), alt: "A student and a teacher in a purple Micah's Mission shirt hugging at the horse show" },
    { src: PHOTO("camp-ropes"), alt: "Students in climbing helmets cheering on the ropes course at summer camp" },
  ],
  verse: "Act justly, love mercy, and walk humbly with your God.",
  verseRef: "Micah 6:8",
};

export type Pillar = { key: "welcome" | "real-world" | "cooking"; title: string; body: string; aside: string };

/** The three blocks at the top of their home page. */
export const PILLARS: Pillar[] = [
  {
    key: "welcome",
    title: "Come As You Are",
    body: "Students are seen and heard for who they are. We promise a fun, warm and safe place to learn.",
    aside: "Laughing is a MUST!",
  },
  {
    key: "real-world",
    title: "Real-World Application",
    body: "Students learn visually, auditorily and kinesthetically, at their own pace, through projects that matter.",
    aside: "Your pace, your way.",
  },
  {
    key: "cooking",
    title: "Love of Cooking",
    body: "Our Daily Living & Culinary class teaches recipes and kitchen safety. Students bring their own sack lunch, snacks and water bottle every day.",
    aside: "Life skills, every week.",
  },
];

export type Word = { word: string; verse: string; ref: string; color: string };

/** "Choose your word": the Fruits of the Spirit, each with a verse a student might pick. */
export const WORDS = {
  eyebrow: "To be better today than we were yesterday",
  heading: "How do you want",
  headingAccent: "to be remembered?",
  lead: "Every student and teacher chooses a word that describes the person they want to be, then a scripture or quote to go with it. We build on the Fruits of the Spirit.",
  prompt: "Choose a word",
  items: [
    { word: "Love", verse: "Beloved, let us love one another.", ref: "1 John 4:7", color: "#F58BD3" },
    { word: "Joy", verse: "This is the day which the Lord hath made; we will rejoice and be glad in it.", ref: "Psalm 118:24", color: "#F2D43C" },
    { word: "Peace", verse: "Blessed are the peacemakers.", ref: "Matthew 5:9", color: "#7FD1F2" },
    { word: "Patience", verse: "Let us run with patience the race that is set before us.", ref: "Hebrews 12:1", color: "#9BE0B4" },
    { word: "Kindness", verse: "Be ye kind one to another, tenderhearted.", ref: "Ephesians 4:32", color: "#FDB98A" },
    { word: "Goodness", verse: "Let your light so shine before men.", ref: "Matthew 5:16", color: "#F7E08A" },
    { word: "Faithfulness", verse: "Great is thy faithfulness.", ref: "Lamentations 3:23", color: "#B79CF0" },
    { word: "Gentleness", verse: "A soft answer turneth away wrath.", ref: "Proverbs 15:1", color: "#A9C7F5" },
    { word: "Self-control", verse: "God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.", ref: "2 Timothy 1:7", color: "#C9B6F5" },
  ] satisfies Word[],
};

export type ProgramCard = {
  key: "microschool" | "hybrid" | "online";
  title: string;
  grades: string;
  how: string;
  seats: number;
  price: string;
  priceUnit: string;
  extra?: string;
  subjects: string[];
  desc: string;
  image: string;
  imageAlt: string;
};

/** The three program cards on their Enrollment page. */
export const PROGRAMS = {
  heading: "Three ways",
  headingAccent: "to learn with us.",
  subtitle: "Students choose how, when and where they learn, with a project-based approach.",
  items: [
    {
      key: "microschool",
      title: "Private Microschool",
      grades: "K–12",
      how: "Project-based learning",
      seats: 7,
      price: "$30",
      priceUnit: "a day",
      subjects: ["Academic", "Social-emotional", "Physical", "Daily living", "Pre-work skills", "Spiritual"],
      desc: CONFIG.programs.items[0].desc,
      image: PHOTO("graduation"),
      imageAlt: "Micah's Mission graduates in caps and gowns",
    },
    {
      key: "hybrid",
      title: "Hybrid Homeschool",
      grades: "K–12",
      how: "Project-based days or à la carte courses",
      seats: 15,
      price: "$30",
      priceUnit: "a day",
      extra: "$65 an hour for a tutorial",
      subjects: ["Academic", "Social-emotional", "Physical", "Daily living", "Pre-work skills", "Spiritual"],
      desc: CONFIG.programs.items[1].desc,
      image: PHOTO("camp-ropes"),
      imageAlt: "Students on the ropes course at summer camp",
    },
    {
      key: "online",
      title: "Online Learning",
      grades: "K–12",
      how: "Online only",
      seats: 10,
      price: "$50",
      priceUnit: "a month",
      subjects: ["Academic courses"],
      desc: CONFIG.programs.items[2].desc,
      image: PHOTO("interview"),
      imageAlt: "A cozy office at Micah's Mission with framed certificates",
    },
  ] satisfies ProgramCard[],
  semesters: [
    { term: "Fall", amount: "$5,000" },
    { term: "Spring", amount: "$5,000" },
    { term: "Summer", amount: "$2,000" },
  ],
  semesterTotal: "$12,000",
  semesterNote: "Hybrid Homeschool and Private Microschool tuition, by the semester.",
};

export type ModelPiece = { n: number; title: string; body: string };

/** Their "Microschool Model" diagram: seven numbered pieces around the sailboat. */
export const MODEL = {
  heading: "Our",
  headingAccent: "microschool model.",
  lead: "Seven pieces around one boat: everything a student needs, from the first day to life after graduation.",
  pieces: [
    { n: 1, title: "Community collaboration & partnerships", body: "Good Shepherd, Jullia's Place, Jubilee Therapy, United Way, Port City Kiwanis and more." },
    { n: 2, title: "Educational options", body: "A high school diploma or a certificate, whichever fits the student." },
    { n: 3, title: "Educational resources", body: "Curriculum, character building, daily living skills and spiritual exploration." },
    { n: 4, title: "Students, your way", body: "Full-time, part-time, or à la carte tutorials." },
    { n: 5, title: "Pre-ETS & Jullia's Place", body: "Pre-employment transition skills, and real work experience with Jullia's Place." },
    { n: 6, title: "Dyslexia therapy", body: "Reading readiness and maintenance, following our Dyslexia Therapist's curriculum." },
    { n: 7, title: "Full Circle resources", body: "Counseling, speech, occupational, physical and ABA therapy, and more." },
  ] satisfies ModelPiece[],
};

export type HealthArea = { key: string; title: string; items: string[]; tint: string };

/** Their "Hybrid Learning and Resource Center" diagram: four kinds of health. */
export const HEALTH = {
  heading: "The whole child,",
  headingAccent: "full circle.",
  areas: [
    { key: "spiritual", title: "Spiritual health", items: ["Devotions", "Journaling", "Chapel", "Summer camp", "Scripture & prayer", "Trauma-informed practices"], tint: "bg-[var(--sf-lav)]" },
    { key: "intellectual", title: "Intellectual health", items: ["K–12 Hybrid Homeschool", "K–12 Private Microschool", "Reading readiness", "Pre-ETS: work skills & Jullia's Place", "Daily living skills"], tint: "bg-[var(--sf-butter)]" },
    { key: "emotional", title: "Emotional health", items: ["Group sessions with a counselor", "Group sessions with teachers", "Circle of control, circle of adaptation", "Trauma-informed practices", "Painting", "Volunteering"], tint: "bg-[var(--sf-peach)]" },
    { key: "physical", title: "Physical health", items: ["Civil Air Patrol PT", "Physical education", "Meditation, modern yoga & calisthenics", "Outdoor and indoor games", "Walking and running"], tint: "bg-[var(--sf-sky)]" },
  ] satisfies HealthArea[],
};

export const FOUNDER = {
  eyebrow: CONFIG.founder.eyebrow,
  name: CONFIG.founder.name,
  title: CONFIG.founder.title,
  heading: CONFIG.founder.heading,
  headingAccent: CONFIG.founder.headingAccent,
  paragraphs: CONFIG.founder.paragraphs,
  credentials: CONFIG.founder.credentials,
  quote: CONFIG.founder.quote,
  signature: "Dr. Em",
  hashtags: ["#buildtheboat", "#forevergrateful"],
  image: PHOTO("founder-portrait"),
  imageAlt: "Dr. Emily Harber Williams smiling in a Micah's Mission shirt",
  mark: PHOTO("hope-cross"),
};

/** Their "As Seen In" list, from the Step Out of the Boat page. */
export const SEEN_IN = [
  { outlet: "Forbes", detail: "Online" },
  { outlet: "The Vicksburg Post", detail: "Article" },
  { outlet: "Empower MS", detail: "Embark" },
  { outlet: "LiberatED Podcast", detail: "with Kerry McDonald" },
  { outlet: "The Dr. Will Show", detail: "Podcast" },
];

export const SPONSOR_BAND = {
  eyebrow: "Sponsor a Student",
  heading: "Every student who needs Micah's,",
  headingAccent: "fully funded.",
  body: "We're a 501(c)(3) funded through tuition, grants and donations. A sponsor can cover a day, a month or a whole semester for a family who needs help.",
  levels: [
    { amount: "$50", label: "a day" },
    { amount: "$1,000", label: "a month" },
    { amount: "$5,000", label: "a semester" },
  ],
  cta: "Sponsor a student",
  image: PHOTO("golf-team"),
  imageAlt: "Golf scramble players holding student-painted sailboat canvases",
};
