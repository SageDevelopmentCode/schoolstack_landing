import type { OutreachPlan } from "./types";

export const wonderingOaksLearningOutreach: OutreachPlan = {
  slug: "wondering-oaks-learning",
  schoolName: "Wondering Oaks Learning",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Christian",
    role: "Director/Founder (no longer on site; the Staff page says she is \"always available for questions\")",
    source:
      "Staff page: Christian Rust (Ms. Christian), Director/Founder, now living abroad. No current director or teacher is named on the site; the demo's Ms. Lisa and Ms. Laura have no source we could open",
  },
  angle:
    "Re-contact with a snapshot: the registration form never asks how to reach the family, and tuition, payment and calendar files are all from 2022–23",
  priorContact: {
    when: "June",
    what: "A hand-sent first email with a link to the Wondering Oaks MudKitchen demo, most likely to the school's shared inbox",
  },
  facts: [
    {
      fact: "The Student Registration Form (Google Form) asks for the parent's name and the child's name, birthday, reading and math levels, program and reasons, but no email or phone, and says \"Someone will get back to you soon!\"",
      source: "Wondering Oaks Student Registration Form",
      url: "https://forms.gle/EShfwCpT5F9nAkiN7",
      readOn: "2026-11-22",
    },
    {
      fact: "Full time is $4,500 a year for 3 days ($375 monthly) or $5,500 for 4 days ($500 monthly), covering August through June; part time is $40 a day; supply fees are $100 per weekly day; 5% off for annual payment and a 30% sibling discount",
      source: "Wondering Oaks Tuition",
      url: "https://www.wonderingoakslearning.com/tuition",
      readOn: "2026-11-22",
    },
    {
      fact: "The tuition sheet linked from Registration is for 2022–2023: monthly tuition is annual tuition divided by 11, and Zelle is the preferred payment method, then PayPal, Venmo or Cash App (Friends/Family)",
      source: "Wondering Oaks Tuition and Fees 2022–2023 (PDF)",
      url: "https://www.wonderingoakslearning.com/_files/ugd/fc27d2_535e943a70724c94b09f3eb821bef48f.pdf",
      readOn: "2026-11-22",
    },
    {
      fact: "Registration links a 2022–2023 calendar and a 10-page Safety and Health Forms packet to drop off at a scheduled visit or email in before the first day",
      source: "Wondering Oaks Registration",
      url: "https://www.wonderingoakslearning.com/registration",
      readOn: "2026-11-22",
    },
    {
      fact: "Visits are by appointment only because the school shares property with a family photographer",
      source: "Wondering Oaks homepage",
      url: "https://www.wonderingoakslearning.com/",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in June, and to which address (the first email says June).",
    "Confirm who runs Wondering Oaks now. The Staff page names only founder Christian Rust, who has moved abroad; the demo names Ms. Lisa and Ms. Laura but no page we could open does. If one of them leads it, change the first name in every step.",
    "Confirm the school is running in 2026–27: the calendar and tuition sheet are 2022–23 and the last public Facebook post we could see is from March 2023.",
  ],
  snapshot: {
    token: "5r3KO_M4yh3E_B28kzk5Fg",
    preparedOn: "2026-12-01",
    summary:
      "We read all 11 pages of wonderingoakslearning.com on Dec 1, 2026, plus the registration form, the tuition sheet, the calendar and the 10-page health forms packet.",
    strengths: [
      {
        title: "Affordable, with generous discounts",
        body: "Full-time and part-time prices, with 5% off for paying annually and a 30% sibling discount.",
        url: "https://www.wonderingoakslearning.com/tuition",
        readOn: "2026-12-01",
      },
      {
        title: "Time for deep work",
        body: "A Morning Work Block built for choice and autonomy, drawing on Reggio Emilia and Montessori.",
        url: "https://www.wonderingoakslearning.com/about",
        readOn: "2026-12-01",
      },
      {
        title: "Christian's Free Forest School roots",
        body: "The Staff page shares her balance of academics and life skills.",
        url: "https://www.wonderingoakslearning.com/staff",
        readOn: "2026-12-01",
      },
    ],
    pageSpeed: { mobileScore: 82, url: "https://www.wonderingoakslearning.com/", checkedOn: "2026-12-01" },
    toolStack: [
      { name: "Google Forms", usedFor: "Student registration", url: "https://www.wonderingoakslearning.com/registration" },
      {
        name: "Zelle",
        usedFor: "Tuition and supply fees (preferred)",
        url: "https://www.wonderingoakslearning.com/_files/ugd/fc27d2_535e943a70724c94b09f3eb821bef48f.pdf",
      },
      {
        name: "PayPal, Venmo or Cash App",
        usedFor: "Tuition when Zelle isn't used",
        url: "https://www.wonderingoakslearning.com/_files/ugd/fc27d2_535e943a70724c94b09f3eb821bef48f.pdf",
      },
    ],
    observations: [
      {
        area: "apply",
        gap: "The registration form never asks how to reach the family",
        saw: "The Student Registration Form asks for your name, your child's name, birthday, reading and math level and why you're interested, then says someone will get back to you soon. There's no field for an email or phone number.",
        impact: "A family can register and never hear back, because there's no way to reply to them unless they also email you.",
        source: "Wondering Oaks Student Registration Form",
        url: "https://forms.gle/EShfwCpT5F9nAkiN7",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "Your demo's inquiry form takes the parent's contact details with the child's, and every inquiry lands in one admin inbox for follow-up.",
        },
      },
      {
        area: "find",
        gap: "The 3-day monthly price doesn't add up to the yearly one",
        saw: "Tuition lists 3 days a week at $4,500 ($375 monthly). The tuition sheet says monthly is the yearly amount divided by 11 payments, and 11 payments of $375 come to $4,125.",
        impact: "A family on the monthly plan can't tell whether they owe $4,125 or $4,500 for the year until they ask.",
        source: "Wondering Oaks Tuition",
        url: "https://www.wonderingoakslearning.com/tuition",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tuition-rate-plans", "discounts"],
          text: "We'd set up annual, 11-month and per-day pricing once, with the 5% pay-in-full and sibling discounts worked out for each family.",
        },
      },
      {
        area: "tour",
        gap: "Visits are by appointment, with no way to book one",
        saw: "The homepage asks \"Ready to Come Visit?\" and explains visits are by appointment only, then offers a name, email and message form.",
        impact: "Each visit takes a few messages to set up, and a family can't see when you're free.",
        source: "Wondering Oaks homepage",
        url: "https://www.wonderingoakslearning.com/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a visit from the times you open, with the address and parking notes sent only after they book.",
        },
      },
      {
        area: "enroll",
        gap: "Health and safety forms are a 10-page packet to print",
        saw: "Registration links a 10-page PDF (emergency contacts, health information, first aid form, waivers and policies) to drop off at a scheduled visit or email in before the first day.",
        impact: "Each family prints, signs and returns ten pages, and you check every packet by hand before day one.",
        source: "Wondering Oaks Registration",
        url: "https://www.wonderingoakslearning.com/registration",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: the waivers and policies signed online and the supply fee paid, with reminders until it's done.",
        },
      },
      {
        area: "pay",
        gap: "Tuition goes through Zelle and friends-and-family apps",
        saw: "The tuition sheet asks families to pay by Zelle, or PayPal, Venmo or Cash App as Friends/Family, on the 1st or split across the 1st and 15th.",
        impact: "Payments arrive in different apps with no invoice, so you match each one to a family by hand and families keep their own records.",
        source: "Wondering Oaks Tuition and Fees 2022–2023 (PDF)",
        url: "https://www.wonderingoakslearning.com/_files/ugd/fc27d2_535e943a70724c94b09f3eb821bef48f.pdf",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay", "card-and-ach"],
          text: "Families choose annual or monthly in their portal, pay by card or bank, and can turn on autopay. You see every balance in one place.",
        },
      },
      {
        area: "website",
        gap: "The calendar and tuition sheet are from 2022–2023",
        saw: "About and Registration link \"See 2022-2023 Calendar\", and the tuition sheet is titled for the 2022–2023 school year with a pay-by date of August 15, 2022.",
        impact: "A family checking dates for this year can't tell whether Wondering Oaks is open or what it costs now.",
        source: "Wondering Oaks About",
        url: "https://www.wonderingoakslearning.com/about",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["calendar", "website-service"],
          text: "A school calendar families see in their portal, and a site we keep current for you each year.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Wondering Oaks",
    founder: {
      fullName: "Christian Rust",
      firstName: "Christian",
      role: "Director/Founder (now living abroad; the Staff page says she is no longer physically at Wondering Oaks)",
      source: "Wondering Oaks Staff page (\"Ms. Christian\", Director/Founder)",
      url: "https://www.wonderingoakslearning.com/staff",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "On the Staff page, Christian Rust writes that she found her passion when she joined Free Forest School, where children explored and learned without constant adult direction, and that her mission at Wondering Oaks is a balance of foundational academics and life skills.",
        source: "Wondering Oaks Staff page",
        url: "https://www.wonderingoakslearning.com/staff",
        readOn: "2026-11-22",
      },
      {
        fact: "Wondering Oaks describes itself as a part or full time secular learning program between homeschool and private school, drawing on Reggio Emilia and Montessori, with a Morning Work Block built for choice, autonomy and time for deep work.",
        source: "Wondering Oaks About page",
        url: "https://www.wonderingoakslearning.com/about",
        readOn: "2026-11-22",
      },
    ],
    hook: "On the Staff page, Christian Rust writes that she found her passion when she joined Free Forest School, where children explored and learned without constant adult direction, and that her mission at Wondering Oaks is a balance of foundational academics and life skills.",
    body: `Hi Christian,

I read your Staff page bio, about finding your passion at Free Forest School, where children explored without constant adult direction. I loved that Wondering Oaks pairs that with foundational academics.

Time outside is a big part of our days too. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Wondering Oaks.

I'd love to hear how Wondering Oaks is doing these days.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Christian, a note from a small school in Round Rock, Texas. J",
    shortCode: "wonderingoaks-9bti",
    checkBeforeMailing: [
      "Find a mailing address: wonderingoakslearning.com (home, About, Staff, Tuition, Registration) lists no address or PO box, only Conroe, TX in the page title. Visits are by appointment because the school shares property with a family photographer, so the campus is likely private property; don't use a street address unless it's clearly published for business. Non-home leads: ask through the school's Facebook page or shared inbox for a mailing address or PO box.",
      "Christian is abroad: the Staff page says she is no longer physically at Wondering Oaks and now lives overseas, and it names no current director. A letter to the Conroe school may not reach her. Find out who leads it now (the demo's Ms. Lisa and Ms. Laura have no source we could open; a FindGlocal copy of the Facebook page mentions a teacher, Ms. Laura) and either redirect the letter, greeting and sticky note to them (opening on a school fact instead of Christian's bio) or ask the school to forward it.",
      "Confirm the school is running in 2026–27: the calendar and tuition sheet are 2022–23 and the last public Facebook post we could see is from March 2023.",
      "The first email still says Julius wrote in June; confirm that email went out and to which address.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "Acknowledge June, say what the handwritten note's card held (their demo and snapshot, both linked), how we'd set up their tuition options and discounts, and one question about the next school year",
      subject: "My note about Free Forest School",
      body: `Hi Christian,

