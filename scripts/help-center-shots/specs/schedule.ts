import type { HelpShotSpec } from "../types";

export const scheduleShotSpecs: HelpShotSpec[] = [
  {
    id: "web/set-tour-interview-availability-2",
    platform: "web",
    path: "schedule?tab=tours",
    setup: ["Click the next Tuesday on the calendar"],
    needs:
      "Open tour times on Tuesdays and Thursdays for the next three weeks (9:00–11:00 AM), with one of them booked so Open, Closed and Booked all show.",
    caption: "Schedule · Tours & interviews · Availability",
    alt: "The tour and interview availability calendar with a Tuesday selected and its time slots marked Open, Closed and Booked.",
  },
  {
    id: "web/public-tour-page-1",
    platform: "web",
    path: "schedule?tab=tours&toursSubtab=public-tour",
    setup: [],
    highlight: '[data-testid="public-tour-status"]',
    needs:
      "The public tour page switched on for Your School by MudKitchen (so it shows Live for families and the link), plus a headline and intro.",
    caption: "Schedule · Tours & interviews · Public tour page",
    alt: "The Public tour page tab showing the live tour page link with Copy link, and the Words, Times, Questions and Share steps.",
  },
  {
    id: "web/scheduled-visit-reminder-emails-2",
    platform: "web",
    path: "notifications?channel=visits",
    setup: [],
    highlight: '[data-testid="notification-channel-card"]',
    needs:
      "The Visits & scheduling alert channel turned on, with Include org admins on and one additional email (e.g. admissions@your-school.test).",
    caption: "Alerts · Visits & scheduling",
    alt: "The Visits & scheduling alert channel, turned on, with its list of people who get visit emails and the Add someone field.",
  },
  {
    id: "web/set-shadow-day-availability-2",
    platform: "web",
    path: "schedule?tab=shadow",
    setup: ["Click an open day on the calendar"],
    highlight: '[data-testid="observation-day-toggle"]',
    needs:
      "Three or four open shadow days next month (whole-day mode), one of them booked by the Walsh family, so open and booked days both show.",
    caption: "Schedule · Shadow days",
    alt: "The shadow day calendar with an open day selected and the Close this day button beside it.",
  },
  {
    id: "web/view-scheduled-visits-1",
    platform: "web",
    path: "schedule?tab=visits",
    setup: [],
    highlight: '[data-testid="schedule-visits"]',
    needs:
      "Booked visits of each type: two public campus tours, the Silva family interview and the Walsh family shadow day.",
    caption: "Schedule · All visits",
    alt: "The All visits tab listing booked tours, an interview and a shadow day with filters for type and timing.",
  },
  {
    id: "web/book-visit-for-family-1",
    platform: "web",
    path: "schedule?tab=tours",
    setup: ["Click Book for a family"],
    needs:
      "At least one submitted application with a tour or interview step still to schedule, so the family search lists a result.",
    caption: "Schedule · Book for a family",
    alt: "The Book tour or interview dialog with the family search and the Add guest contact option.",
  },
];
