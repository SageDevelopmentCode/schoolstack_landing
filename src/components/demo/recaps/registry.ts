import type { ComponentType } from "react";

/**
 * Meeting recaps (`preview: "recap"`): the last step of a tour for a school we've already met,
 * written from that meeting. Keyed by the demo's `config.slug`; each loads only when its step
 * opens, so a school's demo never ships another school's recap.
 */
type RecapModule = { default: ComponentType<{ print?: boolean }> };
type RecapLoader = () => Promise<RecapModule>;

export const RECAP_REGISTRY: Record<string, RecapLoader> = {
  "micahs-mission-school": () => import("@/components/demo/recaps/MicahsMissionRecap"),
};

/** The loader for a school's recap, or null when it has none. */
export function getRecapLoader(slug: string): RecapLoader | null {
  return Object.prototype.hasOwnProperty.call(RECAP_REGISTRY, slug) ? RECAP_REGISTRY[slug] : null;
}

/**
 * The exported PDF of each recap, under public/. Made by `npm run export:recap-pdf` from the
 * print page (/demo/<route>/recap); re-run it after changing a recap's copy.
 */
export const RECAP_PDFS: Record<string, { href: string; filename: string }> = {
  "micahs-mission-school": {
    href: "/demo/recaps/micahs-mission-school.pdf",
    filename: "Micah's Mission × MudKitchen recap.pdf",
  },
};

/** A school's recap PDF, or null when it has none. */
export function getRecapPdf(slug: string): { href: string; filename: string } | null {
  return Object.prototype.hasOwnProperty.call(RECAP_PDFS, slug) ? RECAP_PDFS[slug] : null;
}
