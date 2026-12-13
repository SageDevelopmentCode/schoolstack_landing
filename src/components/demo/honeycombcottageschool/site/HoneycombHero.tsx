"use client";

import { useEffect, type RefObject } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { SchoolWebsiteDemoConfig } from "@/data/school-demos/types";
import DemoWebsiteButton from "@/components/sections/website-demo/DemoWebsiteButton";
import SiteNavBar from "@/components/sections/website-demo/sections/SiteNavBar";
import { SITE_CONTAINER, SITE_EASE, SITE_LEAD } from "@/components/sections/website-demo/site-garden-theme";
import { SiteSquiggleAccent } from "@/components/sections/website-demo/garden/SiteKit";
import { HERO, LOGO } from "./content";
import { DriftingBee, HexShape } from "./motifs";

type Props = {
  config: SchoolWebsiteDemoConfig;
  heroRef: RefObject<HTMLElement | null>;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  activeNav: number;
  onNavLinkClick: (index: number) => void;
  onCtaClick: () => void;
  onScrollToTop: () => void;
  onSeeWeek: () => void;
  /** The nav links open pages (see SiteNavBar). */
  pageMenu?: boolean;
};

/**
 * Honeycomb's watercolor cottage, its edges dissolving into the paper, drifting a little
 * slower than the page. The welcome sits on the cream beside it (below it on phones).
 */
export default function HoneycombHero({
  config,
  heroRef,
  scrollContainerRef,
  activeNav,
  onNavLinkClick,
  onCtaClick,
  onScrollToTop,
  onSeeWeek,
  pageMenu = false,
}: Props) {
  const reduce = useReducedMotion();
  // The site scrolls inside its own container, so follow that rather than the window.
  const scrollY = useMotionValue(0);
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || reduce) return;
    const update = () => scrollY.set(el.scrollTop);
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, [reduce, scrollContainerRef, scrollY]);
  const imageY = useTransform(scrollY, [0, 900], [0, 150], { clamp: true });
  const imageScale = useTransform(scrollY, [0, 900], [1.04, 1.1], { clamp: true });
  const copyY = useTransform(scrollY, [0, 900], [0, -40], { clamp: true });

  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.8, ease: SITE_EASE },
  });

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden bg-[var(--sf-cream)] pb-16 pt-4 @3xl/site:pt-5 @4xl/site:pb-24"
    >
      <div className={`relative z-30 ${SITE_CONTAINER}`}>
        <SiteNavBar
          config={config}
          activeNav={activeNav}
          onNavLinkClick={onNavLinkClick}
          onCtaClick={onCtaClick}
          onScrollToTop={onScrollToTop}
          pageMenu={pageMenu}
        />
      </div>

      {/* The watercolor: below the nav on phones, the right two-thirds on wide frames. */}
      <div className="relative -mt-2 h-[300px] @2xl/site:h-[420px] @4xl/site:absolute @4xl/site:right-0 @4xl/site:top-[92px] @4xl/site:mt-0 @4xl/site:aspect-[3/2] @4xl/site:h-auto @4xl/site:w-[63%]">
        <motion.div
          className="absolute inset-0 mask-b-from-70% mask-b-to-100% mask-t-from-85% @4xl/site:mask-l-from-60% @4xl/site:mask-l-to-100% @4xl/site:mask-b-from-75% @4xl/site:mask-t-from-88% @4xl/site:mask-r-from-92%"
          style={reduce ? undefined : { y: imageY, scale: imageScale }}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, ease: SITE_EASE }}
        >
          <Image
            src={HERO.image}
            alt={HERO.imageAlt}
            fill
            preload
            sizes="(min-width: 1024px) 63vw, 100vw"
            className="object-cover object-[28%_55%]"
          />
        </motion.div>
        <DriftingBee
          className="left-[6%] top-[16%] @4xl/site:left-[30%] @4xl/site:top-[14%]"
          size="h-9 w-11 @3xl/site:h-11 @3xl/site:w-14"
          path={{ x: [0, 46, 90, 40, -20, 0], y: [0, -26, 6, 22], rotate: [0, 8, -4, -10, 4, 0] }}
          duration={15}
          delay={0.9}
        />
        <DriftingBee
          className="left-[68%] top-[66%] @4xl/site:left-[66%] @4xl/site:top-[68%]"
          size="h-7 w-9 @3xl/site:h-9 @3xl/site:w-11"
          path={{ x: [0, -34, 10, 60, 24, 0], y: [0, 18, -14, 10], rotate: [0, -10, 6, 12, -6, 0] }}
          duration={19}
          delay={1.4}
        />
      </div>

      <motion.div
        className={`relative z-20 -mt-14 ${SITE_CONTAINER} @4xl/site:mt-16`}
        style={reduce ? undefined : { y: copyY }}
      >
        <div className="max-w-[560px] @4xl/site:max-w-[470px] @6xl/site:max-w-[580px]">
          <motion.div
            className="inline-flex h-[84px] w-[84px] items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] shadow-[0_4px_0_0_var(--sf-ink)]"
            style={{ rotate: "-6deg" }}
            {...rise(0.2)}
          >
            <Image src={LOGO.src} alt="" width={382} height={291} className="h-[46px] w-auto" />
          </motion.div>

          <motion.h1
            className="sf-display mt-5 text-balance text-[clamp(2.5rem,5.4cqw,4.6rem)] leading-[0.95] text-[var(--sf-ink)]"
            {...rise(0.32)}
          >
            <span className="sf-hand block text-[0.5em] font-normal leading-none tracking-normal text-[var(--sf-soft)]">
              {HERO.welcome}
            </span>{" "}
            <span className="mt-2 block">
              Honeycomb{" "}
              <SiteSquiggleAccent className="whitespace-nowrap text-[var(--sf-accent-ink)]" squiggleColor="var(--sf-school-primary)">
                Cottage School
              </SiteSquiggleAccent>
            </span>
          </motion.h1>

          <motion.p className="mt-6 text-[16px] font-extrabold text-[var(--sf-accent-ink)]" {...rise(0.42)}>
            {HERO.tagline}
          </motion.p>
          <motion.p className={`${SITE_LEAD} mt-3`} {...rise(0.48)}>
            {HERO.lead}
          </motion.p>

          <motion.ul className="mt-7 flex flex-wrap gap-2" aria-label="At a glance" {...rise(0.56)}>
            {HERO.chips.map((chip) => (
              <li
                key={chip}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-white px-3.5 py-1.5 text-[13px] font-extrabold text-[var(--sf-ink)] shadow-[0_2px_0_0_var(--sf-ink)]"
              >
                <HexShape className="h-3 w-3.5" fill="var(--sf-school-primary)" strokeWidth={2} />
                {chip}
              </li>
            ))}
          </motion.ul>

          <motion.div className="mt-8 flex flex-wrap items-center gap-3" {...rise(0.64)}>
            <DemoWebsiteButton variant="primary" className="!h-14 !px-7 !text-[16px]" onClick={onCtaClick}>
              {HERO.primaryCta}
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
            </DemoWebsiteButton>
            <DemoWebsiteButton variant="outline" className="!h-14 !px-7 !text-[16px]" onClick={onSeeWeek}>
              {HERO.secondaryCta}
            </DemoWebsiteButton>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
