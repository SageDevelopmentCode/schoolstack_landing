"use client";

import { SITE_SECTION } from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { QUOTE } from "./content";
import { DriftingBee, HexShape } from "./motifs";

/** Steiner's words, which Honeycomb quotes on its story page, on a honey hexagon cluster. */
export default function HoneycombQuote() {
  const [lead, ...rest] = QUOTE.text.split(", ");
  return (
    <section className={`relative overflow-hidden ${SITE_SECTION}`}>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <HexShape className="absolute -left-10 top-10 h-28 w-32 rotate-[-8deg] opacity-70 @3xl/site:h-40 @3xl/site:w-44" fill="var(--sf-butter)" stroke="transparent" />
        <HexShape className="absolute -right-8 bottom-6 h-32 w-36 rotate-[6deg] opacity-70 @3xl/site:h-44 @3xl/site:w-48" fill="var(--sf-butter)" stroke="transparent" />
      </div>
      <SiteReveal className="relative mx-auto max-w-[980px] px-5 text-center @3xl/site:px-10">
        <DriftingBee
          className="left-1/2 -top-14"
          size="h-9 w-11"
          path={{ x: [0, 30, -24, 0], y: [0, -10, 8], rotate: [0, 6, -6, 0] }}
          duration={12}
        />
        <figure>
          <blockquote className="sf-display mx-auto text-balance text-[clamp(1.9rem,4cqw,3.4rem)] leading-[1.06] text-[var(--sf-ink)]">
            &ldquo;{lead},{" "}
            <SiteAccent>{rest.join(", ")}</SiteAccent>&rdquo;
          </blockquote>
          <figcaption className="mt-8 inline-flex items-center gap-3 text-[13px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-ink)]/75">
            <HexShape className="h-4 w-[18px]" fill="var(--sf-school-primary)" strokeWidth={2} />
            {QUOTE.attribution}
            <HexShape className="h-4 w-[18px]" fill="var(--sf-school-primary)" strokeWidth={2} />
          </figcaption>
        </figure>
      </SiteReveal>
    </section>
  );
}
