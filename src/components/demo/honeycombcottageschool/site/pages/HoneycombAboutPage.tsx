"use client";

import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { SITE_BODY, SITE_CONTAINER, SITE_SECTION, SITE_TINT_BG, tiltAt } from "@/components/sections/website-demo/site-garden-theme";
import { SiteReveal, SiteSectionIntro } from "@/components/sections/website-demo/garden/SiteKit";
import HoneycombThreeFold from "../HoneycombThreeFold";
import { HexShape } from "../motifs";
import { ABOUT } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

/** Their About page: Our Story, Our Team (head · heart · hands), and how families gather. */
export default function HoneycombAboutPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <HoneycombPageHeader copy={ABOUT.header} {...pageHeaderProps(api)} />
      <HoneycombThreeFold />
      <section className={`${SITE_CONTAINER} ${SITE_SECTION}`}>
        <SiteSectionIntro heading={ABOUT.gatherHeading} accent={ABOUT.gatherAccent} subtitle={ABOUT.gatherLead} />
        <ul className="mt-12 grid gap-5 @2xl/site:grid-cols-2 @4xl/site:grid-cols-3 @6xl/site:grid-cols-5">
          {ABOUT.gatherings.map((g, i) => (
            <SiteReveal as="li" key={g.title} delay={i * 0.06}>
              <div
                className={`group h-full rounded-[24px] border-2 border-[var(--sf-ink)] p-5 shadow-[0_5px_0_0_var(--sf-ink)] transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:!rotate-0 ${SITE_TINT_BG[i % SITE_TINT_BG.length]}`}
                style={{ rotate: tiltAt(i) }}
              >
                <span className="relative flex h-11 w-12 items-center justify-center" aria-hidden="true">
                  <HexShape className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:rotate-[30deg]" fill="#ffffff" strokeWidth={2.4} />
                  <span className="sf-hand relative text-[1.2rem] leading-none text-[var(--sf-ink)]">{i + 1}</span>
                </span>
                <h3 className="sf-display mt-4 text-[1.3rem] leading-[1.05] text-[var(--sf-ink)]">{g.title}</h3>
                <p className={`${SITE_BODY} mt-2 !text-[14.5px] !text-[var(--sf-ink)]/75`}>{g.desc}</p>
              </div>
            </SiteReveal>
          ))}
        </ul>
      </section>
    </>
  );
}
