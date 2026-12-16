import type { OutreachPlan } from "./types";

export const theWoodlandsMicroschoolOutreach: OutreachPlan = {
  slug: "the-woodlands-microschool",
  schoolName: "The Woodlands Microschool",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Dana",
    role: "Director",
    source: "Who We Are page: \"Our Director, Dana Yancy\" (\"Ms. Dana\"), who founded Champs Educational Services before it became The Woodlands Microschool",
  },
  angle:
    "Re-contact with a snapshot: the homepage leads with TEFA, but the TEFA link goes nowhere and a TEFA family still owes part of the $13,500 tuition",
  priorContact: {
    when: "June",
    what: "A hand-sent first email with a link to The Woodlands Microschool MudKitchen demo",
  },
  facts: [
    {
      fact: "The homepage says \"We Accept Texas Education Freedom Accounts\"; its \"Learn more about TEFA\" button and the homepage \"Schedule a Tour\" button both link to \"#\" and go nowhere",
      source: "The Woodlands Microschool homepage",
      url: "https://thewoodlandsmicroschool.com/",
      readOn: "2026-11-22",
    },
    {
      fact: "Elementary & Jr High (3rd–8th) and High School are $13,500 per academic year including the enrollment fee, 9am–1pm Monday–Thursday, with 12-month payment plans",
      source: "The Woodlands Microschool 3rd to 6th Gr and Jr High",
      url: "https://thewoodlandsmicroschool.com/3rd-to-6th-gr-and-jr-high",
      readOn: "2026-11-22",
    },
    {
      fact: "Six admissions steps for 2026–27: informational tour, application, testing if needed, shadow day, enrollment contract and registration fee, then a counselor meeting for an individualized plan",
      source: "The Woodlands Microschool Admissions",
      url: "https://thewoodlandsmicroschool.com/admissions",
      readOn: "2026-11-22",
    },
    {
      fact: "TEFA pays $10,474 per child at an approved private school for 2026–27",
      source: "Texas Education Freedom Accounts: Schools",
      url: "https://educationfreedom.texas.gov/schools/",
      readOn: "2026-11-22",
    },
    {
      fact: "The Student Handbook linked from the Calendar page is the 2019–2020 edition; it lists school hours as 9:00–3:00 and has printed signature pages returned as a condition of enrollment",
      source: "The Woodlands Microschool Student Handbook (PDF)",
      url: "https://thewoodlandsmicroschool.com/calendar",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in June (the first email says so).",
    "Find Dana Yancy's current email; the site's tour buttons open an email to her older Champs Learning address, and the CRM has no contact.",
    "Confirm the \"Learn more about TEFA\" button still goes nowhere before sending (the first email names it).",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
  ],
  snapshot: {
    token: "ThrKeWDSyIQAPTNgSbvS1A",
    preparedOn: "2026-12-01",
    summary:
      "We read all 11 pages of thewoodlandsmicroschool.com on Dec 1, 2026, and the 38-page Student Handbook linked from the Calendar.",
    strengths: [
      {
        title: "Accredited, with a four-hour day",
        body: "WASC accreditation and a shorter school day are on the home page.",
        url: "https://thewoodlandsmicroschool.com/",
        readOn: "2026-12-01",
      },
      {
        title: "One price that includes enrollment",
        body: "$13,500 a year including the enrollment fee, with 12-month plans.",
        url: "https://thewoodlandsmicroschool.com/3rd-to-6th-gr-and-jr-high",
        readOn: "2026-12-01",
      },
      {
        title: "A plan for every student",
        body: "The last admissions step is a counselor meeting for an individualized plan.",
        url: "https://thewoodlandsmicroschool.com/admissions",
        readOn: "2026-12-01",
      },
    ],
    pageSpeed: { mobileScore: 77, url: "https://thewoodlandsmicroschool.com/", checkedOn: "2026-12-01" },
    observations: [
      {
        area: "find",
        gap: "\"Learn more about TEFA\" doesn't go anywhere",
        saw: "The homepage leads with \"We Accept Texas Education Freedom Accounts\". Its \"Learn more about TEFA\" button jumps back to the top of the same page.",
        impact: "TEFA is the reason many families are looking right now, and the one button about it leaves them where they started.",
        source: "The Woodlands Microschool homepage",
        url: "https://thewoodlandsmicroschool.com/",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "Your demo answers \"Do you accept TEFA?\" next to tuition, and the site we build and keep up for you has every button going somewhere.",
        },
      },
      {
        area: "tour",
        gap: "Booking a tour means writing an email",
        saw: "Book a Tour and Schedule a Tour open a blank email to the director, and the homepage Schedule a Tour button goes nowhere. Step 1 of admissions is attending a tour.",
        impact: "Every family's first step waits on an email back and forth to find a time, during a four-hour teaching day.",
        source: "The Woodlands Microschool 3rd to 6th Gr and Jr High",
        url: "https://thewoodlandsmicroschool.com/3rd-to-6th-gr-and-jr-high",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick an informational tour from the times you open, and get a reminder before they come.",
        },
      },
      {
        area: "apply",
        gap: "Step 2 is an application families can't find",
        saw: "Admissions lists \"Complete and Submit the Application\" as step 2. No page links to an application or says how to get one.",
        impact: "After the tour, families wait for you to send the application, and you track who has it and who sent it back.",
        source: "The Woodlands Microschool Admissions",
        url: "https://thewoodlandsmicroschool.com/admissions",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "Families apply online from your site, and every tour request and application lands in one admin inbox with where each family is.",
        },
      },
      {
        area: "enroll",
        gap: "The handbook families sign is the 2019–2020 edition",
        saw: "The Student Handbook on the Calendar page is dated 2019–2020, lists hours as 9:00–3:00 (the site says 9–1), and ends with printed signature pages that must be returned to enroll.",
        impact: "New families sign policies that don't match today's four-hour day, and each signed page is paper you file by hand.",
        source: "The Woodlands Microschool Calendar (Student Handbook PDF)",
        url: "https://thewoodlandsmicroschool.com/calendar",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: the enrollment contract and handbook signed online, then the registration fee paid, with reminders until it's done.",
        },
      },
      {
        area: "pay",
        gap: "TEFA families pay from two places",
        saw: "Tuition is $13,500 and TEFA pays $10,474 for 2026–27. The site doesn't say how the TEFA amount is applied or what the family still owes, about $3,026.",
        impact: "A TEFA family can't see their own share, and you match TEFA payments against each family by hand.",
        source: "Texas Education Freedom Accounts: Schools",
        url: "https://educationfreedom.texas.gov/schools/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing"],
          text: "We'd set up billing so the TEFA portion is recorded against each family and they only see and pay what's left.",
        },
      },
      {
        area: "pay",
        gap: "12-month plans with no way to pay online",
        saw: "Each program offers 12-month payment plans. The handbook covers paying by check (with a driver license number and date of birth) and a $35 returned-check fee.",
        impact: "Monthly payments for every family come in by hand, and families can't see what they've paid or what's next.",
        source: "The Woodlands Microschool High School",
        url: "https://thewoodlandsmicroschool.com/high-school",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay", "card-and-ach"],
          text: "Families choose the 12-month plan or pay in full in their portal and turn on autopay by card or bank.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Woodlands Microschool",
    founder: {
      fullName: "Dana Yancy",
      firstName: "Dana",
      role: "Director",
      source: "The Woodlands Microschool Who We Are page (\"Our Director, Dana Yancy\", \"Ms. Dana\")",
      url: "https://thewoodlandsmicroschool.com/who-we-are",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "Dana Yancy, a retired public school teacher who spent the last 11 years of her career teaching math in Conroe ISD, created Champs Educational Services for credit recovery and accelerated graduation; as the need grew, Champs evolved into The Woodlands Microschool, which now runs from elementary through high school.",
        source: "The Woodlands Microschool, Who We Are",
        url: "https://thewoodlandsmicroschool.com/who-we-are",
        readOn: "2026-11-22",
      },
      {
        fact: "The home page says the school is accredited by the Accrediting Commission for Schools, Western Association of Schools and Colleges, runs a four-hour school day, and accepts Texas Education Freedom Accounts.",
        source: "The Woodlands Microschool home page",
        url: "https://thewoodlandsmicroschool.com/",
        readOn: "2026-11-22",
      },
    ],
    hook: "Dana Yancy, a retired public school teacher who spent the last 11 years of her career teaching math in Conroe ISD, created Champs Educational Services for credit recovery and accelerated graduation; as the need grew, Champs evolved into The Woodlands Microschool, which now runs from elementary through high school.",
    body: `Hi Dana,

I loved reading how Champs grew into The Woodlands Microschool. It started with credit recovery and accelerated graduation after your years teaching math in Conroe ISD, and now runs from elementary through high school.

Stories like that are why I wanted to write. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Woodlands Microschool.

I'd love to hear what changed when Champs became a full school.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Ms. Dana, a note from a microschool in Round Rock, Texas. J",
    shortCode: "woodlands-cnhy",
    checkBeforeMailing: [
      "Find a mailing address: the only address the site publishes (home page and schema.org) is on a residential street in Conroe where the neighboring listings are homes, so it isn't stored. No suite, PO box or separate mailing address. Leads: the Texas business filing for Champs Educational Services, or ask Dana.",
      "No podcast or interview found; the hook is from the school's Who We Are page.",
      "The sticky note uses \"Ms. Dana\", as the site says everyone calls her; switch to \"Dana\" if you'd rather.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot only (no mention of June), and one easy question about which grades TEFA families ask about",
      subject: "My note about Champs",
      body: `Hi Dana,

