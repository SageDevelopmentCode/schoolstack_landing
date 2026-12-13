"use client";

import { BookOpen, Soup } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import {
  SITE_BODY,
  SITE_CONTAINER,
  SITE_H2,
  SITE_LEAD,
  SITE_SECTION,
  tiltAt,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal, SiteStickyNote } from "@/components/sections/website-demo/garden/SiteKit";
import HoneycombQuote from "../HoneycombQuote";
import HoneycombWeek from "../HoneycombWeek";
import { HexShape } from "../motifs";
import { PHILOSOPHY } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

/** Their Philosophy page: the hybrid home/school model, the class facts, meals, Steiner's words. */
export default function HoneycombPhilosophyPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <HoneycombPageHeader copy={PHILOSOPHY.header} {...pageHeaderProps(api)} />

      <section className={`${SITE_CONTAINER} ${SITE_SECTION} !pt-10`}>
        <div className="grid gap-10 @4xl/site:grid-cols-[1.3fr_1fr] @4xl/site:items-start @4xl/site:gap-16">
          <SiteReveal>
            <h2 className={`${SITE_H2} text-balance`}>
              {PHILOSOPHY.introHeading} <SiteAccent>{PHILOSOPHY.introAccent}</SiteAccent>
            </h2>
            {PHILOSOPHY.intro.map((p, i) => (
              <p key={i} className={`${i === 0 ? SITE_LEAD : SITE_BODY} mt-5 max-w-[620px]`}>
                {p}
              </p>
            ))}
          </SiteReveal>
          <SiteReveal delay={0.12} className="@4xl/site:pt-6">
            <SiteStickyNote tilt={1.8} tint="bg-[var(--sf-butter)]">
              <span className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white ring-2 ring-[var(--sf-ink)]">
                  <Soup className="h-5 w-5 text-[var(--sf-ink)]" strokeWidth={2.3} aria-hidden />
                </span>
                <h3 className="sf-display text-[1.25rem] leading-[1.05] text-[var(--sf-ink)]">{PHILOSOPHY.mealsHeading}</h3>
              </span>
              <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[var(--sf-ink)]/80">{PHILOSOPHY.meals}</p>
            </SiteStickyNote>
          </SiteReveal>
        </div>

        <ul className="mt-14 grid gap-5 @2xl/site:grid-cols-2 @5xl/site:grid-cols-3">
          {PHILOSOPHY.facts.map((f, i) => (
            <SiteReveal as="li" key={f.value} delay={(i % 3) * 0.07}>
              <div
                className="group flex h-full items-start gap-4 rounded-[24px] border-2 border-[var(--sf-ink)] bg-white p-5 shadow-[0_5px_0_0_var(--sf-ink)] transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:!rotate-0"
                style={{ rotate: tiltAt(i) }}
              >
                <span className="relative flex h-[74px] w-[86px] shrink-0 items-center justify-center" aria-hidden="true">
                  <HexShape
                    className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110"
                    fill={i % 2 ? "var(--sf-sky)" : "var(--sf-butter)"}
                    strokeWidth={2.4}
                  />
                  <span className="sf-display relative whitespace-nowrap text-[1rem] leading-none text-[var(--sf-ink)]">{f.value}</span>
                </span>
                <p className={`${SITE_BODY} !text-[15px] !text-[var(--sf-ink)]/80`}>{f.label}</p>
              </div>
            </SiteReveal>
          ))}
        </ul>
      </section>

      <HoneycombWeek />
      <HoneycombQuote />

      <section className={`${SITE_CONTAINER} -mt-6 pb-20 @3xl/site:pb-28`} aria-label="Read more">
        <SiteReveal className="flex flex-col items-center gap-3 text-center">
          <p className="sf-hand text-[1.3rem] leading-none text-[var(--sf-soft)]">read more about Waldorf education</p>
          <ul className="flex flex-wrap justify-center gap-2.5">
            {PHILOSOPHY.readMore.map((label) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--sf-ink)] bg-white px-4 py-2 text-[14px] font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
              >
                <BookOpen className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </SiteReveal>
      </section>
    </>
  );
}
