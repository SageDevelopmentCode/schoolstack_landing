import type { OutreachPlan } from "./types";

export const bookHooksSchoolhouseOutreach: OutreachPlan = {
  slug: "book-hooks-schoolhouse",
  schoolName: "The Book Hooks Schoolhouse",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Lara",
    role: "Founder and Director (Lara Aston)",
    source: "Book Hooks Home page (\"About the Director\") and Curriculum Trak's Teacher's Lounge post (\"founder and leader of the Book Hooks Schoolhouse\")",
  },
  priorContact: {
    when: "May",
    what: "A hand-sent first email with a link to the Book Hooks MudKitchen demo",
  },
  angle:
    "Re-contact with the Family experience snapshot. One real detail: tuition isn't on the school's own site; the $5,500 and $500 registration fee only appear on the Spark Your School enrollment page, under different program names than Explorers and Adventurers.",
  facts: [
    {
      fact: "The Book Hooks Schoolhouse is a Christian 2-day hybrid microschool in northwest Houston, opened in fall 2023 by Director Lara Aston; 2026–27 programs are Explorers (1st–6th, Mon/Wed) and Adventurers (6th–12th, Tue/Thu), 9 to 3",
      source: "Book Hooks, Home and About Us",
      url: "https://bookhooklearning.com/about-us",
      readOn: "2026-11-23",
    },
    {
      fact: "Admissions is three steps: meet with the Director, complete the online Spark Your School application, and pay a registration fee. Book Hooks says it is a TEFA approved homeschool tutoring vendor, and Spark Your School is used for parent and student communication",
      source: "Book Hooks, Admissions",
      url: "https://bookhooklearning.com/admissions",
      readOn: "2026-11-23",
    },
    {
      fact: "The Spark Your School enrollment page lists $5,500 a year, a $500 registration fee per student \"due by May 1, 2026\", payment in full or monthly by card, check or ACH, and options named MW/TTH Hybrid Learning Pod and Partnership",
      source: "Spark Your School, 2026-2027 Book Hooks Schoolhouse Enrollment",
      url: "https://www.sparkyourschool.com/e/399f3a3e-239c-11f1-ab6b-0294ab9f285b?preview=true",
      readOn: "2026-11-23",
    },
    {
      fact: "The Terms and Conditions page is the website builder's template text (\"Your Terms and Conditions section is like a contract between you and your customers\")",
      source: "Book Hooks, Terms and Conditions",
      url: "https://bookhooklearning.com/terms-and-conditions",
      readOn: "2026-11-23",
    },
    {
      fact: "On the Teacher's Lounge podcast (Curriculum Trak, March 2024), Lara described her students building German Christmas pyramids, tying German immigrants to Texas to the convection currents they studied in science",
      source: "Curriculum Trak, \"Our Students Need to Belong\" (Teacher's Lounge transcript, March 7, 2024)",
      url: "https://curriculumtrak.com/blog/our-students-need-to-belong",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in May (the first email says so).",
    "Book Hooks already runs on Spark Your School: application, payment plans (card, check, ACH) and parent and student communication, plus home-day assignments (Lara described it on the podcast). It's a school platform like ours; pitch only if they want everything in one place.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds). TEFA payments go through Odyssey; MudKitchen works alongside it.",
    "Book Hooks is a TEFA homeschool tutoring vendor, so its families use the homeschool TEFA amount, not the $10,474 private-school amount. The plan quotes no TEFA figure.",
  ],
  snapshot: {
    token: "hTMTISvwlAOdeBA4lZZzew",
    preparedOn: "2026-11-23",
    summary:
      "We read all 11 pages of bookhooklearning.com on Nov 23, 2026, plus the Spark Your School enrollment page.",
    strengths: [
      {
        title: "Admissions is three simple steps",
        body: "Meet the Director, apply online, then pay the registration fee.",
        url: "https://bookhooklearning.com/admissions",
        readOn: "2026-11-23",
      },
      {
        title: "The two programs are easy to tell apart",
        body: "Explorers and Adventurers each list their grades and days.",
        url: "https://bookhooklearning.com/about-us",
        readOn: "2026-11-23",
      },
      {
        title: "TEFA approval is on the admissions page",
        body: "Texas families can see Book Hooks is a TEFA approved vendor.",
        url: "https://bookhooklearning.com/admissions",
        readOn: "2026-11-23",
      },
    ],
    toolStack: [
      {
        name: "Spark Your School",
        usedFor: "Application, payments, and parent and student communication",
        url: "https://bookhooklearning.com/admissions",
      },
      {
        name: "Calendly",
        usedFor: "Meeting with the Director",
        url: "https://bookhooklearning.com/",
      },
    ],
    observations: [
      {
        area: "find",
        gap: "Tuition isn't on the school's own site",
        saw: "About Us lists Explorers and Adventurers with their days and hours, but no price. The $5,500 tuition and $500 registration fee appear only on the Spark Your School enrollment page.",
        impact: "A family comparing options has to open the application site to learn what Book Hooks costs.",
        source: "Book Hooks, About Us; Spark Your School enrollment page",
        url: "https://bookhooklearning.com/about-us",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "Both programs on the site with their days, price, registration fee and what it covers.",
        },
      },
      {
        area: "apply",
        gap: "The application uses different program names",
        saw: "The site offers Explorers (1st–6th, Mon/Wed) and Adventurers (6th–12th, Tue/Thu). The application lists MW and TTH Hybrid Learning Pods and Partnerships, and still says the registration fee is due by May 1, 2026.",
        impact: "A family applying has to work out which option is their child's program, and may read the fee date as past.",
        source: "Book Hooks, About Us; Spark Your School enrollment page",
        url: "https://www.sparkyourschool.com/e/399f3a3e-239c-11f1-ab6b-0294ab9f285b?preview=true",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "One application with the same program names as the site, and every family's step in one admin inbox.",
        },
      },
      {
        area: "pay",
        gap: "The site doesn't say how TEFA works with tuition",
        saw: "Admissions says Book Hooks is a TEFA approved homeschool tutoring vendor. The site doesn't say which costs TEFA can cover or how a family pays the rest.",
        impact: "A TEFA family can't see what they'd still owe each month until they ask.",
        source: "Book Hooks, Admissions",
        url: "https://bookhooklearning.com/admissions",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing", "autopay"],
          text: "We'd set up each family's billing page to show what TEFA covers and their own share, with autopay for their part.",
        },
      },
      {
        area: "website",
        gap: "Terms and Conditions is template text",
        saw: "The Terms and Conditions page linked in the footer reads \"Your Terms and Conditions section is like a contract between you and your customers\", the website builder's sample text.",
        impact: "A family looking for refund or withdrawal terms before they register finds placeholder text.",
        source: "Book Hooks, Terms and Conditions",
        url: "https://bookhooklearning.com/terms-and-conditions",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service", "enrollment-agreements"],
          text: "Your real enrollment terms on the site and in an agreement families sign online when they enroll.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "Book Hooks",
    founder: {
      fullName: "Lara Aston",
      firstName: "Lara",
      role: "Founder and Director",
      source: "Book Hooks, Home (About the Director)",
      url: "https://bookhooklearning.com/",
    },
    mailTo: {
      lines: ["Lara Aston", "The Book Hooks Schoolhouse", "10609 Grant Road, Buildings G and E", "Houston, TX 77070"],
      source: "Book Hooks Contact Us page (\"10609 Grant Road, Buildings G and E, Houston, Texas 77070\")",
      url: "https://bookhooklearning.com/contact-us",
    },
    founderFacts: [
      {
        fact: "On the Teacher's Lounge podcast (Curriculum Trak, March 2024), Lara described her students building German Christmas pyramids, tying German immigrants to Texas to the convection currents they studied in science.",
        source: "Curriculum Trak, \"Our Students Need to Belong\" (Teacher's Lounge transcript, March 7, 2024)",
        url: "https://curriculumtrak.com/blog/our-students-need-to-belong",
        readOn: "2026-11-23",
      },
      {
        fact: "Lara has 37 years of multi-age teaching experience and opened The Book Hooks Schoolhouse in fall 2023; it had nine students at the time of the podcast.",
        source: "Book Hooks, Home; Curriculum Trak Teacher's Lounge transcript",
        url: "https://bookhooklearning.com/",
        readOn: "2026-11-23",
      },
    ],
    hook: "On the Teacher's Lounge podcast (Curriculum Trak, March 2024), Lara described her students building German Christmas pyramids, tying German immigrants to Texas to the convection currents they studied in science.",
    body: `Hi Lara,

I loved hearing you on the Teacher's Lounge podcast describe your students building German Christmas pyramids, tying the German settlers in Texas to convection currents in science. What a picture of what one mixed-age room can do.

That's the kind of school we love hearing about. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Book Hooks.

I'd love to hear how the schoolhouse has grown since that first group of nine.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your admissions.",
    stickyNote: "Lara, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "bookhooks-r5p9",
    checkBeforeMailing: [
      "The address is the school's own, from the Contact Us page (Buildings G and E on Grant Road).",
      "The hook is from the published transcript of the March 2024 Teacher's Lounge episode. The same interview covers Lara's husband's death in 2022; the letter deliberately leaves that out.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "Acknowledge May, say what the handwritten note's card held (their demo and snapshot, both linked), how it brings Explorers and Adventurers together on her own site, and one question about next year's enrollment",
      subject: "My note about Christmas pyramids",
      body: `Hi Lara,

I first emailed you in May, and last week mailed a handwritten note about your students' German Christmas pyramids, with a card holding two things I made for Book Hooks:

Your own version of MudKitchen, set up for Book Hooks: {demo link}
A one-page look at Book Hooks from a parent's side, starting with what you already do well: {snapshot link}

It brings Explorers and Adventurers together on your own site, from the first meeting with you through the application and registration fee.

Would something like this help as Book Hooks heads into next year's enrollment?

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen to run it.

Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her 37 years of teaching and the 2023 opening, then the letter's own question about the first group of nine",
      body: `Hi Lara,

Thirty-seven years of teaching mixed-age rooms, and then opening your own schoolhouse in 2023, is a story I love.

In my note I asked how Book Hooks has grown since that first group of nine. How many are in the schoolhouse now?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello on Facebook about the books and Power Hour workshops, no pitch",
      where: "Facebook (linked in the site footer)",
      body: "Hi, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. A schoolhouse built around books and Power Hour thinking workshops is a lovely idea.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "What we admire (two Christian hybrid programs on their own days), then 15 minutes with Julius and Sabrina, no slides; a Friday or an afternoon after class",
      body: `Hi Lara,

Explorers on Mondays and Wednesdays, Adventurers on Tuesdays and Thursdays: Sabrina and I like how simply you've laid out the week.

We'd love 15 minutes with you, no slides, to swap notes on running a small Texas school and walk you through the Book Hooks version. If it isn't for you, we'd still be glad we met.

Would a Friday work, or an afternoon after class?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for more projects like the Christmas pyramids; the door stays open",
      body: `Hi Lara,

I'll leave you to the schoolhouse with a wish.

I hope Book Hooks keeps filling with projects like those Christmas pyramids, and with families who love them as much as I did hearing about them. If you ever want to compare notes, Sabrina and I would be glad to, and your Book Hooks version stays ready.

Julius`,
    },
  ],
};
