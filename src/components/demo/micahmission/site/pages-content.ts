/**
 * Copy for Micah's Mission's inner pages, one per item of their site's menu (cleaned up:
 * Enrollment folds into Programs, Fundraisers and Sponsor a Student become Give).
 *
 * Facts (prices, seats, hours, names, partners, phone, address) are exactly as on
 * micahsmissionschool.org; paragraphs are their copy, shortened. Their fundraisers carry no
 * current year on the site, so the 2027 months below are placeholders to confirm with them.
 * The Sponsor a Student fund is named only as their page names it; its story is not retold.
 * Nothing here is a MudKitchen feature claim.
 */
import { PHOTO } from "./content";

/** Their menu, in order. Index 0 is the home page. */
export const PAGES = ["home", "about", "programs", "services", "impact", "story", "give", "contact"] as const;
export type PageKey = (typeof PAGES)[number];

export type PageHeaderCopy = {
  eyebrow: string;
  title: string;
  /** Underlined with the wave; the end of `title`. */
  accent: string;
  lead: string;
  image: string;
  imageAlt: string;
};

export const ABOUT = {
  header: {
    eyebrow: "About",
    title: "An educational mission",
    accent: "that gives hope.",
    lead: "A Hybrid Learning and Resource Center with a faith-based microschool model for K–12 educationally at-risk students: the whole child, every day.",
    image: PHOTO("horse-show-team"),
    imageAlt: "Micah's Mission teachers and supporters in purple shirts at the horse show",
  } satisfies PageHeaderCopy,
  mission:
    "Project-based learning, online independent learning, daily living, pre-work skills, character development and leadership, so students discover their relationship with God and learn to be the hands and feet of Jesus.",
  vision: "…Act justly, love mercy, and walk humbly with your God.",
  visionRef: "Micah 6:8",
  serveHeading: "Who we",
  serveAccent: "serve.",
  serveLead:
    "At-risk K–12 children and youth, with or without disabilities, working toward a high school diploma or certificate. Two years of research showed our community had no other alternative learning option.",
  serves: [
    "Autism",
    "Down Syndrome",
    "Learning disabilities",
    "Dyslexia, dysgraphia & dyscalculia",
    "ODD",
    "ADD / ADHD",
    "Sickle cell",
    "Hospitalization",
    "Small group needs",
    "Students with nowhere else to go",
  ],
  pointsHeading: "Three things",
  pointsAccent: "to know.",
  points: [
    {
      n: "01",
      title: "A faith-based 501(c)(3)",
      body: "Funded through tuition, grants and donations, with one goal: every student who needs Micah's is fully funded.",
    },
    {
      n: "02",
      title: "Mississippi homeschool aligned",
      body: "Our Hybrid Learning and Resource Center meets Mississippi homeschool regulations. Parents register their children with the school attendance officer before school starts. We also offer a K–12 Private Microschool.",
    },
    {
      n: "03",
      title: "Accredited, with a portfolio for every learner",
      body: "Parents choose the hybrid support. We build an academic portfolio aligned with Mississippi Department of Education homeschool standards, with an achievement test. Micah's is accredited by the Middle States Association Commissions on Elementary and Secondary Schools.",
    },
  ],
};

export const PROGRAMS_PAGE = {
  header: {
    eyebrow: "Programs",
    title: "Enroll",
    accent: "today.",
    lead: "Students choose how, when and where they learn: kinesthetic, auditory and visual learning, with a project-based approach.",
    image: PHOTO("diploma"),
    imageAlt: "A graduate in a white cap and gown receiving a diploma plaque in the chapel",
  } satisfies PageHeaderCopy,
  tuitionHeading: "Tuition,",
  tuitionAccent: "made clear.",
  tuitionLead: "Pay by the day, or by the semester. Sponsors can cover part or all of it.",
  byDay: [
    { label: "Private Microschool", value: "$30 a day" },
    { label: "Hybrid Homeschool", value: "$30 a day" },
    { label: "Hybrid tutorial", value: "$65 an hour" },
    { label: "Online Learning", value: "$50 a month" },
  ],
  stepsHeading: "How enrolling",
  stepsAccent: "works.",
  steps: [
    { title: "Apply online", body: "Tell us about your child and the program that fits. No packet to request by email." },
    { title: "Visit Micah's", body: "Meet our team at 900 Crawford Street and see a school day." },
    { title: "Enroll online", body: "Forms, the enrollment agreement and the first payment in one checklist. Hybrid families register with the school attendance officer." },
    { title: "First day", body: "Bring a sack lunch, snacks and a water bottle. Laughing is a MUST!" },
  ],
  bring: ["Sack lunch", "Snacks", "Water bottle"],
};

export type Service = { title: string; body: string; detail?: string };

