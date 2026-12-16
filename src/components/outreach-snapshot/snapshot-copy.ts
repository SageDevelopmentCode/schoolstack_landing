import { OUR_STORY_COPY } from "@/components/about-garden/about-copy";

/** Copy for the free "Family experience snapshot" page (/snapshot/<slug>/<token>). Short on purpose: most visits are a phone, after a QR scan. */
export const SNAPSHOT_COPY = {
  title: (schoolName: string) => schoolName,
  /** Echoes the QR card: "A demo of your website…" and "A snapshot of your enrollment today, the way a parent sees it." */
  greeting: (schoolName: string) =>
    `thanks for scanning. Here's ${schoolName}, already set up in MudKitchen, and a parent's-eye look at your enrollment.`,
  intro: "Your school, already set up in MudKitchen. Tap through it like a parent would.",

  previewKicker: "Already set up for you",
  previewCaption: (schoolName: string) => `${schoolName}, running in MudKitchen`,

  noticedTitle: "Today vs. with MudKitchen",
  todayTag: "Today",
  fixTag: "With MudKitchen",
  fixSetUp: "We set this up for you",
  sendSubject: (schoolName: string) => `${schoolName} in MudKitchen`,

  todayLabel: "What a family sees today",
  impactLabel: "Why it matters",
  toolsKicker: "Your tools today",
  toolsTitle: (n: number) => `Families use ${n} separate tools today`,
  toolsOneLogin: "With MudKitchen",
  toolsOneLoginBody: "One login for families, one admin for you.",
  toolsNetworkNote: (network: string) => `via ${network}`,
  openInDemo: "See it in your demo",
  sourceLabel: "Source",
  pageSpeedTitle: "Mobile speed",
  pageSpeedBody: "Google PageSpeed Insights, mobile score out of 100.",

  /** Three chips by the booking form: the objections a school with tools already has. */
  switchKicker: "Switching is on us",
  switchChips: ["We move your data", "Month to month", "Founding-school pricing"],
  switchCompare: (platform: string) => `MudKitchen vs ${platform}, side by side`,

  /** "Who we are": a thin strip right under the hero, so they know who's writing before the gaps. */
  aboutKicker: "Who we are",
  aboutTitle: "We run a microschool too.",
  aboutBody:
    "Sabrina and I opened Sage Field, an outdoor microschool in Round Rock, TX, and built MudKitchen to run it: website, enrollment, tuition and family updates in one place.",
  aboutBodyDemo: "Everything in your demo is what we use every day.",
  /** After a letter scan they've just read who we are, so one line is enough. */
  aboutBodyShort: "Everything in your demo is what we use every day at Sage Field.",
  aboutPeople: "Julius & Sabrina",
  aboutStat: OUR_STORY_COPY.stat.number,
  aboutStatLabel: "students in our first 3 months",
  aboutStory: "Our story",
  aboutStoryHref: "/about",
  aboutCaseStudy: "Sage Field story",
  aboutCaseStudyHref: OUR_STORY_COPY.ctas.storyHref,

  /** The who-uses-it tabs under the strip (open on laptops, behind a toggle on phones). */
  appKicker: "What MudKitchen does",
  appTitle: "One app for everyone at your school",
  appToggle: "What else is in MudKitchen?",
  appTabs: { admin: "You", family: "Families", staff: "Teachers" },
  appTabsLabel: "Show what MudKitchen does for",
  appAllFeatures: (n: number) => `See all ${n} features`,

  bookTitle: "Pick 20 minutes.",
  bookAccent: "I'll walk you through your version.",
  bookNote: (firstName?: string) =>
    firstName
      ? `${firstName}, I'll show you around it myself, using your programs. No slides.`
      : "I'll show you around it myself, using your programs. No slides.",
  textLead: "Rather text?",
  textMe: "Text Julius",
  textBody: (firstName?: string, shortSchoolName?: string) =>
    firstName && shortSchoolName ? `Hi Julius, it's ${firstName} from ${shortSchoolName}. ` : "Hi Julius, ",
  emailMe: "Email",
  laptopNote: "Rather look on a laptop? Send yourself the link.",

  ctaTitle: "Want a walkthrough of your version?",
  ctaBody: "20 minutes, using your school's programs.",
  ctaBookShort: "Book a 20-min walkthrough",
  ctaDemo: "Open your demo",
  stickyBook: "Book 20 min",
  stickyDemo: "Open demo",
  footnote: "Everything here came from public pages on your site. If anything has changed, just tell me.",
} as const;

/** Founder photos for the "Who we are" strip and the letter greeting (also used on /about). */
export const SNAPSHOT_FOUNDERS = [
  { src: "/images/Julius (1).webp", alt: "Julius Cecilia" },
  { src: "/images/sabrina (1).webp", alt: "Sabrina Obnamia" },
] as const;

/** How many observations phones show. */
export const PHONE_OBSERVATIONS = 3;
