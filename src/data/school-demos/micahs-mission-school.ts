import type { SchoolWebsiteDemoConfig } from "./types";
import { MICAH_MISSION_ADMIN_LOGO } from "./micahmission-admin-demo";

/**
 * Micah's Mission School, Inc. (Vicksburg, MS): a faith-based K–12 Hybrid Learning and
 * Resource Center. Copy, prices, seats, hours and partners are from micahsmissionschool.org
 * (all ten pages, read Dec 2026); photos are optimised copies of the ones on their site.
 * The purple and the sailboat are from their own logo, staff shirts and model diagrams.
 *
 * The bespoke website (components/demo/micahmission/site) reads the shared facts below;
 * its own page copy is in site/content.ts and site/pages-content.ts.
 */
export const MICAH_PHOTO = (name: string) => `/images/demo/micahsmissionschool/photos/${name}.webp`;

export const micahsMissionSchoolConfig: SchoolWebsiteDemoConfig = {
  slug: "micahs-mission-school",
  schoolName: "Micah's Mission School, Inc.",
  shortName: "Micah's",
  // Their site lists two prices for the same programs ($30 a day, and $5,000 semesters).
  // The walkthrough family pays Fall and Spring by the semester; summer is its own term.
  tuition: {
    program: "Private Microschool",
    annual: 10000,
    plans: [{ label: "By the semester", payments: 2 }],
  },
  theme: {
    // Lavender from their model diagrams; deep purple from the staff shirts and logo type.
    primary: "#B79CF0",
    primaryHover: "#A385E6",
    dark: "#5B2C8C",
    darkHover: "#6E3BA3",
    lightBg: "#F7F3FD",
    lightBorder: "#E6DEF5",
    muted: "#4F4660",
    badgeBg: "rgba(91, 44, 140, 0.08)",
    accentText: "#5B2C8C",
    pageBg: "#FFFFFF",
    siteMood: "paper",
  },
  logo: MICAH_MISSION_ADMIN_LOGO,
  hero: {
    eyebrow: "Hybrid Learning and Resource Center · Vicksburg, Mississippi",
    headline: ["Individualized,", "innovative learning."],
    headlineAccentLine: 1,
    tagline: "Act justly. Love mercy. Walk humbly.",
    subheadline:
      "A faith-based K–12 microschool and hybrid homeschool for educationally at-risk students, with and without disabilities. Come as you are: every child learns at their own pace, in a fun, warm and safe place.",
    primaryCta: "Apply online",
    secondaryCta: "Our story",
    secondaryCtaTarget: "signature",
    navCta: "Apply",
    // Their site's menu, cleaned up; each opens its own page in the demo.
    navLinks: ["Home", "About", "Programs", "Services", "Impact", "Our Story", "Give", "Contact"],
    backgroundImage: MICAH_PHOTO("graduation"),
    floatingImages: [MICAH_PHOTO("horse-show-hug"), MICAH_PHOTO("camp-ropes")],
    imageAlt: "Micah's Mission graduates in white caps and gowns with their teachers in the chapel",
  },
  signatureSection: {
    type: "fruitsOfSpirit",
    eyebrow: "To be better today than we were yesterday",
    heading: "How do you want to be remembered?",
    intro:
      "Every student and teacher chooses a word that describes the person they want to be, then a scripture or quote to go with it. We build on the Fruits of the Spirit.",
    quote: "But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faithfulness, gentleness and self-control. (Galatians 5:22–23)",
    fruits: [
      { name: "Love", desc: "Being the hands and feet of Jesus." },
      { name: "Joy", desc: "Laughing is a MUST!" },
      { name: "Peace", desc: "A safe place to heal and grow." },
      { name: "Patience", desc: "Learning at your own pace." },
      { name: "Kindness", desc: "Acts of kindness, every day." },
      { name: "Goodness", desc: "Character woven into learning." },
      { name: "Faithfulness", desc: "Rooted in Micah 6:8." },
      { name: "Gentleness", desc: "Seen and heard for who you are." },
      { name: "Self-control", desc: "Building courage and integrity." },
    ],
  },
  stats: [
    { value: "K–12", label: "Microschool, hybrid and online" },
    { value: "7 · 15 · 10", label: "Seats in each program" },
    { value: "501(c)(3)", label: "Faith-based nonprofit" },
    { value: "2017", label: "Serving Vicksburg since" },
  ],
  welcome: {
    type: "parentFit",
    eyebrow: "Our Mission",
    heading: "An educational mission that provides hope.",
    cards: [
      {
        title: "Come As You Are",
        desc: "Students are seen and heard for who they are, in a fun, warm and safe place to learn.",
      },
      {
        title: "Real-World Application",
        desc: "Students learn visually, auditorily and kinesthetically, at their own pace.",
      },
      {
        title: "Love of Cooking",
        desc: "Daily Living & Culinary class: recipes and kitchen safety, every week.",
      },
      {
        title: "The Whole Child",
        desc: "Spiritual, intellectual, emotional and physical health, in one place.",
      },
    ],
    mainImage: MICAH_PHOTO("graduation"),
    secondaryImage: MICAH_PHOTO("horse-show-hug"),
  },
  marquee: [
    "Come as you are",
    "Micah 6:8",
    "K–12",
    "Project-based",
    "Daily living skills",
    "Pre-work skills",
    "Dyslexia therapy",
    "Weekly chapel",
    "Camp Wesley Pines",
    "501(c)(3)",
    "Vicksburg, MS",
  ],
  programs: {
    eyebrow: "Programs & Tuition",
    heading: "Three ways to learn with us.",
    subtitle: "Students choose how, when and where they learn: kinesthetic, auditory and visual, with a project-based approach.",
    ctaLabel: "Apply online",
    items: [
      {
        badge: "K–12",
        title: "Private Microschool",
        teaser: "Project-based learning, five days a week",
        desc: "A small private microschool. Students work toward a high school diploma or certificate through academic, social-emotional, physical, daily living, pre-work and spiritual learning.",
        details: ["7 seats", "$30 a day", "Diploma or certificate"],
        image: MICAH_PHOTO("graduation"),
        accent: "text-[#5B2C8C]",
        accentBg: "bg-[#F7F3FD]",
      },
      {
        badge: "K–12",
        title: "Hybrid Homeschool",
        teaser: "Project-based days or à la carte courses",
        desc: "Hybrid support chosen by parents. We build an academic portfolio aligned with Mississippi Department of Education homeschool standards.",
        details: ["15 seats", "$30 a day", "$65 an hour tutorial"],
        image: MICAH_PHOTO("camp-ropes"),
        accent: "text-[#5B2C8C]",
        accentBg: "bg-[#F7F3FD]",
      },
      {
        badge: "K–12",
        title: "Online Learning",
        teaser: "Online only, academic courses",
        desc: "Online independent learning for families who need coursework from home, with the same individualized support.",
        details: ["10 seats", "$50 a month", "Academic courses"],
        image: MICAH_PHOTO("interview"),
        accent: "text-[#5B2C8C]",
        accentBg: "bg-[#F7F3FD]",
      },
    ],
  },
  mosaicImages: [MICAH_PHOTO("graduation"), MICAH_PHOTO("camp-ropes"), MICAH_PHOTO("horse-show-team")],
  quote: {
    text: ["Act justly, love mercy,", "and walk humbly with your God."],
    attribution: "Micah 6:8",
    backgroundImage: MICAH_PHOTO("graduation"),
  },
  stripImages: [
    MICAH_PHOTO("golf-team"),
    MICAH_PHOTO("horse-show-hug"),
    MICAH_PHOTO("camp-ropes"),
    MICAH_PHOTO("diploma"),
    MICAH_PHOTO("students-dressed-up"),
    MICAH_PHOTO("horse-show-team"),
  ],
  timeline: {
    eyebrow: "Enrollment",
    heading: "Enrolling, in four steps.",
    headingSub: "No packet to request by email.",
    steps: [
      {
        time: "Step 1",
        activity: "Apply online",
        desc: "Tell us about your child and the program you're interested in.",
        image: MICAH_PHOTO("interview"),
      },
      {
        time: "Step 2",
        activity: "Visit Micah's",
        desc: "Come meet us at 900 Crawford Street and see a school day.",
        image: MICAH_PHOTO("horse-show-hug"),
      },
      {
        time: "Step 3",
        activity: "Enroll online",
        desc: "Forms, the enrollment agreement and the first payment, in one checklist.",
        image: MICAH_PHOTO("graduation"),
      },
      {
        time: "Step 4",
        activity: "First day",
        desc: "Bring a sack lunch, snacks and a water bottle. Laughing is a MUST!",
        image: MICAH_PHOTO("camp-ropes"),
      },
    ],
  },
  socialProof: {
    type: "trust",
    eyebrow: "Who we are",
    heading: "A mission, not just a school.",
    subtitle: "A 501(c)(3) nonprofit funded through tuition, grants and donations.",
    items: [
      {
        title: "Faith-based mission",
        desc: "Every student who needs us, fully funded: that's the goal of our tuition, grants and donations.",
        icon: "heart",
      },
      {
        title: "Mississippi homeschool aligned",
        desc: "Academic portfolios aligned with Mississippi Department of Education homeschool standards.",
        icon: "graduationCap",
      },
      {
        title: "Accredited",
        desc: "Accredited by the Middle States Association Commissions on Elementary and Secondary Schools.",
        icon: "shield",
      },
    ],
  },
  founder: {
    eyebrow: "Meet the Administrator",
    heading: "When God asks you",
    headingAccent: "to step out of the boat.",
    paragraphs: [
      "Dr. Emily Harber Williams was a PE teacher and coach, then a Special Education teacher, then Lead Special Education Teacher in the Vicksburg-Warren School District from 2011 to 2017.",
      "During her Ph.D. journey, she stepped out of the boat in answer to God's calling and founded Micah's Mission on Micah 6:8.",
    ],
    credentials: [
      "Ph.D. in Education (2020)",
      "Master of Divinity, SMU Perkins School of Theology (2024)",
      "M.Ed. Special Education, EBD emphasis (USM)",
      "Lead Special Education Teacher, Vicksburg-Warren, 2011–2017",
    ],
    quote: "Build the boat, raise the sails, and let the Holy Spirit guide you.",
    quoteAttribution: "Dr. Em",
    image: MICAH_PHOTO("founder-portrait"),
    imageBadge: { label: "Founder", value: "Chief Visionary Officer" },
    name: "Dr. Emily Harber Williams",
    title: "Founder, President & Chief Visionary Officer",
  },
  parallax: {
    eyebrow: "Our Story",
    heading: ["Step out of the boat.", "Raise the sails."],
    subtitle: "Stepping out of the boat is not the end of the journey. We keep building the boat, then raise the sails.",
    primaryCta: "Apply online",
    secondaryCta: "Our story",
    backgroundImage: MICAH_PHOTO("camp-ropes"),
  },
  pillars: {
    eyebrow: "Full Circle",
    heading: "Learning Full Circle to serve Full Circle.",
    subtitle: "Spiritual, intellectual, emotional and physical health, for every student.",
    items: [
      { icon: "heart", title: "Spiritual Health", desc: "Devotions, journaling, weekly chapel and summer camp." },
      { icon: "bookOpen", title: "Intellectual Health", desc: "Reading readiness, Pre-ETS work skills and daily living skills." },
      { icon: "users", title: "Emotional Health", desc: "Group sessions with a counselor and teachers, painting and volunteering." },
      { icon: "compass", title: "Physical Health", desc: "Civil Air Patrol PT, PE, yoga, games, walking and running." },
    ],
  },
  form: {
    sidebarQuote: "Come as you are. We'd love to meet your family.",
    sidebarImage: MICAH_PHOTO("horse-show-hug"),
    eyebrow: "Apply online",
    heading: "Start your child's application.",
    description:
      "Tell us about your child and the program you're interested in. We'll reach out to set up a visit. No packet to request by email.",
    submitLabel: "Start application",
    disclaimer: "We'll reply from info@micahsmissionschool.org. Questions? Call 601-218-8245, Monday to Friday, 7:45 to 4:00.",
    trustNote: "Everything you share stays with our team.",
    successEmoji: "⛵",
    successTitle: "Application received!",
    successMessage: "Thank you for trusting us with your child. We'll be in touch soon to set up a visit.",
    programOptions: [
      { value: "private-microschool", label: "Private Microschool" },
      { value: "hybrid-homeschool", label: "Hybrid Homeschool" },
      { value: "online-learning", label: "Online Learning" },
      { value: "dyslexia-support", label: "Dyslexia support (3 days a week)" },
      { value: "unsure", label: "Not sure yet, let's talk" },
    ],
    studentFields: {
      namePlaceholder: "Student's name",
      gradePlaceholder: "Grade level",
      gradeOptions: [
        { value: "k", label: "Kindergarten" },
        { value: "1", label: "1st grade" },
        { value: "2", label: "2nd grade" },
        { value: "3", label: "3rd grade" },
        { value: "4", label: "4th grade" },
        { value: "5", label: "5th grade" },
        { value: "6", label: "6th grade" },
        { value: "7", label: "7th grade" },
        { value: "8", label: "8th grade" },
        { value: "9", label: "9th grade" },
        { value: "10", label: "10th grade" },
        { value: "11", label: "11th grade" },
        { value: "12", label: "12th grade" },
      ],
    },
    noteField: {
      label: "Anything we should know about how your child learns?",
      placeholder: "Learning style, supports that help, what's been hard at school…",
    },
  },
  faq: {
    eyebrow: "FAQ",
    heading: "Questions families ask",
    subtitle: "Answers from our About, Enrollment and Services pages.",
    items: [
      {
        q: "What does it cost?",
        a: "The Private Microschool and Hybrid Homeschool are $30 a day, and hybrid tutorials are $65 an hour. By the semester, tuition is $5,000 for Fall, $5,000 for Spring and $2,000 for Summer. Online Learning is $50 a month.",
      },
      {
        q: "Can a sponsor help pay tuition?",
        a: "Yes. We're a 501(c)(3), and our goal is that every student who needs Micah's is fully funded. Sponsors give through Sponsor a Student, from $50 a day to a full $5,000 semester.",
      },
      {
        q: "Who do you serve?",
        a: "At-risk K–12 children and youth, with or without disabilities: students with Autism, Down Syndrome, learning disabilities, dyslexia, dysgraphia and dyscalculia, ADD/ADHD, sickle cell, hospitalization, small group needs, and students with nowhere else to go.",
      },
      {
        q: "How does hybrid homeschool work in Mississippi?",
        a: "Parents register their children with the school attendance officer before school starts. We build an academic portfolio aligned with Mississippi Department of Education homeschool standards.",
      },
      {
        q: "What should my child bring?",
        a: "A sack lunch, snacks and a water bottle, every day. We're open Monday to Friday, 7:45 to 4:00.",
      },
      {
        q: "Are you accredited?",
        a: "Yes. Micah's Mission is accredited by the Middle States Association Commissions on Elementary and Secondary Schools, from Kindergarten to 12th grade.",
      },
    ],
  },
  closingCta: {
    eyebrow: "Vicksburg, Mississippi",
    heading: "Come as you are.",
    headingAccent: "We saved you a seat.",
    description: "Apply online any time. We'll reach out to set up a visit.",
    primaryCta: "Apply online",
    secondaryCta: "Our story",
  },
  footer: {
    tagline: "900 Crawford Street, Vicksburg, MS 39180 · 601-218-8245 · info@micahsmissionschool.org",
    links: ["Home", "About", "Programs", "Services", "Impact", "Our Story", "Give", "Contact"],
    copyright: "Website redesign concept for Micah's Mission School, Inc., using their own words and photos.",
    poweredBy: "Website concept by MudKitchen",
  },
};