export const SERVICES = {
  header: {
    eyebrow: "Services",
    title: "Learning Full Circle",
    accent: "to serve Full Circle.",
    lead: "From early education to life after graduation, with partners across Vicksburg.",
    image: PHOTO("camp-ropes"),
    imageAlt: "Students cheering on the ropes course at Camp Wesley Pines",
  } satisfies PageHeaderCopy,
  listHeading: "Eight ways",
  listAccent: "we serve.",
  services: [
    { title: "Volunteering", body: "Students learn to give back. Sponsorships, funded by donors, help families who need financial help." },
    { title: "Short-term attendance", body: "Families can use Micah's for short-term goals.", detail: "Dyslexia support: a 2-year, 3-days-a-week phonics program that follows our Dyslexia Therapist's curriculum." },
    { title: "Continuum of services", body: "Partnerships with Good Shepherd and Jullia's Place, from early education through post-graduation." },
    { title: "Individualized curriculum", body: "Learning strategies with auditory, visual and kinesthetic methods." },
    { title: "Character development", body: "Each student and teacher chooses a word, “How do you want to be remembered?”, plus a scripture or quote." },
    { title: "Leadership development", body: "Servant leadership, shared leadership and acts of kindness, modeled on Jesus." },
    { title: "Mentoring", body: "With Grace Christian Counseling and volunteers, in peer socialization sessions." },
    { title: "Spiritual growth", body: "Weekly chapel, and summer camp with Camp Wesley Pines (the Wesley Water Walkers) since summer 2023." },
  ] satisfies Service[],
  partnersHeading: "Our",
  partnersAccent: "partners.",
  partners: [
    "Good Shepherd",
    "Jullia's Place",
    "Youth Developmental Center",
    "Jubilee Therapy",
    "United Way",
    "Port City Kiwanis",
    "Mississippi Dept. of Rehabilitation Services",
    "Grace Christian Counseling",
    "Camp Wesley Pines",
    "The Methodist Foundation",
  ],
  comingSoon: {
    eyebrow: "Coming soon",
    title: "Jullia's Place: Safe Harbor Sips",
    body: "A coffee truck ministry and work opportunity for young adults with exceptional needs, built around hospitality and community. Supported by an Amazon grant.",
    tag: "#servefullcircle",
  },
  fairwinds: {
    heading: "Fairwinds Educational Resources",
    lead: "Specialized curriculum bundles for personalized learning, with Zoom training, coaching, mentoring and small-group cohorts included.",
    bundles: [
      { name: "K–12 Full Curriculum Bundle", price: "$3,000", hours: "45 coaching hours" },
      { name: "K–12 Core Curriculum", price: "$2,500", hours: "38 coaching hours" },
      { name: "7–12 Full Curriculum", price: "$2,500", hours: "38 coaching hours" },
      { name: "K–6 or 7–12 Core Curriculum", price: "$1,500", hours: "23 coaching hours" },
      { name: "K–8 or 9–12 Bundle", price: "$1,000", hours: "15 coaching hours" },
      { name: "Pre-Works 5 Pillars Curriculum", price: "$1,000", hours: "15 coaching hours" },
      { name: "K–2, 3–5 or 6–8 Bundle", price: "$800", hours: "12 coaching hours" },
      { name: "Themed units across the curriculum", price: "$100", hours: "per unit" },
    ],
  },
};

export type StoryChapter = { kicker: string; title: string; body: string };

export const STORY = {
  header: {
    eyebrow: "Our Story",
    title: "When God asks you",
    accent: "to step out of the boat.",
    lead: "How a Special Education teacher in Vicksburg answered a calling, and built a school for students with nowhere else to go.",
    image: PHOTO("founder-portrait"),
    imageAlt: "Dr. Emily Harber Williams smiling in a Micah's Mission shirt",
  } satisfies PageHeaderCopy,
  chapters: [
    {
      kicker: "Age 13",
      title: "A calling at camp",
      body: "Dr. Em first felt the call at a United Methodist confirmation retreat at Camp Wesley Pines, the same camp Micah's students go to today.",
    },
    {
      kicker: "The classroom",
      title: "Teacher, coach, advocate",
      body: "PE teacher and coach at Lee Academy in Clarksdale, then Special Education in Benton, then Lead Special Education Teacher in the Vicksburg-Warren School District from 2011 to 2017.",
    },
    {
      kicker: "2017",
      title: "Stepping out of the boat",
      body: "During her Ph.D. journey, and after two years of research found no alternative learning option in the community, she founded Micah's Mission on Micah 6:8.",
    },
    {
      kicker: "The answer",
      title: "“You will continue with Micah's.”",
      body: "Driving her son to school one morning, she heard it clearly. She kept leading Micah's and went on to earn a Master of Divinity at SMU's Perkins School of Theology.",
    },
  ] satisfies StoryChapter[],
  timelineHeading: "Credentials",
  timeline: [
    { when: "Undergraduate", what: "Delta State University" },
    { when: "Master's", what: "Special Education, EBD emphasis, University of Southern Mississippi" },
    { when: "2020", what: "Ph.D. in Education" },
    { when: "2024", what: "Master of Divinity, SMU Perkins School of Theology" },
  ],
  closeHeading: "Build the boat.",
  closeAccent: "Raise the sails.",
  close:
    "Stepping out of the boat is not the end of the journey. Whatever God lays on your heart, know He's got you, and we are praying for you!",
  closeSignature: "Dr. Em",
};

