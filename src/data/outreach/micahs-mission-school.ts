import type { OutreachPlan } from "./types";

export const micahsMissionSchoolOutreach: OutreachPlan = {
  slug: "micahs-mission-school",
  schoolName: "Micah's Mission School",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Emily",
    role: "Founder, President & Chief Visionary Officer",
    source: "micahsmissionschool.org home page, Meet the Administrator (Dr. Emily Harber Williams)",
  },
  angle: "Re-contact with a snapshot: sponsorships and tuition use the same $5,000 semesters, but the site doesn't say how a gift reaches a family's bill",
  priorContact: {
    when: "June",
    what: "A hand-sent first email with a link to the Micah's Mission MudKitchen demo",
  },
  facts: [
    {
      fact: "Dr. Emily Harber Williams is Founder, President & Chief Visionary Officer",
      source: "Micah's Mission home page",
      url: "https://micahsmissionschool.org/index.html",
      readOn: "2026-11-22",
    },
    {
      fact: "Private Microschool (K–12, 7 seats) and Hybrid Homeschool (15 seats) are $30 per day; the same page lists Fall $5,000, Spring $5,000 and Summer $2,000 semesters, $12,000 a year",
      source: "Micah's Mission Enrollment",
      url: "https://micahsmissionschool.org/enrol.html",
      readOn: "2026-11-22",
    },
    {
      fact: "The registration packet is requested by email; there is no online application",
      source: "Micah's Mission Enrollment",
      url: "https://micahsmissionschool.org/enrol.html",
      readOn: "2026-11-22",
    },
    {
      fact: "A 501(c)3 funded through tuition, grants and donations, with the goal that every student who needs it is fully funded",
      source: "Micah's Mission About Us",
      url: "https://micahsmissionschool.org/about_us.html",
      readOn: "2026-11-22",
    },
    {
      fact: "Sponsor a Student levels include a $5,000 Fall semester, $5,000 Spring and $2,000 Summer, given through PayPal",
      source: "Micah's Mission Sponsor a Student",
      url: "https://micahsmissionschool.org/donate",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in June (the first email says so).",
    "Confirm Micah's is open and enrolling for 2026–27: the site has no current-year dates, and its latest dated items are from 2024.",
    "Confirm the greeting: she signs \"Dr. Em\" on the site; \"Hi Emily\" may need to be \"Hi Dr. Harber Williams\".",
    "The sponsorship page is a memorial fund for a former student: never mention it beyond \"Sponsor a Student\".",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
  ],
  snapshot: {
    token: "VgV1bgUGF8q99KGLqY0xuQ",
    preparedOn: "2026-12-01",
    summary:
      "We read all 10 pages of micahsmissionschool.org on Dec 1, 2026, from Enrollment and About Us to Sponsor a Student and Fundraisers.",
    strengths: [
      {
        title: "Small on purpose",
        body: "Seven microschool seats and 15 hybrid seats, K–12.",
        url: "https://micahsmissionschool.org/enrol.html",
        readOn: "2026-12-01",
      },
      {
        title: "Every student funded who needs it",
        body: "As a 501(c)3, Micah's Mission aims to fully fund every student who needs it.",
        url: "https://micahsmissionschool.org/about_us.html",
        readOn: "2026-12-01",
      },
      {
        title: "Dr. Williams's calling",
        body: "Her years as a Lead Special Education Teacher and why she started the school.",
        url: "https://micahsmissionschool.org/",
        readOn: "2026-12-01",
      },
    ],
    observations: [
      {
        area: "find",
        gap: "Two tuition figures for the same programs",
        saw: "The Enrollment page lists the Private Microschool and Hybrid Homeschool at $30 per day, then lists tuition for both as Fall $5,000, Spring $5,000 and Summer $2,000, $12,000 a year.",
        impact: "A family can't tell whether they'd pay by the day or by the semester, so they email to ask before going further.",
        source: "Micah's Mission Enrollment",
        url: "https://micahsmissionschool.org/enrol.html",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["website-service", "parent-plan-choice"],
          text: "The site we build shows one clear price for each program, and families pick the same plan in their portal when they enroll.",
        },
      },
      {
        area: "tour",
        gap: "There's no way to arrange a visit online",
        saw: "The site doesn't mention visits or tours. The Contact page has the open hours and a general form with a name, an email and a message box.",
        impact: "A family who wants to see the school before enrolling has to write in and wait for a time.",
        source: "Micah's Mission Contact Us",
        url: "https://micahsmissionschool.org/contact.html",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a visit time from the slots you open, and get a reminder before they come.",
        },
      },
      {
        area: "apply",
        gap: "The registration packet is by email request",
        saw: "Under \"Registration Packet?\" the Enrollment page asks families to request information by email. There is no application on the site.",
        impact: "Every family waits for a reply before they can start, and you send each packet by hand.",
        source: "Micah's Mission Enrollment",
        url: "https://micahsmissionschool.org/enrol.html",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "Families apply online from the Enrollment page, any time of day, and every application lands in one admin inbox.",
        },
      },
      {
        area: "enroll",
        gap: "What's in the packet isn't described",
        saw: "The site doesn't say what the registration packet holds or how it's returned and signed. Hybrid families must also register with the truancy officer as homeschoolers before school begins.",
        impact: "Every family gets their forms a different way, and you track who has finished what yourself.",
        source: "Micah's Mission About Us",
        url: "https://micahsmissionschool.org/about_us.html",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: the registration forms, the enrollment agreement signed online, and the first payment, with reminders until it's done.",
        },
      },
      {
        area: "pay",
        gap: "Tuition has no way to pay online",
        saw: "The only payment buttons on the site are PayPal donations for fundraisers and sponsorships. The site doesn't say how families pay tuition or whether a $5,000 semester can be split.",
        impact: "Families ask how to pay, and each semester's payments are collected and recorded by hand.",
        source: "Micah's Mission Enrollment",
        url: "https://micahsmissionschool.org/enrol.html",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay", "card-and-ach"],
          text: "Families see their balance in their portal, pick a plan (by semester or monthly) and pay by card or bank, with autopay if they want it.",
        },
      },
      {
        area: "pay",
        gap: "Sponsorships aren't tied to a family's bill",
        saw: "Sponsor a Student takes gifts by the day, the month or the $5,000 semester through PayPal, and the school's goal is for every student to be fully funded. The site doesn't say how a gift is applied to a family's tuition.",
        impact: "A sponsored family can't see what's covered and what they still owe, and you match PayPal gifts to students yourself.",
        source: "Micah's Mission Sponsor a Student",
        url: "https://micahsmissionschool.org/donate",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing"],
          text: "We'd set up billing so a sponsorship or grant is recorded against the student's tuition, and the family only sees and pays what's left.",
        },
      },
      {
        area: "website",
        gap: "Placeholder social links and 2024 dates",
        saw: "The Facebook, Twitter and LinkedIn icons on the Contact page go to placeholder addresses. The Services page looks ahead to a baptism at the summer 2024 camp, and the Fundraisers page lists the Horse Show for September 21, 2024.",
        impact: "A family checking whether the school is active finds dates from two years ago and social links that lead nowhere.",
        source: "Micah's Mission Contact Us",
        url: "https://micahsmissionschool.org/contact.html",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and keep the site up to date for you, with your real Facebook page and this year's events.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Micah's Mission",
    founder: {
      fullName: "Emily Harber Williams",
      firstName: "Emily",
      role: "Founder, President & Chief Visionary Officer",
      source: "Micah's Mission home page, Meet the Administrator",
      url: "https://micahsmissionschool.org/",
    },
    mailTo: {
      lines: ["Emily Harber Williams", "Micah's Mission School", "900 Crawford Street", "Vicksburg, MS 39180"],
      source: "Micah's Mission Contact Us page and site footer (Crawford Street United Methodist Church, where the school meets)",
      url: "https://micahsmissionschool.org/contact.html",
    },
    founderFacts: [
      {
        fact: "Vicksburg Daily News (April 1, 2025) reported that WJTV named Dr. Emily Williams, founder of Micah's Mission, one of two Remarkable Women of 2025, chosen from more than 150 candidates; in her WJTV interview she called Micah's \"an educational mission where we work with children who are educationally at risk.\"",
        source: "Vicksburg Daily News, Micah's Mission founder, Dr. Emily Williams, named Remarkable Woman of 2025",
        url: "https://vicksburgnews.com/micahs-mission-founder-dr-emily-williams-named-remarkable-woman-of-2025/",
        readOn: "2026-11-22",
      },
      {
        fact: "The same article says she founded Micah's Mission in 2017 after noticing that many homeschooled children had learning challenges that needed extra support, and that it has grown into a K-12 learning and resource center.",
        source: "Vicksburg Daily News, Micah's Mission founder, Dr. Emily Williams, named Remarkable Woman of 2025",
        url: "https://vicksburgnews.com/micahs-mission-founder-dr-emily-williams-named-remarkable-woman-of-2025/",
        readOn: "2026-11-22",
      },
      {
        fact: "Dr. Emily Harber Williams writes that she was a Lead Special Education Teacher in the Vicksburg-Warren School District from 2011 to 2017 before she \"followed God's calling to 'step out of the boat'\" and started Micah's Mission.",
        source: "Micah's Mission home page, Meet the Administrator",
        url: "https://micahsmissionschool.org/",
        readOn: "2026-11-22",
      },
    ],
    hook: "Vicksburg Daily News (April 1, 2025) reported that WJTV named Dr. Emily Williams, founder of Micah's Mission, one of two Remarkable Women of 2025, chosen from more than 150 candidates; in her WJTV interview she called Micah's \"an educational mission where we work with children who are educationally at risk.\"",
    body: `Hi Emily,

I read the Vicksburg Daily News story on WJTV naming you one of its Remarkable Women of 2025. Congratulations. I loved how you described Micah's there, as an educational mission for children who are educationally at risk.

Schools like yours are why I wanted to write. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Micah's Mission.

I'd love to hear how Micah's has grown since you started it in 2017.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment and tuition.",
    stickyNote: "Emily, a short note from a microschool in Texas. J",
    shortCode: "micahs-okau",
    checkBeforeMailing: [
      "The address is Crawford Street United Methodist Church, where Micah's meets (the site lists no separate mailing address): address it to Dr. Emily Harber Williams, Micah's Mission School, so the church office passes it on.",
      "Greeting: she signs \"Dr. Em\" on the site and the press calls her Dr. Emily Williams. Consider \"Hi Dr. Em,\" when you copy it out (the stored greeting stays \"Hi Emily,\").",
      "The hook is from April 2025. Confirm Micah's is still open at Crawford Street for 2026–27 before mailing (the site's latest dated items are from 2024).",
      "Never mention the Sponsor a Student memorial fund or the student story on the Step Out of the Boat page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "Acknowledge June, say what the handwritten note's card held (their demo and snapshot, both linked), how we'd set up grants and sponsorships to come off a student's tuition, and one question about their goal of fully funding every student who needs it",
      subject: "My note to Vicksburg",
      body: `Hi Emily,

Since my email in June, I've mailed you a handwritten note to Vicksburg, with a card holding two things I made for Micah's Mission:

Your own version of MudKitchen, set up for Micah's Mission: {demo link}
A one-page look at Micah's from a parent's side, starting with what you already do well: {snapshot link}

Families apply online and pay by semester or month, and we'd set it up so a grant or sponsorship comes off a student's tuition before the family sees their bill.

Would that help as Micah's works toward fully funding every student who needs it?

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen to run it.

Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her years as a Lead Special Education Teacher and why she started Micah's in 2017, then the letter's own question about how Micah's has grown",
      body: `Hi Emily,

Six years as a Lead Special Education Teacher, then starting Micah's in 2017 for homeschooled children who needed extra support. It's no surprise WJTV picked you from more than 150 women.

In my note I asked how Micah's has grown since then. I'd still love to hear, even a line or two.

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where she is, about the coffee truck and the pre-work skills program, no pitch",
      where: "Facebook (micahsmissionschool)",
      body: "Hi Emily, I'm Julius. I run Sage Field, a small microschool in Round Rock, TX. I enjoyed reading about the Safe Harbor Sips coffee truck and your pre-work skills program.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "15 minutes with Julius and Sabrina, no slides: swap notes and walk through her version, with an easy way out and a before-or-after-lunch question",
      body: `Hi Emily,

A school kept small on purpose, with seven microschool seats and 15 hybrid seats, is something Sabrina and I would love to hear more about. We'd like 15 minutes with you, no slides, to swap notes on running a small school and walk you through the Micah's Mission version. If it isn't for you, we'd still be glad we met.

Would before or after lunch be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A kind goodbye wishing Micah's closer every year to fully funding every student who needs it; the door stays open with Sabrina",
      body: `Hi Emily,

I'll leave your inbox alone after this, with a wish: that every year brings Micah's closer to fully funding each student who needs it.

If you ever want to compare notes, Sabrina and I are a reply away, and your Micah's Mission version stays ready.

Julius`,
    },
  ],
};
