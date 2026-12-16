import type { OutreachPlan } from "./types";

export const brightMindsFutureLeadersOutreach: OutreachPlan = {
  slug: "bright-minds-future-leaders",
  schoolName: "Bright Minds Future Leaders",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Angela",
    role: "Founder & Certified Teacher (Angela Gilmer)",
    source: "Bright Minds About page (\"Meet Founder Angela Gilmer\") and Home",
  },
  angle:
    "One real question: families can pay yearly, monthly over 12 months or every two weeks, in cash or by card with a fee, plus a separate curriculum fee and testing fee, while Angela teaches all day. How does she keep track of who's on which plan?",
  facts: [
    {
      fact: "The FAQ says there is no formal financial aid, but Angela works out custom payment arrangements with families because she would rather make it work than turn a child away",
      source: "Bright Minds, FAQ (Tuition & Fees)",
      url: "https://brightmindsfutureleaders.com/faq",
      readOn: "2026-12-10",
    },
    {
      fact: "The approach page lists Outdoor Learning: nature exploration, gardening and physical activities",
      source: "Bright Minds, Our Approach",
      url: "https://brightmindsfutureleaders.com/approach",
      readOn: "2026-12-10",
    },
    {
      fact: "Angela's About page says what matters most to her is relationships, and that in a small setting she knows every child personally",
      source: "Bright Minds, About",
      url: "https://brightmindsfutureleaders.com/about",
      readOn: "2026-12-10",
    },
    {
      fact: "Bright Minds Future Leaders is a K–5 private micro school in New Caney, Texas, with classes of 12 or fewer, ability-based learning and a year-round calendar, founded by certified teacher Angela Gilmer; it is now enrolling for Fall 2026 with a few seats per grade",
      source: "Bright Minds, Home and FAQ",
      url: "https://brightmindsfutureleaders.com/",
      readOn: "2026-11-23",
    },
    {
      fact: "The FAQ asks families to contact the school for tuition; a separate curriculum fee and a testing fee for the placement session are charged on top. Payment can be yearly, monthly over 12 months or biweekly, in cash or by credit card with a processing fee",
      source: "Bright Minds, FAQ (Tuition & Fees)",
      url: "https://brightmindsfutureleaders.com/faq",
      readOn: "2026-11-23",
    },
    {
      fact: "Getting started is a tour (booked online or by phone, before or after school), then a separate one-on-one placement session with a testing fee, then the application",
      source: "Bright Minds, FAQ (Enrollment & Admissions)",
      url: "https://brightmindsfutureleaders.com/faq",
      readOn: "2026-11-23",
    },
    {
      fact: "The \"Download Parent Packet\" button opens a form asking for name, email and phone (with consent to SMS) before the packet can be viewed",
      source: "Bright Minds, Parent Packet intake page",
      url: "https://book.brightmindsfutureleaders.com/parent-packet-intake",
      readOn: "2026-11-23",
    },
    {
      fact: "Angela has 30+ years of teaching, an M.Ed. from the University of Houston, ESL and GT certification, and ended her public school career in New Caney ISD, the community she has called home her whole life",
      source: "Bright Minds, About",
      url: "https://brightmindsfutureleaders.com/about",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Crafted sequence (Dec 12): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Dec 2026 crafted sequence: send the first email by Dec 16 so follow-1 lands before winter break. Follow-2 (day 16) and the close (day 25) assume early-to-mid January and open with new-year or new-semester lines; reword them if the first email goes later.",
    "Crafted sequence: the site still says \"Now enrolling for Fall 2026\" (unchanged since June 24); never mention it, and never wish for Fall 2026 enrollment.",
    "We'd build: An ordered waitlist with automatic offers.",
    "Bright Minds is a one-teacher school (Angela is founder and teacher), so keep the pitch about saving her time.",
    "The site doesn't mention TEFA; the plan doesn't raise it.",
  ],
  snapshot: {
    token: "1ld3lZJQdGyLQroQ7SOcMQ",
    preparedOn: "2026-11-23",
    summary:
      "We read 28 pages of brightmindsfutureleaders.com on Nov 23, 2026, plus the tour, application and parent packet pages.",
    strengths: [
      {
        title: "Families can book a tour online",
        body: "The FAQ says tours can be booked online or by phone, before or after school.",
        url: "https://brightmindsfutureleaders.com/faq",
        readOn: "2026-11-23",
      },
      {
        title: "Flexible ways to pay",
        body: "Yearly, monthly over 12 months or biweekly payments are all offered.",
        url: "https://brightmindsfutureleaders.com/faq",
        readOn: "2026-11-23",
      },
      {
        title: "Angela's story builds trust",
        body: "Her 30+ years of teaching and roots in New Caney are on the About page.",
        url: "https://brightmindsfutureleaders.com/about",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 65, url: "https://brightmindsfutureleaders.com/", checkedOn: "2026-11-23" },
    observations: [
      {
        area: "find",
        gap: "Tuition and fees aren't on the site",
        saw: "The FAQ says \"Please contact us for current tuition rates\". It describes a separate curriculum fee and a testing fee for the placement session, without amounts.",
        impact: "A family comparing schools can't see what Bright Minds costs, or what the extra fees add, before a call.",
        source: "Bright Minds, FAQ",
        url: "https://brightmindsfutureleaders.com/faq",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tuition-rate-plans", "website-service"],
          text: "Tuition, the curriculum fee and the testing fee shown on the site and set up once, so bills always match.",
        },
      },
      {
        area: "pay",
        gap: "Families pay in cash or by card with a fee",
        saw: "Families choose yearly, monthly over 12 months or biweekly payments, and pay in cash or by credit card with a processing fee. The site doesn't mention bank transfer or autopay.",
        impact: "A biweekly family pays 26 times a year by cash or with a card fee each time, and has no balance to check.",
        source: "Bright Minds, FAQ (What payment options are available?)",
        url: "https://brightmindsfutureleaders.com/faq",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "card-and-ach", "autopay"],
          text: "Families pick a plan, see their balance, and pay by card or bank automatically on schedule.",
        },
      },
      {
        area: "find",
        gap: "The Parent Packet asks for details first",
        saw: "\"Download Parent Packet\" opens a form asking for name, email and phone, with consent to text messages, before the packet can be viewed.",
        impact: "A family that just wants to read the basics has to sign up for texts first.",
        source: "Bright Minds, Parent Packet intake page",
        url: "https://book.brightmindsfutureleaders.com/parent-packet-intake",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "The packet's key details on the site itself, with sign-ups saved for families who want to talk.",
        },
      },
      {
        area: "enroll",
        gap: "Which grades have seats isn't shown",
        saw: "The home page says there are only a few seats per grade for Fall 2026, and the FAQ says families are contacted in order from a waitlist when spots open.",
        impact: "A family can't see whether their child's grade is open, or where they are on the waitlist.",
        source: "Bright Minds, Home and FAQ",
        url: "https://brightmindsfutureleaders.com/faq",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["programs-capacity", "waitlist-queue"],
          text: "Each grade marked Open, Waitlist or Full, and an ordered waitlist we'd set up with you that offers seats in turn.",
        },
      },
      {
        area: "website",
        gap: "The home page is slow on a phone",
        saw: "Google PageSpeed scores the home page 65 out of 100 on mobile. The main content takes about 15 seconds to appear.",
        impact: "A parent opening the site on a phone waits a long time before seeing anything.",
        source: "Google PageSpeed Insights, mobile",
        url: "https://brightmindsfutureleaders.com/",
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
    shortSchoolName: "Bright Minds",
    founder: {
      fullName: "Angela Gilmer",
      firstName: "Angela",
      role: "Founder & Certified Teacher",
      source: "Bright Minds, About",
      url: "https://brightmindsfutureleaders.com/about",
    },
    mailTo: {
      lines: ["Angela Gilmer", "Bright Minds Future Leaders", "22893 Antique Ln", "New Caney, TX 77357"],
      source: "Bright Minds Contact page and FAQ (\"We're at 22893 Antique Ln, New Caney, TX 77357\")",
      url: "https://brightmindsfutureleaders.com/contact",
    },
    founderFacts: [
      {
        fact: "Angela taught for 30+ years across several districts, ending her public school career in New Caney ISD, then founded Bright Minds in the same community.",
        source: "Bright Minds, About",
        url: "https://brightmindsfutureleaders.com/about",
        readOn: "2026-11-23",
      },
      {
        fact: "Angela says she founded Bright Minds after watching talented teachers struggle to meet individual needs with 25–30 students at once.",
        source: "Bright Minds, About (Why I Started This School)",
        url: "https://brightmindsfutureleaders.com/about",
        readOn: "2026-11-23",
      },
    ],
    hook: "Angela taught for 30+ years across several districts, ending her public school career in New Caney ISD, then founded Bright Minds in the same community.",
    body: `Hi Angela,

After more than 30 years of teaching, finishing in New Caney ISD, you opened Bright Minds in the same community, with classes of 12 instead of 30. I loved that, and how much local families trust you.

I know how much that takes. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Bright Minds.

I'd love to hear what's surprised you most about running the school and teaching in it.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Angela, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "brightminds-q8d3",
    checkBeforeMailing: [
      "The address is the one the school publishes for visits (Contact and FAQ). It's on a quiet street; a LoopNet property record exists for it, but confirm it isn't a home before mailing.",
      "No podcast or press about Angela turned up; the hook is from her About page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (what it takes off her plate while she teaches), and one question about next year's classes",
      subject: "My note from Round Rock",
      body: `Hi Angela,

You should have a handwritten note from me by now. A teacher who gives 30 years to New Caney and then opens a school there is someone I had to write to!

My fiancée Sabrina and I run Sage Field, a small outdoor school in Round Rock, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at Bright Minds from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for you, which handles tour requests, enrollment and your tuition plans with autopay, so families aren't waiting on you while you teach.

How are next year's classes of 12 filling up?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her FAQ line about payment arrangements, then the letter's own question about what's surprised her",
      body: `Hi Angela,

Your FAQ says you'd rather work out a payment arrangement than turn a child away. I read that line twice, and it made my day! It's the kind of thing families remember long after their kids have moved on.

In my note I asked what's surprised you most about running the school while teaching in it. I'd love to hear, even in a line.

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Bright Minds is, with no pitch",
      where: "Facebook (Bright Minds Future Leaders)",
      body: "Hi Angela, I'm Julius from Sage Field, a small outdoor school in Round Rock. A classroom of 12 where every child is known is such a gift to New Caney. Cheering you on!",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 16,
      purpose: "After the holidays: the outdoor-learning link (her approach page), then 15 minutes with Julius and Sabrina, no slides; before or after school, like her tours",
      body: `Hi Angela,

Happy new year to you and your Bright Minds families! Your approach page lists nature exploration and gardening, and since Sabrina and I run an outdoor school, it felt like home.

We'd love 15 minutes with you, no slides, to trade stories about running a small Texas school and walk you through the Bright Minds version, from a tour request to the first tuition payment. If it isn't for you, we'll still be glad we met.

Would before school or after school work better?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 25,
      purpose: "A goodbye wish for spring tours, in her own value of knowing every child; the door stays open",
      body: `Hi Angela,

I'll leave you to the spring with a wish: that every family who tours finds what you've built, a classroom where each child is known by name.

Thank you for the years you've given New Caney's kids, in the district and now at Bright Minds. I'm rooting for you! If you ever want to compare notes, Sabrina and I are a reply away, and your Bright Minds version stays ready.

Warmly,
Julius`,
    },
  ],
};
