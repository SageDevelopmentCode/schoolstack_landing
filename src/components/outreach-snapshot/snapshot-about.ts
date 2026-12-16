import { FEATURES, getFeature } from "@/lib/marketing/features";
import type { Feature, FeatureRole, FeatureShot, FeatureSlug } from "@/lib/marketing/features/types";

/**
 * The snapshot's "One app for everyone at your school" tabs: four features per role
 * (a condensed /features) and one real screen per role. Admins see a web page; families
 * and teachers see the phone app, since that's where they use it most.
 */
export const ROLE_PICKS: Record<FeatureRole, { slugs: FeatureSlug[]; shot: string }> = {
  admin: {
    slugs: ["admissions", "tuition-billing", "school-website", "messages"],
    shot: "/images/features/admissions/web-admin-submissions.webp",
  },
  family: {
    slugs: ["mobile-app", "admissions", "tuition-billing", "photos"],
    shot: "/images/features/mobile-app/mobile-parent-home.webp",
  },
  staff: {
    slugs: ["attendance", "staff-hours", "messages", "photos"],
    shot: "/images/features/mobile-app/mobile-teacher-home.webp",
  },
};

export const ROLE_PICK_COUNT = 4;

export type RoleFeature = { feature: Feature; line: string };

/**
 * A role's picks, each with its one line for that role. A pick that doesn't serve the role
 * (or has no line for it) is dropped and the list is topped up from /features order.
 */
export function pickRoleFeatures(role: FeatureRole): { features: RoleFeature[]; shot: FeatureShot | undefined } {
  const withLine = (f: Feature | undefined): RoleFeature | null => {
    const line = f?.roles.includes(role) ? f.roleLines[role] : undefined;
    return f && line ? { feature: f, line } : null;
  };
  const picks = ROLE_PICKS[role].slugs.map((slug) => withLine(getFeature(slug))).filter((p): p is RoleFeature => p !== null);
  for (const f of FEATURES) {
    if (picks.length >= ROLE_PICK_COUNT) break;
    const extra = picks.some((p) => p.feature.slug === f.slug) ? null : withLine(f);
    if (extra) picks.push(extra);
  }
  const shot = FEATURES.flatMap((f) => f.shots).find((s) => s.src === ROLE_PICKS[role].shot);
  return { features: picks.slice(0, ROLE_PICK_COUNT), shot };
}
