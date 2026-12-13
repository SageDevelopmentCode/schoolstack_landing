/**
 * Copy and pictures for Honeycomb's bespoke website (walkthrough step 1).
 *
 * Every fact here comes from Honeycomb's own website and 2026–2027 calendar, the same
 * sources as `honeycomb-cottage-school.ts`; shared facts are read from that config so
 * they stay in one place. Nothing here is a MudKitchen feature claim.
 */
import { honeycombCottageSchoolConfig as CONFIG } from "@/data/school-demos/honeycomb-cottage-school";

export const PHOTO = (name: string) => `/images/demo/honeycombcottageschool/photos/${name}.webp`;

export const LOGO = CONFIG.logo;

/** Section ids on the home page. */
export const SECTION_IDS = {
  doors: "doors",
  story: "story",
  /** "signature" so the shared closing CTA ("See a week at Honeycomb") lands here too. */
  week: "signature",
  classes: "programs",
  festivals: "festivals",
} as const;

export const HERO = {
  welcome: "Welcome to",
  schoolName: CONFIG.schoolName,
  tagline: CONFIG.hero.tagline ?? "Treasuring childhood.",
  lead: CONFIG.hero.subheadline,
  chips: ["Tue–Thu at the cottage", "Preschool–7th grade", "Lehi & Traverse Mountain"],
  primaryCta: CONFIG.hero.primaryCta,
  secondaryCta: CONFIG.hero.secondaryCta,
  image: PHOTO("hero-watercolor"),
  imageAlt: "Honeycomb's watercolor of a thatched cottage in a wildflower meadow below the mountains, with two honeybees",
};

export type Door = {
  title: string;
  blurb: string;
  image: string;
  imageAlt: string;
  /** The page it opens (their home page's four cards link to these). */
  page: "about" | "philosophy" | "classes" | "enrollment";
};

/** The four cards from the top of Honeycomb's home page. */
export const DOORS: Door[] = [
  {
    title: "Our Story & Team",
    blurb: "The daughters of Abella Cottage School",
    image: PHOTO("story"),
    imageAlt: "A felted play scene of a little house and tree on a pink silk",
    page: "about",
  },
  {
    title: "Our Philosophy",
    blurb: "Head, heart and hands of the whole child",
    image: PHOTO("classes-header"),
    imageAlt: "Two children painting flowers with watercolors",
    page: "philosophy",
  },
  {
    title: "Our Classes & Cost",
    blurb: "Early Childhood to 7th grade, $320 a month",
    image: PHOTO("classes-tile"),
    imageAlt: "A chalkboard drawing of a saint among trees, birds and animals",
    page: "classes",
  },
  {
    title: "How to Enroll",
    blurb: "Start with the registration questionnaire",
    image: PHOTO("enroll-tile"),
    imageAlt: "A seasonal nature table with felted figures, sunflowers and books",
    page: "enrollment",
  },
];

const welcome = CONFIG.welcome.type === "mission" ? CONFIG.welcome : null;

export const STORY = {
  heading: CONFIG.welcome.heading,
  headingAccent: welcome?.headingAccent ?? "",
  paragraphs: welcome?.paragraphs ?? [],
  stats: [
    { value: "21+", label: "Years of the Abella legacy" },
    { value: "2022", label: "Honeycomb begins" },
  ],
};

export type FoldKey = "head" | "heart" | "hands";

export type Fold = {
  key: FoldKey;
  label: string;
  who: string;
  body: string[];
  image: string;
  imageAlt: string;
};

/** Honeycomb's three-fold team, after Rudolf Steiner's social model (their About page). */
export const THREE_FOLD = {
  heading: "Head, heart",
  headingAccent: "and hands.",
  intro: CONFIG.founder.paragraphs[0],
  folds: [
    {
      key: "head",
      label: "Head",
      who: "Our Board",
      body: [
        "Our Board is the head of our three-fold team.",
        "In 2022 Julene Humes handed Abella Cottage School over to a number of us. She still advises Honeycomb as we continue her education model and community building.",
      ],
      image: PHOTO("about"),
      imageAlt: "A nature table with shells, a framed painting and a felted figure on a blue cloth",
    },
    {
      key: "heart",
      label: "Heart",
      who: "Teachers and assistants",
      body: [
        "Trained Waldorf teachers: a lead teacher and an assistant in classes of 6–14, in six classroom spaces in a community home.",
        "Grades teachers usually move up with their class, so the relationship grows year after year.",
      ],
      image: PHOTO("schedule"),
      imageAlt: "A boy bent over a drawing at the table",
    },
    {
      key: "hands",
      label: "Hands",
      who: "Parent volunteers",
      body: [
        "Families are part of the circle: a back-to-school orientation and two Treasuring Childhood parent education evenings each year.",
        "Families gather at festivals, field trips, camping and family get-togethers.",
      ],
      image: PHOTO("michaelmas"),
      imageAlt: "Children and parents in a sandy play yard with a trail of red petals",
    },
  ] satisfies Fold[],
};

export type WeekDay = {
  short: string;
  day: string;
  where: "cottage" | "home";
  title: string;
  desc: string;
  note?: string;
  image: string;
  imageAlt: string;
};

const sig = CONFIG.signatureSection?.type === "hybridRhythm" ? CONFIG.signatureSection : null;
const campus = sig?.campusDays ?? [];
const home = sig?.homeDays ?? [];
const trust = CONFIG.socialProof.type === "trust" ? CONFIG.socialProof : null;

