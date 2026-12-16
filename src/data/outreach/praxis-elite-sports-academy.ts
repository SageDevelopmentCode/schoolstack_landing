import type { OutreachPlan } from "./types";

export const praxisEliteSportsAcademyOutreach: OutreachPlan = {
  slug: "praxis-elite-sports-academy",
  schoolName: "Praxis Elite Sports Academy Junior Prep",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Amanda",
    role: "Executive Director and Founder (Amanda Barnett)",
    source: "Praxis Elite Our Story page (\"Praxis Elite Sports Academy is led by Director Amanda Barnett\") and Get Started page (\"Amanda Barnett, Praxis Elite Sports Academy Founder\")",
  },
  priorContact: {
    when: "May",
    what: "A hand-sent first email with a link to the Praxis Elite MudKitchen demo",
  },
  angle:
    "Re-contact with the Family experience snapshot. Proof + their process: 2027–28 applications are open, and an applicant goes through an Omella form plus three separate emails (Shadow Day request, essay, coach recommendation) before the March 1 deadline.",
  facts: [
    {
      fact: "Praxis Elite is a co-ed private middle school for student athletes in grades 6–8+ in San Diego, with two academic and two athletic periods a day and an 8th+ GAP year; it is a partner of the KaiPod Learning microschool network",
      source: "Praxis Elite, Home",
      url: "https://www.praxiselite.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "2027–28 applications opened November 15; early enrollment ends January 8 and the first window closes March 1, 2027. The 5 Day Program is $22,575 a year and the 3 Day Program $17,350, with a $1,000 nonrefundable deposit",
      source: "Praxis Elite, Admissions",
      url: "https://www.praxiselite.com/pricing",
      readOn: "2026-11-23",
    },
    {
      fact: "Applicants must do a Shadow Day (booked by emailing the Director) or a Zoom interview, email a 250–500 word essay, and have a coach or teacher email a recommendation; the application itself is an Omella form",
      source: "Praxis Elite, Admissions, and the Omella 2027–28 Admissions Application",
      url: "https://omella.com/zyfip",
      readOn: "2026-11-23",
    },
    {
      fact: "Nick Barnett, who leads athletics, was the Green Bay Packers' first-round pick in 2003, spent 11 years in the NFL, and won a CIF title in his first year as Del Norte High School's head football coach (2023)",
      source: "Praxis Elite, Our Story",
      url: "https://www.praxiselite.com/about",
      readOn: "2026-11-23",
    },
    {
      fact: "The Omella application thanks families for applying to Praxis Elite's \"Year 5 Class\" for fall 2027",
      source: "Omella, 2027–28 Admissions Application",
      url: "https://omella.com/zyfip",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in May (the first email says so).",
    "Uses KaiPod's Jotform: decide whether to pitch replacing it. The \"Schedule a Discovery Call\" contact form is KaiPod's network Jotform.",
    "Praxis is a KaiPod partner; KaiPod may supply other tools (billing, the Newton app) the site doesn't show.",
  ],
  snapshot: {
    token: "OI-Oz-nU_vfHa3-M4xQfCw",
    preparedOn: "2026-11-23",
    summary:
      "We read all 11 pages of praxiselite.com on Nov 23, 2026, plus both Omella application forms and the contact form.",
    strengths: [
      {
        title: "Prices and deadlines are clear",
        body: "Both programs, the deposit and every 2027–28 enrollment date are on one page.",
        url: "https://www.praxiselite.com/pricing",
        readOn: "2026-11-23",
      },
      {
        title: "A day built for athletes",
        body: "Two academic and two athletic periods every day, plus an 8th+ GAP year.",
        url: "https://www.praxiselite.com/",
        readOn: "2026-11-23",
      },
      {
        title: "Coaching families recognize",
        body: "Nick Barnett's 11 NFL seasons and CIF title are on the About page.",
        url: "https://www.praxiselite.com/about",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 61, url: "https://www.praxiselite.com/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Omella",
        usedFor: "2026–27 and 2027–28 admissions applications",
        url: "https://www.praxiselite.com/pricing",
      },
      {
        name: "Jotform",
        usedFor: "\"Schedule a Discovery Call\" contact form",
        url: "https://www.praxiselite.com/get-started",
        network: "KaiPod",
      },
      {
        name: "Email",
        usedFor: "Shadow Day requests, essays and coach recommendations",
        url: "https://www.praxiselite.com/pricing",
      },
    ],
    observations: [
      {
        area: "apply",
        gap: "Applying takes one form and three separate emails",
        saw: "The application is an Omella form. The 250–500 word essay is emailed to the school, the coach or teacher emails the recommendation, and the Shadow Day is booked by emailing the Director, all before March 1 (January 8 for early decision).",
        impact: "A family tracks four pieces across two inboxes and can't see which ones arrived before the deadline.",
        source: "Praxis Elite, Admissions, and the Omella 2027–28 Admissions Application",
        url: "https://www.praxiselite.com/pricing",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "One application with the essay uploaded in it, saved as families go, and every applicant's pieces tracked in one admin inbox.",
        },
      },
      {
        area: "tour",
        gap: "Shadow Days are booked by email",
        saw: "Every applicant needs a Shadow Day or a Zoom interview, and 6th graders a pre-enrollment interview, each arranged by emailing the Director. \"Schedule a Discovery Call\" opens a contact form, and the Calendar page shows only \"Open House - Coming Soon\".",
        impact: "A family can't see open Shadow Days, so booking one takes a few emails back and forth before the January 8 early deadline.",
        source: "Praxis Elite, Admissions, Get Started and Calendar",
        url: "https://www.praxiselite.com/pricing",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families pick a Shadow Day or interview from open slots, with a confirmation sent automatically.",
        },
      },
      {
        area: "pay",
        gap: "The site doesn't say how tuition is paid",
        saw: "Admissions lists $22,575 for the 5 Day Program, $17,350 for the 3 Day and a $1,000 deposit. Upgraded curricula cost extra and vary. The site doesn't say whether tuition can be paid monthly or how families pay.",
        impact: "A family comparing schools can't see what a month of Praxis costs, or what curriculum upgrades add, until they ask.",
        source: "Praxis Elite, Admissions",
        url: "https://www.praxiselite.com/pricing",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay"],
          text: "Each family chooses a payment plan, sees curriculum upgrades on the same bill and pays online, with autopay if they want it.",
        },
      },
      {
        area: "find",
        gap: "Two school years share one Admissions page",
        saw: "The page opens on the 2027–28 window, then says 2026–27 is rolling with one full-time and four part-time spots. The FAQ still reads \"Applications will open on November 15th, 2026\", and the Flex day on the Student Experience page has no price.",
        impact: "A family has to work out which year and which link applies to them, and can't price the Flex option.",
        source: "Praxis Elite, Admissions and Student Experience",
        url: "https://www.praxiselite.com/pricing",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["programs-capacity", "website-service"],
          text: "Each program and year marked Open, Waitlist or Full in one place, with prices on the page, updated as spots fill.",
        },
      },
      {
        area: "updates",
        gap: "Families have no calendar of school dates",
        saw: "The Calendar page has one entry, \"Open House - Coming Soon\". Field Day Fridays, breaks and game days aren't listed, and the site has no family login.",
        impact: "A current family looking for this week's Field Day or next term's dates doesn't find them on the site.",
        source: "Praxis Elite, Calendar",
        url: "https://www.praxiselite.com/calendar",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["calendar", "bulletin", "parent-portal"],
          text: "A school calendar and announcements in each family's login, with Field Days and events added once.",
        },
      },
      {
        area: "website",
        gap: "The home page is slow on a phone",
        saw: "Google PageSpeed scores the home page 61 out of 100 on mobile. The main content takes about 5.7 seconds to appear.",
        impact: "A parent opening the site on a phone, say at a game, waits several seconds before seeing anything.",
        source: "Google PageSpeed Insights, mobile",
        url: "https://www.praxiselite.com/",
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
    shortSchoolName: "Praxis Elite",
    founder: {
      fullName: "Amanda Barnett",
      firstName: "Amanda",
      role: "Executive Director and Founder",
      source: "Praxis Elite, Our Story and Get Started",
      url: "https://www.praxiselite.com/about",
    },
    mailTo: {
      lines: ["Amanda Barnett", "Praxis Elite Sports Academy", "17065 Camino San Bernardo, Suite 150", "San Diego, CA 92127"],
      source: "Praxis Elite site footer and Admissions FAQ (\"17065 Camino San Bernardo, STE 150, CA 92127\")",
      url: "https://www.praxiselite.com/pricing",
    },
    founderFacts: [
      {
        fact: "Praxis Elite's 2027–28 application thanks families for applying to the school's \"Year 5 Class\".",
        source: "Omella, 2027–28 Admissions Application: Praxis Elite Sports Academy Junior Prep",
        url: "https://omella.com/zyfip",
        readOn: "2026-11-23",
      },
      {
        fact: "Praxis Elite gives students two academic and two athletic periods a day, and offers an 8th+ year for students who have finished 8th grade and want one more year before high school.",
        source: "Praxis Elite, Home",
        url: "https://www.praxiselite.com/",
        readOn: "2026-11-23",
      },
    ],
    hook: "Praxis Elite's 2027–28 application thanks families for applying to the school's \"Year 5 Class\".",
    body: `Hi Amanda,

Your 2027–28 application welcomes families to the Year 5 class. Congratulations on five years. I love the idea at the center of Praxis Elite: two periods of academics and two of training, every school day.

That's the kind of school we love hearing about. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Praxis Elite.

I'd love to hear how the 8th+ year has grown since you started it.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your admissions.",
    stickyNote: "Amanda, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "praxis-h7m3",
    checkBeforeMailing: [
      "The address is the school's own suite, from the site footer and the Admissions FAQ.",
      "Every \"Amanda Barnett\" podcast hit was someone else (an astrology show, Mormon Stories), and no press about the school turned up, so the letter opens on the school's own application.",
      "\"Year 5 Class\" comes from the Omella application; it implies Praxis opened in fall 2023. Swap the line if that reads wrong.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot only (no mention of May), and one easy question about the March 1 application deadline",
      subject: "My note about the 8th+ year",
      body: `Hi Amanda,

My handwritten note last week was a small congratulations on Praxis Elite's Year 5 class. Five years of school days split between the classroom and training is something to celebrate! I'm Julius. My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it.

I put together a one-page look at your admissions from a parent's side, from the application and coach recommendation to Shadow Day, starting with what you already do well: {snapshot link}

With 2027–28 applications due March 1, do most come in early or near the deadline?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: the 8th+ year as a kind option, then the letter's own question about how it has grown",
      body: `Hi Amanda,

An extra year for students who have finished 8th grade and want one more before high school is such a kind thing to offer! Not many schools give kids that room.

How has the 8th+ year grown since you started it?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Praxis Elite posts, with no pitch",
      where: "Instagram (@praxiselitesportsacademy) or Facebook",
      body: "Hi, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. Two athletic periods a day for middle schoolers is a great idea.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, with an easy way out and a morning-or-afternoon question around training",
      body: `Hi Amanda,

Having Nick Barnett, an 11-year NFL veteran, leading athletics is quite a gift to your student athletes!

Sabrina and I would love to hear how Praxis Elite came together, over 15 minutes and no slides. We'd swap stories about running a small school and walk you through the Praxis Elite version, from a Shadow Day to the $1,000 deposit. If it isn't for you, we'd still be glad we met.

Would a morning or an afternoon fit better around training?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full 2027–28 class by March 1; the door stays open",
      body: `Hi Amanda,

I'll sign off with a wish: that the 2027–28 class fills by March 1 with kids who love the classroom and the field equally.

Thank you for building a school where student athletes get both, every day. Congratulations again on five years! If you ever want to compare notes, Sabrina and I are glad to, and your Praxis Elite version stays ready.

Warmly,
Julius`,
    },
  ],
};