export type SponsorLevel = { amount: string; label: string; term: string };
export type FundraiserTier = { name: string; amount: string };
export type Fundraiser = {
  key: "golf" | "horse" | "october";
  name: string;
  when: string;
  where: string;
  blurb: string;
  tiers: FundraiserTier[];
  perks?: string[];
  image: string;
  imageAlt: string;
};

export const GIVE = {
  header: {
    eyebrow: "Give",
    title: "Sponsor",
    accent: "a student.",
    lead: "Our goal is that every student who needs Micah's is fully funded. Every gift is a charitable gift to our 501(c)(3).",
    image: PHOTO("golf-player"),
    imageAlt: "A young golfer holding a student-painted sailboat canvas",
  } satisfies PageHeaderCopy,
  fundName: "The Natalie McMillian Sponsorship Fund",
  fundNote: "An endowment with The Methodist Foundation supports the mission.",
  levelsHeading: "Choose",
  levelsAccent: "a gift.",
  levels: [
    { amount: "$50", label: "a day", term: "Fall & Spring" },
    { amount: "$1,000", label: "a month", term: "Fall & Spring" },
    { amount: "$5,000", label: "Fall semester", term: "Fall" },
    { amount: "$5,000", label: "Spring semester", term: "Spring" },
    { amount: "$70", label: "a day", term: "Summer" },
    { amount: "$1,000", label: "a month", term: "Summer" },
    { amount: "$2,000", label: "Summer semester", term: "Summer" },
  ] satisfies SponsorLevel[],
  giveCta: "Give with PayPal",
  fundraisersHeading: "Our",
  fundraisersAccent: "fundraisers.",
  fundraisersLead: "Led by Mr. Dee, our Lead Teacher and Fundraiser Coordinator. Every sponsor helps a student.",
  fundraisers: [
    {
      key: "golf",
      name: "Golf Tournament",
      when: "July 2027",
      where: "Clear Creek Golf Course",
      blurb: "A 4-man scramble. Players take home sailboat canvases painted by our students.",
      tiers: [
        { name: "Diamond", amount: "$1,000" },
        { name: "Platinum", amount: "$500" },
        { name: "Gold", amount: "$400" },
        { name: "Bronze", amount: "$100" },
        { name: "Hole sponsor", amount: "$100" },
      ],
      image: PHOTO("golf-team"),
      imageAlt: "A four-man golf team holding student-painted sailboat canvases",
    },
    {
      key: "horse",
      name: "Horse Show",
      when: "September 2027",
      where: "Copiah County Fairgrounds",
      blurb: "Our annual horse show, with our students, families and friends in the arena.",
      tiers: [
        { name: "Diamond", amount: "$1,000" },
        { name: "Platinum", amount: "$800" },
        { name: "Gold", amount: "$500" },
        { name: "Silver", amount: "$300" },
        { name: "Bronze", amount: "$100" },
      ],
      perks: ["PA announcements", "VIP tickets", "Sign placement"],
      image: PHOTO("horse-show-team"),
      imageAlt: "Micah's Mission staff in purple shirts with supporters at the horse show",
    },
    {
      key: "october",
      name: "Sponsor-a-Student Month",
      when: "Every October",
      where: "Online and in Vicksburg",
      blurb: "A month to fill every seat: give a day, a month or a semester for a student.",
      tiers: [
        { name: "A day", amount: "$50" },
        { name: "A month", amount: "$1,000" },
        { name: "A semester", amount: "$5,000" },
      ],
      image: PHOTO("students-dressed-up"),
      imageAlt: "Students in suits smiling with a teacher",
    },
  ] satisfies Fundraiser[],
  sponsorCta: "Become a sponsor",
};

/** The Impact page: their 2025-26 Impact Report, as a web page (numbers in report-content.ts). */
export const IMPACT = {
  header: {
    eyebrow: "Impact",
    title: "Impact report",
    accent: "2025–26.",
    lead: "82 students served, 8 graduates, and a year of growth: academics, social-emotional and spiritual learning, Civil Air Patrol and our Resource Center.",
    image: PHOTO("report-graduates-2026"),
    imageAlt: "The class of 2026 in white caps and gowns with their teachers in the chapel",
  } satisfies PageHeaderCopy,
};

export const CONTACT = {
  header: {
    eyebrow: "Contact",
    title: "Come",
    accent: "say hello.",
    lead: "Questions about programs, sponsoring a student or a visit? Call, write, or stop by on a school day.",
    image: PHOTO("interview"),
    imageAlt: "A cozy office at Micah's Mission with framed certificates on the wall",
  } satisfies PageHeaderCopy,
  address: ["900 Crawford Street", "Vicksburg, MS 39180"],
  phone: "601-218-8245",
  email: "info@micahsmissionschool.org",
  facebook: "facebook.com/micahsmissionschool",
  hours: [
    { day: "Monday to Friday", time: "7:45 AM to 4:00 PM" },
    { day: "Saturday & Sunday", time: "Closed" },
  ],
  visitHeading: "Book a visit",
  visitBody: "See a school day, meet the teachers and ask anything. Pick a morning that works for you.",
  visitSlots: ["Tue 8:30", "Wed 10:00", "Thu 8:30", "Fri 10:00"],
};
