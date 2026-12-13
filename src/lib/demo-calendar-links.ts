import {
  DEMO_CALL_MINUTES,
  DEMO_EVENT_TITLE,
  demoBookingEventDescription,
} from "@/lib/demo-booking-ics";
import { demoCanonicalSlotToInstant } from "@/lib/demo-scheduler-timezone";

export type DemoCalendarLinkInput = {
  /** The booked slot as stored: a Central (CT) date and time label. */
  scheduledDate: string;
  scheduledTime: string;
  schoolName: string;
  meetingLink?: string | null;
};

export type DemoCalendarLinks = {
  /** Opens Google Calendar's "new event" page, filled in. */
  google: string;
  /** Opens Outlook on the web's "new event" page, filled in. */
  outlook: string;
};

/** 20261216T160000Z: the compact UTC form Google Calendar takes. */
function googleUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** 2026-12-16T16:00:00Z: Outlook takes plain ISO in UTC. */
function isoUtc(d: Date): string {
  return d.toISOString().replace(/\.\d{3}/, "");
}

/**
 * One-click "add to calendar" links for a booked demo. The times are UTC, so each calendar
 * shows the call in the person's own timezone, at the same instant as the attached .ics.
 * Returns null when the slot can't be parsed.
 */
export function demoCalendarLinks(input: DemoCalendarLinkInput): DemoCalendarLinks | null {
  const start = demoCanonicalSlotToInstant(input.scheduledDate, input.scheduledTime);
  if (!start) return null;
  const end = new Date(start.getTime() + DEMO_CALL_MINUTES * 60_000);
  const link = input.meetingLink?.trim() || null;
  const details = demoBookingEventDescription(input.schoolName, link);

  const google = new URLSearchParams({
    action: "TEMPLATE",
    text: DEMO_EVENT_TITLE,
    dates: `${googleUtc(start)}/${googleUtc(end)}`,
    details,
  });
  if (link) google.set("location", link);

  const outlook = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: DEMO_EVENT_TITLE,
    startdt: isoUtc(start),
    enddt: isoUtc(end),
    body: details,
  });
  if (link) outlook.set("location", link);

  return {
    google: `https://calendar.google.com/calendar/render?${google.toString()}`,
    outlook: `https://outlook.live.com/calendar/0/deeplink/compose?${outlook.toString()}`,
  };
}
