/**
 * Copy for Honeycomb's inner pages (About, Philosophy, Classes, Enrollment, Calendar,
 * Contact), one per item of their real site's menu.
 *
 * Facts (dates, ages, hours, prices, names, phone, address) are exactly as on
 * honeycombcottageschool.com and its 2026–2027 calendar image; the paragraphs are their
 * page copy, lightly shortened. Nothing here is a MudKitchen feature claim.
 */
import { PHOTO } from "./content";

/** Their menu, in order. Index 0 is the home page. */
export const PAGES = ["home", "about", "philosophy", "classes", "enrollment", "calendar", "contact"] as const;
export type PageKey = (typeof PAGES)[number];
export const NAV_LABELS = ["Home", "About", "Philosophy", "Classes", "Enrollment", "Calendar", "Contact"];

export type PageHeaderCopy = {
  eyebrow: string;
  title: string;
  /** Underlined with the squiggle; the end of `title`. */
  accent: string;
  lead: string;
  image: string;
  imageAlt: string;
};

export const ABOUT = {
  header: {
    eyebrow: "About",
    title: "Our Story",
    accent: "& Team",
    lead: "The daughters of Abella Cottage School: a Waldorf-inspired cottage school that Julene Humes started and ran for over 21 years in Utah Valley.",
    image: PHOTO("about"),
    imageAlt: "A nature table with shells, a framed painting and a felted figure on a blue cloth",
  } satisfies PageHeaderCopy,
  gatherHeading: "Where families",
  gatherAccent: "come together.",
  gatherLead:
    "We strive for a judgment-free, inclusive community that nourishes the whole child. Teachers build lasting relationships with children and families, and families meet each other through the year.",
  gatherings: [
    { title: "Festivals", desc: "Michaelmas to May Day, through the seasons." },
    { title: "Treasuring Childhood", desc: "Parent education meetings, twice a year." },
    { title: "Field trips", desc: "Seasonal trips, like apple picking in the fall." },
    { title: "Camping", desc: "Time outdoors together as families." },
    { title: "Family gatherings", desc: "From the orientation to the yearbook party." },
  ],
};

export const PHILOSOPHY = {
  header: {
    eyebrow: "Philosophy",
    title: "Our",
    accent: "Philosophy",
    lead: "A hybrid homeschool guided by the principles of Dr. Rudolf Steiner and inspired by Waldorf education.",
    image: PHOTO("circle"),
    imageAlt: "A child's colored-pencil mandala of overlapping circles",
  } satisfies PageHeaderCopy,
  introHeading: "A home, a school,",
  introAccent: "and a community.",
  intro: [
    "Honeycomb runs from a private residence with a private school space, and hires trained Waldorf teachers and assistants.",
    "For 2026/2027 we serve Preschool through 7th Grade, from September 2026 to May 2027, on Tuesdays, Wednesdays and Thursdays. Early Childhood is play-based with gentle academics; the grades weave academics with the arts, movement, music and hands-on learning.",
  ],
  facts: [
    { value: "6–14", label: "Children in each classroom, with a lead teacher and an assistant (lead teachers only in the upper grades)." },
    { value: "1st–8th", label: "Looping: teachers usually move up with their class from first grade on." },
    { value: "20 hrs", label: "Parent volunteer hours per family each year." },
    { value: "6", label: "Classroom spaces in a community home, with a play yard, garden and animals." },
    { value: "2×", label: "Treasuring Childhood parent education meetings a year, after a back-to-school orientation." },
    { value: "Math", label: "Academics are individualized, with differentiated math in the grades." },
  ],
  mealsHeading: "Nourishing Early Childhood Meals",
  meals:
    "A warm, whole-foods snack is served in our Early Childhood classrooms, prepared by the teachers and children together.",
  readMore: ["AWSNA Core Principles of Waldorf Education", "Waldorf Education: An Introduction"],
};

export type ClassOffering = { name: string; age: string; note?: string };