A handwritten note about Free Forest School went to Wondering Oaks last week, following my email in June, with a card holding two things I made for you:

Your own version of MudKitchen, set up for Wondering Oaks: {demo link}
A one-page look at Wondering Oaks from a parent's side, starting with what you already do well: {snapshot link}

We'd set it up so annual, monthly and per-day tuition, with your 5% and sibling discounts, is worked out for each family, who pay by card or bank in their login.

Would that help as Wondering Oaks plans next year?

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen to run it.

Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her Free Forest School roots and the Morning Work Block, then the letter's own question about how Wondering Oaks is doing",
      body: `Hi Christian,

Your Staff page story about Free Forest School stayed with me, children exploring without constant adult direction. I can see it in the Morning Work Block, with its time for choice and deep work.

How is Wondering Oaks doing these days?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello on the school's page, about the Morning Work Block, no pitch",
      where: "Facebook (wonderingoakslearning)",
      body: "Hi, I'm Julius from Sage Field, an outdoor school in Round Rock, Texas. A Morning Work Block built for choice and deep work is such a lovely part of Wondering Oaks.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, for her or whoever leads Wondering Oaks now, with an easy way out and a morning-or-evening question",
      body: `Hi Christian,

Wherever you are these days, a short call is easy to fit in: 15 minutes with Sabrina and me, no slides. We'd swap notes on running a small school and walk you, or whoever leads Wondering Oaks now, through your version. If it isn't for you, we'd still be glad we met.

Would your morning or your evening be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full year of Morning Work Blocks, as she designed them; the door stays open with Sabrina",
      body: `Hi Christian,

My wish for Wondering Oaks is a full year of Morning Work Blocks, with children choosing their work and having time to go deep, just as you designed it.

If you ever want to compare notes, Sabrina and I would love to, and your Wondering Oaks version stays ready.

Julius`,
    },
  ],
};
