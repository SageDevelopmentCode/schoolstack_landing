import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoCalendarLinks } from "./demo-calendar-links";

const MEET = "https://meet.google.com/abc-defg-hij";

function params(url: string): URLSearchParams {
  return new URL(url).searchParams;
}

describe("demoCalendarLinks", () => {
  it("pins a Central winter slot to UTC for 20 minutes", () => {
    const links = demoCalendarLinks({
      scheduledDate: "2026-12-16",
      scheduledTime: "10:00 AM",
      schoolName: "Honeycomb Cottage School",
      meetingLink: MEET,
    });
    assert.ok(links);
    // 10:00 AM CST is 16:00 UTC.
    assert.equal(params(links.google).get("dates"), "20261216T160000Z/20261216T162000Z");
    assert.equal(params(links.outlook).get("startdt"), "2026-12-16T16:00:00Z");
    assert.equal(params(links.outlook).get("enddt"), "2026-12-16T16:20:00Z");
  });

  it("follows daylight saving time", () => {
    const links = demoCalendarLinks({
      scheduledDate: "2026-06-20",
      scheduledTime: "10:00 AM",
      schoolName: "Oak Grove",
      meetingLink: MEET,
    });
    assert.ok(links);
    // 10:00 AM CDT is 15:00 UTC.
    assert.equal(params(links.google).get("dates"), "20260620T150000Z/20260620T152000Z");
  });

  it("fills in the title, notes and location, URL-encoded", () => {
    const links = demoCalendarLinks({
      scheduledDate: "2026-12-16",
      scheduledTime: "10:00 AM",
      schoolName: "Rose & Thorn",
      meetingLink: MEET,
    });
    assert.ok(links);
    assert.ok(links.google.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE&"));
    assert.ok(links.outlook.startsWith("https://outlook.live.com/calendar/0/deeplink/compose?"));
    assert.ok(!links.google.includes("Rose & Thorn"), "school name must be encoded");
    for (const url of [links.google, links.outlook]) {
      const p = params(url);
      assert.equal(p.get("text") ?? p.get("subject"), "MudKitchen demo");
      assert.equal(p.get("location"), MEET);
      const notes = p.get("details") ?? p.get("body") ?? "";
      assert.ok(notes.startsWith(`Join the call: ${MEET}`), notes);
      assert.ok(notes.includes("Rose & Thorn"), notes);
    }
  });

  it("returns null until there is a link, so no event is saved that the later invite can't update", () => {
    for (const meetingLink of [undefined, null, "", "  "]) {
      assert.equal(
        demoCalendarLinks({
          scheduledDate: "2026-12-16",
          scheduledTime: "10:00 AM",
          schoolName: "Oak Grove",
          meetingLink,
        }),
        null,
        String(meetingLink),
      );
    }
  });

  it("returns null for a slot it can't read", () => {
    assert.equal(
      demoCalendarLinks({
        scheduledDate: "2026-12-16",
        scheduledTime: "soon",
        schoolName: "X",
        meetingLink: MEET,
      }),
      null,
    );
  });
});
