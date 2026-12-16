import type { OutreachPlan } from "./types";

export const wildHeartsAdventureOutreach: OutreachPlan = {
  slug: "wild-hearts-adventure",
  schoolName: "Wild Hearts Adventure Co.",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Cara",
    role: "Director of Operations",
    source: "Wild Hearts about page (Cara Weeks, Director of Operations)",
  },
  angle: "Re-contact with a snapshot: shop-checkout applications, charter funds and a shared Family Info password",
  priorContact: {
    when: "July",
    what: "A hand-sent first email with a link to the Wild Hearts MudKitchen demo",
  },
  facts: [
    {
      fact: "Main Program meets twice weekly, 9:30–2:30, at $350 a month, with a one-day option at $200 a month; applying is a shop product with Add to Cart and checkout",
      source: "Wild Hearts application",
      url: "https://wildheartsadventure.co/product/application/",
      readOn: "2026-11-22",
    },
    {
      fact: "Accepts charter school enrichment funds for tuition",
      source: "Wild Hearts homepage",
      url: "https://wildheartsadventure.co/",
      readOn: "2026-11-19",
    },
    {
      fact: "Application fee is $40 per student or $75 per family; core program meets twice weekly, late August to May",
      source: "Wild Hearts homepage",
      url: "https://wildheartsadventure.co/",
      readOn: "2026-11-19",
    },
    {
      fact: "Afternoon classes run weekly at $60 a month per class",
      source: "Wild Hearts afternoon class registration",
      url: "https://wildheartsadventure.co/product/afternoon-class-reg/",
      readOn: "2026-11-19",
    },
    {
      fact: "The Family Info page is password-protected",
      source: "Wild Hearts Family Info",
      url: "https://wildheartsadventure.co/family-info/",
      readOn: "2026-11-19",
    },
    {
      fact: "Projects include woodworking, cooking, mechanics and homesteading; Cara Weeks is Director of Operations",
      source: "Wild Hearts about page",
      url: "https://wildheartsadventure.co/about/",
      readOn: "2026-11-19",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in July (the first email says so).",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
    "We'd build: Monthly billing for clubs, after-care or add-on classes",
    "Confirm Rooted Meadows opened on MudKitchen before sending follow-up 2.",
    "If Cara replies, answer her yourself; logging her reply stops the sequence.",
  ],
  snapshot: {
    token: "VZhnWICb5flDSfQaDeziCQ",
    preparedOn: "2026-12-01",
    summary: "We read 60 pages of wildheartsadventure.co on Dec 1, 2026, including every enrollment and release form.",
    strengths: [
      {
        title: "Affordable monthly tuition",
        body: "$350 a month for the two-day program, or $200 for one day.",
        url: "https://wildheartsadventure.co/product/application/",
        readOn: "2026-12-01",
      },
      {
        title: "Charter families are welcome",
        body: "Wild Hearts accepts charter enrichment funds for tuition.",
        url: "https://wildheartsadventure.co/",
        readOn: "2026-12-01",
      },
      {
        title: "Hands-on projects kids love",
        body: "Woodworking, cooking, mechanics and homesteading.",
        url: "https://wildheartsadventure.co/about/",
        readOn: "2026-12-01",
      },
    ],
    toolStack: [
      { name: "Shop checkout", usedFor: "Application fee, classes and other payments", url: "https://wildheartsadventure.co/product/application/" },
      { name: "Monthly invoices", usedFor: "Tuition, September to May", url: "https://wildheartsadventure.co/enrollment-form/" },
      { name: "Google Forms", usedFor: "Contact form", url: "https://wildheartsadventure.co/contact/" },
    ],
    observations: [
      {
        area: "find",
        gap: "Program options are a picture",
        saw: "The homepage and Program Options page show the programs as an image. Prices ($350 or $200 a month) only appear on the Application product page.",
        impact: "A parent on a phone, or searching for \"Visalia microschool price\", can't find what a program costs without starting an application.",
        source: "Wild Hearts Program Options",
        url: "https://wildheartsadventure.co/program-options/",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "On the site we build for you, each program shows its days, hours and monthly price as text.",
        },
      },
      {
        area: "tour",
        gap: "No way to book a visit",
        saw: "There's no visit booking on the site. Families use the contact form, email or phone. The address also differs between pages (Avenue 296 and Ave 298).",
        impact: "Interested families have to wait for a reply to see the program, and may head to the wrong address.",
        source: "Wild Hearts Contact",
        url: "https://wildheartsadventure.co/contact/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "Families book a visit from the times you open, with the address and a reminder in their confirmation.",
        },
      },
      {
        area: "apply",
        gap: "Applying works like a shop checkout",
        saw: "Families fill in the application, add it to the cart for each child, use coupon codes for family pricing, then pay the $40 or $75 fee. Status comes by email within 2 weeks.",
        impact: "Families with two or more children repeat the steps and hunt for the right code, and you match payments to applications yourself.",
        source: "Wild Hearts Application",
        url: "https://wildheartsadventure.co/product/application/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["online-application", "application-fee", "admissions-pipeline"],
          text: "One application covers every child, takes the family fee automatically, and lands in your admin inbox with its status.",
        },
      },
      {
        area: "enroll",
        gap: "Up to five forms after applying, one link goes nowhere",
        saw: "After applying, families fill in the Enrollment form (5 steps) or the True North form, a Release form, a Cell Phone agreement and a Learner Details form. The Learner Details link returns a 404.",
        impact: "Families can't finish enrolling without emailing you, and you check five places to see who's done.",
        source: "Wild Hearts Registration Forms",
        url: "https://wildheartsadventure.co/registration-forms/",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements"],
          text: "Every form, release and agreement sits in one checklist per child, signed online, with your view of who still has steps left.",
        },
      },
      {
        area: "pay",
        gap: "Monthly invoices with two different late-fee dates",
        saw: "Tuition is 8 monthly invoices (September to May, no December), due the last day of the month before. The late fee is $30 after the 15th on one form and after the 10th on the True North form.",
        impact: "Families aren't sure when a payment is late, and you send and chase eight invoices per family each year.",
        source: "Wild Hearts Enrollment Form",
        url: "https://wildheartsadventure.co/enrollment-form/",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["parent-billing", "autopay", "card-and-ach"],
          text: "Each month is charged by autopay from the family's card or bank, and they see every invoice and receipt in one place.",
        },
      },
      {
        area: "pay",
        gap: "Charter funds and family payments are tracked apart",
        saw: "Families can pay with Heartland, Monarch River, Yosemite Valley or ERCLC funds, and anything the charter doesn't cover is the family's to pay. The list of charters differs across pages.",
        impact: "Each family's bill is split between a charter and the family, and both sides are reconciled by hand.",
        source: "Wild Hearts Enrollment Form",
        url: "https://wildheartsadventure.co/enrollment-form/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing"],
          text: "We'd set up billing that records each charter's share per family, so families only see and pay their part.",
        },
      },
      {
        area: "updates",
        gap: "One shared password and last year's calendar",
        saw: "Family Info is behind one password for everyone, and the Calendar page shows four images of the 2025–2026 calendar.",
        impact: "Families can't look up 2026–27 dates, and the shared password can't be taken back from a family who leaves.",
        source: "Wild Hearts Calendar",
        url: "https://wildheartsadventure.co/calendar/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["parent-portal", "calendar", "mobile-app"],
          text: "Each family gets their own login to the parent portal and app, with this year's calendar inside.",
        },
      },
      {
        area: "website",
        gap: "Afternoon classes show a start date that's passed",
        saw: "The afternoon class page says \"Classes begin Thursday, Sept. 3rd!\" and lists $60 a month per class, while the product price shows $0.00.",
        impact: "Parents can't tell if they can still join or what they'll be charged, and each class is billed outside tuition.",
        source: "Wild Hearts Afternoon Classes",
        url: "https://wildheartsadventure.co/product/afternoon-class-reg/",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["website-service", "class-billing"],
          text: "Class pages stay current, and we'd set up monthly class billing on the same account as tuition.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Wild Hearts",
    founder: {
      fullName: "Roekmini Pullom",
      firstName: "Roekmini",
      role: "Founder & Executive Director",
      source: "Wild Hearts About page (\"Roekmini Pullom, Founder & Executive Director\"); the staff pages call her the director",
      url: "https://wildheartsadventure.co/about/",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "Roekmini wrote on the Wild Hearts staff page that she started Wild Hearts Adventure Co. and is its director, and that she also started a similar learning community in San Diego years ago that is still running strong.",
        source: "Wild Hearts Visalia Location Staff page (Ms. Roekmini's introduction)",
        url: "https://wildheartsadventure.co/visalia-location-staff/",
        readOn: "2026-11-22",
      },
      {
        fact: "The About page calls Roekmini Pullom the founder and creative force behind Wild Hearts, a credentialed teacher with a master's degree in education.",
        source: "Wild Hearts About page",
        url: "https://wildheartsadventure.co/about/",
        readOn: "2026-11-22",
      },
      {
        fact: "Wild Hearts runs in two places, Visalia and Selma, each with its own staff page.",
        source: "Wild Hearts Selma Location Staff page",
        url: "https://wildheartsadventure.co/selma-staff/",
        readOn: "2026-11-22",
      },
    ],
    hook: "Roekmini wrote on the Wild Hearts staff page that she started Wild Hearts Adventure Co. and is its director, and that she also started a similar learning community in San Diego years ago that is still running strong.",
    body: `Hi Roekmini,

I read your note on the Wild Hearts staff page and loved it. You started a learning community in San Diego years ago that's still running, and now Wild Hearts runs in Visalia and Selma.

Running a small school ourselves, I know how much that takes. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Wild Hearts.

I'd love to hear what you did differently the second time around.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Roekmini, a note from a microschool in Round Rock, Texas. J",
    shortCode: "wildhearts-2o8h",
    checkBeforeMailing: [
      "Find a mailing address: the home page footer and Contact page list only the Visalia address on Avenue 296, which looks like a rural home, so it isn't stored here. The Selma location has no published address. Check Google Maps, the California private school directory or the Wild Hearts Facebook About tab for a business address or PO box.",
      "The letter goes to Roekmini Pullom (founder and director); the email sequence goes to Cara Weeks, Director of Operations, and its first email says the note went to Roekmini. Confirm that split, or switch the emails to Roekmini.",
      "Roekmini's staff-page introduction is undated: confirm she still runs Wild Hearts and that the San Diego community line is still on the page.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot only (no mention of July), and one easy question about how families choose between Visalia and Selma",
      subject: "My note to Wild Hearts",
      body: `Hi Cara,