export const CLASSES_PAGE = {
  header: {
    eyebrow: "Classes",
    title: "Our Class Offerings",
    accent: "& Costs for 26/27",
    lead: "Kindergarten through 7th grade covers math, language arts, social studies, fine arts and family and consumer sciences, with a block-plan Main Lesson every day.",
    image: PHOTO("classes-header"),
    imageAlt: "Two children painting flowers with watercolors",
  } satisfies PageHeaderCopy,
  offeringsHeading: "Classes and",
  offeringsAccent: "age cut-offs.",
  cutoffNote: "Ages by September 2026. Children must be potty-trained.",
  offerings: [
    { name: "Early Childhood (Pre K & K)", age: "3.5" },
    { name: "First Grade", age: "6.5" },
    { name: "Second Grade", age: "7.5" },
    { name: "Third Grade", age: "8.5" },
    { name: "Fourth/Fifth Grade", age: "9.5" },
    { name: "7th Grade", age: "12.5", note: "With Mrs. McDonald at our Traverse Mountain location, 2331 W Stonehaven Loop, Lehi" },
  ] satisfies ClassOffering[],
  noGrades: "We will not be offering a 6th grade or 8th grade in 2026/2027.",
  schedule: [
    { label: "Dates", value: "September 8, 2026 – May 27, 2027" },
    { label: "Days", value: "Tuesdays, Wednesdays & Thursdays" },
    { label: "Preschool, K & Grade 1", value: "9:00 AM – 1:00 PM" },
    { label: "Grades 2–7", value: "9:00 AM – 1:30 PM" },
  ],
  scheduleNote: "The year allows for up to two last-minute cancellations for illness or weather.",
  costsHeading: "Costs",
  costsAccent: "and fees.",
  costs: [
    { amount: "$320", unit: "a month", title: "Tuition", desc: "Per child, due on the 1st, September 2026 through May 2027." },
    { amount: "$125", unit: "once", title: "Registration & t-shirt fee", desc: "Due by June 30, 2026, or at registration, to hold your spot." },
    { amount: "$225", unit: "once", title: "Supply & materials fee", desc: "Due before September 1, 2026, or at registration." },
    { amount: "$30–40", unit: "a book", title: "Yearbook", desc: "Requested by each class in May 2027." },
  ],
  costsNotes: [
    "Enrollment is a one-year commitment, with no discounts or refunds for vacations, illness and so on. New families have a six-week trial; materials fees are non-refundable and prorated during the trial.",
    "Tuition and fees (except the registration & t-shirt fee) can be reimbursed with OpenEd and Utah Fits All Scholarship funds after you pay the school.",
  ],
  rhythmHeading: "A sample",
  rhythmAccent: "daily rhythm.",
  rhythmNote: "Daily math and language arts come first; each teacher adjusts the rhythm for their class.",
  rhythms: [
    {
      key: "early",
      label: "Early Childhood",
      rows: [
        ["9:00", "Outdoor Creative Play and Teacher Greeting"],
        ["9:15", "Don Slippers and Wash Hands with Warm Lavender Water"],
        ["9:30", "Seasonal Circle with Songs, Verses, and Games"],
        ["9:45", "Indoor Creative Play"],
        ["10:45", "Clean-Up"],
        ["10:50", "Soothing Silks"],
        ["10:55", "Wash Hands and Set Table"],
        ["11:00", "Blessing and Shared Nourishing Meal (provided by school)"],
        ["11:30", "Gratitude and Dish Washing"],
        ["11:45", "Art or Nature Excursion"],
        ["12:00", "Storytelling or Puppetry"],
        ["12:15", "Activity of the Day: Handwork, Modeling, Baking, or Painting"],
        ["12:30", "Goodbye Verse and Don Shoes"],
        ["12:40", "Outdoor Creative Play"],
        ["1:00", "Parent Greeting to Transition Home"],
      ],
    },
    {
      key: "lower",
      label: "Lower Grades",
      rows: [
        ["8:45", "Arrival & Outside Play"],
        ["9:00", "Teacher & Child Greeting with Handshakes and Handwashing"],
        ["9:15", "Calendar and Circle Time: Morning Verse, Seasonal Songs, Skip-counting Songs, Beanbag, Balance Beam or Bal-a-Vis-X, and Recorder"],
        ["10:00", "Storytelling Related to the Main Lesson"],
        ["10:15", "Main Lesson: Recall, New Content, and Main Lesson Book Work"],
        ["11:15", "Math Skills with Manipulatives"],
        ["11:45", "Communal Lunch with Blessing (lunches brought from home)"],
        ["12:05", "Activity of the Day: Handwork, Painting, Modeling, or Form Drawing"],
        ["12:30", "Outside Play"],
        ["12:45", "Dismissal"],
      ],
    },
    {
      key: "upper",
      label: "Upper Grades",
      rows: [
        ["9:00", "Arrival & Outside Play"],
        ["9:15", "Greeting with Handshakes, Morning Verse, Announcements, Birthday Verses, Seasonal Songs, and Recorder"],
        ["9:30", "Language Arts Skills Practice"],
        ["10:00", "Math Skills Practice, then Creative Project Time"],
        ["10:30", "Main Lesson: Recall, New Content, and Main Lesson Book Work"],
        ["12:30", "Communal Lunch with Blessing (lunches brought from home)"],
        ["12:50", "Handwork, Art, or Circus Arts"],
        ["1:15", "Outside Play"],
        ["1:30", "Chores and Dismissal"],
      ],
    },
  ] as const,
  homeLessonHeading: "Home Lesson, sent home weekly",
  homeLesson:
    "Each week, grades teachers send home a Home Lesson folder for the four days at home, Friday to Monday: handwriting or cursive, math sheets, spelling, grammar, project work and handwork.",
  homeLessonImage: PHOTO("schedule"),
  homeLessonImageAlt: "A boy bent over a drawing at the table",
};

