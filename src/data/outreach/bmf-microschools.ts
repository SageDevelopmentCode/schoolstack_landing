import type { OutreachPlan } from "./types";

export const bmfMicroschoolsOutreach: OutreachPlan = {
  slug: "bmf-microschools",
  schoolName: "BMF Microschools (School to Purpose Academies)",
  researchedAt: "2026-11-23",
  recipient: {
    firstName: "Tiffany",
    role: "Microschool Director, School to Purpose Academies (Tiffany Dudley)",
    source: "BMF Microschools About Us (\"Ms. Tiffany Dudley, Microschool Director\") and Enroll/Tour page (\"please contact Tiffany Dudley\")",
  },
  angle:
    "One real question: tuition can be fully covered by Arizona's ESA, and extra classes are paid through ClassWallet too. Across four academies and a virtual option, how does the Director track whose ESA payments have come through each quarter? Plus a helpful aside: the home page's tour link opens a page that isn't found.",
  facts: [
    {
      fact: "School to Purpose Academies are the Black Mothers Forum's accredited microschools in Phoenix: Moore Academy (Pre-K–3rd), King Academy (4th–8th), Love Academy (high school) and the Hamer virtual learning community, with 10–12 students per microschool and one coach; first opened in January 2021",
      source: "BMF Microschools, Home and About Us",
      url: "https://bmfmicroschools.org/about-us",
      readOn: "2026-11-23",
    },
    {
      fact: "The site says tuition can be fully covered by Arizona's Empowerment Scholarship Account; the home page's \"Free Tuition\" banner links to the state ESA site, and Outschool extra classes are paid through ESA and ClassWallet",
      source: "BMF Microschools, Home and Learning Model",
      url: "https://bmfmicroschools.org/learning-model",
      readOn: "2026-11-23",
    },
    {
      fact: "The home page's \"Schedule your tour today!\" link opens a page that returns Not Found; the Enroll/Tour page's \"Schedule My Tour\" button opens a Calendly booking page",
      source: "BMF Microschools, Home and Enroll/Tour",
      url: "https://bmfmicroschools.org/",
      readOn: "2026-11-23",
    },
    {
      fact: "Enroll/Tour offers \"Contact Us\" and \"Begin Enrollment\" buttons that open Spark Your School forms; families complete an enrollment interest form and the school contacts them to finalize enrollment",
      source: "BMF Microschools, Enroll/Tour",
      url: "https://bmfmicroschools.org/enroll%2Ftour",
      readOn: "2026-11-23",
    },
    {
      fact: "Students in the Living on Purpose Community Meal Service Project prepare and distribute free meals to the community, with no applications or qualifications",
      source: "BMF Microschools, Home",
      url: "https://bmfmicroschools.org/",
      readOn: "2026-11-23",
    },
  ],
  checkBeforeSending: [
    "Letter sequence (Dec 12 2026): the first email links their demo and snapshot directly, as the letter's card did. Open both with ?preview=1 before sending.",
    "We'd build: Billing part of tuition to a funding program (TEFA, ESA, charter funds). ESA payments go through ClassWallet; MudKitchen works alongside it.",
    "Enrollment forms run through Spark Your School; ask what they use before pitching enrollment as new.",
    "This is one organization (one office and director) running four academies and a virtual option, not a multi-site network; the demo treats the academies as programs.",
    "The CRM already has an email on file; check it's Tiffany's or the microschools office address.",
  ],
  snapshot: {
    token: "KwyACAtlINXzYukBgDNJPA",
    preparedOn: "2026-11-23",
    summary:
      "We read all 8 pages of bmfmicroschools.org on Nov 23, 2026, plus the tour and enrollment links.",
    strengths: [
      {
        title: "Families can book a tour online",
        body: "The Enroll/Tour page's Schedule My Tour button opens a booking calendar.",
        url: "https://bmfmicroschools.org/enroll%2Ftour",
        readOn: "2026-11-23",
      },
      {
        title: "ESA covering tuition is said clearly",
        body: "The site tells Arizona families their ESA can fully cover tuition.",
        url: "https://bmfmicroschools.org/learning-model",
        readOn: "2026-11-23",
      },
      {
        title: "Small groups, clearly described",
        body: "Each microschool has 10–12 students and one coach, across Pre-K through high school.",
        url: "https://bmfmicroschools.org/about-us",
        readOn: "2026-11-23",
      },
    ],
    pageSpeed: { mobileScore: 57, url: "https://bmfmicroschools.org/", checkedOn: "2026-11-23" },
    toolStack: [
      {
        name: "Calendly",
        usedFor: "Campus tours",
        url: "https://bmfmicroschools.org/enroll%2Ftour",
      },
      {
        name: "Spark Your School",
        usedFor: "Enrollment interest and contact forms",
        url: "https://bmfmicroschools.org/enroll%2Ftour",
      },
      {
        name: "Mailchimp",
        usedFor: "Newsletter sign-up",
        url: "https://bmfmicroschools.org/",
      },
      {
        name: "Stripe",
        usedFor: "Dinner Table program and meal donations",
        url: "https://bmfmicroschools.org/dinner-table",
      },
    ],
    observations: [
      {
        area: "tour",
        gap: "The home page's tour link opens a page not found",
        saw: "The home page says \"Better yet, see us in person! Schedule your tour today!\" That link opens a page that returns Not Found. The Calendly booking only appears on the Enroll/Tour page.",
        impact: "A family who wants to visit from the home page hits a dead end and has to find the right page themselves.",
        source: "BMF Microschools, Home and Enroll/Tour",
        url: "https://bmfmicroschools.org/",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["tour-self-booking", "website-service"],
          text: "One tour booking button on every page, opening open times for each academy.",
        },
      },
      {
        area: "apply",
        gap: "Enrollment starts with an interest form",
        saw: "Enroll/Tour has \"Contact Us\" and \"Begin Enrollment\" buttons opening separate forms, plus an Enrollment Interest/Questions page. After the interest form, the school contacts families to finalize enrollment.",
        impact: "A family ready to enroll fills in a form, then waits for a call before they know what else is needed.",
        source: "BMF Microschools, Enroll/Tour and Enroll",
        url: "https://bmfmicroschools.org/enroll%2Ftour",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["online-application", "admissions-pipeline", "enrollment-checklist"],
          text: "One enrollment form per child, saved as they go, then a checklist that shows families exactly what's left.",
        },
      },
      {
        area: "pay",
        gap: "Families can't see what ESA will cover",
        saw: "The site says tuition can be fully covered by ESA and links the Free Tuition banner to the state ESA site. It doesn't list tuition, and Outschool classes are paid separately through ClassWallet.",
        impact: "An ESA family can't see what their account will be charged each quarter, and a family without ESA can't see a price.",
        source: "BMF Microschools, Home and Learning Model",
        url: "https://bmfmicroschools.org/learning-model",
        readOn: "2026-11-23",
        fix: {
          label: "set_up",
          capabilities: ["third-party-payer-billing", "parent-billing", "website-service"],
          text: "We'd set up each family's billing page to show what ESA pays and anything left over, with tuition stated on the site.",
        },
      },
      {
        area: "find",
        gap: "The high school section still says 2025–2026",
        saw: "The Learning Model page says the Pathways Early College high school is \"now accepting applications for the 2025-2026 school year\", while the home page says enrollment is open for 2026–2027.",
        impact: "A high school family can't tell whether Love Academy is taking students for this year.",
        source: "BMF Microschools, Learning Model and Home",
        url: "https://bmfmicroschools.org/learning-model",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and keep the site current for you, with each academy's enrollment year in one place.",
        },
      },
      {
        area: "website",
        gap: "The home page is heavy on a phone",
        saw: "Google PageSpeed scores the home page 57 out of 100 on mobile. The page is about 8.6 MB and the main content takes about 6 seconds to appear.",
        impact: "A parent opening the site on a phone waits several seconds and uses a lot of data.",
        source: "Google PageSpeed Insights, mobile",
        url: "https://bmfmicroschools.org/",
        readOn: "2026-11-23",
        fix: {
          label: "in_demo",
          capabilities: ["website-service"],
          text: "We build and host the site for you, with images and video sized for phones.",
        },
      },
    ],
  },
  letter: {
    writtenOn: "2026-11-23",
    shortSchoolName: "Purpose Academies",
    founder: {
      fullName: "Tiffany Dudley",
      firstName: "Tiffany",
      role: "Microschool Director",
      source: "BMF Microschools, About Us",
      url: "https://bmfmicroschools.org/about-us",
    },
    mailTo: null,
    founderFacts: [
      {
        fact: "On The Future of Education podcast with Michael Horn (\"Black Mothers and Microschools\", February 27, 2023), Tiffany said the secret of microschools is \"the autonomy that their children have, where they're more of a participant in their education instead of just a bystander.\"",
        source: "The Future of Education (Michael Horn), \"Black Mothers and Microschools\"",
        url: "https://podcasts.apple.com/us/podcast/black-mothers-and-microschools/id1606014294?i=1000601899925",
        readOn: "2026-11-23",
      },
      {
        fact: "Students in the Living on Purpose Community Meal Service Project prepare and distribute free meals to the community, with no applications or qualifications.",
        source: "BMF Microschools, Home (Living on Purpose: Community Meal Service Project)",
        url: "https://bmfmicroschools.org/",
        readOn: "2026-11-23",
      },
      {
        fact: "Tiffany Dudley is a mother and former microschool coach who now directs School to Purpose Academies and the Black Mothers Forum microschools.",
        source: "BMF Microschools, About Us",
        url: "https://bmfmicroschools.org/about-us",
        readOn: "2026-11-23",
      },
    ],
    hook: "On The Future of Education podcast with Michael Horn (\"Black Mothers and Microschools\", February 27, 2023), Tiffany said the secret of microschools is \"the autonomy that their children have, where they're more of a participant in their education instead of just a bystander.\"",
    body: `Hi Tiffany,

On Michael Horn's Future of Education podcast, you said microschool kids become "more of a participant in their education instead of just a bystander." Your students cooking free meals for the community, no questions asked, is a beautiful example.

That's the kind of school we love hearing about. My fiancée and I run Sage Field, an outdoor microschool in Round Rock, Texas. We built MudKitchen from the start to run our whole school, and it's a big part of how we grew. So I set up a version of it for Purpose Academies.

I'd love to hear how the students have taken to cooking for their neighbors.

Julius`,
    postscript: "The card inside has a QR code for it, plus a parent's-eye look at your enrollment.",
    stickyNote: "Tiffany, a note from a small microschool in Round Rock, Texas. J",
    shortCode: "purpose-h4r6",
    checkBeforeMailing: [
      "Find a mailing address: the microschools site lists only an office phone and email, no street address. The Black Mothers Forum's own site or the Arizona ESA provider list may show one; use it only if it's clearly a business address.",
      "Tiffany is the Director who handles enrollment; the founder, Rev. Dr. Janelle Wood, leads the wider Black Mothers Forum.",
      "The hook is from the 2023 Future of Education episode, which names the Black Mothers Forum microschools. Other \"Tiffany Dudley\" podcast hits are a dentist and a Learning Ally program manager (not confirmed as her); the letter doesn't use them.",
    ],
  },
  steps: [
    {
      id: "first",
      kind: "email",
      businessDay: 0,
      purpose: "A short hello pointing at the note, who we are with MudKitchen introduced plainly, their snapshot linked, which opens their demo (every family across four schools, ESA on each billing page), and one easy question about when the schools fill",
      subject: "My note about the community meals",
      body: `Hi Tiffany,

My handwritten note last week was about your students cooking for their neighbors. Free meals, made by kids. What a gift!

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, Texas, and I built MudKitchen, a microschool software, to run it. I wrote a one-page look at the academies from a parent's side, starting with what you already do well: {snapshot link}

From there you can open the version I set up for Purpose Academies, which keeps every family across Moore, King, Love and Hamer in one place, with what ESA covers on each family's billing page.

With 10 to 12 per microschool, do they usually fill by summer, or closer to the first day?

Warmly,
Julius`,
    },
    {
      id: "follow-1",
      kind: "email",
      businessDay: 3,
      purpose: "Warmth, no ask about gaps: her path from microschool coach to directing the academies, then the letter's own question about the cooking",
      body: `Hi Tiffany,

Mother, microschool coach, and now director of School to Purpose Academies and the Black Mothers Forum microschools. What a path! You must hear founders' questions from every side.

How have your students taken to cooking for their neighbors?

Julius`,
    },
    {
      id: "social",
      kind: "social",
      businessDay: 5,
      purpose: "Say hello where Purpose Academies posts, celebrating the community meals, no pitch",
      where: "Facebook or Instagram (linked from the site's Social Media section)",
      body: "Hi Tiffany, I'm Julius. I run Sage Field, a small outdoor microschool in Round Rock, TX. Students cooking free meals for their neighbors is purpose in action.",
    },
    {
      id: "follow-2",
      kind: "email",
      businessDay: 8,
      purpose: "Offer 15 minutes with Julius and Sabrina, no slides, with an easy way out and a morning-or-afternoon question",
      body: `Hi Tiffany,

Kids being "more of a participant in their education instead of just a bystander" is a line from your Michael Horn interview I keep coming back to!

Sabrina and I would love 15 minutes with you, no slides. We'd swap stories about running small schools and walk you through the Purpose Academies version. If it isn't for you, we'd still be glad we met.

Would a morning or an afternoon be easier?

Julius`,
    },
    {
      id: "close",
      kind: "email",
      businessDay: 20,
      purpose: "A goodbye wish for the Living on Purpose meals; the door stays open",
      body: `Hi Tiffany,

Rather than keep writing, I'll end with a wish: that the Living on Purpose meals keep reaching more of your neighbors, with your students doing the cooking.

Thank you for everything you've built since January 2021! If you ever want to compare notes, Sabrina and I are a reply away, and your Purpose Academies version stays ready.

Warmly,
Julius`,
    },
  ],
};
