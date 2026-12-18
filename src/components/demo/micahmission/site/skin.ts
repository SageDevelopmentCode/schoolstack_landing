import type { CSSProperties } from "react";
import { bebasNeue, dmSans, instrumentSerif } from "@/lib/fonts/local";

/**
 * Micah's Mission's own look for their bespoke site, taken from their 2025-26 Impact Report:
 * harbor-blue panels, a gold and navy sailboat, tall condensed caps, numbered pages and
 * running headers. It lives only inside the site (the tour chrome, portals and app shots keep
 * the school's purple `config.theme`).
 *
 * Contrast: body text is ink or `--mm-soft` on paper, mist or white (all 7:1 or more); gold is
 * a fill, and only ever text on navy (6.5:1). Navy on gold is 6.6:1.
 */
export const MM = {
  mist: "#D9ECF2",
  mistDeep: "#BFDDE8",
  navy: "#1E3A55",
  navyDeep: "#132840",
  gold: "#F2B33D",
  goldSoft: "#FCE7B6",
  paper: "#FBF7EE",
  ink: "#1B2733",
  soft: "#44556A",
  purple: "#5B2C8C",
  line: "rgba(30, 58, 85, 0.16)",
} as const;

/** On the site's scroll root (via the shell's `chrome`): fonts and the `--mm-*` palette. */
export const MM_SCOPE_CLASS = `${bebasNeue.variable} ${dmSans.variable} ${instrumentSerif.variable}`;

export const MM_SCOPE_STYLE: CSSProperties = {
  ["--mm-mist" as string]: MM.mist,
  ["--mm-mist-deep" as string]: MM.mistDeep,
  ["--mm-navy" as string]: MM.navy,
  ["--mm-navy-deep" as string]: MM.navyDeep,
  ["--mm-gold" as string]: MM.gold,
  ["--mm-gold-soft" as string]: MM.goldSoft,
  ["--mm-paper" as string]: MM.paper,
  ["--mm-ink" as string]: MM.ink,
  ["--mm-soft" as string]: MM.soft,
  ["--mm-purple" as string]: MM.purple,
  ["--mm-line" as string]: MM.line,
  fontFamily: "var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif",
  background: MM.paper,
  color: MM.ink,
};

/** Tall condensed caps (Bebas Neue), the report's headline face. */
export const MM_DISPLAY = "[font-family:var(--font-bebas-neue),Impact,sans-serif] font-normal uppercase leading-[0.9] tracking-[0.01em]";
/** Scripture and quotes, in a light italic serif. */
export const MM_SERIF = "[font-family:var(--font-instrument-serif),Georgia,serif] italic font-normal";
/** Small spaced caps: running heads, eyebrows and labels. */
export const MM_EYEBROW = "text-[11.5px] font-semibold uppercase tracking-[0.28em]";
export const MM_BODY = "text-[16px] leading-[1.7] text-[var(--mm-soft)] [overflow-wrap:anywhere]";
export const MM_CONTAINER = "mx-auto w-full max-w-[1240px] px-5 @3xl/site:px-10";
export const MM_SECTION = "py-20 @3xl/site:py-28";
export const MM_EASE = [0.22, 1, 0.36, 1] as const;

/** The school year the site speaks from (the 2025-26 numbers are their published report). */
export const MM_YEAR = "2026–27 SY";
export const MM_REPORT_YEAR = "2025–26";