export const ENROLLMENT = {
  header: {
    eyebrow: "Enrollment",
    title: "Enrollment",
    accent: "Process",
    lead: "Enrollment is a two-step process. Most classes are full because we keep them small, but we keep a waiting list for interested families.",
    image: PHOTO("enrollment"),
    imageAlt: "A family walking a boardwalk through autumn woods",
  } satisfies PageHeaderCopy,
  steps: [
    {
      title: "Submit a Registration Questionnaire",
      body: "Start by filling out the Registration Questionnaire. It helps us get to know your family and your child(ren). Classes stay small, at 8–14 children, so most are full; we keep a waiting list.",
      cta: "Registration Questionnaire",
    },
    {
      title: "Meet with us",
      body: "Once we receive your questionnaire, we'll contact you to set up a meeting if there's room in a class that fits your child. Parents and the teacher share information, and we talk through our offering and pedagogy so you can decide if it's the right fit. Both parents are strongly encouraged to come.",
      note: "If all classes are full, our reply may take a little longer, and your child joins the waitlist.",
    },
  ],
};

export type CalendarKind = "firstLast" | "parentEd" | "festival" | "break";

export type CalendarEvent = {
  /** ISO dates, start and end (inclusive). */
  start: string;
  end?: string;
  title: string;
  kind: CalendarKind;
};

/** The "Important dates" column of Honeycomb's 2026–2027 calendar. */
export const CALENDAR = {
  header: {
    eyebrow: "Calendar",
    title: "2026–2027",
    accent: "School Calendar",
    lead: "School is on Tuesdays, Wednesdays and Thursdays, from the Sunflower Bridge in September to Field Day in May.",
    image: PHOTO("winter-faire"),
    imageAlt: "An evergreen spiral laid out in the snow",
  } satisfies PageHeaderCopy,
  firstSchoolDay: "2026-09-08",
  lastSchoolDay: "2027-05-27",
  /** July 2026 to June 2027, like their printed calendar. */
  months: [
    [2026, 6], [2026, 7], [2026, 8], [2026, 9], [2026, 10], [2026, 11],
    [2027, 0], [2027, 1], [2027, 2], [2027, 3], [2027, 4], [2027, 5],
  ] as const,
  events: [
    { start: "2026-09-02", title: "Parent Orientation", kind: "parentEd" },
    { start: "2026-09-08", title: "1st Day · Sunflower Bridge", kind: "firstLast" },
    { start: "2026-09-24", title: "Michaelmas · Courage", kind: "festival" },
    { start: "2026-10-08", title: "Apple Picking Field Trip", kind: "festival" },
    { start: "2026-10-13", end: "2026-10-15", title: "Fall Break", kind: "break" },
    { start: "2026-11-07", title: "Parent Education #1", kind: "parentEd" },
    { start: "2026-11-19", title: "Martinmas · Charity", kind: "festival" },
    { start: "2026-11-24", end: "2026-11-26", title: "Thanksgiving Break", kind: "break" },
    { start: "2026-12-17", title: "Advent · Winter Faire · Light", kind: "festival" },
    { start: "2026-12-22", end: "2026-12-31", title: "Winter Break", kind: "break" },
    { start: "2027-02-11", title: "Candlemas · Hope & Love", kind: "festival" },
    { start: "2027-03-13", title: "Parent Education #2", kind: "parentEd" },
    { start: "2027-03-25", title: "Spring Festival · Renewal", kind: "festival" },
    { start: "2027-04-01", title: "Spring Field Trip", kind: "festival" },
    { start: "2027-04-06", end: "2027-04-08", title: "Spring Break", kind: "break" },
    { start: "2027-05-06", title: "May Day · Gratitude", kind: "festival" },
    { start: "2027-05-27", title: "Last Day · Field Day", kind: "firstLast" },
    { start: "2027-06-12", title: "Year Book Party", kind: "parentEd" },
  ] satisfies CalendarEvent[],
  legend: [
    { kind: "firstLast", label: "First/Last Day of School" },
    { kind: "school", label: "School Day" },
    { kind: "parentEd", label: "Parent Education" },
    { kind: "festival", label: "Festival/Field Trip Day" },
    { kind: "break", label: "Breaks" },
  ] as const,
  schedule: [
    { label: "School days", value: "Tuesdays, Wednesdays & Thursdays" },
    { label: "Drop-off", value: "8:45–9:00 AM" },
    { label: "Pick-up", value: "1:15–1:30 PM" },
    { label: "Early Childhood pick-up", value: "12:45–1:00 PM" },
  ],
};

export const CONTACT = {
  header: {
    eyebrow: "Contact",
    title: "Send Us",
    accent: "a Message!",
    lead: "Questions about classes, the waiting list or a visit? Write to us and we'll get back to you.",
    image: PHOTO("contact"),
    imageAlt: "A honeybee flying over a small cottage in the mountains, with wildflowers",
  } satisfies PageHeaderCopy,
  details: [
    { label: "Where", value: "Lehi/Traverse Mtn, UT" },
    { label: "Call", value: "385-505-4082" },
    { label: "7th Grade", value: "2331 W Stonehaven Loop, Lehi, UT" },
  ],
  thanks: "Thanks for submitting!",
};
