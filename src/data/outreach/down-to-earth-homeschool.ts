import type { OutreachPlan } from "./types";

export const downToEarthHomeschoolOutreach: OutreachPlan = {
  slug: "down-to-earth-homeschool",
  schoolName: "Down to Earth Co-op (Down to Earth Homeschool)",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Elena",
    role: "Director & Lead Instructor (Elena Mazzella), co-director with Kelsey Morosini",
    source: "Down to Earth Homeschool home page, Meet Our Team (\"Elena Mazzella: Director & Lead Instructor\")",
  },
  angle:
    "One real question: 2026/27 tuition is $3,500 per child in three payments, paid by check, cash or Step Up direct pay in the EMA, and families who pay the co-op directly get an invoice for Step Up only after the final payment. How do they keep track of who's paid through the EMA and who's waiting on an invoice?",
  facts: [
    {
      fact: "2026/2027 tuition is $3,500 per child: a $1,000 enrollment fee due on acceptance (by April 15, 2026), $1,500 due August 15, 2026 and $1,000 due November 15, 2026; late fees up to $50 a week",
      source: "Down to Earth Homeschool, 2026/2027 K-8 Program",
      url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      readOn: "2026-11-22",
    },
    {
      fact: "Families pay by cash or check, by Step Up direct pay in the EMA marketplace, or by card or Zelle with a convenience fee of up to $125; families who pay the co-op directly get an invoice for Step Up reimbursement after the final payment",
      source: "Down to Earth Homeschool, 2026/2027 K-8 Program and FAQ",
      url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      readOn: "2026-11-22",
    },
    {
      fact: "The program runs 9:00 to 3:00 on 28 Mondays at the John Trudel Community Center in Dan Witt Park, Lighthouse Point; moms meet every Friday for park days and field trips, including through the summer, and monthly participation in Friday gatherings is required",
      source: "Down to Earth Homeschool home page and 2026/2027 K-8 Program",
      url: "https://downtoearthhomeschool.org/",
      readOn: "2026-11-22",
    },
    {
      fact: "The membership application is a Jotform; families who seem a good fit are contacted by email or text for an interview at a local park; after acceptance they sign a liability waiver, a photo/video release and the program policies",
      source: "Down to Earth Homeschool, 2026/2027 K-8 Program and the Membership Application 2026-27 (Jotform)",
      url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      readOn: "2026-11-22",
    },
    {
      fact: "The 2026/2027 page says the program runs \"28 Mondays beginning September 14th, 2026 and ending May 17th, 2026\"; the 2025/2026 page ($2,800 per child) is still in the menu",
      source: "Down to Earth Homeschool, 2026/2027 K-8 Program and 2025/2026 Program",
      url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
    "Step Up direct pay runs through Step Up's EMA marketplace. MudKitchen works alongside it; don't pitch replacing it.",
    "Down to Earth is a one-day-a-week homeschool co-op (not a school), run by two directors. Keep the pitch small: applications, the three payments and family messages.",
    "Don't promise families they'd avoid a card fee: card payments through Stripe carry fees too, depending on how the co-op sets it up.",
    "Writing to Elena Mazzella; Kelsey Morosini is the other director. The FAQ spells Elena's surname \"Mazzelladibosco\".",
    "Instagram (@downtoearthhomeschool) and Facebook (downtoearthcoop) are linked from the site but weren't opened; check one is active before the social step.",
  ],
  snapshot: {
    token: "_gIZKjXP0cMp9cywnpxBTA",
    preparedOn: "2026-11-22",
    summary:
      "We read all 9 pages of downtoearthhomeschool.org on Nov 22, 2026, plus the 2026-27 membership application.",
    strengths: [
      {
        title: "The payment schedule is spelled out",
        body: "Families see the $3,500 tuition split into three dated payments.",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
      },
      {
        title: "Step Up families have a direct option",
        body: "Step Up direct pay through the EMA marketplace is offered.",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
      },
      {
        title: "Community all year long",
        body: "Friday park days and field trips continue through the summer.",
        url: "https://downtoearthhomeschool.org/",
        readOn: "2026-11-22",
      },
    ],
    pageSpeed: { mobileScore: 83, url: "https://downtoearthhomeschool.org/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Jotform",
        usedFor: "Membership application",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      },
      {
        name: "Zelle",
        usedFor: "Digital tuition payments (with a convenience fee)",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
      },
      {
        name: "Square",
        usedFor: "Uniform shirt purchases",
        url: "https://downtoearthhomeschool.org/shop",
      },
      {
        name: "WhatsApp",
        usedFor: "Questions to the directors",
        url: "https://downtoearthhomeschool.org/connect-1",
      },
    ],
    observations: [
      {
        area: "find",
        gap: "Last year's tuition page is still in the menu",
        saw: "The menu lists both \"2026/2027 K-8 Program\" ($3,500 per child) and \"2025/2026 Program\" ($2,800 per child, with payments due April 1, May 1 and July 1, 2025).",
        impact: "A new family can land on last year's page and plan around the wrong price and dates.",
        source: "Down to Earth Homeschool, 2025/2026 Program",
        url: "https://downtoearthhomeschool.org/2025%2F2026-program",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and look after the site for you, with only the current year's program and tuition in the menu.",
        },
      },
      {
        area: "tour",
        gap: "Interviews are arranged by email or text",
        saw: "Families who \"appear to be a good fit will be contacted by email or text to schedule a brief, informal interview\" at a local park. Applications aren't approved until the interview happens.",
        impact: "Each acceptance waits on a few messages back and forth to find a time that works for two directors and a family.",
        source: "Down to Earth Homeschool, 2026/2027 K-8 Program",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking", "admissions-pipeline"],
          text: "Families you invite pick an interview time from the slots you open, and it shows on their application.",
        },
      },
      {
        area: "enroll",
        gap: "Three documents to sign after acceptance",
        saw: "The application says that upon acceptance, parents \"will be asked to review and sign a liability waiver, photo/video release form, and our program policies,\" and the $1,000 enrollment fee is due on acceptance.",
        impact: "Each accepted family has three forms and a $1,000 payment to finish before their spot is held.",
        source: "Down to Earth Co-op Membership Application 2026-27 (Jotform)",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: sign the waiver, photo release and policies and pay the enrollment fee online, with reminders until it's done.",
        },
      },
      {
        area: "pay",
        gap: "Step Up families get their invoice only after the last payment",
        saw: "Families can pay by check, cash, Step Up direct pay in the EMA, or card or Zelle with a convenience fee of up to $125. Families who pay the co-op directly get \"an invoice … after final payment is received\" to submit to Step Up.",
        impact: "A family paying directly can't claim Step Up reimbursement until after their last payment in November.",
        source: "Down to Earth Homeschool, 2026/2027 K-8 Program and FAQ",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing", "late-fees-reminders", "card-and-ach"],
          text: "Each family's billing page would show the three installments with due-date reminders and a paid invoice after every payment, ready for Step Up. We'd mark which installments Step Up paid through the EMA.",
        },
      },
      {
        area: "updates",
        gap: "Questions go to WhatsApp or a Gmail address",
        saw: "The Connect page offers \"Message us on WhatsApp\" and a Gmail address. The program page mentions an online co-op communication space with an event calendar, but doesn't say where it is.",
        impact: "Messages to the directors land in personal apps alongside everything else, and new families don't know where the calendar lives until they join.",
        source: "Down to Earth Homeschool, Connect and 2026/2027 K-8 Program",
        url: "https://downtoearthhomeschool.org/connect-1",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["messaging", "calendar", "parent-portal", "mobile-app"],
          text: "Families message the directors, see Monday and Friday plans on one calendar, and get announcements in their own login on the web and the iPhone app.",
        },
      },
      {
        area: "website",
        gap: "This year's end date reads May 2026",
        saw: "The 2026/2027 page says the program runs \"28 Mondays beginning September 14th, 2026 and ending May 17th, 2026\". The banner on every page still says \"Applications for 2026/2027 are now open!\", and the Opportunities page recruits assistants for 2025/26.",
        impact: "A family planning the year sees an end date before the start date, and can't tell whether 2026/27 applications are still open.",
        source: "Down to Earth Homeschool, 2026/2027 K-8 Program and Opportunities",
        url: "https://downtoearthhomeschool.org/2026%2F2027-k-8-program-1",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We keep dates, banners and openings current for you each year.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Down to Earth",
    founder: {
      fullName: "Elena Mazzella",
      firstName: "Elena",
      role: "Director & Lead Instructor",
      source: "Down to Earth Homeschool home page, Meet Our Team",
      url: "https://downtoearthhomeschool.org/",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "Down to Earth's home page says the program is built on community: alongside the Monday program, moms meet every Friday for park days and field trips, including through the summer when the Monday program is on break.",
        source: "Down to Earth Homeschool home page",
        url: "https://downtoearthhomeschool.org/",
        readOn: "2026-11-22",
      },
      {
        fact: "Elena's bio says her teaching style emphasizes curiosity, thoughtful questioning and a deep love for learning, and that she believes homeschooling is a calling from God.",
        source: "Down to Earth Homeschool home page, Meet Our Team",
        url: "https://downtoearthhomeschool.org/",
        readOn: "2026-11-22",
      },
    ],
    hook: "Down to Earth's home page says the program is built on community: alongside the Monday program, moms meet every Friday for park days and field trips, including through the summer when the Monday program is on break.",
    body: `Hi Elena,

I read about Down to Earth on your site and loved that the Monday program is only half of it. Moms meet every Friday for park days and field trips, even through the summer.

Time outside is a big part of our days too. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Down to Earth.

I'd love to hear how you and Kelsey keep a co-op that close.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Elena, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "downtoearth-w5n2",
    checkBeforeMailing: [
      "Find a mailing address: the site lists only the Monday program location (the John Trudel Community Center in Dan Witt Park, a city facility), a Gmail address and WhatsApp. No business mailing address is published, and the directors' homes must not be used.",
      "No podcast, interview or press about the directors turned up, so the letter opens on the co-op's Friday park days from the home page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (applications, three payments and messages next to Step Up's direct pay), and one easy question about when applications open",
      subject: "My note about Friday park days",
      body: `Hi Elena,

