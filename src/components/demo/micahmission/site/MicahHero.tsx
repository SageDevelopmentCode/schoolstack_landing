"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { MicahNav } from "./chrome";
import { HERO, PHOTO } from "./content";
import { MatPhoto, MmButton, RunningHead } from "./kit";
import { AccreditedSeal, BobbingSailboat, Waves } from "./motifs";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SERIF } from "./skin";

const LINES = ["Individualized.", "Innovative.", "Learning."];

/**
 * The cover, like the first page of their Impact Report: running head, three stacked words in
 * tall caps (the last on a navy band), Micah 6:8, and a harbor-blue panel with a photo
 * collage that drifts as the page scrolls, under the gold sailboat.
 */
type Props = Pick<
  WebsiteMainApi,
  "config" | "heroRef" | "scrollContainerRef" | "activeNav" | "onNavLinkClick" | "onCtaClick" | "scrollToTop" | "isWide"
> & { onOurStory: () => void };

export default function MicahHero({ config, heroRef, scrollContainerRef, activeNav, onNavLinkClick, onCtaClick, scrollToTop, isWide, onOurStory }: Props) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll({ container: scrollContainerRef });
  const slow = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -60]);
  const fast = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -130]);
  const boat = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 90]);

  return (
    <section ref={heroRef} className="relative overflow-hidden bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
      <div className={`${MM_CONTAINER} pt-4`}>
        <MicahNav config={config} activeNav={activeNav} onNavLinkClick={onNavLinkClick} onCtaClick={onCtaClick} scrollToTop={scrollToTop} isWide={isWide} />
        <div className="mt-8">
          <RunningHead page="01" />
        </div>
      </div>

      <div className={`${MM_CONTAINER} relative mt-10 grid gap-14 @5xl/site:mt-14 @5xl/site:grid-cols-[1.05fr_0.95fr] @5xl/site:items-center`}>
        <div className="relative z-10">
          <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{HERO.eyebrow}</p>
          <h1 className="mt-5" aria-label="Individualized, innovative learning.">
            {LINES.map((line, i) => (
              <motion.span
                key={line}
                className={`${MM_DISPLAY} block text-[clamp(4rem,12.5cqw,9.4rem)] ${
                  i === 2 ? "mt-2 inline-block bg-[var(--mm-navy)] px-4 pt-3 text-[var(--mm-gold)] @3xl/site:px-5" : "text-[var(--mm-navy)]"
                }`}
                initial={reduce ? false : { opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: MM_EASE }}
                aria-hidden="true"
              >
                {line}
              </motion.span>
            ))}
          </h1>
          <motion.p
            className={`${MM_SERIF} mt-8 text-[clamp(1.5rem,2.8cqw,2.1rem)] leading-tight text-[var(--mm-navy)]`}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.55 }}
          >
            Act justly, love mercy, and walk humbly with your God.
            <span className={`${MM_EYEBROW} mt-2 block !text-[10.5px] not-italic text-[var(--mm-soft)] [font-family:var(--font-dm-sans)]`}>{HERO.verseRef}</span>
          </motion.p>
          <p className={`${MM_BODY} mt-5 max-w-[540px] !text-[17px]`}>{HERO.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <MmButton tone="navy" onClick={onCtaClick}>
              {HERO.primaryCta}
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
            </MmButton>
            <MmButton tone="outline" onClick={onOurStory}>
              {HERO.secondaryCta}
            </MmButton>
          </div>
          <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3" aria-label="At a glance">
            {["K–12", "Faith-based 501(c)(3)", "Accredited, Middle States"].map((fact) => (
              <li key={fact} className={`${MM_EYEBROW} flex items-center gap-2 !tracking-[0.2em] text-[var(--mm-navy)]`}>
                <span className="h-1.5 w-1.5 rotate-45 bg-[var(--mm-gold)]" aria-hidden="true" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto h-[460px] w-full max-w-[560px] @3xl/site:h-[560px]">
          <div className="absolute bottom-6 left-[12%] right-0 top-10 bg-[var(--mm-mist)]" aria-hidden="true" />
          <motion.div style={{ y: slow }} className="absolute left-0 top-16 h-[62%] w-[72%]">
            <MatPhoto src={HERO.photos[0].src} alt={HERO.photos[0].alt} className="h-full w-full" priority sizes="(min-width: 1024px) 420px, 80vw" caption="Class of 2026" />
          </motion.div>
          <motion.div style={{ y: fast }} className="absolute right-0 top-0 h-[38%] w-[42%]">
            <MatPhoto src={HERO.photos[1].src} alt={HERO.photos[1].alt} className="h-full w-full" rotate={3} sizes="240px" />
          </motion.div>
          <motion.div style={{ y: fast }} className="absolute bottom-0 right-[6%] h-[36%] w-[46%]">
            <MatPhoto src={PHOTO("report-pbl-garden")} alt="Two students potting seedlings in a bowl of soil" className="h-full w-full" rotate={-2.5} sizes="260px" caption="Project-based" />
          </motion.div>
          <motion.div style={{ y: boat }} className="absolute -left-4 bottom-2 h-28 w-24 @3xl/site:-left-10 @3xl/site:h-36 @3xl/site:w-32">
            <BobbingSailboat className="h-full w-full" delay={0.6} />
          </motion.div>
          <div className="absolute -right-2 top-[44%] hidden @3xl/site:block">
            <AccreditedSeal className="h-[104px] w-20 drop-shadow-[0_10px_18px_rgba(19,40,64,0.25)]" />
          </div>
        </div>
      </div>
      <Waves className="absolute inset-x-0 bottom-4 h-6 w-full" />
    </section>
  );
}
