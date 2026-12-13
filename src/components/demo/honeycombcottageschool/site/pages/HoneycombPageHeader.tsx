"use client";

import type { RefObject } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import SiteNavBar from "@/components/sections/website-demo/sections/SiteNavBar";
import { SITE_CONTAINER, SITE_EASE, SITE_LEAD } from "@/components/sections/website-demo/site-garden-theme";
import { SiteSquiggleAccent } from "@/components/sections/website-demo/garden/SiteKit";
import { DriftingBee, HexShape, HoneycombPattern } from "../motifs";
import type { PageHeaderCopy } from "../pages-content";

/**
 * The top of an inner page: the site nav, a "Home › Page" trail, the page title with
 * Honeycomb's squiggle, and one of their photos in an arched frame.
 * Carries `heroRef`, so the sticky nav slides in once it scrolls away.
 */
type Props = {
  copy: PageHeaderCopy;
  heroRef: RefObject<HTMLElement | null>;
  config: WebsiteMainApi["config"];
  activeNav: number;
  onNavLinkClick: (index: number) => void;
  onCtaClick: () => void;
  onHome: () => void;
  pageMenu: boolean;
};

/** The header's props from the shell's api (the ref is handed over, never read). */
export const pageHeaderProps = (api: WebsiteMainApi) => ({
  heroRef: api.heroRef,
  config: api.config,
  activeNav: api.activeNav,
  onNavLinkClick: api.onNavLinkClick,
  onCtaClick: api.onCtaClick,
  onHome: api.scrollToTop,
  pageMenu: api.pageNav,
});

export default function HoneycombPageHeader({
  copy,
  heroRef,
  config,
  activeNav,
  onNavLinkClick,
  onCtaClick,
  onHome,
  pageMenu,
}: Props) {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.7, ease: SITE_EASE },
  });

  return (
    <section ref={heroRef} className="relative overflow-hidden bg-[var(--sf-cream)] pb-14 pt-4 @3xl/site:pb-20 @3xl/site:pt-5">
      <HoneycombPattern className="absolute inset-0 h-full w-full" opacity={0.06} />
      <div className={`relative z-30 ${SITE_CONTAINER}`}>
        <SiteNavBar
          config={config}
          activeNav={activeNav}
          onNavLinkClick={onNavLinkClick}
          onCtaClick={onCtaClick}
          onScrollToTop={onHome}
          pageMenu={pageMenu}
        />
      </div>

      <div className={`relative z-20 mt-10 grid items-center gap-10 ${SITE_CONTAINER} @3xl/site:mt-14 @4xl/site:grid-cols-[1.2fr_1fr] @4xl/site:gap-14`}>
        <div className="min-w-0">
          <motion.nav aria-label="Breadcrumb" {...rise(0.05)}>
            <ol className="flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--sf-soft)]">
              <li>
                <button
                  type="button"
                  onClick={onHome}
                  className="cursor-pointer rounded-md underline decoration-[var(--sf-butter)] decoration-[3px] underline-offset-4 hover:text-[var(--sf-ink)] hover:decoration-[var(--sf-clay)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                >
                  Home
                </button>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.8} />
              </li>
              <li aria-current="page" className="text-[var(--sf-ink)]">
                {copy.eyebrow}
              </li>
            </ol>
          </motion.nav>

          <motion.h1
            className="sf-display mt-5 text-balance text-[clamp(2.3rem,5cqw,4.2rem)] leading-[0.98] text-[var(--sf-ink)]"
            {...rise(0.14)}
          >
            {copy.title}{" "}
            <SiteSquiggleAccent className="text-[var(--sf-accent-ink)]" squiggleColor="var(--sf-school-primary)">
              {copy.accent}
            </SiteSquiggleAccent>
          </motion.h1>
          <motion.p className={`${SITE_LEAD} mt-6 max-w-[560px]`} {...rise(0.24)}>
            {copy.lead}
          </motion.p>
        </div>

        <motion.div
          className="relative mx-auto w-full max-w-[300px] @4xl/site:max-w-[360px]"
          initial={reduce ? false : { opacity: 0, y: 24, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: 2.5 }}
          transition={{ delay: 0.2, duration: 0.9, ease: SITE_EASE }}
        >
          <HexShape
            className="absolute -left-8 -top-6 h-16 w-[72px] -rotate-12"
            fill="var(--sf-school-primary)"
            strokeWidth={2}
          />
          <div className="relative overflow-hidden rounded-t-[999px] rounded-b-[26px] border-2 border-[var(--sf-ink)] bg-white p-2 shadow-[0_7px_0_0_var(--sf-ink)]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[18px] border-2 border-[var(--sf-ink)] bg-[var(--sf-cream)]">
              <Image src={copy.image} alt={copy.imageAlt} fill preload sizes="(min-width: 1024px) 360px, 300px" className="object-cover" />
            </div>
          </div>
          <DriftingBee
            className="-right-4 top-[18%]"
            size="h-8 w-10"
            path={{ x: [0, -26, 12, 30, 0], y: [0, 16, -12, 6], rotate: [0, -8, 6, 10, 0] }}
            duration={14}
            delay={0.8}
          />
        </motion.div>
      </div>
    </section>
  );
}