I mailed you a note last week about Down to Earth's Friday park days. Moms meeting every week, even all summer, is my favorite kind of community!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at your co-op from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Down to Earth, where applications, the three tuition payments and messages to you and Kelsey sit in one place, alongside Step Up's direct pay.

Do applications for next year usually open in the spring, or earlier?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her bio's curiosity and love for learning, seen in moms meeting all summer, then an easy question about Friday park days",
      body: `Hi Elena,

Your bio says your teaching leans on curiosity, thoughtful questions and a deep love for learning. You can feel it in a co-op where the moms keep meeting all summer long!

Where is everyone's favorite spot for Friday park days?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where the co-op posts, about the summer park days, no pitch",
      where: "Instagram (@downtoearthhomeschool, linked from the site) or Facebook (downtoearthcoop)",
      body: "Hi Elena, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. I like that your Friday park days keep going all summer.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "15 minutes with Julius and Sabrina for both directors, no slides: swap notes and walk through their version, with an easy way out and a Tuesday-or-Thursday question that avoids their Mondays and Fridays",
      body: `Hi Elena,

Twenty-eight Mondays at Dan Witt Park, plus Fridays together all year. What a lot of community to give a family!

If you and Kelsey ever have 15 minutes, Sabrina and I would love to meet you both, no slides. We'd swap stories about running a small program and walk you through the Down to Earth version, from an application to the last tuition payment. If it isn't for you, we'd still be glad we met.

Would a Tuesday or a Thursday suit you better?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full year of Mondays at Dan Witt Park and Fridays outside; the door stays open for both directors",
      body: `Hi Elena,

Here's my wish for Down to Earth: a full year of Mondays at Dan Witt Park and Fridays outside together, with every family you hoped for.

Thank you for keeping a co-op this close, summers and all! If you and Kelsey ever want to compare notes, Sabrina and I would love that, and your Down to Earth version stays ready.

Warmly,
Julius`,
    },
  ],
};
