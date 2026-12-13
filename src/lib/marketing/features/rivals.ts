import type { FeaturePageRivalId, RivalId } from "./types";

export type Rival = {
  id: RivalId;
  name: string;
  /** Who the product is built for, in their own positioning. */
  builtFor: string;
  url: string;
  /** When its cells were checked, if not COMPARISONS_CHECKED. */
  checked?: string;
};

/**
 * The school platforms every feature comparison names. Facts in comparison
 * cells come from each company's own public pages (see docs/features-research/_rivals.md).
 */
export const RIVALS: Rival[] = [
  { id: "schoolcues", name: "SchoolCues", builtFor: "Private K-12 schools, microschools too", url: "https://www.schoolcues.com", checked: "December 2026" },
  { id: "sycamore", name: "Sycamore School", builtFor: "Independent K-12 schools", url: "https://sycamoreleaf.com", checked: "December 2026" },
  { id: "gradelink", name: "Gradelink", builtFor: "Private K-12 schools", url: "https://gradelink.com", checked: "December 2026" },
  { id: "brightwheel", name: "Brightwheel", builtFor: "Childcare centers and preschools", url: "https://mybrightwheel.com" },
  { id: "playground", name: "Playground", builtFor: "Childcare programs", url: "https://www.tryplayground.com" },
  { id: "transparent-classroom", name: "Transparent Classroom", builtFor: "Montessori schools", url: "https://www.transparentclassroom.com" },
];

const FEATURE_PAGE_RIVAL_IDS: readonly FeaturePageRivalId[] = ["brightwheel", "playground", "transparent-classroom"];

/** The three rivals shown as columns on every /features page (the rest have /compare pages only). */
export const FEATURE_PAGE_RIVALS = RIVALS.filter((r): r is Rival & { id: FeaturePageRivalId } =>
  (FEATURE_PAGE_RIVAL_IDS as readonly string[]).includes(r.id),
);

export const COMPARISONS_CHECKED = "November 2026";

/**
 * When the feature and comparison content last changed (ISO date). Shown on the pages, used for
 * the sitemap and schema dateModified. Bump it whenever you edit a feature content file.
 */
export const FEATURES_CONTENT_UPDATED = "2026-12-13";

export function formatContentDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
