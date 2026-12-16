import type { OutreachPlan } from "./types";

export const creationAcresOutreach: OutreachPlan = {
  slug: "creation-acres",
  schoolName: "Creation Acres Montessori",
  researchedAt: "2026-11-22",
  recipient: {
    firstName: "Jasmine",
    role: "Head of School and founder",
    source: "Creation Acres Meet the Team page (Jasmine W., Head of School & Adolescent Guide, founded Creation Acres)",
  },
  angle: "Re-contact with a snapshot: Opportunity Scholarship families pay from two places, NCSEAA and the family",
  priorContact: {
    when: "July",
    what: "A hand-sent first email with a link to the Creation Acres MudKitchen demo",
  },
  facts: [
    {
      fact: "Registered NCSEAA Direct Payment School: families can use the NC Opportunity Scholarship for the microschool and the hybrid; the scholarship may not cover full tuition",
      source: "Creation Acres Opportunity Scholarship page",
      url: "https://www.creationacres.com/admissions/opportunity-scholarship",
      readOn: "2026-11-22",
    },
    {
      fact: "2027–28 full-time tuition runs from $11,190 (ages 3–6, 4 days) to $15,200 (ages 12–18, 5 days)",
      source: "Creation Acres Tuition & Financial Aid",
      url: "https://www.creationacres.com/admissions/tuition-financial-aid",
      readOn: "2026-11-22",
    },
    {
      fact: "2027–28 applications are open (priority deadline Jan 1, 2027): information request and call, application with a $75 fee, parent interview, assessment, trial day, decision; accepted families have 10 days for a registration form, a $150 family fee and a $750 deposit per child",
      source: "Creation Acres Admissions",
      url: "https://www.creationacres.com/admissions",
      readOn: "2026-11-22",
    },
    {
      fact: "The information request form runs on Playground; the microschool and hybrid applications are Jotforms that take the fee by card",
      source: "Creation Acres Request Information and Admissions pages",
      url: "https://www.creationacres.com/admissions/request-information",
      readOn: "2026-11-22",
    },
    {
      fact: "ESA+ provider",
      source: "Creation Acres FAQs",
      url: "https://www.creationacres.com/about/faqs",
      readOn: "2026-11-22",
    },
    {
      fact: "Each family contributes service hours (20 during the school year and 5 in summer for full-time families); a list of opportunities is sent out periodically",
      source: "Creation Acres Family Commitment",
      url: "https://www.creationacres.com/admissions/family-commitment",
      readOn: "2026-11-22",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "Confirm the earlier email went out in July (the first email says so).",
    "Confirm the founder's first name (Jasmine); the Meet the Team page shows only \"Jasmine W.\".",
    "Their information request form runs on Playground, childcare software that can also bill families and message them. Check whether they already bill or message through it before sending; the pay and updates cards only describe what the website shows.",
    "The demo still says a $75 registration fee, \"Fall 2026 Launch\" for the hybrid and \"Spring 2026 Nanoschool\"; the site now says $150 per family and Spring 2027. Update the demo before sending the first email (it links the demo).",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds)",
    "We'd build: Monthly billing for clubs, after-care or add-on classes",
  ],
  snapshot: {
    token: "0HHKqSRrnJ4Q3syL677ZvA",
    preparedOn: "2026-12-01",
    summary: "We read 36 pages of creationacres.com on Dec 1, 2026, from Admissions and Tuition to the Hybrid program, plus the information request form and both applications.",
    strengths: [
      {
        title: "Scholarship families are welcomed",
        body: "The site explains the NC Opportunity Scholarship and ESA+ for the microschool and hybrid.",
        url: "https://www.creationacres.com/admissions/opportunity-scholarship",
        readOn: "2026-12-01",
      },
      {
        title: "Tuition is published for next year",
        body: "2027–28 full-time tuition is listed by age and days.",
        url: "https://www.creationacres.com/admissions/tuition-financial-aid",
        readOn: "2026-12-01",
      },
      {
        title: "Every admissions step is listed",
        body: "From the information request to the decision, families can see what comes next and the deadline.",
        url: "https://www.creationacres.com/admissions",
        readOn: "2026-12-01",
      },
    ],
    pageSpeed: { mobileScore: 66, url: "https://www.creationacres.com/", checkedOn: "2026-12-01" },
    toolStack: [
      { name: "Playground", usedFor: "Information request form", url: "https://www.creationacres.com/admissions/request-information" },
      { name: "Jotform", usedFor: "Microschool and hybrid applications, with the fee", url: "https://www.creationacres.com/admissions" },
    ],
    observations: [
      {
        area: "tour",
        gap: "Three steps before a family can book a tour",
        saw: "Tour times are set (Tuesdays at 4:00 or 4:30 for Primary and Elementary, for example), but a family first fills in the information request form, then has a phone call, then waits for an emailed link to book.",
        impact: "Every tour takes a form, a call and an email before it's on the calendar, and families wait between each one.",
        source: "Creation Acres Tours & Open House Events",
        url: "https://www.creationacres.com/admissions/tours-open-house-events",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking"],
          text: "After the call, families pick one of the tour slots you've opened and get a reminder before they come, with no link to send by hand.",
        },
      },
      {
        area: "apply",
        gap: "Families describe their child twice, in two tools",
        saw: "The information request form (Playground) asks for the child's name, birthday and a description of their personality. The application (Jotform) asks for the name and the same personality description again.",
        impact: "Families repeat themselves, and you piece each family together from two tools before the interview.",
        source: "Creation Acres Request Information",
        url: "https://www.creationacres.com/admissions/request-information",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline"],
          text: "Inquiries and applications land in one admin inbox under the same family, and the application lives on your site with saved drafts.",
        },
      },
      {
        area: "enroll",
        gap: "Ten days for three items, with no stated way to send them",
        saw: "Accepted families have 10 days to submit a registration form, the $150 family fee and a $750 deposit per child. The site doesn't say how the form is sent or signed, or how the fees are paid.",
        impact: "Families ask how before they can finish, and you track each form and payment against the 10-day window yourself.",
        source: "Creation Acres Admissions",
        url: "https://www.creationacres.com/admissions",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["enrollment-checklist", "enrollment-agreements", "enrollment-fees"],
          text: "Accepted families get one checklist: the registration form signed online, the family fee and the deposit paid, with reminders before the 10 days are up.",
        },
      },
      {
        area: "pay",
        gap: "Scholarship families pay from two places",
        saw: "Creation Acres is an NCSEAA Direct Payment School and an ESA+ provider, and the site says the scholarship may not cover full tuition ($11,190 to $15,200). It doesn't say how the family's share is billed.",
        impact: "A scholarship family can't see what they still owe, and you match NCSEAA payments to each family's balance by hand.",
        source: "Creation Acres Opportunity Scholarship page",
        url: "https://www.creationacres.com/admissions/opportunity-scholarship",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing", "autopay"],
          text: "We'd set up billing so the scholarship portion is recorded against each family, and they see and pay only what's left, with autopay if they want it.",
        },
      },
      {
        area: "pay",
        gap: "Before School Care is arranged by message",
        saw: "Before School Care is $45 a week as a full-week commitment, and families are asked to let the school know upon enrollment if they want it.",
        impact: "Add-ons are tracked apart from tuition, so each week's charge is one more thing to bill and remember.",
        source: "Creation Acres 2026-2027 Schedule",
        url: "https://www.creationacres.com/daily-life/2026-2027-schedule",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["class-billing"],
          text: "We'd set up Before School Care as an add-on families choose at enrollment, billed with tuition.",
        },
      },
      {
        area: "updates",
        gap: "Service hours with no place to sign up",
        saw: "Full-time families give 20 service hours in the school year and 5 in summer. The page says a list of opportunities is sent out periodically.",
        impact: "Families can't see open opportunities when they have time, and you match volunteers to needs by email.",
        source: "Creation Acres Family Commitment",
        url: "https://www.creationacres.com/admissions/family-commitment",
        readOn: "2026-12-01",
        fix: {
          label: "set_up",
          capabilities: ["committees", "parent-portal"],
          text: "Families see open volunteer spots and sign up in their own login, so the list doesn't go around by email.",
        },
      },
      {
        area: "website",
        gap: "\"Our Montessori Approach\" shows Access denied",
        saw: "The Homeschool Programs page links to Our Montessori Approach, and that page returns \"Access denied\". The home page scores 66 out of 100 for speed on a phone.",
        impact: "A family comparing Montessori schools hits a dead end on the page that explains your approach.",
        source: "Creation Acres Homeschool Programs",
        url: "https://www.creationacres.com/homeschool-classes",
        readOn: "2026-12-01",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "The site we build for you is checked for dead links and kept fast on a phone.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-22",
    shortSchoolName: "Creation Acres",
    founder: {
      fullName: "Jasmine Williams",
      firstName: "Jasmine",
      role: "Founder and Head of School",
      source: "The Charlotte Weekly, Mint Hill Montessori school sees opportunity to grow (Jasmine and Akeem Williams); Creation Acres Meet the Team (Jasmine W., Head of School)",
      url: "https://www.thecharlotteweekly.com/mmhweekly/mint-hill-montessori-school-sees-opportunity-to-grow/article_17e3c6c9-94ea-4580-bc5c-be0cb61a59e1.html",
    },
    mailTo: {
      lines: ["Jasmine Williams", "Creation Acres Montessori", "11120 Lawyers Road", "Mint Hill, NC 28227"],
      source: "Creation Acres Contact page and site footer (the FAQ says no one lives in the schoolhouse; the property is used only for school programs)",
      url: "https://www.creationacres.com/contact",
    },
    founderFacts: [
      {
        fact: "On April 9, 2026, Mint Hill commissioners unanimously approved rezoning 19.9 acres at 6300 Allen Black Road so Creation Acres can move from Lawyers Road to a larger campus; Jasmine Williams told them the project is about carrying on a legacy and keeping the property in Mint Hill.",
        source: "The Charlotte Weekly, Mint Hill Montessori gets key approval (April 12, 2026)",
        url: "https://www.thecharlotteweekly.com/mmhweekly/mint-hill-montessori-gets-key-approval/article_15324ed4-84dd-472a-ba83-04d24e43a683.html",
        readOn: "2026-11-22",
      },
      {
        fact: "The Allen Black Road property has run as a working farm with homeschool classes and summer camps, and the plan is a private school campus with farm-based learning and outdoor education; Creation Acres serves about 35 full-time students ages 3 to 15 plus classes for about 40 homeschoolers.",
        source: "The Charlotte Weekly, Mint Hill Montessori school sees opportunity to grow (March 23, 2026)",
        url: "https://www.thecharlotteweekly.com/mmhweekly/mint-hill-montessori-school-sees-opportunity-to-grow/article_17e3c6c9-94ea-4580-bc5c-be0cb61a59e1.html",
        readOn: "2026-11-22",
      },
      {
        fact: "Jasmine told the Charlotte Weekly the family hadn't planned to open a school; what they were doing with their own children felt like a blessing, and they wanted that for more people.",
        source: "The Charlotte Weekly, Mint Hill Montessori school sees opportunity to grow (March 23, 2026)",
        url: "https://www.thecharlotteweekly.com/mmhweekly/mint-hill-montessori-school-sees-opportunity-to-grow/article_17e3c6c9-94ea-4580-bc5c-be0cb61a59e1.html",
        readOn: "2026-11-22",
      },
      {
        fact: "In 2023 the founders bought a 1945 house on 1.5 acres in downtown Mint Hill and converted it into the school.",
        source: "Creation Acres About and Follow the Journey pages",
        url: "https://www.creationacres.com/about",
        readOn: "2026-11-22",
      },
      {
        fact: "Jasmine homeschooled for seven years before founding Creation Acres and holds an AMI 12–18 diploma from the International Montessori Training Institute of Ohio.",
        source: "Creation Acres Meet the Team",
        url: "https://www.creationacres.com/about/meet-team",
        readOn: "2026-11-22",
      },
    ],
    hook: "On April 9, 2026, Mint Hill commissioners unanimously approved rezoning 19.9 acres at 6300 Allen Black Road so Creation Acres can move from Lawyers Road to a larger campus; Jasmine Williams told them the project is about carrying on a legacy and keeping the property in Mint Hill.",
    body: `Hi Jasmine,

I read in the Charlotte Weekly that Mint Hill approved the rezoning for the Allen Black Road farm. Congratulations. I loved what you told the commissioners about carrying on a legacy and keeping that land in Mint Hill.

Time outside is a big part of our days too. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Creation Acres.

I'd love to hear how the farm campus is coming along.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Jasmine, a note from an outdoor microschool in Texas. J",
    shortCode: "creationacres-ez26",
    checkBeforeMailing: [
      "Mail to Lawyers Road, the address on the contact page and footer. The contact page also lists The Farm at 6300 Allen Black Road; if the school has moved there by the time you mail, check the site first.",
      "Her last name comes from the Charlotte Weekly; the school's own team page only says \"Jasmine W.\"",
      "The rezoning was approved in April 2026: check their site or social pages for news on the move before mailing, so the ask still fits.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot only (no mention of July), and one easy question about 2027–28 applications",
      subject: "My note about the farm campus",
      body: `Hi Jasmine,

My note to Mint Hill last week was about the Allen Black Road farm, and that unanimous rezoning vote still makes me grin! I'm Julius. My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it.

I put together a one-page look at Creation Acres from a parent's side, for the microschool and the hybrid alike, starting with what you already do well: {snapshot link}

Are 2027–28 applications already coming in, or does that start after the new year?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: what she told the Charlotte Weekly about never planning to open a school, then the letter's own question about the farm campus",
      body: `Hi Jasmine,

What you told the Charlotte Weekly keeps coming back to me: you hadn't planned to open a school, but what you were doing with your own children felt like a blessing, and you wanted it for more families. From a 1945 house in Mint Hill to 19.9 acres. What a way to share it!

Has the farm campus started to take shape yet?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Creation Acres posts, celebrating the rezoning, no pitch",
      where: "Instagram or Facebook (creationacres)",
      body: "Hi Jasmine, I'm Julius from Sage Field, an outdoor school in Round Rock. Congratulations on the Allen Black Road rezoning. A farm campus that keeps the land in Mint Hill is wonderful news.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Their welcome for scholarship families, then 15 minutes with Julius and Sabrina, no slides, with an easy way out and a morning-or-afternoon question",
      body: `Hi Jasmine,

Scholarship families get such a warm welcome on your site, and it made me so happy to see! That's the part Sabrina and I would most like to hear about, and 15 minutes would do it, no slides. We'd swap stories about running a small school and walk you through the Creation Acres version, from an information request to a scholarship family enrolled. If it isn't for you, we'd still be glad we met.

Is a weekday morning or afternoon easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for the Allen Black Road farm campus, in her own words about legacy; the door stays open with Sabrina",
      body: `Hi Jasmine,

My wish for Creation Acres is simple: that the farm on Allen Black Road becomes the campus you described to the commissioners, a legacy that stays in Mint Hill.

Thank you for sharing with so many families what started with your own children. I'll be cheering from Round Rock! If you ever want to compare notes, Sabrina and I are a reply away, and your Creation Acres version stays ready.

Warmly,
Julius`,
    },
  ],
};
