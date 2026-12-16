import type { OutreachPlan } from "./types";

export const beaconOfHopeAcademyOutreach: OutreachPlan = {
  slug: "beacon-of-hope-academy",
  schoolName: "Beacon of Hope Academy",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Cassandra",
    role: "Founder and ESE Teacher (Cassandra Orozco)",
    source: "Beacon of Hope Academy Welcome Message, signed \"Cassandra Orozco, Founder and ESE Teacher\"",
  },
  angle:
    "One real question: the Enroll Now page's Apply Now button opens a Google Forms interest form (diagnosis, IEP, therapies), while the same page lists a $200 application fee and a $300 curriculum fee. How does a family get from that form to paying the fees?",
  facts: [
    {
      fact: "Now enrolling for 2026–2027: part-time (2–3 days a week) tuition is $9,350 and full-time (4–5 days) is $14,300, each with a non-refundable $200 application fee and $300 curriculum & technology fee",
      source: "Beacon of Hope Academy, Enroll Now",
      url: "https://www.beaconofhopeacademy.org/enroll-now",
      readOn: "2026-11-22",
    },
    {
      fact: "The Enroll Now page says to \"click the button below to access our interest form and secure your child's spot\"; Apply Now opens a Google Form titled \"BHA Microschool Interest Form\" that asks for the child's diagnosis, IEP, 504 or psychoeducational evaluation, and current therapies",
      source: "Beacon of Hope Academy, Enroll Now, and the BHA Microschool Interest Form (Google Forms)",
      url: "https://www.beaconofhopeacademy.org/enroll-now",
      readOn: "2026-11-22",
    },
    {
      fact: "Beacon of Hope is a faith-based special education center for students in K–5th grade in Greenacres, FL; the daily schedule runs 8:30 to 3:00 with a 10:15–11:15 block for occupational, speech-language or behavioral therapy, in person or by telehealth",
      source: "Beacon of Hope Academy, About Us and Our Daily Schedule",
      url: "https://www.beaconofhopeacademy.org/our-daily-schedule",
      readOn: "2026-11-22",
    },
    {
      fact: "Speech & language therapy and occupational therapy are offered through Presence, a teletherapy provider for PreK-12 schools",
      source: "Beacon of Hope Academy, Our Therapy Services",
      url: "https://www.beaconofhopeacademy.org/our-therapy-services",
      readOn: "2026-11-22",
    },
    {
      fact: "The Events page lists five events (Thanksgiving, Columbus Day, Online STEM Week, October Fall Fest, PTA Online Conferences) all dated Jul 12, 2035 at Ridgeview Middle School, San Francisco, with the description \"I'm an event description. Click here to open up the Event Editor\"",
      source: "Beacon of Hope Academy, Events",
      url: "https://www.beaconofhopeacademy.org/events",
      readOn: "2026-11-22",
    },
    {
      fact: "The home page says the K-5th grade learning center \"will be open in Greenacres, FL for the 2025-2026 school year\"",
      source: "Beacon of Hope Academy home page",
      url: "https://www.beaconofhopeacademy.org/",
      readOn: "2026-11-22",
    },
    {
      fact: "Google PageSpeed gave the home page a mobile score of 72; the main content took about 11.6 seconds to appear and the page loads about 2.3 MB",
      source: "Google PageSpeed Insights (mobile)",
      url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fwww.beaconofhopeacademy.org%2F",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "The CRM lists Beacon of Hope as a KaiPod partner, and the home page shows a KaiPod Catalyst logo. KaiPod may give them tools; check before pitching replacements.",
    "The Enroll Now page has an invisible link to beaconofhopeacademy.classreach.com/Apply (it was behind a Cloudflare check, so we couldn't read it). They may already take applications in ClassReach; if so, adjust the apply gap and the first email's question.",
    "Florida families of children with special needs often pay with Step Up's FES-UA scholarship, but the site doesn't mention it. Don't raise scholarships unless Cassandra does.",
    "Instagram (@beaconhopeacademy) and Facebook are linked from the site but weren't opened; check one is active before the social step.",
  ],
  snapshot: {
    token: "2Wn5UO-24DFRaO5Lg6SxUw",
    preparedOn: "2026-11-22",
    summary:
      "We read all 19 pages of beaconofhopeacademy.org on Nov 22, 2026, plus the Apply Now interest form.",
    strengths: [
      {
        title: "Tuition and fees are on one page",
        body: "Part-time and full-time prices and both fees are listed on Enroll Now.",
        url: "https://www.beaconofhopeacademy.org/enroll-now",
        readOn: "2026-11-22",
      },
      {
        title: "Therapy is built into the day",
        body: "A daily 10:15 block for occupational, speech or behavioral therapy shows parents how their child will be supported.",
        url: "https://www.beaconofhopeacademy.org/our-daily-schedule",
        readOn: "2026-11-22",
      },
      {
        title: "Cassandra's welcome sets the tone",
        body: "Her message about a career serving students with special needs tells families who will care for their child.",
        url: "https://www.beaconofhopeacademy.org/welcome-message",
        readOn: "2026-11-22",
      },
    ],
    pageSpeed: { mobileScore: 72, url: "https://www.beaconofhopeacademy.org/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Google Forms",
        usedFor: "Microschool interest form (the Apply Now button)",
        url: "https://www.beaconofhopeacademy.org/enroll-now",
      },
      {
        name: "Wix contact form",
        usedFor: "Questions about programs and admissions",
        url: "https://www.beaconofhopeacademy.org/contact-us",
      },
    ],
    observations: [
      {
        area: "apply",
        gap: "Apply Now opens an interest form, not an application",
        saw: "The Enroll Now page says to \"click the button below to access our interest form and secure your child's spot\". Apply Now opens a Google Form, the \"BHA Microschool Interest Form\", which asks about the child's diagnosis, IEP or 504, therapies and goals. The page lists a $200 application fee but doesn't say when or how it's paid.",
        impact: "A family can send the form believing their spot is held, without seeing what comes next or when the $200 fee is due.",
        source: "Beacon of Hope Academy, Enroll Now, and the BHA Microschool Interest Form",
        url: "https://www.beaconofhopeacademy.org/enroll-now",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "Families apply on the site with the same questions about IEPs and therapies, can save and come back, and every application lands in one admin inbox with its status.",
        },
      },
      {
        area: "tour",
        gap: "There's no way to book a visit",
        saw: "The Book Online page says \"Nothing to book right now. Check back soon.\" The Contact page offers a form and an email address, and the Learning Center page asks families to contact the school for more information.",
        impact: "A parent who wants to see the learning center has to write in and wait for a reply before anything is on the calendar.",
        source: "Beacon of Hope Academy, Book Online and Contact Us",
        url: "https://www.beaconofhopeacademy.org/book-online",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking", "admissions-pipeline"],
          text: "Families pick a visit time from the slots you open, right after their inquiry, and the visit shows up on that family's record.",
        },
      },
      {
        area: "pay",
        gap: "Tuition is listed, but not how families pay it",
        saw: "The Enroll Now page lists part-time tuition at $9,350 and full-time at $14,300, plus non-refundable $200 application and $300 curriculum & technology fees. It doesn't say when tuition is due, whether it can be paid monthly, or how to pay.",
        impact: "Families weighing a $14,300 year have to ask before they can plan for it.",
        source: "Beacon of Hope Academy, Enroll Now",
        url: "https://www.beaconofhopeacademy.org/enroll-now",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["parent-plan-choice", "parent-billing", "autopay", "card-and-ach"],
          text: "Families choose pay-in-full or monthly, set up autopay by card or bank, and see every invoice and payment on their own billing page.",
        },
      },
      {
        area: "enroll",
        gap: "The site doesn't say what enrollment involves",
        saw: "After the interest form, the site doesn't describe the next steps: no enrollment agreement, forms or checklist are mentioned, and the fees are listed without a due date.",
        impact: "Families can't see ahead of time what they'll be asked to sign or pay to hold a spot.",
        source: "Beacon of Hope Academy, Enroll Now",
        url: "https://www.beaconofhopeacademy.org/enroll-now",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: sign the enrollment agreement and pay the application and curriculum fees online, with reminders until it's done.",
        },
      },
      {
        area: "updates",
        gap: "The Events page still shows sample events",
        saw: "The Events page lists Thanksgiving, Columbus Day, Online STEM Week, October Fall Fest and PTA Online Conferences, all on Jul 12, 2035 at Ridgeview Middle School in San Francisco, each with the text \"I'm an event description. Click here to open up the Event Editor\".",
        impact: "A parent looking for school dates finds placeholders instead, so real dates have to reach them some other way.",
        source: "Beacon of Hope Academy, Events",
        url: "https://www.beaconofhopeacademy.org/events",
        readOn: "2026-11-22",
        fix: {
          label: "set_up",
          capabilities: ["calendar", "parent-portal", "mobile-app"],
          text: "School dates live on one calendar in each family's login, on the web and the iPhone app, updated in one place.",
        },
      },
      {
        area: "website",
        gap: "The home page still talks about 2025–2026",
        saw: "The home page says the learning center \"will be open in Greenacres, FL for the 2025-2026 school year\", while the Enroll Now page is enrolling for 2026–2027.",
        impact: "A family landing on the home page may wonder whether the center has opened yet.",
        source: "Beacon of Hope Academy home page",
        url: "https://www.beaconofhopeacademy.org/",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and look after the site for you, with the school year and dates kept current.",
        },
      },
      {
        area: "website",
        gap: "The home page takes about 11 seconds to fill in on a phone",
        saw: "Google PageSpeed gave the home page a mobile score of 72. The main content took about 11.6 seconds to appear, and the page loads about 2.3 MB.",
        impact: "A parent opening the site from a phone waits before seeing what the school offers.",
        source: "Google PageSpeed Insights (mobile)",
        url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fwww.beaconofhopeacademy.org%2F",
        readOn: "2026-11-22",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and host the site for you, with images sized for phones.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Beacon of Hope",
    founder: {
      fullName: "Cassandra Orozco",
      firstName: "Cassandra",
      role: "Founder and ESE Teacher",
      source: "Beacon of Hope Academy, Welcome Message",
      url: "https://www.beaconofhopeacademy.org/welcome-message",
    },
    mailTo: {
      lines: ["Cassandra Orozco", "Beacon of Hope Academy", "6383 10th Ave. N., Suite A", "Greenacres, FL 33463"],
      source: "Beacon of Hope Academy, Contact Us (\"Visit us: 6383 10th Ave. N, Suite A, Greenacres FL, 33463\")",
      url: "https://www.beaconofhopeacademy.org/contact-us",
    },
    founderFacts: [
      {
        fact: "On the LiberatED Podcast (episode 322, \"Pre-launch plans: A former special education teacher prepares to open a new school\", June 17, 2025), Cassandra talked about opening Beacon of Hope, a faith-based microschool for K–5 students with special needs, before its first fall.",
        source: "LiberatED Podcast, Apple Podcasts episode page",
        url: "https://podcasts.apple.com/us/podcast/pre-launch-plans-a-former-special-education-teacher/id1608978473?i=1000713243528",
        readOn: "2026-11-22",
      },
      {
        fact: "In her Welcome Message, Cassandra writes that she has dedicated her career to serving students with special needs, and that Beacon of Hope is a place where students can feel safe, supported and encouraged to reach their full potential.",
        source: "Beacon of Hope Academy, Welcome Message",
        url: "https://www.beaconofhopeacademy.org/welcome-message",
        readOn: "2026-11-22",
      },
      {
        fact: "Beacon of Hope's daily schedule sets aside 10:15 to 11:15 each morning for occupational, speech-language or behavioral therapy, in person or by telehealth.",
        source: "Beacon of Hope Academy, Our Daily Schedule",
        url: "https://www.beaconofhopeacademy.org/our-daily-schedule",
        readOn: "2026-11-22",
      },
    ],
    hook: "On the LiberatED Podcast (episode 322, \"Pre-launch plans: A former special education teacher prepares to open a new school\", June 17, 2025), Cassandra talked about opening Beacon of Hope, a faith-based microschool for K–5 students with special needs, before its first fall.",
    body: `Hi Cassandra,

I saw your LiberatED interview from June 2025, recorded before Beacon of Hope's first fall, about building a faith-based school for K–5 students with special needs. I loved that therapy sits right in the middle of your school day.

Schools built that thoughtfully are why I wanted to write. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Beacon of Hope.

I'd love to hear how opening compared with your plans.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Cassandra, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "beacon-q7m3",
    checkBeforeMailing: [
      "Listen to the LiberatED episode (24 min) before mailing: the letter is written from the episode page's description, which says the school was set to open in fall 2025 in Lake Worth.",
      "Confirm the learning center opened: the home page still says it \"will be open\" for 2025-2026, while Enroll Now is enrolling for 2026-2027. If it hasn't opened yet, change the ask to how the plans are going.",
      "The address is the learning center's published suite address from the Contact page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (each family's application, IEP details and fees in one place), and one easy timing question",
      subject: "My note about your LiberatED interview",
      body: `Hi Cassandra,

I hope my handwritten note about your LiberatED interview reached Greenacres safely. Therapy right in the middle of the school day is such a caring idea!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at your enrollment from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Beacon of Hope, which brings each family's application, IEP details, agreement and fees into one place you can check between lessons.

Are next year's families already reaching out, or does that pick up in spring?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her welcome message and the daily therapy hour, then a friendly question about why she built therapy into the day",
      body: `Hi Cassandra,

Your welcome message stayed with me, especially the hope that every student feels safe, supported and encouraged to reach their full potential. That 10:15 therapy hour shows you mean every word!

What led you to build therapy into the school day itself?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Beacon of Hope posts, celebrating the therapy hour, no pitch",
      where: "Instagram (@beaconhopeacademy, linked from the site) or Facebook",
      body: "Hi Cassandra, I'm Julius from Sage Field, a small outdoor school in Round Rock, Texas. A therapy hour built into every school day is such a caring idea. Cheering Beacon of Hope on.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, with an easy way out and a before-or-after-school question built on her 8:30 to 3:00 day",
      body: `Hi Cassandra,

From a pre-launch interview on LiberatED to a school now enrolling for 2026–2027. What a journey!

Sabrina and I would love 15 minutes with you, no slides. We'd swap stories about running a small school and walk you through the Beacon of Hope version, from a family's application to their first payment. If it isn't for you, we'd still be glad we met.

Would before 8:30 or after 3:00 be easier, around your school day?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish in the words of her own welcome message; the door stays open",
      body: `Hi Cassandra,

My wish for Beacon of Hope is a simple one: that every child who walks in feels what your welcome message promises, safe, supported and encouraged.

Thank you for giving your career to students with special needs! If you'd ever like to compare notes, Sabrina and I are a reply away, and your Beacon of Hope version stays ready.

Warmly,
Julius`,
    },
  ],
};
