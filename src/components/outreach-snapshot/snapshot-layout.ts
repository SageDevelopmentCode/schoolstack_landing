import { SNAPSHOT_AREAS, type SnapshotObservation } from "@/data/outreach/types";

const journeyIndex = (o: SnapshotObservation) => SNAPSHOT_AREAS.indexOf(o.area);

/** Journey order (find → tour → apply → enroll → pay → updates → website); stable within an area. */
function byJourney<T extends SnapshotObservation>(list: readonly T[]): T[] {
  return list
    .map((o, i) => ({ o, i }))
    .sort((a, b) => journeyIndex(a.o) - journeyIndex(b.o) || a.i - b.i)
    .map(({ o }) => o);
}

/**
 * Observations in display order: the ones phones show come first (up to `phoneCount`), then
 * the rest, each group in journey order. Picks: `featured` ones, then fixes they can click
 * through in their demo, then the others.
 */
export function orderSnapshotObservations<T extends SnapshotObservation>(
  observations: readonly T[],
  phoneCount: number,
): { ordered: T[]; phoneCount: number } {
  const journey = byJourney(observations);
  const rank = (o: T) => (o.featured ? 0 : o.fix.label === "in_demo" ? 1 : 2);
  const picks = new Set(
    journey
      .map((o, i) => ({ o, i }))
      .sort((a, b) => rank(a.o) - rank(b.o) || a.i - b.i)
      .slice(0, phoneCount)
      .map(({ o }) => o),
  );
  const shown = journey.filter((o) => picks.has(o));
  const rest = journey.filter((o) => !picks.has(o));
  return { ordered: [...shown, ...rest], phoneCount: shown.length };
}

/** `sms:` link with a first line typed for them (iOS and Android both read `?&body=`). */
export function smsWithBody(smsHref: string, body: string): string {
  return `${smsHref}?&body=${encodeURIComponent(body)}`;
}
