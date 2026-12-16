import type { OutreachPlan } from "./types";

export const elitePerformancePrepFreeportOutreach: OutreachPlan = {
  slug: "elite-performance-prep-freeport",
  schoolName: "Elite Performance Prep Academy Freeport",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Trent and Stephanie",
    role: "Owners | Center Managers (Trent and Stephanie Robertson)",
    source: "Elite Freeport center page, Center Leadership",
  },
  angle:
    "One real question: the Freeport page lists founding-member and standard tuition by the year or month, premium electives with their own monthly fee and registration, PE paid directly to T48 Athletics, and Step Up for Students. How do the owners keep track of what each family owes each month?",
  facts: [
    {
      fact: "Elite Performance Prep Academy Freeport is a personalized K–8 microschool at 13295 Business 331 A100, Freeport, FL, open 9:00–1:30 Monday to Thursday, with elective days Monday and Wednesday and core days Tuesday and Thursday",
      source: "Elite Freeport center page",
      url: "https://freeport.eliteperformanceprepacademy.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "Founding members tuition is $6,500 a year or $650 a month for 4 days ($350 registration) and $4,500 or $450 a month for 2 days ($250 registration); standard tuition is $7,250/$725 and $5,250/$525, with $500 and $350 registration fees; sibling discounts are available",
      source: "Elite Freeport center page, Academic Programs",
      url: "https://freeport.eliteperformanceprepacademy.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "Premium electives (Art with Stephanie, Cooking, PE hosted by T48 Athletics) cost $200 a month full time or $125 part time plus a registration fee; PE is $189 a month paid directly to T48",
      source: "Elite Freeport center page, Premium Electives",
      url: "https://freeport.eliteperformanceprepacademy.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "Elite Freeport is an approved Step Up For Students provider",
      source: "Elite Freeport center page",
      url: "https://freeport.eliteperformanceprepacademy.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "The center is owned by Trent and Stephanie Robertson (center managers) and Charlotte Jones (admissions manager, a retired U.S. Air Force veteran); it is one of 19 Elite Performance Prep Academy locations",
      source: "Elite Freeport center page and Elite, List of Locations",
      url: "https://www.eliteperformanceprepacademy.com/list-of-locations/",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Network: Freeport is one of 19 Elite Performance Prep Academy centers (parent company Elite Academics, Las Vegas). The center page is on the network's LeadConnector site, and the network runs one application form for every center at apply.eliteacademics.net. Decide whether to pitch the owners directly or the network.",
    "Uses Elite Performance Prep Academy's Elite Academics application: decide whether to pitch replacing it",
    "Charlotte Jones is also an owner and runs admissions. Consider sending to her, or copying her, since the angle touches enrollment.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds).",
    "We'd build: Monthly billing for clubs, after-care or add-on classes.",
    "Step Up for Students is work-alongside; T48 Athletics bills PE directly and stays separate.",
  ],
  snapshot: {
    token: "8gHGvXXUqegO3bcZd5MlQA",
    preparedOn: "2026-11-23",
    summary:
      "We read the Freeport center page on Nov 23, 2026, plus the Elite network's locations page and its application form.",
    strengths: [
      {
        title: "Founding-member pricing is clear",
        body: "Families see yearly and monthly prices for 2 and 4 days, and registration fees.",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
      },
      {
        title: "Step Up families are welcome",
        body: "Elite Freeport says it's an approved Step Up For Students provider.",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
      },
      {
        title: "Electives kids get excited about",
        body: "Art, cooking and PE with T48 Athletics are listed with their prices.",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 81, url: "https://freeport.eliteperformanceprepacademy.com/", checkedOn: "2026-11-23" },
    observations: [
      {
        area: "apply",
        gap: "The Freeport page has no way to apply",
        saw: "The center page offers \"View Programs\" and \"Schedule a Tour\". The application lives on the main Elite site, where families pick their center from a list.",
        impact: "A Freeport family ready to apply has to leave the center page and find the network's form on its own.",
        source: "Elite Freeport center page; Elite application",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "An application on the Freeport site itself, landing in your own admin inbox next to every tour request.",
        },
      },
      {
        area: "find",
        gap: "Two price lists, without saying who gets which",
        saw: "The page lists \"Elite founding members tuition\" and a higher \"elite microschool tuition\" for the same programs. It doesn't say who counts as a founding member or until when.",
        impact: "A family can't tell which price they'd pay, or whether to enroll now to get the lower one.",
        source: "Elite Freeport center page, Academic Programs",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tuition-rate-plans", "discounts", "website-service"],
          text: "Founding-member pricing set up as its own rate with an end date, and sibling discounts applied automatically.",
        },
      },
      {
        area: "pay",
        gap: "How families pay each month isn't shown",
        saw: "Every program is priced by the year or by the month, with a registration fee and sibling discounts. The page doesn't say how families pay or set up monthly payments.",
        impact: "A family choosing monthly can't see how they'll pay it, or what the sibling discount comes to.",
        source: "Elite Freeport center page, Academic Programs",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay", "card-and-ach"],
          text: "Families pick yearly or monthly, see their balance, and pay by card or bank automatically.",
        },
      },
      {
        area: "pay",
        gap: "Electives have their own monthly fee and registration",
        saw: "Premium electives are $200 a month full time or $125 part time, with their own registration fee. PE is $189 a month paid directly to T48 Athletics.",
        impact: "A family with tuition, electives and PE keeps track of three monthly amounts, one of them paid to another company.",
        source: "Elite Freeport center page, Premium Electives",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["class-billing", "parent-billing"],
          text: "We'd set up elective fees to bill with tuition on one monthly statement; PE stays with T48.",
        },
      },
      {
        area: "pay",
        gap: "Step Up families' share isn't shown",
        saw: "The page says Elite is an approved Step Up For Students provider and links to Step Up's site. It doesn't say what a scholarship covers here or how a family pays the rest.",
        impact: "A Step Up family can't see what their scholarship pays and what they'd still owe each month.",
        source: "Elite Freeport center page",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing"],
          text: "We'd set up billing with you so Step Up's share and the family's share show side by side.",
        },
      },
      {
        area: "website",
        gap: "The page gives two different school weeks",
        saw: "Location Logistics lists hours as Monday to Friday, 9:00 to 1:30. Each program's schedule says 9 to 1:30, Monday to Thursday.",
        impact: "A family can't tell whether Friday is a school day.",
        source: "Elite Freeport center page",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and keep the site up to date for you, with one schedule shown everywhere.",
        },
      },
    ],
    toolStack: [
      {
        name: "Google Calendar booking",
        usedFor: "Tour booking",
        url: "https://freeport.eliteperformanceprepacademy.com/",
      },
      {
        name: "Elite Academics application",
        usedFor: "Application for every Elite center",
        url: "https://apply.eliteacademics.net/apply",
        network: "Elite Performance Prep Academy",
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "Elite Freeport",
    founder: {
      fullName: "Trent and Stephanie Robertson",
      firstName: "Trent and Stephanie",
      role: "Owners | Center Managers",
      source: "Elite Freeport center page, Center Leadership",
      url: "https://freeport.eliteperformanceprepacademy.com/",
    },
    mailTo: {
      lines: ["Trent and Stephanie Robertson", "Elite Performance Prep Academy", "13295 Business 331 A100", "Freeport, FL 32439"],
      source: "Elite Freeport center page, Location Logistics (\"13295 Business 331 A100, Freeport FL 32439\")",
      url: "https://freeport.eliteperformanceprepacademy.com/",
    },
    founderFacts: [
      {
        fact: "Elite Freeport is offering founding-members tuition to its first families, with premium electives (art, cooking, PE with T48 Athletics) on Monday and Wednesday.",
        source: "Elite Freeport center page",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
      },
      {
        fact: "Trent and Stephanie Robertson own and manage the center; the page says they create a high-standard, relationship-driven environment where students feel confident, supported and connected.",
        source: "Elite Freeport center page, Center Leadership",
        url: "https://freeport.eliteperformanceprepacademy.com/",
        readOn: "2026-11-23",
      },
    ],
    hook: "Elite Freeport is offering founding-members tuition to its first families, with premium electives (art, cooking, PE with T48 Athletics) on Monday and Wednesday.",
    body: `Hi Trent and Stephanie,

Congratulations on opening Elite in Freeport, with founding-member tuition for your first families and cooking and art on elective days. Opening a new center asks a lot, and yours looks well underway.

We remember those first months well. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Elite Freeport.

I'd love to hear how your founding families found you.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Trent and Stephanie, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "elitefreeport-a5df",
    checkBeforeMailing: [
      "The iTunes search for Stephanie Robertson returned only other people (a teacher-tips episode didn't name Elite or Freeport); the hook is from the center page.",
      "The page doesn't say when Freeport opened; \"founding members\" tuition suggests it's new. Check the center's Instagram before mailing.",
      "Charlotte Jones is the third owner (admissions); the letter goes to the Robertsons as center managers.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (tuition and electives on one monthly statement with Step Up's share), and one easy question about the founding-member spots",
      subject: "My note about your founding families",
      body: `Hi Trent and Stephanie,

A handwritten note from me should be in Freeport by now, about opening Elite with founding-member tuition. Congratulations again on the new center!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at Elite Freeport from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Elite Freeport, where tuition and electives land on one monthly statement for each family, with Step Up's share and theirs side by side.

Are founding-member spots still open, or is that first group full?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: Art with Stephanie and the cooking and art elective days, then the letter's own question about how the founding families found them",
      body: `Hi Trent and Stephanie,

Seeing Art with Stephanie on your elective list made me smile! Cooking and art on Mondays and Wednesdays sounds like the part of the week kids talk about at dinner.

How did your founding families find you? I'd love to hear, even in a line.

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Elite Freeport is, about the electives, no pitch",
      where: "Instagram (eliteacademy_freeportfl)",
      body: "Hi Trent and Stephanie, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. Cooking and art as electives at a K–8 microschool is a great mix.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "15 minutes with Julius and Sabrina, no slides: two people running a school together, with an easy way out and an early-or-late-in-the-week question",
      body: `Hi Trent and Stephanie,

A high-standard, relationship-driven place where students feel confident, supported and connected. What a lovely thing to build together!

Sabrina and I run Sage Field as a pair too, so we'd love 15 minutes with you, no slides. We'd swap stories about running a small school and walk you through your Elite Freeport version, from a tour request to a family's first monthly statement. If it isn't for you, we'd still be glad we met.

Would early or late in the week be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A kind goodbye wishing the founding families become their best word of mouth; the door stays open with Sabrina",
      body: `Hi Trent and Stephanie,

I'll leave you to the center after this one, with a wish: that your founding families become the ones telling everyone else in Freeport about you.

Opening a new center asks a lot, and yours looks well underway. I'm rooting for you both! If you ever want to compare notes, Sabrina and I would be glad to, and your Elite Freeport version stays ready.

Warmly,
Julius`,
    },
  ],
};