My handwritten note last week was about how Champs grew into The Woodlands Microschool, from credit recovery to a school that runs elementary through high school. What a journey! I'm Julius. My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it.

I put together a one-page look at your enrollment from a parent's side, through your six steps from the tour to the counselor meeting, starting with what you already do well: {snapshot link}

With TEFA in its first year, are more families asking about high school or the younger grades?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: a WASC-accredited school with a four-hour day, then the letter's own question about Champs becoming a full school",
      body: `Hi Dana,

Eleven years teaching math in Conroe ISD, then a WASC-accredited school of your own with a four-hour day. What a second act!

What changed most when Champs became a full school?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where The Woodlands Microschool posts, about the four-hour day, no pitch",
      where: "Facebook or LinkedIn (The Woodlands Microschool / Dana Yancy)",
      body: "Hi Dana, I'm Julius. I run Sage Field, a microschool up in Round Rock. I like the four-hour day with Fridays kept for make-up work.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, with an easy way out and a Friday-or-after-1:00 question",
      body: `Hi Dana,

A counselor meeting to shape each student's own plan is such a thoughtful last step in your enrollment!

Sabrina and I would love 15 minutes with you, no slides, to swap stories about running a small Texas school and walk you through your version. If it isn't for you, we'd still be glad we met.

Would a Friday or an afternoon after 1:00 be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full year from elementary through high school; the door stays open",
      body: `Hi Dana,

My wish for you is a full school next year, elementary through high school, with every student leaving with a plan that fits them.

Thank you for the years you've given Texas students, in Conroe ISD and now at your own school. I'm rooting for you! If you ever want to compare notes, Sabrina and I are a reply away, and your version stays ready.

Warmly,
Julius`,
    },
  ],
};
