import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDemoBookingConfirmationHtml, buildDemoMeetingLinkHtml } from "./emails";

const MEET = "https://meet.google.com/abc-defg-hij";
const BOOKING = {
  name: "Ada Lovelace",
  schoolName: "Oak Grove",
  scheduledDate: "2026-12-16",
  scheduledTime: "10:00 AM",
};

const GOOGLE = "calendar.google.com/calendar/render";
const OUTLOOK = "outlook.live.com/calendar";

describe("demo booking emails: add to calendar", () => {
  it("offers only the attached invite when the booking has no link yet", () => {
    const html = buildDemoBookingConfirmationHtml({ ...BOOKING, meetingLink: null });
    assert.ok(!html.includes(GOOGLE), "no Google template link without a call link");
    assert.ok(!html.includes(OUTLOOK), "no Outlook template link without a call link");
    assert.ok(html.includes("open the invite attached to this email"));
    assert.ok(html.includes("updates that same event"));
  });

  it("offers Google and Outlook once the booking has a link", () => {
    const html = buildDemoBookingConfirmationHtml({ ...BOOKING, meetingLink: MEET });
    assert.ok(html.includes(GOOGLE));
    assert.ok(html.includes(OUTLOOK));
    assert.ok(!html.includes("updates that same event"));
  });

  it("leaves the calendar section out when the slot can't be read", () => {
    const html = buildDemoBookingConfirmationHtml({ ...BOOKING, scheduledTime: "soon" });
    assert.ok(!html.includes(GOOGLE));
    assert.ok(!html.includes("open the invite attached to this email"));
  });

  it("tells people who already added the demo to update it from the new invite", () => {
    const html = buildDemoMeetingLinkHtml({
      ...BOOKING,
      id: "req-1",
      email: "ada@example.com",
      meetingLink: MEET,
    });
    assert.ok(html.includes(GOOGLE));
    assert.ok(html.includes(OUTLOOK));
    assert.ok(html.includes("updates that event with the link"));
    assert.ok(html.includes("no need to add it again"));
  });
});