export const WEEK = {
  heading: sig?.heading ?? "Three days at school, four days at home.",
  subtitle: sig?.subtitle ?? "",
  serviceNote: sig?.serviceNote,
  days: [
    {
      short: "Mon",
      day: "Monday",
      where: "home",
      title: home[0]?.title ?? "The Home Lesson",
      desc: home[0]?.desc ?? "",
      note: home[1]?.desc,
      image: PHOTO("field-day"),
      imageAlt: "Jars of sweet peas and geraniums on a garden table",
    },
    {
      short: "Tue",
      day: "Tuesday",
      where: "cottage",
      title: campus[0]?.title ?? "",
      desc: campus[0]?.desc ?? "",
      image: PHOTO("circle"),
      imageAlt: "A child's colored-pencil mandala of overlapping circles",
    },
    {
      short: "Wed",
      day: "Wednesday",
      where: "cottage",
      title: campus[1]?.title ?? "",
      desc: campus[1]?.desc ?? "",
      image: PHOTO("classes-header"),
      imageAlt: "Two children painting flowers with watercolors",
    },
    {
      short: "Thu",
      day: "Thursday",
      where: "cottage",
      title: campus[2]?.title ?? "",
      desc: campus[2]?.desc ?? "",
      image: PHOTO("spring-faire"),
      imageAlt: "Felted dolls with silk wings laid out on a wooden table",
    },
    {
      short: "Fri",
      day: "Friday",
      where: "home",
      title: home[1]?.title ?? "Time to be a child",
      desc: home[1]?.desc ?? "",
      note: home[0]?.desc,
      image: PHOTO("enrollment"),
      imageAlt: "A family walking a boardwalk through autumn woods",
    },
  ] satisfies WeekDay[],
  /** From Honeycomb's Philosophy page. */
  philosophyHeading: CONFIG.socialProof.heading,
  philosophySource: trust?.subtitle ?? "",
  philosophy: (trust?.items ?? []).map(({ title, desc }) => ({ title, desc })),
};

export type BloomKey = "snapdragon" | "lupine" | "sunflower";

export type Bloom = {
  key: BloomKey;
  flower: string;
  image: string;
  title: string;
  ages: string;
  teaser: string;
  desc: string;
  details: string[];
  /** Class time rows for the school-day card. */
  hours: { label: string; value: string }[];
  pickUp: string;
};

const programs = CONFIG.programs.items;

/** Each class has its own watercolor flower on Honeycomb's Classes page. */
export const CLASSES = {
  heading: "Our 2026/27",
  headingAccent: "classes.",
  subtitle: CONFIG.programs.subtitle,
  days: "Tue · Wed · Thu",
  tuition: "$320",
  tuitionUnit: "a month per child",
  dropOff: "8:45–9:00",
  blooms: [
    {
      key: "snapdragon",
      flower: "Snapdragon",
      image: PHOTO("watercolor-snapdragon"),
      title: programs[0].title,
      ages: programs[0].badge ?? "",
      teaser: programs[0].teaser ?? "",
      desc: programs[0].desc,
      details: programs[0].details ?? [],
      hours: [{ label: "Class", value: "9:00–1:00" }],
      pickUp: "12:45–1:00",
    },
    {
      key: "lupine",
      flower: "Lupine",
      image: PHOTO("watercolor-lupine"),
      title: programs[1].title,
      ages: programs[1].badge ?? "",
      teaser: programs[1].teaser ?? "",
      desc: programs[1].desc,
      details: programs[1].details ?? [],
      hours: [
        { label: "Grade 1", value: "9:00–1:00" },
        { label: "Grades 2–3", value: "9:00–1:30" },
      ],
      pickUp: "1:15–1:30",
    },
    {
      key: "sunflower",
      flower: "Sunflower",
      image: PHOTO("watercolor-sunflower"),
      title: programs[2].title,
      ages: programs[2].badge ?? "",
      teaser: programs[2].teaser ?? "",
      desc: programs[2].desc,
      details: programs[2].details ?? [],
      hours: [{ label: "Class", value: "9:00–1:30" }],
      pickUp: "1:15–1:30",
    },
  ] satisfies Bloom[],
};

export type Festival = {
  name: string;
  virtue: string;
  date: string;
  /** Days after September 1, for the place on the year wheel. */
  day: number;
  desc: string;
  image: string;
  imageAlt: string;
};

const steps = CONFIG.timeline.steps;
const DAY_OF_YEAR: Record<string, number> = {
  "September 8": 7,
  "September 24": 23,
  "November 19": 79,
  "December 17": 107,
  "February 11": 163,
  "March 25": 205,
  "May 6": 247,
};
/** From the festival names on Honeycomb's site ("Michaelmas · Courage" and so on). */
const VIRTUES = ["First day", "Courage", "Charity", "Light", "Hope & Love", "Renewal", "Gratitude"];
const FESTIVAL_ALTS = [
  "A girl holding rainbow silks on the bridge",
  "Children and parents in a sandy play yard with a trail of red petals",
  "Painted paper lanterns glowing in the grass for Martinmas",
  "An evergreen spiral laid out in the snow",
  "Hand-dipped beeswax candles hanging from a wooden rod",
  "Felted dolls with silk wings on a wooden table",
  "Children in white dancing around the maypole",
];

/** The festival year, from the 2026–2027 school calendar. */
export const FESTIVALS = {
  heading: "The rhythm",
  headingAccent: "of our year.",
  subtitle: CONFIG.timeline.headingSub ?? "",
  items: steps.map((step, i) => ({
    name: step.activity.replace("First day · ", ""),
    virtue: VIRTUES[i] ?? "",
    date: step.time,
    day: DAY_OF_YEAR[step.time] ?? i * 45,
    desc: step.desc,
    image: step.image ?? PHOTO("sunflower-bridge"),
    imageAlt: FESTIVAL_ALTS[i] ?? "",
  })) satisfies Festival[],
};

export const QUOTE = {
  text: welcome?.quote ?? "",
  attribution: welcome?.quoteAttribution ?? "Rudolf Steiner",
};
