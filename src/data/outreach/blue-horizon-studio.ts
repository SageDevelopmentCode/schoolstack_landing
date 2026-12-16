import type { OutreachPlan } from "./types";

export const blueHorizonStudioOutreach: OutreachPlan = {
  slug: "blue-horizon-studio",
  schoolName: "Blue Horizon Studio",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Danielle",
    role: "Founder & Director (Danielle Kendle)",
    source: "Blue Horizon About page (\"Meet Danielle | Founder & Director\") and her public CV linked there",
  },
  angle:
    "One real question: Blue Horizon opens in August 2027 with a 14-student cohort, and many families will use California charter funds for part or all of tuition. How will they track what each charter pays and what each family owes? Plus a helpful aside about a Studio Guide link that opens a page not found.",
  facts: [
    {
      fact: "Blue Horizon Studio is a boutique, expert-led workspace for grades 3–8 in Lathrop/Manteca, open 7am to 6pm with a 14-student cohort; it is accepting applications for an August 2027 inaugural cohort and is still finalizing its physical location",
      source: "Blue Horizon, Home, Tuition and The Founders Club",
      url: "https://www.bluehorizonstudio.org/the-founders-club",
      readOn: "2026-11-23",
    },
    {
      fact: "Founders Club rates are $1,900 a month (Standard Horizon) and $2,250 (Extended Horizon) on a 10-month plan, locked for life, with deposits of $3,800 and $4,500 applied to the first and final month; the Tuition FAQ says a $750 tuition prepayment secures a seat, applied to the final installment in May",
      source: "Blue Horizon, The Founders Club and Tuition; 2027 Tuition and Studio Guide (PDF)",
      url: "https://www.bluehorizonstudio.org/tuition",
      readOn: "2026-11-23",
    },
    {
      fact: "Families enroll legally as homeschoolers, and many use California charter school funds to cover tuition and curriculum completely or partially",
      source: "Blue Horizon, Tuition and FAQ",
      url: "https://www.bluehorizonstudio.org/tuition",
      readOn: "2026-11-23",
    },
    {
      fact: "The Tuition FAQ's \"You can download our full Studio Guide here\" link opens a page not found; the \"2027 Tuition and Studio Guide\" link higher on the page works",
      source: "Blue Horizon, Tuition",
      url: "https://www.bluehorizonstudio.org/tuition",
      readOn: "2026-11-23",
    },
    {
      fact: "On May 20, 2026, Blue Horizon held an Outdoor Science Pop-Up at Champions Park where students in grades 3–8 engineered and tested foam projectile launchers",
      source: "Blue Horizon, Calendar (Outdoor Science Pop-Up)",
      url: "https://www.bluehorizonstudio.org/calendar",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds).",
    "Blue Horizon hasn't opened yet (August 2027) and is still securing a location; the pitch is setting up before launch.",
    "Founders Club enrollment runs through Spark Your School (application and payments). Ask what they use for billing before pitching it as new.",
  ],
  snapshot: {
    token: "JueVAl4NYlBaD6WQx8EKsw",
    preparedOn: "2026-11-23",
    summary:
      "We read all 19 pages of bluehorizonstudio.org on Nov 23, 2026, plus the 2027 Tuition and Studio Guide.",
    strengths: [
      {
        title: "Founders Club pricing is on the site",
        body: "Families see both monthly rates, the 10-month plan and that the rate is locked for life.",
        url: "https://www.bluehorizonstudio.org/tuition",
        readOn: "2026-11-23",
      },
      {
        title: "Charter families know how it works",
        body: "The tuition page explains enrolling as homeschoolers and using California charter funds.",
        url: "https://www.bluehorizonstudio.org/tuition",
        readOn: "2026-11-23",
      },
      {
        title: "Pop-ups show learning in action",
        body: "The Outdoor Science Pop-Up at Champions Park gives families a feel for the school before it opens.",
        url: "https://www.bluehorizonstudio.org/calendar",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 58, url: "https://www.bluehorizonstudio.org/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Spark Your School",
        usedFor: "Founders Club enrollment",
        url: "https://www.bluehorizonstudio.org/the-founders-club",
      },
      {
        name: "Calendly",
        usedFor: "Info session and Q&A RSVPs",
        url: "https://www.bluehorizonstudio.org/calendar",
      },
    ],
    observations: [
      {
        area: "pay",
        gap: "The site gives two different seat deposits",
        saw: "The Tuition FAQ says a $750 prepayment secures a seat, applied to the May installment. The Founders Club page says the deposit is $3,800 (Standard) or $4,500 (Extended), applied to the first and final months.",
        impact: "A family ready to commit can't tell how much it takes to hold their child's spot.",
        source: "Blue Horizon, Tuition and The Founders Club",
        url: "https://www.bluehorizonstudio.org/the-founders-club",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-fees", "enrollment-checklist"],
          text: "One deposit amount per horizon, paid in the enrollment checklist and credited automatically to the right months.",
        },
      },
      {
        area: "pay",
        gap: "Charter families will pay from two places",
        saw: "Families enroll as homeschoolers, and many use California charter school funds to cover tuition completely or partially. The site doesn't say how a family's own share is billed.",
        impact: "A charter family can't see what their charter covers each month and what they'll still owe.",
        source: "Blue Horizon, Tuition and FAQ",
        url: "https://www.bluehorizonstudio.org/tuition",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing", "autopay"],
          text: "We'd set up each family's billing page to show the charter's share and their own, with autopay for their part.",
        },
      },
      {
        area: "find",
        gap: "One Studio Guide link opens a page not found",
        saw: "In the Tuition FAQ, \"You can download our full Studio Guide here\" opens a page not found. The \"2027 Tuition and Studio Guide\" link higher on the page opens the current guide.",
        impact: "A family who scrolls to the FAQ for the full breakdown hits a dead end.",
        source: "Blue Horizon, Tuition",
        url: "https://www.bluehorizonstudio.org/tuition",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "Monthly rates and what's included shown on the page itself, so there's one place to look.",
        },
      },
      {
        area: "updates",
        gap: "Past events still lead the calendar",
        saw: "The Calendar lists the December and January info sessions, then the November session, June's Watermelon Street Faire and two May Q&As that have already happened.",
        impact: "A family scanning for the next info session reads past dates mixed in with upcoming ones.",
        source: "Blue Horizon, Calendar",
        url: "https://www.bluehorizonstudio.org/calendar",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["calendar", "tour-self-booking"],
          text: "Upcoming sessions only, with families picking a seat from open slots and getting a reminder.",
        },
      },
      {
        area: "website",
        gap: "The home page is slow on a phone",
        saw: "Google PageSpeed scores the home page 58 out of 100 on mobile, and the page is about 3.8 MB.",
        impact: "A parent opening the site on a phone, say on a Bay Area commute, waits before it settles.",
        source: "Google PageSpeed Insights, mobile",
        url: "https://www.bluehorizonstudio.org/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and host the site for you, with images sized for phones.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "Blue Horizon",
    founder: {
      fullName: "Danielle Kendle",
      firstName: "Danielle",
      role: "Founder & Director",
      source: "Blue Horizon, About (and the linked public CV)",
      url: "https://www.bluehorizonstudio.org/about",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "On May 20, 2026, Blue Horizon held an Outdoor Science Pop-Up at Champions Park where students in grades 3–8 engineered and tested foam projectile launchers.",
        source: "Blue Horizon, Calendar (Outdoor Science Pop-Up)",
        url: "https://www.bluehorizonstudio.org/calendar",
        readOn: "2026-11-23",
      },
      {
        fact: "Danielle has 19 years of classroom experience specializing in middle school science, with a degree in Biology and a Master's in School Administration.",
        source: "Blue Horizon, About",
        url: "https://www.bluehorizonstudio.org/about",
        readOn: "2026-11-23",
      },
    ],
    hook: "On May 20, 2026, Blue Horizon held an Outdoor Science Pop-Up at Champions Park where students in grades 3–8 engineered and tested foam projectile launchers.",
    body: `Hi Danielle,

I loved seeing your calendar from May, with kids engineering foam launchers at Champions Park more than a year before Blue Horizon opens. What a nice way to show families what your afternoons will feel like.

We love seeing a school take shape like that. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Blue Horizon.

I'd love to hear how the Founders Club is coming together ahead of August.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Danielle, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "bluehorizon-f5n2",
    checkBeforeMailing: [
      "Find a mailing address: Blue Horizon has no physical location yet (the Founders Club page says deposits help finalize it), and the site lists only email and phone. Ask by email, or wait until a location is announced. Don't use a home address.",
      "No podcast or press about Danielle turned up; the hook is the school's own May pop-up event.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (charter share next to the Founders Club rate), and one easy question about filling the first 14 seats",
      subject: "My note about the foam launchers",
      body: `Hi Danielle,

