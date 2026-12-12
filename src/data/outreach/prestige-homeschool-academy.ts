import type { OutreachPlan } from "./types";

export const prestigeHomeschoolAcademyOutreach: OutreachPlan = {
  slug: "prestige-homeschool-academy",
  schoolName: "Prestige Homeschool Academy",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Amber",
    role: "Director",
    source: "Prestige Meet The Teachers page (Amber Merrell, Prestige Homeschool Academy director)",
  },
  angle: "Re-contact with a snapshot: $400 a month, month to month, with Step Up accepted and no stated way to pay",
  priorContact: {
    when: "June",
    what: "A hand-sent first email with a link to the Prestige MudKitchen demo",
  },
  facts: [
    {
      fact: "Tuition is $400 a month per student for the 2-day option, plus a $200 non-refundable registration deposit. The school is month to month and bills monthly",
      source: "Prestige Frequently Asked ?",
      url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
      readOn: "2026-11-22",
    },
    {
      fact: "Accepts the Step Up For Students scholarship; families pick the school from a drop-down on the Step Up site",
      source: "Prestige Frequently Asked ?",
      url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
      readOn: "2026-11-22",
    },
    {
      fact: "Three drop-off options: Mon/Wed subject-based 9–2, Tue/Thu with project-based life skills 9–2, or all four days. Classes max out at 12",
      source: "Prestige What We Do",
      url: "https://prestigehomeschoolacademy.com/what-we-do",
      readOn: "2026-11-22",
    },
    {
      fact: "Registration for 2026–27 runs on Jotform; the $200 fee is invoiced once a student is accepted",
      source: "Prestige Homeschool Academy 2026/2027 Registration Form (Jotform)",
      url: "https://form.jotform.com/260774644105154",
      readOn: "2026-11-22",
    },
    {
      fact: "Tours run on select Mondays and are requested by email",
      source: "Prestige Contact Us",
      url: "https://prestigehomeschoolacademy.com/contact-us",
      readOn: "2026-11-22",
    },
    {
      fact: "Every student does two community-focused service projects a year",
      source: "Prestige home page",
      url: "https://prestigehomeschoolacademy.com/",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Confirm the earlier email went out in June (the first email says so).",
    "Confirm Amber Merrell is still the director (listed on Meet The Teachers as Prestige Homeschool Academy director).",
    "Confirm Rooted Meadows opened on MudKitchen before sending step 4.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
  ],
  snapshot: {
    token: "8crm_ASDXBm9HHhg-hmeyA",
    preparedOn: "2026-12-01",
    summary:
      "We read all 6 pages of prestigehomeschoolacademy.com and both registration forms it links to on Dec 1, 2026.",
    strengths: [
      {
        title: "Month to month, no long commitment",
        body: "Families see $400 a month and that the school bills month to month.",
        url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
        readOn: "2026-12-01",
      },
      {
        title: "Small classes and real-life skills",
        body: "Groups of 12 or fewer, with cooking, finances and etiquette alongside core subjects.",
        url: "https://prestigehomeschoolacademy.com/what-we-do",
        readOn: "2026-12-01",
      },
      {
        title: "Service is part of every year",
        body: "Every student does two community service projects.",
        url: "https://prestigehomeschoolacademy.com/",
        readOn: "2026-12-01",
      },
    ],
    toolStack: [
      { name: "Jotform", usedFor: "Registration form", url: "https://prestigehomeschoolacademy.com/" },
      { name: "Brightwheel", usedFor: "Check-in and check-out", url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F" },
    ],
    observations: [
      {
        area: "find",
        gap: "Only the 2-day price is on the site",
        saw: "The FAQ gives $400 a month for the 2-day option. The Tuesday/Thursday class and the 4-day program have no price anywhere on the site.",
        impact: "A family weighing the 4-day program has to email to learn what it costs before they can compare.",
        source: "Prestige Frequently Asked ?",
        url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["website-service", "programs-capacity"],
          text: "The site we build for you lists each option with its days, hours and monthly price, and marks each class Open, Waitlist or Full.",
        },
      },
      {
        area: "tour",
        gap: "Tours are requested by email",
        saw: "The Contact page says tours run on select Mondays. The Schedule a tour button opens a blank email, and Book Tour on the home page leads to that same page.",
        impact: "Each tour takes a few emails to find a Monday that works, and a family who writes in the evening waits for an answer.",
        source: "Prestige Contact Us",
        url: "https://prestigehomeschoolacademy.com/contact-us",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick one of the Monday tour slots you open, and get a reminder before they come.",
        },
      },
      {
        area: "apply",
        gap: "Two Register Now buttons open two different forms",
        saw: "Register Now on the home page and Sign me up! on Contact open a Jotform titled 2025/26 Registration. The Register Now! banner on every page opens a copy titled Clone of 2025/26 Registration.",
        impact: "New registrations land in two places, so you check both, and a family sees last year's form name in their browser tab.",
        source: "Prestige home page",
        url: "https://prestigehomeschoolacademy.com/",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "One online application for 2026–27, with every registration in one admin inbox, whichever button a family clicks.",
        },
      },
      {
        area: "enroll",
        gap: "The $200 fee comes as a separate invoice",
        saw: "The registration form says the $200 non-refundable fee is invoiced after a student is accepted, and that invoice secures the spot.",
        impact: "A spot isn't held until a second message is paid, and you track which accepted families have paid yourself.",
        source: "Prestige Homeschool Academy 2026/2027 Registration Form",
        url: "https://form.jotform.com/260774644105154",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-fees"],
          text: "Accepted families get one checklist with the $200 fee paid inside it, and reminders until it's done.",
        },
      },
      {
        area: "pay",
        gap: "The site doesn't say how monthly tuition is paid",
        saw: "The FAQ says Prestige bills monthly, month to month, and an unpaid spot can go to the waitlist. It doesn't say how families pay each month or whether they can set up automatic payments.",
        impact: "Every month you send bills and check who has paid, and a family who misses one risks their child's spot.",
        source: "Prestige Frequently Asked ?",
        url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["parent-billing", "autopay", "card-and-ach"],
          text: "Each family sees their monthly bill in their portal and can turn on autopay by card or bank, so the $400 comes in on its own.",
        },
      },
      {
        area: "pay",
        gap: "Step Up families can't see what they still owe",
        saw: "Prestige accepts the Step Up For Students scholarship, and families find the school in Step Up's drop-down. The site doesn't say how the scholarship is applied to $400 a month or what the family pays.",
        impact: "A Step Up family can't see their own share, and you match scholarship payments to each family by hand.",
        source: "Prestige Frequently Asked ?",
        url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing"],
          text: "We'd set up billing so the Step Up portion is recorded against each family and they only see and pay what's left.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Prestige",
    founder: {
      fullName: "Amber Merrell",
      firstName: "Amber",
      role: "Director",
      source: "Prestige Meet The Teachers page (\"Prestige homeschool academy director: Amber Merrell\")",
      url: "https://prestigehomeschoolacademy.com/meet-the-teachers",
    },
    mailTo: {
      lines: ["Amber Merrell", "Prestige Homeschool Academy", "203 John Sims Parkway West", "Niceville, FL 32578"],
      source: "Prestige Contact Us page (also the home page footer; the FAQ says the school meets there, next to Papa's Smokehouse)",
      url: "https://prestigehomeschoolacademy.com/contact-us",
    },
    founderFacts: [
      {
        fact: "Prestige's curriculum covers writing, reading, English, science, social studies and math, along with practical skills like cooking, finances and social etiquette; the Tuesday/Thursday days add a project-based life-skills curriculum, and groups are no more than 12.",
        source: "Prestige What We Do",
        url: "https://prestigehomeschoolacademy.com/what-we-do",
        readOn: "2026-11-22",
      },
      {
        fact: "Every Prestige student takes part in two community-focused service projects during the school year.",
        source: "Prestige home page",
        url: "https://prestigehomeschoolacademy.com/",
        readOn: "2026-11-22",
      },
      {
        fact: "Prestige's largest enrollment is its 2-day Monday/Wednesday drop-off; the FAQ says a few hours of drop-off with like-minded students and teachers may be what makes homeschooling work for a family.",
        source: "Prestige Frequently Asked ?",
        url: "https://prestigehomeschoolacademy.com/frequently-asked-%3F",
        readOn: "2026-11-22",
      },
      {
        fact: "Prestige partners with local businesses SixPointSurvival and Soundside for science, fitness and other activities.",
        source: "Prestige home page",
        url: "https://prestigehomeschoolacademy.com/",
        readOn: "2026-11-22",
      },
    ],
    hook: "Prestige's curriculum covers writing, reading, English, science, social studies and math, along with practical skills like cooking, finances and social etiquette; the Tuesday/Thursday days add a project-based life-skills curriculum, and groups are no more than 12.",
    body: `Hi Amber,

I was reading about Prestige and loved that alongside the regular subjects you teach cooking, money and manners, with a life-skills focus on Tuesdays and Thursdays, all in groups of 12 or fewer.

That's the kind of school we love hearing about. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Prestige.

I'd love to hear how the life-skills days came about.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Amber, a note from a microschool in Round Rock, Texas. J",
    shortCode: "prestige-1gyd",
    checkBeforeMailing: [
      "Amber Merrell is not a confirmed founder: the site lists her as \"Prestige homeschool academy director\" (Meet The Teachers) and doesn't say who founded the school, so the letter goes to her as director. Her bio is family detail only; none of it is used.",
      "203 John Sims Parkway West is on the Contact and home pages, and the FAQ says the school meets there next to Papa's Smokehouse (205 John Sims Pkwy W), so it reads as a storefront. No suite number is published. A Zillow page (blocked) lists an apartment building at \"203 John Sims Pkwy\" with no direction: check Street View that 203 W is the school's space before mailing.",
      "The school is open Monday to Thursday, 9 to 2 (Contact page); mail it to arrive early in the week.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "Mention last week's handwritten note and the June email, one snapshot detail, one proof number",
      subject: "Prestige, my handwritten note",
      body: `Hi Amber,

I mailed you a handwritten note last week with a card for Prestige. It has a QR code for the version of MudKitchen I set up for you (I first wrote about it in June) and a one-page snapshot of what a family sees on your site today, from the Register Now button to monthly tuition.

One thing stood out: tuition is $400 a month, month to month, with Step Up accepted, but the site doesn't say how families pay each month or how Step Up is applied.

I run Sage Field, a microschool in Round Rock, TX. We went from 0 to 35 students in under 3 months on MudKitchen.

Want me to send the snapshot link here too?

Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Make the snapshot offer a one-word reply (a yes is plenty), then the 60-second Loom of their demo",
      body: `Hi Amber,

I'm still glad to send the snapshot link here, the one about monthly tuition and Step Up. A yes is plenty.

If it's easier to see than read about, here's a 60-second video of the Prestige version, with your Mon/Wed, Tue/Thu and 4-day options, registration, and what a parent sees for monthly tuition.

{loom link}

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where she is, with no pitch",
      where: "Instagram or Facebook (prestigehomeschoolniceville)",
      body: "Hi Amber, I'm Julius. I run Sage Field, a microschool in Round Rock, TX. Love that every Prestige student does two community service projects a year.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "The snapshot, opening with a strength (small classes with real-life skills), no reply needed, plus Rooted Meadows",
      body: `Hi Amber,

Here's the one-page snapshot I made of Prestige from a parent's side, from the Register Now button to monthly tuition. It starts with what you already do well, like groups of 12 or fewer learning cooking and money alongside their subjects. No reply needed:

{snapshot link}

If a second example helps, Rooted Meadows, a K–8 school in Rigby, Idaho, opened this August on MudKitchen.

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A warm goodbye: good wishes for the life-skills days and this year's service projects, an offer to compare notes with Julius and Sabrina, demo and snapshot stay up",
      body: `Hi Amber,

This is my last note, so I'm not crowding your inbox. I hope the life-skills days and this year's two service projects go wonderfully for your students.

If you ever want to compare notes on running a small school, Sabrina (my fiancée, who runs Sage Field with me) and I would love that, no software talk. The Prestige demo and snapshot stay up either way.

Julius`,
    },
  ],
};
