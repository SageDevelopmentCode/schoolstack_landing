import { NextResponse } from "next/server";
import { logNotificationFailure } from "@/lib/admissions/notification-logging";
import { getOutreachPlan } from "@/data/outreach";
import { notifyOutreachSnapshotViewed } from "@/lib/discord";
import { recordOutreachPageView } from "@/lib/outreach/page-views";
import { PRODUCTION_SITE_URL } from "@/lib/site";
import { createAdminClient } from "@/utils/supabase/admin";

/** One alert per school per window, per server instance (views repeat as people scroll back). */
const THROTTLE_MS = 30 * 60 * 1000;
const lastAlertAt = new Map<string, number>();

/** Beacon from /snapshot/<slug>/<token>: tells Julius on Discord that the school opened it. */
export async function POST(request: Request) {
  let slug = "";
  let token = "";
  let viaLetter = false;
  try {
    const body = (await request.json()) as { slug?: unknown; token?: unknown; via?: unknown };
    slug = typeof body.slug === "string" ? body.slug : "";
    token = typeof body.token === "string" ? body.token : "";
    viaLetter = body.via === "letter";
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const plan = getOutreachPlan(slug);
  if (!plan?.snapshot || plan.snapshot.token !== token) return new NextResponse(null, { status: 404 });

  // Saved for the /admin/research interaction history on every open (Discord below is throttled).
  const fromLetter = viaLetter && Boolean(plan.letter);
  await recordView(slug, fromLetter);

  const now = Date.now();
  const key = viaLetter ? `${slug}:letter` : slug;
  const last = lastAlertAt.get(key) ?? 0;
  if (now - last < THROTTLE_MS) return new NextResponse(null, { status: 204 });
  lastAlertAt.set(key, now);

  try {
    await notifyOutreachSnapshotViewed({
      schoolName: plan.schoolName,
      slug,
      adminUrl: `${PRODUCTION_SITE_URL}/admin/research?demo=${encodeURIComponent(slug)}`,
      viaLetter: fromLetter,
    });
  } catch (error) {
    lastAlertAt.delete(key);
    void logNotificationFailure(createAdminClient(), {
      operation: "outreach_snapshot_view_discord",
      error,
      metadata: { slug, viaLetter },
    });
  }
  return new NextResponse(null, { status: 204 });
}

async function recordView(slug: string, fromLetter: boolean) {
  const admin = createAdminClient();
  try {
    await recordOutreachPageView(admin, { slug, kind: "snapshot_opened", via: fromLetter ? "letter" : null });
  } catch (error) {
    void logNotificationFailure(admin, {
      operation: "outreach_page_view_record",
      error,
      metadata: { slug, kind: "snapshot_opened", viaLetter: fromLetter },
    });
  }
}