Last week I mailed Roekmini a handwritten note about Wild Hearts in Visalia and Selma. Starting a second learning community, after the one in San Diego that's still running strong, is so inspiring! I'm Julius. My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it.

I put together a one-page look at Wild Hearts from a parent's side, starting with what you already do well: {snapshot link}

Do most families pick Visalia or Selma by where they live, or by the program?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: the hands-on projects, then an easy, friendly question about what the kids love",
      body: `Hi Cara,

Woodworking, cooking, mechanics and homesteading, all in one program! That's the kind of week kids remember.

Which project do the kids talk about most at pickup?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello on Facebook about the woodworking and homesteading, no pitch",
      where: "Facebook (facebook.com/WildHeartsAdventureCo)",
      body: "Hi Cara, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. The woodworking and homesteading projects at Wild Hearts look great.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "15 minutes with Julius and Sabrina (Roekmini welcome), no slides: swap notes and walk through the Wild Hearts version, with an easy way out and a before-or-after-program question",
      body: `Hi Cara,

Two places, Visalia and Selma, each with its own staff. That's a lot of wild hearts!

Sabrina and I would love 15 minutes with you, no slides, with Roekmini too if she'd like. We'd swap stories about running a small school and walk you through the Wild Hearts version, from an application to a charter family's monthly bill. If it isn't for you, we'd still be glad we met.

Would you rather talk before the program starts at 9:30 or after it ends at 2:30?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for a full year in Visalia and Selma and a run as long as Roekmini's San Diego community; the door stays open",
      body: `Hi Cara,

Wishing Wild Hearts a full year in both Visalia and Selma, and a run as long and strong as Roekmini's community in San Diego.

Thank you for keeping it all running as Director of Operations. I'm rooting for you both! If you ever want to compare notes, Sabrina and I are a reply away, and your Wild Hearts version stays ready.

Warmly,
Julius`,
    },
  ],
};
