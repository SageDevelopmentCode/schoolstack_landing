import type { WebHelpGuideTemplate } from "../types";

/** Schedule page: tabs Overview, Events, Permissions, Tours & interviews, Shadow days, All visits. */
export const scheduleGuides: WebHelpGuideTemplate[] = [
  {
    id: "set-tour-interview-availability",
    platform: "web",
    topic: "Schedule",
    title: "Set tour and interview availability",
    summary: "Open the times families can book for a campus tour or a family interview.",
    keywords: ["tour", "interview", "availability", "time slots", "open slots", "group tour", "calendar"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "tours" },
    },
    steps: [
      {
        title: "Open Tours & interviews",
        description: "Open Schedule → Tours & interviews. The Availability tab shows a calendar of your open times.",
        action: { label: "Open Tours & interviews", path: { feature: "schedule", query: "tab=tours" } },
      },
      {
        title: "Pick a day",
        description:
          "Click a day on the calendar. Days are set one at a time, and past dates can't be edited.",
        shot: "web/set-tour-interview-availability-2",
      },
      {
        title: "Open or close times",
        description:
          "Click a time to switch it between Open and Closed. Booked times stay booked until the visit is cancelled.",
      },
      {
        title: "Make it a group tour",
        description:
          "Use Tour settings on a time to let more than one family book it. Whole-day group tour shares one capacity across every open time that day.",
      },
    ],
  },
  {
    id: "public-tour-page",
    platform: "web",
    topic: "Schedule",
    title: "Set up your public tour page",
    summary: "Let families book a tour from a link, without an application or a login.",
    keywords: ["public tour", "tour page", "book a tour", "website", "link", "tour submissions", "booking questions"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "tours" },
    },
    steps: [
      {
        title: "Open Public tour page",
        description:
          "Open Schedule → Tours & interviews → Public tour page. If it says Turned off, use Need help? and MudKitchen will switch it on.",
        action: {
          label: "Open Public tour page",
          path: { feature: "schedule", query: "tab=tours&toursSubtab=public-tour" },
        },
        shot: "web/public-tour-page-1",
      },
      {
        title: "Write the words and open times",
        description:
          "On Words, add a Headline and Intro and click Save & continue. On Times, open the tour times families can pick.",
      },
      {
        title: "Add booking questions",
        description:
          "On Questions, click Add question for anything you want to ask after families pick a time. Click Save & continue.",
      },
      {
        title: "Share the link",
        description: "On Share, click Copy link and paste it into emails, your newsletter or your website.",
      },
      {
        title: "See who booked",
        description: "Open Tour submissions to see each booking's time, contact and answers.",
        action: {
          label: "Open Tour submissions",
          path: { feature: "schedule", query: "tab=tours&toursSubtab=submissions" },
        },
      },
    ],
  },
  {
    id: "scheduled-visit-reminder-emails",
    platform: "web",
    topic: "Schedule",
    title: "Visit reminder emails",
    summary:
      "MudKitchen reminds families before each visit and sends your team visit summaries; you choose who gets them on the Alerts page.",
    keywords: ["reminder", "email", "visit", "tour", "digest", "summary", "alerts", "notifications"],
    requiredFeatures: {
      admin: { schedule: true, notifications: true },
      adminPath: { feature: "notifications" },
    },
    steps: [
      {
        title: "Families are reminded for you",
        description:
          "Families with a booked tour, interview or shadow day get a reminder email the day before and on the day of the visit.",
      },
      {
        title: "Open Visits & scheduling",
        description: "Open Alerts and click Visits & scheduling.",
        action: { label: "Open Visits & scheduling", path: { feature: "notifications", query: "channel=visits" } },
        shot: "web/scheduled-visit-reminder-emails-2",
      },
      {
        title: "Turn it on and add people",
        description:
          "Turn on Email admins when visits are scheduled. Keep Include org admins on, or add someone under Add someone and click Add email.",
      },
      {
        title: "Know what they'll get",
        description:
          "These people get an email for each booking, a Monday-morning summary of the week's visits, and a summary the day before and the day of any visit.",
      },
    ],
  },
  {
    id: "set-shadow-day-availability",
    platform: "web",
    topic: "Schedule",
    title: "Set shadow day availability",
    summary: "Open the school days families can pick for their child's shadow or observation visit.",
    keywords: ["shadow day", "observation day", "availability", "visit", "trial day", "open day"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "shadow" },
    },
    steps: [
      {
        title: "Open Shadow days",
        description:
          "Open Schedule → Shadow days. You can also get here from Enrollment flows: open a program's Post-submit steps, then After submit → Set shadow days.",
        action: { label: "Open Shadow days", path: { feature: "schedule", query: "tab=shadow" } },
      },
      {
        title: "Open a day",
        description:
          "Click a future day on the calendar, then click Open this day. Days are opened one at a time; there's no weekly repeat.",
        shot: "web/set-shadow-day-availability-2",
      },
      {
        title: "Open one day per family",
        description:
          "Each open day can be booked by one family, then it disappears for everyone else. Open at least one day for every family you expect.",
      },
      {
        title: "Close a day",
        description:
          "Click the day, then Close this day. A day a family has booked can't be closed until the visit is cancelled.",
      },
    ],
  },
  {
    id: "view-scheduled-visits",
    platform: "web",
    topic: "Schedule",
    title: "View scheduled visits",
    summary: "See every tour, interview and shadow day families have booked.",
    keywords: ["visits", "scheduled", "booked", "tour", "interview", "shadow day", "upcoming"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "visits" },
    },
    steps: [
      {
        title: "Open All visits",
        description: "Open Schedule → All visits to see Booked visits.",
        action: { label: "Open All visits", path: { feature: "schedule", query: "tab=visits" } },
        shot: "web/view-scheduled-visits-1",
      },
      {
        title: "Filter the list",
        description:
          "Pick Tours, Interviews or Shadow days, and Upcoming, Happening or Past, to narrow the list.",
      },
      {
        title: "Open the application",
        description: "Click a visit to open that family's application beside the list.",
      },
    ],
  },
  {
    id: "add-school-event",
    platform: "web",
    topic: "Schedule",
    title: "Add a school event",
    summary: "Put field trips, no-school days and community events on the calendar families see.",
    keywords: ["event", "calendar", "school event", "field trip", "no school", "holiday", "audience", "color"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "events" },
    },
    steps: [
      {
        title: "Open Events",
        description: "Open Schedule → Events and click Add event, or click a day on the calendar.",
        action: { label: "Open Events", path: { feature: "schedule", query: "tab=events" } },
      },
      {
        title: "Fill in the event",
        description:
          "Add the Title and Date. Turn on All day, or set a Start time and End time. Pick a Category like Field trip or No school.",
      },
      {
        title: "Choose who sees it",
        description:
          "Under Audience, pick All families (school-wide) or one program only. Pick a Color, or keep the category's default.",
      },
      {
        title: "Add it to the calendar",
        description:
          "Add a Location and Description if you like, then click Add to calendar. Click an event later to Edit event or Delete it.",
      },
    ],
  },
  {
    id: "calendar-permissions",
    platform: "web",
    topic: "Schedule",
    title: "Let staff manage calendar events",
    summary: "Choose which teachers and staff can add and edit school events.",
    keywords: ["permissions", "calendar", "events", "teachers", "staff", "access", "role access"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "permissions" },
    },
    steps: [
      {
        title: "Open Permissions",
        description: "Open Schedule → Permissions. Only admins can add and edit school events until you change this.",
        action: { label: "Open Permissions", path: { feature: "schedule", query: "tab=permissions" } },
      },
      {
        title: "Turn on a whole role",
        description: "Under Role access, turn on All teachers or All staff.",
      },
      {
        title: "Or pick people",
        description: "Under Individual staff, tick the people who can manage calendar events.",
      },
      {
        title: "Save",
        description: "Click Save permissions.",
      },
    ],
  },
  {
    id: "book-visit-for-family",
    platform: "web",
    topic: "Schedule",
    title: "Book a visit for a family",
    summary: "Book a tour, interview or shadow day yourself when a family calls or emails.",
    keywords: ["book", "manual booking", "schedule visit", "tour", "interview", "shadow day", "phone"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "tours" },
    },
    steps: [
      {
        title: "Click Book for a family",
        description:
          "Open Schedule → Tours & interviews (or Shadow days) and click Book for a family.",
        action: { label: "Open Tours & interviews", path: { feature: "schedule", query: "tab=tours" } },
        shot: "web/book-visit-for-family-1",
      },
      {
        title: "Find the family",
        description:
          "Search by student, family or email and pick them. For a tour with no application yet, click Add guest contact, fill it in and click Continue to schedule.",
      },
      {
        title: "Pick the time",
        description: "Pick an open time slot, or an open shadow day.",
      },
      {
        title: "Confirm the booking",
        description:
          "Leave Send confirmation email on to email the family the details, then click Confirm booking.",
      },
    ],
  },
];
