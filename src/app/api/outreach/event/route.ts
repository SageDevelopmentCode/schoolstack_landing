import { NextResponse } from "next/server";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { getOutreachPlan } from "@/data/outreach";
import { getSchoolDemoConfig } from "@/data/school-demos";
import { parseOutreachEvent } from "@/lib/outreach/outreach-event-input";
import { recordDemoStepReached, recordOutreachPageView } from "@/lib/outreach/page-views";
import { createAdminClient } from "@/utils/supabase/admin";

/**
 * Beacon from a school's snapshot or demo: they tapped Book or Text, booked a walkthrough, or got
 * further through the demo's steps. Saved for the /admin/research interaction history only (the
 * booking itself already pings Discord from /api/demo-requests).
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const event = parseOutreachEvent(raw);
  if (!event) return new NextResponse(null, { status: 400 });

  // Only real schools, so nobody can fill the history with made-up slugs.
  if (!getOutreachPlan(event.slug) && !getSchoolDemoConfig(event.slug)) {
    return new NextResponse(null, { status: 404 });
  }

  const admin = createAdminClient();
  try {
    if (event.kind === "demo_step_reached") {
      await recordDemoStepReached(admin, {
        slug: event.slug,
        step: event.step,
        stepCount: event.stepCount,
        visitId: event.visitId,
      });
    } else {
      await recordOutreachPageView(admin, { slug: event.slug, kind: event.kind, via: event.via });
    }
  } catch (error) {
    void logNotificationFailure(admin, {
      operation: "outreach_page_view_record",
      error,
      metadata: { ...event },
    });
  }
  return new NextResponse(null, { status: 204 });
}
