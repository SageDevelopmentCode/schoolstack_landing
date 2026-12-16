import type { OutreachPlan } from "./types";

export const adelphiaClassicalChristianAcademyOutreach: OutreachPlan = {
  slug: "adelphia-classical-christian-academy",
  schoolName: "Adelphia Classical Christian Academy",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Tiffany",
    role: "Admissions Director and Board Member (Tiffany Bettenhausen)",
    source: "Adelphia Admissions page (\"The Academy's new family liaison is Mrs. Tiffany Bettenhausen (Admissions Director)\") and Our Founders page",
  },
  angle:
    "One real question: most 2026–27 grades show a waitlist, new families request the registration packet through the contact form and mail it back, and the waitlist costs $50. When a seat opens, how does the Admissions Director track which family is next?",
  facts: [
    {
      fact: "Adelphia is a K–12 classical Christian Private School Program (PSP) in Orange, CA, established in 2014, on the Bridge Community Church campus; on-campus, teacher-led classes Monday, Tuesday and Thursday; accredited by CLSA (K–12) and WASC (9–12) with UC A–G and NCAA-approved courses",
      source: "Adelphia, Home and About Us",
      url: "https://www.adelphiaclassical.com/about-us-1",
      readOn: "2026-11-23",
    },
    {
      fact: "The home page lists 2026–2027 openings with kindergarten and 2nd–7th grade on a waitlist and 8th–10th limited; the FAQ says the waitlist fee is $50 per family, credited to the application fee when a seat opens",
      source: "Adelphia, Home and FAQ",
      url: "https://www.adelphiaclassical.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "To apply, families request a New Student Registration Packet through the Contact Us form; the Academy schedules an assessment once the completed, mailed application arrives. The Admissions Office is open intermittently June 1 to August 15",
      source: "Adelphia, Admissions and Contact Us",
      url: "https://www.adelphiaclassical.com/admissions",
      readOn: "2026-11-23",
    },
    {
      fact: "The Program Fee Schedule page shows the 2025–2026 schedule as an image: registration fees that rise from February to August, tuition by grade and sibling position (from $6,687 for K–4th), a Tuition Reduction Program, church, military and pastor discounts, and a nine-month plan with a convenience fee",
      source: "Adelphia, Program Fee Schedule (2025-2026 image)",
      url: "https://www.adelphiaclassical.com/tuition-fees",
      readOn: "2026-11-23",
    },
    {
      fact: "Adelphia Latin students have earned 15 perfect National Latin Exam scores over the past eight years, including two on the Spring 2026 exam",
      source: "Adelphia, Home (Latin in The News)",
      url: "https://www.adelphiaclassical.com/",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "We'd build: An ordered waitlist with automatic offers.",
    "Adelphia is larger than most of our schools: K–12, grade-level classes up to 16, a board, an admissions director and several staff. No school software showed on the site.",
    "The Founders page lists the principal's term as 2020–2026 and names no current principal. Tiffany (Admissions Director, board member) owns the waitlist question; the Board President could be an alternative.",
    "Adelphia doesn't take charter funds or state funding (FAQ), so the plan doesn't mention funding programs.",
  ],
  snapshot: {
    token: "Jj95SDEMzQcNsIwvpfYTtw",
    preparedOn: "2026-11-23",
    summary:
      "We read 42 pages of adelphiaclassical.com on Nov 23, 2026, plus the program fee schedule.",
    strengths: [
      {
        title: "Accredited, with courses that count for college",
        body: "The site says Adelphia is CLSA and WASC accredited with UC A–G and NCAA-approved courses.",
        url: "https://www.adelphiaclassical.com/about-us-1",
        readOn: "2026-11-23",
      },
      {
        title: "Results families can see",
        body: "The home page shares 15 perfect National Latin Exam scores over eight years.",
        url: "https://www.adelphiaclassical.com/",
        readOn: "2026-11-23",
      },
      {
        title: "Openings by grade are on the home page",
        body: "Families can see which grades are waitlisted or limited for 2026–2027 before they ask.",
        url: "https://www.adelphiaclassical.com/",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 66, url: "https://www.adelphiaclassical.com/", checkedOn: "2026-11-23" },
    observations: [
      {
        area: "apply",
        gap: "The application is a packet you request and mail back",
        saw: "Families request a New Student Registration Packet through the Contact Us form. The Academy schedules the assessment once the completed, mailed application arrives, and the Admissions Office is open intermittently June to mid-August.",
        impact: "A family ready to apply waits for a packet, mails it, and can't see when it arrived or what comes next.",
        source: "Adelphia, Admissions and Contact Us",
        url: "https://www.adelphiaclassical.com/admissions",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "The registration packet as one online application families save as they go, landing in one admin inbox.",
        },
      },
      {
        area: "enroll",
        gap: "Most grades are waitlisted, with no way to see your place",
        saw: "The home page shows kindergarten and 2nd–7th grade on a waitlist for 2026–27. Joining costs $50 per family, and the FAQ says families are informed when a seat opens.",
        impact: "A waitlisted family can't see where they stand or when to expect news.",
        source: "Adelphia, Home and FAQ",
        url: "https://www.adelphiaclassical.com/faq",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["programs-capacity", "waitlist-queue", "application-fee"],
          text: "Each grade marked Open, Waitlist or Full, the $50 paid online, and an ordered waitlist we'd set up with you that offers seats in turn.",
        },
      },
      {
        area: "find",
        gap: "The fee schedule on the site is last year's, as an image",
        saw: "The Program Fee Schedule page shows the 2025–2026 schedule as an image, including \"K-8 first program day is August 26, 2024\". The home page is already offering 2026–2027 tours.",
        impact: "A family touring for 2026–27 can't see this year's prices, and can't search or zoom the image on a phone.",
        source: "Adelphia, Program Fee Schedule and Home",
        url: "https://www.adelphiaclassical.com/tuition-fees",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["website-service", "tuition-rate-plans"],
          text: "Current tuition and fees as text on the site, set up once so the site and family bills match.",
        },
      },
      {
        area: "pay",
        gap: "A family's total takes several tables to work out",
        saw: "Tuition depends on grade and sibling position, then the Tuition Reduction Program, church, military or pastor discounts, a registration fee that rises by month, and a nine-month plan with a convenience fee.",
        impact: "A family with two or three children adds it up by hand before they know what they'll pay.",
        source: "Adelphia, Program Fee Schedule (2025-2026)",
        url: "https://www.adelphiaclassical.com/tuition-fees",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["discounts", "tuition-rate-plans", "parent-billing", "autopay"],
          text: "Sibling pricing and discounts applied automatically, so each family sees one total and picks full payment or the nine-month plan.",
        },
      },
      {
        area: "tour",
        gap: "Tours are requested through the contact form",
        saw: "The home page says \"2026-2027 TOURS AVAILABLE NOW!\" Admissions invites families to schedule a personal tour by contacting the Academy, through the Contact Us form.",
        impact: "A family can't see open tour times, so booking one takes messages back and forth.",
        source: "Adelphia, Home, Admissions and Contact Us",
        url: "https://www.adelphiaclassical.com/admissions",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a tour from open time slots, with a confirmation sent automatically.",
        },
      },
      {
        area: "website",
        gap: "Several pages still show past years",
        saw: "The High School Schedule page is titled 2020-2021, Returning Students says early-bird pricing ends March 1, 2021, and High School Single Subjects lists courses for September 2021 to May 2022.",
        impact: "A returning or high school family looking for current details finds dates from several years ago.",
        source: "Adelphia, High School Schedule, Returning Students and H.S. Single Subjects",
        url: "https://www.adelphiaclassical.com/high-school-schedule",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and keep the site current for you, with each year's schedule and prices in one place.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "Adelphia",
    founder: {
      fullName: "Tiffany Bettenhausen",
      firstName: "Tiffany",
      role: "Admissions Director and Board Member",
      source: "Adelphia, Admissions and Our Founders",
      url: "https://www.adelphiaclassical.com/our-founders",
    },
    mailTo: {
      lines: ["Tiffany Bettenhausen, Admissions Director", "Adelphia Classical Christian Academy", "710 S. Cambridge Street", "Orange, CA 92866"],
      source: "Adelphia Home and Contact Us pages (\"710 S. Cambridge St. Orange, CA 92866\", on the Bridge Community Church campus)",
      url: "https://www.adelphiaclassical.com/contact-us",
    },
    founderFacts: [
      {
        fact: "Adelphia's home page says its Latin students have earned 15 perfect National Latin Exam scores over the past eight years, including two on the Spring 2026 exam.",
        source: "Adelphia, Home (Latin in The News)",
        url: "https://www.adelphiaclassical.com/",
        readOn: "2026-11-23",
      },
      {
        fact: "Adelphia was established in 2014 by a group of families and has grown since 2020 into a K–12 program accredited by CLSA and WASC.",
        source: "Adelphia, Our Founders and About Us",
        url: "https://www.adelphiaclassical.com/our-founders",
        readOn: "2026-11-23",
      },
    ],
    hook: "Adelphia's home page says its Latin students have earned 15 perfect National Latin Exam scores over the past eight years, including two on the Spring 2026 exam.",
    body: `Hi Tiffany,

Your home page says Adelphia's Latin students have earned 15 perfect scores on the National Latin Exam in eight years, two of them this spring. That's wonderful for a three-day program.

Congratulations to your students and teachers. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Adelphia.

I'd love to hear how families usually find you, with so many grades already on a waitlist.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your admissions.",
    stickyNote: "Tiffany, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "adelphia-c8w4",
    checkBeforeMailing: [
      "The address is the school's own, on the Bridge Community Church campus (Home and Contact Us pages).",
      "Adelphia has no single founder (\"a group of Protestant believers\", 2014), so the letter goes to the Admissions Director and opens on a school fact from the home page.",
      "No podcast or press about Adelphia's leaders turned up.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (online applications with open and waitlisted grades), and one easy timing question",
      subject: "My note about your Latin scores",
      body: `Hi Tiffany,

I hope my note about Adelphia's Latin scores reached you in Orange. Fifteen perfect National Latin Exam scores still has me smiling!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at Adelphia's admissions from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Adelphia, where families apply online, see which grades are open or waitlisted, and are offered seats in turn.

Do you usually start offering seats for next year before the new year, or after?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: how Adelphia grew from a group of families in 2014 to an accredited K–12, then the letter's own question about how families find them",
      body: `Hi Tiffany,

A group of families in 2014, and now a K–12 program with CLSA and WASC accreditation. What a lot of growth to be proud of!

In my note I wondered how families usually find you, with so many grades on a waitlist. I'd love to hear, even in a line.

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Adelphia is, celebrating the Latin scores, no pitch",
      where: "Facebook or LinkedIn (search for Adelphia Classical Christian Academy)",
      body: "Hi Tiffany, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. Fifteen perfect National Latin Exam scores is something to be proud of.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides: swap notes and walk through the Adelphia version, with an easy way out and a morning-or-afternoon question",
      body: `Hi Tiffany,

Teacher-led classes three days a week, and a waitlist for so many grades. Families clearly love what you've built!

Sabrina and I would love 15 minutes with you, no slides. We'd swap stories about running a small school and walk you through the Adelphia version, from a tour request to a waitlisted family being offered a seat. If it isn't for you, we'd still be glad we met.

Is a morning or an afternoon easier for you?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A kind goodbye with a wish for the Latin students; the door stays open with Sabrina",
      body: `Hi Tiffany,

I'll leave your inbox in peace with a wish for the spring: that your Latin students add a few more perfect scores to the fifteen.

Thank you to you and Adelphia's teachers for all those perfect scores! If you ever want to compare notes on running a school, Sabrina and I are a reply away, and your Adelphia version stays ready.

Warmly,
Julius`,
    },
  ],
};
