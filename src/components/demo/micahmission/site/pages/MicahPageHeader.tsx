"use client";

import type { RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { MicahNav } from "../chrome";
import { MatPhoto, RunningHead } from "../kit";
import { BobbingSailboat, Waves } from "../motifs";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW } from "../skin";
import type { PageHeaderCopy } from "../pages-content";

type Props = {
  copy: PageHeaderCopy;
  /** The report-style page number in the running head. */
  page: string;
  heroRef: RefObject<HTMLElement | null>;
  config: WebsiteMainApi["config"];
  activeNav: number;
  onNavLinkClick: (index: number) => void;
  onCtaClick: () => void;
  onHome: () => boolean;
  isWide: boolean;
};

/** The header's props from the shell's api (the ref is handed over, never read). */
export const pageHeaderProps = (api: WebsiteMainApi) => ({
  heroRef: api.heroRef,
  config: api.config,
  activeNav: api.activeNav,
  onNavLinkClick: api.onNavLinkClick,
  onCtaClick: api.onCtaClick,
  onHome: api.scrollToTop,
  isWide: api.isWide,
});

/**
 * The top of an inner page, like a section opener in their Impact Report: running head with
 * the page number, a "Home / Page" trail, the title in tall caps (the end on a navy band) and
 * one photo on a harbor panel under the gold sailboat. Carries `heroRef`, so the sticky nav
 * slides in once it scrolls away.
 */
export default function MicahPageHeader({ copy, page, heroRef, config, activeNav, onNavLinkClick, onCtaClick, onHome, isWide }: Props) {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.8, ease: MM_EASE },
  });

  return (
    <section ref={heroRef} className="relative overflow-hidden bg-[var(--mm-paper)] pb-16 pt-4 @3xl/site:pb-20">
      <div className={`relative z-30 ${MM_CONTAINER}`}>
        <MicahNav config={config} activeNav={activeNav} onNavLinkClick={onNavLinkClick} onCtaClick={onCtaClick} scrollToTop={onHome} isWide={isWide} />
        <div className="mt-8">
          <RunningHead page={page} />
        </div>
      </div>

      <div className={`relative z-20 mt-10 grid items-center gap-12 ${MM_CONTAINER} @3xl/site:mt-14 @4xl/site:grid-cols-[1.3fr_1fr] @4xl/site:gap-14`}>
        <div className="min-w-0">
          <motion.nav aria-label="Breadcrumb" {...rise(0.05)}>
            <ol className={`${MM_EYEBROW} flex items-center gap-2 !text-[11px] text-[var(--mm-soft)]`}>
              <li>
                <button type="button" onClick={onHome} className="cursor-pointer underline decoration-[var(--mm-gold)] decoration-2 underline-offset-4 hover:text-[var(--mm-navy)]">
                  Home
                </button>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-[var(--mm-navy)]">
                {copy.eyebrow}
              </li>
            </ol>
          </motion.nav>

          <motion.h1 className={`${MM_DISPLAY} mt-6 text-[clamp(3.2rem,8.4cqw,6.6rem)] text-[var(--mm-navy)]`} {...rise(0.12)}>
            {copy.title}{" "}
            <span className="mt-2 inline-block bg-[var(--mm-navy)] px-3 pt-2 text-[var(--mm-gold)] [box-decoration-break:clone]">{copy.accent}</span>
          </motion.h1>
          <motion.p className={`${MM_BODY} mt-7 max-w-[580px] !text-[17.5px]`} {...rise(0.22)}>
            {copy.lead}
          </motion.p>
        </div>

        <motion.div className="relative mx-auto w-full max-w-[420px]" {...rise(0.18)}>
          <div className="absolute -right-4 -top-4 bottom-8 left-8 bg-[var(--mm-mist)]" aria-hidden="true" />
          <MatPhoto src={copy.image} alt={copy.imageAlt} className="aspect-[5/4] w-full" priority sizes="420px" />
          <BobbingSailboat className="absolute -bottom-6 -left-6 h-24 w-20" delay={0.6} />
        </motion.div>
      </div>
      <Waves className="absolute inset-x-0 bottom-3 h-6 w-full" />
    </section>
  );
}
