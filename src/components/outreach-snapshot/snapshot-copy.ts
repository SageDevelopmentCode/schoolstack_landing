import { STORY_COPY } from "@/components/home/home-copy";

/** Copy for the free "Family experience snapshot" page (/snapshot/<slug>/<token>). */
export const SNAPSHOT_COPY = {
  title: (schoolName: string) => schoolName,
  intro: (schoolName: string) =>
    `A close look at what a family runs into on ${schoolName}'s website today, from finding tuition to staying in the loop, and what we'd do about each one.`,

  previewKicker: "Already set up for you",
  previewCaption: (schoolName: string) => `${schoolName}, running in MudKitchen`,
  previewBody: "Your website, enrollment, tuition and family app, built with your programs. Click through it like a parent would.",

  strengthsKicker: "What families will love",
  strengthsTitle: "What you're already doing well",

  noticedKicker: "What we noticed",
  noticedTitle: (n: number) =>
    n === 1 ? "One thing we'd make easier for families" : `${n} things we'd make easier for families`,
  sendSubject: (schoolName: string) => `${schoolName} in MudKitchen`,

  todayLabel: "What a family sees today",
  impactLabel: "Why it matters",
  showDetails: "What we saw on your site",
  countLabel: (n: number) => `${n} things we noticed`,
  toolsKicker: "Your tools today",
  toolsTitle: (n: number) => `Families use ${n} separate tools today`,
  toolsOneLogin: "With MudKitchen",
  toolsOneLoginBody: "One login for families, one admin for you.",
  toolsNetworkNote: (network: string) => `via ${network}`,
  openInDemo: "See it in your demo",
  sourceLabel: "Source",
  pageSpeedTitle: "Mobile speed",
  pageSpeedBody: "Google PageSpeed Insights, mobile score out of 100.",

  switchKicker: "Switching is on us",
  switchTitle: (platform?: string) => (platform ? `Moving from ${platform}, without starting over` : "Moving over, without starting over"),
  switchBody: "Most founders already have something stitched together. We do the moving so you don't lose a week to it.",
  switchPoints: [
    { title: "We move your data", body: "Families, students, forms and billing come over from what you use now. You don't retype anything." },
    { title: "Run both side by side", body: "Keep your current tools until MudKitchen is fully set up and you're ready to switch." },
    { title: "No long contract", body: "Month to month. Stay because it works, not because you're locked in." },
    { title: "Founding-school pricing", body: "Our first schools get founding-school pricing. Ask me about it on the walkthrough." },
  ],
  switchCompare: (platform: string) => `MudKitchen vs ${platform}, side by side`,

  proofKicker: STORY_COPY.location,
  proofLead: STORY_COPY.headlineLead,
  proofAccent: STORY_COPY.headlineAccent,
  proofBody:
    "Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen to run it from day one: our website, enrollment, tuition, staff and family messages, all in one place. It's how two founders grew to 35 students without drowning in admin.",
  proofPeople: "Julius & Sabrina, Sage Field",
  proofStory: "Read the story",
  proofStoryHref: STORY_COPY.href,

  ctaTitle: "Want a walkthrough of your version?",
  ctaBody: "I'll show you around it in about 20 minutes, using your school's programs.",
  ctaBook: "Book a 20-minute walkthrough",
  /** Fits on one line in the 260px side rail. */
  ctaBookShort: "Book a 20-min walkthrough",
  ctaDemo: "Open your demo",
  contactLead: "Or reach me directly",
  textMe: "Text me",
  stickyDemo: "Open your demo",
  stickyText: "Text Julius",
  footnote:
    "Everything above came from public pages on your site, read on the dates shown. If anything has changed, just tell me. \"In your MudKitchen demo\" means you can click through it today; \"How MudKitchen helps\" is what we'd set up or build with you.",
} as const;

/** Founder photos for the proof panel (also used on /about). */
export const SNAPSHOT_FOUNDERS = [
  { src: "/images/Julius (1).webp", alt: "Julius Cecilia" },
  { src: "/images/sabrina (1).webp", alt: "Sabrina Obnamia" },
] as const;
