import type { OutreachPlan } from "./types";

export const ahbCommunitySchoolOutreach: OutreachPlan = {
  slug: "ahb-community-school",
  schoolName: "AHB Community School",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Shari",
    role: "Head of School (surname not published on the site)",
    source: "AHB Faculty page (Administrative Team: \"HEAD OF SCHOOL Ms. Shari\")",
  },
  angle:
    "One real question: applying runs through a Square store for the fee, a QuickSchools application and separate teacher evaluation links that must arrive before the student visit. With first-round applications due January 31, how does AHB track who's still missing a teacher evaluation?",
  facts: [
    {
      fact: "AHB is a non-religious, project-based K–8 micro school in Austin, offering non-traditional education since 2004; core program Monday to Thursday, 9:00 to 2:30, $15,500 a year ($1,292 a month), now on a new Crestview campus at 1509 Dartmouth Ave after moving from Hyde Park",
      source: "AHB, Home, Tuition and Fees, Contact Us and New Campus",
      url: "https://www.ahbcs.org/tuition-fees/",
      readOn: "2026-11-23",
    },
    {
      fact: "To apply, families pay the application fee online (a Square store) or by mail, complete the application form (QuickSchools), attach a report card, and send their child's current teachers a separate evaluation form link; the evaluation must arrive before the classroom day visit. First-round applications are due January 31 and acceptances go out March 5",
      source: "AHB, Apply and Admissions Process",
      url: "https://www.ahbcs.org/apply/",
      readOn: "2026-11-23",
    },
    {
      fact: "Tours are requested through a form, after which the Associate Director contacts the family; the Tour page says \"Group information sessions will resume in September\"",
      source: "AHB, Visit Us",
      url: "https://www.ahbcs.org/tour-the-school/",
      readOn: "2026-11-23",
    },
    {
      fact: "Parent Resources sends families to QuickSchools for progress, FACTS for tuition and aid, a Google Drive for the printable calendar, directory and handbook, and a Google Calendar with subscription instructions",
      source: "AHB, Parent Resources",
      url: "https://www.ahbcs.org/parent-resources/",
      readOn: "2026-11-23",
    },
    {
      fact: "AHB's Board decided not to participate in TEFA for 2026–2027",
      source: "AHB, Admissions Process",
      url: "https://www.ahbcs.org/application-process/",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "AHB already runs on QuickSchools (application, teacher evaluations, progress) and FACTS (tuition and aid). Pitch only as one place for families; don't present the tools as broken.",
    "AHB is larger than most of our schools: 80–105 students across K–8, with a Head of School, Associate Director and a parent-led board.",
    "Shari's surname isn't on the site; the email greets her by first name. Alexa (Associate Director) runs tours and admissions if you'd rather write to her.",
    "AHB is in Austin: the letter offers coffee.",
  ],
  snapshot: {
    token: "2MD9Afh6_6CwZ-4givMwKQ",
    preparedOn: "2026-11-23",
    summary:
      "We read the main pages of ahbcs.org on Nov 23, 2026: admissions, apply, tuition, aid, tours, parent resources, FAQ and the new campus.",
    strengths: [
      {
        title: "Price and schedule are on one page",
        body: "Families see $15,500 a year, $1,292 a month and the Monday–Thursday hours together.",
        url: "https://www.ahbcs.org/tuition-fees/",
        readOn: "2026-11-23",
      },
      {
        title: "Application dates are clear",
        body: "First-round applications are due January 31 and acceptances go out March 5.",
        url: "https://www.ahbcs.org/apply/",
        readOn: "2026-11-23",
      },
      {
        title: "A new campus families will love",
        body: "The Crestview campus adds a gym, a commercial kitchen and a lounge shared with parents.",
        url: "https://www.ahbcs.org/new-campus/",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 64, url: "https://www.ahbcs.org/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Square",
        usedFor: "Application fee",
        url: "https://www.ahbcs.org/apply/",
      },
      {
        name: "QuickSchools",
        usedFor: "Application, teacher evaluations and student progress",
        url: "https://www.ahbcs.org/apply/",
      },
      {
        name: "FACTS",
        usedFor: "Tuition payments and financial aid",
        url: "https://www.ahbcs.org/parent-resources/",
      },
      {
        name: "Google Drive and Calendar",
        usedFor: "Calendar, directory and handbook",
        url: "https://www.ahbcs.org/parent-resources/",
      },
    ],
    observations: [
      {
        area: "apply",
        gap: "Applying runs through three places",
        saw: "Families pay the fee in a Square store (or by mail), fill in the application on QuickSchools, attach a report card, and forward a separate evaluation link to their child's teachers. The evaluation must arrive before the student visit.",
        impact: "A family can't see whether the teacher evaluation arrived, so they don't know when the student visit can be scheduled.",
        source: "AHB, Apply",
        url: "https://www.ahbcs.org/apply/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "One application with the report card upload, and each applicant's fee, evaluation and visit tracked together in one admin inbox.",
        },
      },
      {
        area: "tour",
        gap: "Tours are requested, not booked",
        saw: "The Visit Us page asks families to fill in a form so the Associate Director can contact them about availability. It also says \"Group information sessions will resume in September\".",
        impact: "A family can't see open tour times, and in November reads that sessions resume in September.",
        source: "AHB, Visit Us",
        url: "https://www.ahbcs.org/tour-the-school/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a tour or info session from open slots, with a confirmation sent automatically.",
        },
      },
      {
        area: "updates",
        gap: "Families keep four places for school life",
        saw: "Parent Resources links QuickSchools for progress, FACTS for tuition, a Google Drive for the printable calendar, directory and handbook, and a Google Calendar with steps to subscribe in another app.",
        impact: "A parent looking for this week's event or the directory checks several places, each with its own link or login.",
        source: "AHB, Parent Resources",
        url: "https://www.ahbcs.org/parent-resources/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["parent-portal", "calendar", "student-records", "mobile-app"],
          text: "Calendar, directory, handbook and billing in one family login, on the web and the phone.",
        },
      },
      {
        area: "find",
        gap: "The site gives three different school sizes",
        saw: "The home page says the student limit is 105, the FAQ says AHB admits 80 to 90 students each year, and the community section says the school is limited to 90.",
        impact: "A family weighing how small AHB really is gets three answers.",
        source: "AHB, Home, FAQ and Parent Resources",
        url: "https://www.ahbcs.org/faq/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and keep the site current for you, so key numbers say the same thing on every page.",
        },
      },
      {
        area: "pay",
        gap: "The aid page still talks about 2025–26",
        saw: "Financial Aid says \"The deadline to apply for aid for the 2025-26 school year has passed\". Aid applications go through FACTS by February 15.",
        impact: "A family planning for next year can't tell whether aid is open for them or when to apply.",
        source: "AHB, Financial Aid",
        url: "https://www.ahbcs.org/financial-aid/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["website-service", "discounts"],
          text: "Current aid dates on the site, and sibling discounts and aid awards applied on each family's bill.",
        },
      },
      {
        area: "website",
        gap: "The home page is slow on a phone",
        saw: "Google PageSpeed scores the home page 64 out of 100 on mobile. The main content takes about 9 seconds to appear.",
        impact: "A parent opening the site on a phone waits several seconds before seeing anything.",
        source: "Google PageSpeed Insights, mobile",
        url: "https://www.ahbcs.org/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and host the site for you, with photos sized for phones.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "AHB",
    founder: {
      fullName: "Shari",
      firstName: "Shari",
      role: "Head of School",
      source: "AHB, Faculty (Administrative Team)",
      url: "https://www.ahbcs.org/faculty/",
    },
    mailTo: {
      lines: ["Shari, Head of School", "AHB Community School", "1509 Dartmouth Ave", "Austin, TX 78757"],
      source: "AHB Contact Us and Apply pages (\"1509 Dartmouth Ave, Austin, TX 78757\")",
      url: "https://www.ahbcs.org/contact-us/",
    },
    founderFacts: [
      {
        fact: "AHB moved from its longtime Hyde Park home to a new campus in Crestview, with a gym, a commercial kitchen, and AHB's first teachers' lounge, shared with parents.",
        source: "AHB, New Campus (\"AHB is Moving to Crestview\")",
        url: "https://www.ahbcs.org/new-campus/",
        readOn: "2026-11-23",
      },
      {
        fact: "Shari first came to AHB as a parent in 2014, taught Humanities, and rejoined the administrative team in 2019; she is now Head of School.",
        source: "AHB, Faculty",
        url: "https://www.ahbcs.org/faculty/",
        readOn: "2026-11-23",
      },
    ],
    hook: "AHB moved from its longtime Hyde Park home to a new campus in Crestview, with a gym, a commercial kitchen, and AHB's first teachers' lounge, shared with parents.",
    body: `Hi Shari,

I read about AHB's move from Hyde Park to Crestview: a gym, a real kitchen, and a teachers' lounge you share with parents. I loved that last one.

It says a lot about the school you've built. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for AHB.

If you're ever up for coffee, I'd love to hear how the move to Crestview has gone.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your admissions.",
    stickyNote: "Shari, a note from a small microschool up the road in Round Rock. J",
    shortCode: "ahb-t9m4",
    checkBeforeMailing: [
      "The address is the school's own new campus (Contact Us; the Apply page uses it for mailed application fees).",
      "Shari's surname isn't published; find it (LinkedIn, TAAPS) for the envelope, or address it to the Head of School as written.",
      "No podcast or press about Shari turned up; the hook is the school's New Campus page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (one family login on web and phone), and one easy question about the March 5 acceptances",
      subject: "My note about Crestview",
      body: `Hi Shari,

I mailed you a note last week from just up the road, about AHB's new home in Crestview. A teachers' lounge shared with parents is my favorite detail!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at your admissions from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for AHB, where families find the calendar, directory, handbook and their bills in one login, on the web and on their phones.

With acceptances going out March 5, is admissions season already in full swing?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: she came to AHB as a parent in 2014, then the letter's own question about the move to Crestview",
      body: `Hi Shari,

You first came to AHB as a parent in 2014, taught Humanities, and now lead the school. A lounge shared with parents feels just right for a head who started as one!

How has the move to Crestview gone so far?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello on Instagram about the Crestview campus, no pitch",
      where: "Instagram (@ahbcs)",
      body: "Hi Shari, I'm Julius from Sage Field, a small outdoor school up the road in Round Rock. A gym, a real kitchen and a lounge shared with parents. Congratulations on the Crestview campus.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Coffee in person with Julius and Sabrina (Austin), no slides, with an easy way out and a morning-or-afternoon question",
      body: `Hi Shari,

More than twenty years of project-based learning in Austin, and now a gym and a real kitchen to go with it. What a new chapter for AHB!

With Sage Field just up the road, Sabrina and I would love to buy you a coffee, no slides. We'd swap stories about running a small school and walk you through the AHB version. If it isn't for you, we'd still be glad to have met a neighbor.

Would a morning or an afternoon suit you better?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A kind goodbye wishing first-round applications well by January 31 and a busy parents' lounge; the door stays open",
      body: `Hi Shari,

I'll leave you to admissions season with a wish: that first-round applications come in strong by January 31, and that the lounge you share with parents stays busy all year.

Here's to Crestview, and many more years of AHB! If you'd ever like that coffee, Sabrina and I are just up the road, and your AHB version stays ready.

Warmly,
Julius`,
    },
  ],
};
