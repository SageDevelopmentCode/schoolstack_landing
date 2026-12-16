import type { OutreachPlan } from "./types";

export const brazosValleyHonorAcademyOutreach: OutreachPlan = {
  slug: "brazos-valley-honor-academy",
  schoolName: "Brazos Valley Honor Academy",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Amber",
    role: "Director",
    source: "KBTX, Mar 20, 2025 (\"A spring rodeo for the whole family to support the Brazos Valley Honor Academy\") quotes Amber Trapp as the academy's director; the school's own site names no staff",
  },
  angle: "One real question: the new tuition page sets a first-Tuesday due date, a $25 late fee and two discounts that can't be combined, but doesn't say how families pay, while the family portal is being introduced in stages",
  facts: [
    {
      fact: "K–8 core classes are $490 a month, September–May, due the first Tuesday of each month (September on the first day of school); $25 late fee after a three-day grace period",
      source: "BVHA Tuition & Fees",
      url: "https://www.mybvha.com/tuition",
      readOn: "2026-11-22",
    },
    {
      fact: "10% sibling discount per additional child, or 10% off for paying the full year in advance; the discounts can't be combined",
      source: "BVHA Tuition & Fees",
      url: "https://www.mybvha.com/tuition",
      readOn: "2026-11-22",
    },
    {
      fact: "Fees: $100 enrollment and assessment per student, $350 supplies per new student ($150 returning); a $50 late fee applies after \"the specified deadline\", which the site doesn't give",
      source: "BVHA Tuition & Fees",
      url: "https://www.mybvha.com/tuition",
      readOn: "2026-11-22",
    },
    {
      fact: "New-student enrollment and re-enrollment both open Microsoft Forms (titled 2026-2027); next steps are a conversation and student assessment, then placement. The new-student form says a director emails after it's submitted",
      source: "BVHA Enrollment and the Student Enrollment Form (Microsoft Forms)",
      url: "https://www.mybvha.com/enrollment",
      readOn: "2026-11-22",
    },
    {
      fact: "Every \"Schedule a visit\" button goes to the Contact page: a message form, a phone number and school hours. No visit times to book",
      source: "BVHA Contact & Visit",
      url: "https://www.mybvha.com/contact",
      readOn: "2026-11-22",
    },
    {
      fact: "The family portal \"is being introduced in stages\"; the privacy notice was last updated October 20, 2026. The site (\"Website by Nurds\") replaced an older one between August and October 2026",
      source: "BVHA Privacy",
      url: "https://www.mybvha.com/privacy",
      readOn: "2026-11-22",
    },
    {
      fact: "Campus campaign: an initial $150,000 goal toward a down payment on a prospective 50-acre property with classrooms, agricultural learning, a restored farmhouse and a small chapel; gifts go through PayPal",
      source: "BVHA Help BVHA Put Down Roots",
      url: "https://www.mybvha.com/support",
      readOn: "2026-11-22",
    },
    {
      fact: "Fundraisers: Christmas in the Country (Dec 9, 2023), Spring Rodeo (Mar 22, 2025) and an online silent auction on the school's own site, Nov 15–21, 2026",
      source: "BVHA Community & Events",
      url: "https://www.mybvha.com/events",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm Amber Trapp is still BVHA's director: the only source is KBTX (March 2025); the school's site names no staff.",
    "The demo still shows K–7 and $475/month; the site now says K–8 and $490/month. Update the demo before sending the first email (it links the demo).",
    "BVHA relaunched its site this fall (\"Website by Nurds\") with its own family portal and auction. Re-read the first email's portal question with that in mind.",
    "Confirm MudKitchen can keep the sibling and pay-in-full discounts from stacking (snapshot card on discounts).",
    "Before follow-up 2, check that mybvha.com/events still returns Not Found (snapshot website card).",
  ],
  snapshot: {
    token: "eU-pNn3ouAkJ5ItjImjATg",
    preparedOn: "2026-11-22",
    summary: "We read every page of mybvha.com on Nov 22, 2026, from Tuition and Enrollment to the auction pages, plus both Microsoft enrollment forms.",
    strengths: [
      {
        title: "Monthly tuition is easy to budget",
        body: "$490 a month, September to May, with the due date and grace period spelled out.",
        url: "https://www.mybvha.com/tuition",
        readOn: "2026-11-22",
      },
      {
        title: "Discounts are listed",
        body: "Families see the sibling discount and the pay-in-full discount up front.",
        url: "https://www.mybvha.com/tuition",
        readOn: "2026-11-22",
      },
      {
        title: "A campus plan families can rally behind",
        body: "The campaign page shares the vision for a 50-acre campus with agricultural learning and a chapel.",
        url: "https://www.mybvha.com/support",
        readOn: "2026-11-22",
      },
    ],
    pageSpeed: { mobileScore: 81, url: "https://www.mybvha.com/", checkedOn: "2026-11-22" },
    observations: [
      {
        area: "tour",
        gap: "Booking a visit starts with a message or a call",
        saw: "Every \"Schedule a visit\" button leads to the Contact page, where families send a message or call during school hours, Tuesday to Thursday. There are no visit times to pick.",
        impact: "A family who finds BVHA in the evening waits for a reply before they can see the school, and each visit is arranged one message at a time.",
        source: "BVHA Contact & Visit",
        url: "https://www.mybvha.com/contact",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a visit time from slots you open, and get a reminder before they come.",
        },
      },
      {
        area: "apply",
        gap: "Enrollment starts on a Microsoft Form, then moves to email",
        saw: "Both enrollment buttons open Microsoft Forms. The new-student form asks for the student's details over several pages and says one of the directors will email after it's submitted. The conversation, assessment and placement follow from there.",
        impact: "Answers sit in Microsoft Forms while the next steps happen in email, so there's no single place to see where each family is.",
        source: "BVHA Enrollment",
        url: "https://www.mybvha.com/enrollment",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "The application lives on your site with saved drafts, and every inquiry and application lands in one admin inbox with the family's record.",
        },
      },
      {
        area: "enroll",
        gap: "Enrollment fees have a deadline the site doesn't give",
        saw: "The Tuition page lists a $100 enrollment and assessment fee and $350 for supplies per new student ($150 returning), with a $50 late fee after \"the specified deadline\". The site doesn't give the deadline or say how to pay these fees.",
        impact: "A family can't plan for a date they haven't seen, so someone at BVHA has to tell each family when and how to pay.",
        source: "BVHA Tuition & Fees",
        url: "https://www.mybvha.com/tuition",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-fees"],
          text: "Accepted families get one checklist with the fees paid online inside it, and reminders before the deadline.",
        },
      },
      {
        area: "pay",
        gap: "The site doesn't say how families pay tuition",
        saw: "Tuition is $490 a month, September to May, due the first Tuesday, with a $25 late fee after a three-day grace period. The only payment link on the site is PayPal, for gifts to the campus campaign.",
        impact: "New families can't see how they'll pay before they enroll, and a reminder before the first Tuesday is the difference between paying on time and a late fee.",
        source: "BVHA Tuition & Fees",
        url: "https://www.mybvha.com/tuition",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["parent-billing", "autopay", "card-and-ach"],
          text: "Families see their balance and pay by card or bank in their portal, and autopay takes tuition on the due date.",
        },
      },
      {
        area: "pay",
        gap: "Two discounts that can't be combined",
        saw: "Families get 10% off for each additional child, or 10% off for paying the full year in advance, but not both.",
        impact: "Each family's amount depends on which discount they take, and that choice has to be recorded and applied correctly on every bill.",
        source: "BVHA Tuition & Fees",
        url: "https://www.mybvha.com/tuition",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["parent-plan-choice", "tuition-rate-plans", "discounts"],
          text: "Families pick monthly or pay-in-full when they enroll, and the discount that applies is set on their plan, so each bill comes out right.",
        },
      },
      {
        area: "updates",
        gap: "There's no school calendar on the site",
        saw: "September tuition is due \"on the first day of school\", but the site doesn't give that date, holidays or the school-year calendar. The Events page covers fundraisers, and the family portal is \"being introduced in stages\".",
        impact: "Families ask for dates by email or phone, and any change has to reach each family some other way.",
        source: "BVHA Privacy",
        url: "https://www.mybvha.com/privacy",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["calendar", "messaging", "parent-portal"],
          text: "The family portal in MudKitchen already includes a school calendar and two-way messages next to billing, in one login for each family.",
        },
      },
      {
        area: "website",
        gap: "Older mybvha.com links open a Not Found page",
        saw: "Addresses without \"www\", such as mybvha.com/events and the old About Us page that search results still list, return a page that says \"HTTP Status: 404 (not found)\".",
        impact: "A family who clicks through from a search result lands on an error instead of the new site.",
        source: "mybvha.com/events",
        url: "https://mybvha.com/events",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["website-service"],
          text: "When we run a school's site, we point every old address at its new page. Here it's likely a quick redirect for whoever manages the domain.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "BVHA",
    founder: {
      fullName: "Amber Trapp",
      firstName: "Amber",
      role: "Director",
      source: "KBTX, A spring rodeo for the whole family to support the Brazos Valley honor academy (March 20, 2025)",
      url: "https://www.kbtx.com/2025/03/20/spring-rodeo-whole-family-support-brazos-valley-honor-academy/",
    },
    mailTo: {
      lines: ["Amber Trapp", "Brazos Valley Honor Academy", "304 Frazier Street", "Navasota, TX 77868"],
      source: "BVHA Contact & Visit page (the visit address; also in the site footer and the schema.org School address)",
      url: "https://www.mybvha.com/contact",
    },
    founderFacts: [
      {
        fact: "BVHA's campus campaign page says the school is working toward a permanent campus, starting with a $150,000 goal toward a down payment on a prospective 50-acre property with room for classrooms, agricultural learning, a restored farmhouse and a small chapel.",
        source: "Help BVHA Put Down Roots | Campus Campaign",
        url: "https://www.mybvha.com/support",
        readOn: "2026-11-22",
      },
      {
        fact: "In a KBTX story (March 20, 2025), director Amber Trapp said BVHA's spring rodeo fit the school because many of its families live out in the country and have horses.",
        source: "KBTX, A spring rodeo for the whole family to support the Brazos Valley honor academy",
        url: "https://www.kbtx.com/2025/03/20/spring-rodeo-whole-family-support-brazos-valley-honor-academy/",
        readOn: "2026-11-22",
      },
      {
        fact: "BVHA's first fundraiser was Christmas in the Country (December 9, 2023), its second the Spring Rodeo (March 22, 2025), and its 2026 online silent auction ran November 15–21.",
        source: "Community & Events | Brazos Valley Honor Academy",
        url: "https://www.mybvha.com/events",
        readOn: "2026-11-22",
      },
    ],
    hook: "BVHA's campus campaign page says the school is working toward a permanent campus, starting with a $150,000 goal toward a down payment on a prospective 50-acre property with room for classrooms, agricultural learning, a restored farmhouse and a small chapel.",
    body: `Hi Amber,

I saw BVHA is raising money toward a permanent home, maybe a 50-acre property with room for gardens, animals and a restored farmhouse. I loved picturing it.

Time outside is a big part of our days too. My fiancée and I run Sage Field, an outdoor microschool in Round Rock. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for BVHA.

I'd love to hear how the silent auction went and where the campaign stands.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment and tuition.",
    stickyNote: "Amber, a note from a microschool in Round Rock. J",
    shortCode: "bvha-zf1z",
    checkBeforeMailing: [
      "Confirm Amber Trapp is still BVHA's director, and whether she founded it: the only source is KBTX (March 2025) and the school's site names no staff.",
      "304 Frazier Street is the visit address with school hours on the Contact page, and the campaign page calls the current site rented. Glance at it on a map to make sure it's the school building, not a house.",
      "The 50-acre property is described as prospective. If the campaign page has changed (property secured or dropped), adjust the first line.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (one family record), and an easy either-or about timing",
      subject: "My note about the 50 acres",
      body: `Hi Amber,

Last week I mailed you a note about the campus campaign, and I've been picturing those 50 acres ever since, farmhouse, chapel and all!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at BVHA from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for BVHA, which keeps enrollment, re-enrollment and monthly tuition on one family record.

Would that be more useful to you now, or once the campus is further along?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her KBTX line about the spring rodeo and families with horses, then the letter's own auction question made easy",
      body: `Hi Amber,

Your line to KBTX made me smile: a spring rodeo fit BVHA because so many of your families live out in the country and have horses. I love a school that plans its fundraisers around its families' lives!

Did the silent auction bring the campus fund a little closer?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello on Facebook about the campus plans, no pitch",
      where: "Facebook (myBVHA)",
      body: "Hi Amber, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. Loved reading the plans for a campus with gardens, animals and a chapel.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "15 minutes with Julius and Sabrina, no slides: swap notes and walk through the BVHA version, with an easy way out and a before-or-after-school question",
      body: `Hi Amber,

From Christmas in the Country to the rodeo to this fall's silent auction, BVHA sure knows how to bring families together! Sabrina and I would love to hear how you built that, and 15 minutes would do it, no slides. We'd swap stories about running a small Texas school and walk you through the BVHA version, from a first visit to the first monthly payment. If it isn't for you, we'd still be glad we met.

Would before school or after school work better?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for the campaign's first $150,000 and the 50-acre campus; the door stays open with Sabrina",
      body: `Hi Amber,

I'll let you get back to the campaign with one wish for BVHA: that it reaches the first $150,000, and the 50 acres, the farmhouse and the chapel become home.

I'll be cheering for you from Round Rock! If you ever want to compare notes, Sabrina and I are a reply away, and your BVHA version stays ready.

Warmly,
Julius`,
    },
  ],
};