My note should have reached you last week, about the foam launchers at Champions Park. What a fun first look at Blue Horizon!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at Blue Horizon from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Blue Horizon, where charter families see their charter's share and their own next to their Founders Club rate.

With 14 seats for August 2027, are you hoping to fill them by spring, or leave room for summer families?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her 19 years teaching middle school science, seen in the pop-up, then the letter's own question about the Founders Club",
      body: `Hi Danielle,

I can see your nineteen years of teaching middle school science all through Blue Horizon, from the foam launchers at Champions Park to a studio built for grades 3 to 8. Your future students are lucky!

How is the Founders Club coming together? A line or two would be lovely.

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Blue Horizon is, celebrating the science pop-up, no pitch",
      where: "Facebook (Blue Horizon Studio community, linked on the Contact page)",
      body: "Hi Danielle, I'm Julius from Sage Field, a small outdoor school in Round Rock. Kids testing foam launchers at Champions Park is such a fun first look at Blue Horizon. Cheering you on!",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, while she gets ready to open, with an easy way out and an earlier-or-later question",
      body: `Hi Danielle,

A 14-student cohort, open from 7am to 6pm, sounds like such a good place for kids to spend their days!

Sabrina and I would love 15 minutes with you, no slides. We'd swap stories about running a small school and walk you through your Blue Horizon version, from an info session RSVP to a charter family's first bill. If it isn't for you, we'd still be glad we met.

Would earlier or later in the week be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full Founders Club and the right home for Blue Horizon; the door stays open and their version stays ready",
      body: `Hi Danielle,

No more emails from me after this, just a wish for Blue Horizon: a full Founders Club, a home that feels just right, and a first August as fun as that day at Champions Park.

Thank you for bringing nineteen years of science teaching to a school of your own! If you ever want to compare notes, Sabrina and I are glad to, and your Blue Horizon version stays ready for launch.

Warmly,
Julius`,
    },
  ],
};
