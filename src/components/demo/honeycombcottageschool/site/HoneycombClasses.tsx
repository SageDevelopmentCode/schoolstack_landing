"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Tape } from "@/components/garden/ui";
import DemoWebsiteButton from "@/components/sections/website-demo/DemoWebsiteButton";
import {
  SITE_BODY,
  SITE_CONTAINER,
  SITE_EASE,
  SITE_GUTTER,
  SITE_H2,
  SITE_LEAD,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { CLASSES, SECTION_IDS, type BloomKey } from "./content";
import { Bee, HoneycombPattern } from "./motifs";

/**
 * The three classes as Honeycomb's own watercolor flowers (Snapdragon, Lupine,
 * Sunflower). Pick a bloom to read about the class and see its school day.
 */
export default function HoneycombClasses({ ctaLabel, onCtaClick }: { ctaLabel: string; onCtaClick: () => void }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<BloomKey>("snapdragon");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const blooms = CLASSES.blooms;
  const index = blooms.findIndex((b) => b.key === active);
  const bloom = blooms[index];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % blooms.length;
    if (e.key === "ArrowLeft") next = (index - 1 + blooms.length) % blooms.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = blooms.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(blooms[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <section id={SECTION_IDS.classes} className={`scroll-mt-[88px] ${SITE_GUTTER}`}>
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] border-2 border-[var(--sf-ink)] bg-[var(--sf-sky)]/60 py-16 @3xl/site:rounded-[44px] @3xl/site:py-24">
        <HoneycombPattern className="absolute inset-0 h-full w-full" opacity={0.06} />
        <div className={`relative ${SITE_CONTAINER}`}>
          <SiteReveal className="mx-auto max-w-[760px] text-center">
            <h2 className={`${SITE_H2} text-balance`}>
              {CLASSES.heading} <SiteAccent>{CLASSES.headingAccent}</SiteAccent>
            </h2>
            <p className={`${SITE_LEAD} mx-auto mt-5 max-w-[620px] !text-[var(--sf-ink)]/75`}>{CLASSES.subtitle}</p>
          </SiteReveal>

          {/* The three blooms */}
          <div
            role="tablist"
            aria-label="Classes"
            onKeyDown={onKeyDown}
            className="mx-auto mt-12 grid max-w-[920px] grid-cols-3 gap-3 @3xl/site:gap-8"
          >
            {blooms.map((b, i) => {
              const selected = b.key === active;
              return (
                <button
                  key={b.key}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${b.key}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(b.key)}
                  className="group relative flex cursor-pointer flex-col items-center text-center focus-visible:outline-none"
                >
                  <span className="relative block w-full max-w-[220px]">
                    <motion.span
                      className={`relative block aspect-square overflow-hidden rounded-full border-2 border-[var(--sf-ink)] bg-white transition-shadow duration-300 group-focus-visible:ring-4 group-focus-visible:ring-[var(--sf-clay)]/40 ${
                        selected
                          ? "shadow-[0_8px_0_0_var(--sf-ink)] ring-[6px] ring-[var(--sf-school-primary)] @3xl/site:ring-[10px]"
                          : "shadow-[0_4px_0_0_var(--sf-ink)] group-hover:shadow-[0_7px_0_0_var(--sf-ink)]"
                      }`}
                      animate={reduce ? undefined : { scale: selected ? 1 : 0.88, y: selected ? -6 : 0 }}
                      whileHover={reduce || selected ? undefined : { scale: 0.93, rotate: i === 1 ? 2 : -2 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      <Image
                        src={b.image}
                        alt={`${b.flower} watercolor`}
                        fill
                        sizes="(min-width: 768px) 220px, 30vw"
                        className="scale-[1.12] object-cover"
                      />
                    </motion.span>
                    <AnimatePresence>
                      {selected ? (
                        <motion.span
                          className="absolute -right-1 -top-2 w-[30%] @3xl/site:-right-3"
                          initial={reduce ? false : { opacity: 0, x: -30, y: 20, rotate: -20 }}
                          animate={{ opacity: 1, x: 0, y: 0, rotate: 10 }}
                          exit={{ opacity: 0, transition: { duration: 0.15 } }}
                          transition={{ type: "spring", stiffness: 160, damping: 14 }}
                          aria-hidden="true"
                        >
                          <Bee className="h-auto w-full" />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                  <span className="sf-hand mt-3 block text-[1.1rem] leading-none text-[var(--sf-soft)] @3xl/site:text-[1.35rem]" aria-hidden="true">
                    {b.flower.toLowerCase()}
                  </span>
                  <span className="sf-display mt-1.5 block text-[1rem] leading-[1.05] text-[var(--sf-ink)] @3xl/site:text-[1.6rem]">
                    {b.title}
                  </span>
                  <span className="mt-1 block text-[12px] font-extrabold text-[var(--sf-ink)]/70 @3xl/site:text-[14px]">{b.ages}</span>
                </button>
              );
            })}
          </div>

          {/* The chosen class */}
          <div
            role="tabpanel"
            id={`${baseId}-panel`}
            aria-labelledby={`${baseId}-tab-${active}`}
            className="mx-auto mt-10 max-w-[1080px] @3xl/site:mt-14"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={bloom.key}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: SITE_EASE }}
                className="grid gap-6 @3xl/site:grid-cols-[1.35fr_1fr] @3xl/site:gap-8"
              >
                <div className="rounded-[26px] border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] p-6 shadow-[0_6px_0_0_var(--sf-ink)] @3xl/site:p-9">
                  <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-clay-deep)]">
                    {bloom.flower} · {bloom.ages}
                  </p>
                  <h3 className="sf-display mt-3 text-[clamp(1.8rem,3.2cqw,2.6rem)] leading-[1] text-[var(--sf-ink)]">{bloom.title}</h3>
                  <p className="mt-2 text-[16px] font-extrabold text-[var(--sf-accent-ink)]">{bloom.teaser}</p>
                  <p className={`${SITE_BODY} mt-4 !text-[var(--sf-ink)]/80`}>{bloom.desc}</p>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {bloom.details.map((d) => (
                      <li
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-butter)] px-3 py-1.5 text-[13px] font-extrabold text-[var(--sf-ink)]"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* A school day, as a ticket */}
                <div className="relative rounded-[26px] border-2 border-[var(--sf-ink)] bg-white p-6 shadow-[0_6px_0_0_var(--sf-ink)] @3xl/site:p-7" style={{ rotate: "1deg" }}>
                  <Tape color="var(--sf-butter)" className="-top-3 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-2" />
                  <p className="sf-hand text-[1.4rem] leading-none text-[var(--sf-accent-ink)]" aria-hidden="true">
                    a school day
                  </p>
                  <p className="sf-display mt-2 text-[1.5rem] leading-none text-[var(--sf-ink)]">{CLASSES.days}</p>
                  <dl className="mt-5 divide-y-2 divide-dashed divide-[var(--sf-ink)]/15 text-[15px]">
                    <div className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-bold text-[var(--sf-soft)]">Drop-off</dt>
                      <dd className="font-extrabold text-[var(--sf-ink)]">{CLASSES.dropOff}</dd>
                    </div>
                    {bloom.hours.map((h) => (
                      <div key={h.label} className="flex items-baseline justify-between gap-4 py-2.5">
                        <dt className="font-bold text-[var(--sf-soft)]">{h.label}</dt>
                        <dd className="font-extrabold text-[var(--sf-ink)]">{h.value}</dd>
                      </div>
                    ))}
                    <div className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-bold text-[var(--sf-soft)]">Pick-up</dt>
                      <dd className="font-extrabold text-[var(--sf-ink)]">{bloom.pickUp}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-[var(--sf-butter)] px-4 py-3">
                    <span className="sf-display text-[2.4rem] leading-none text-[var(--sf-ink)]">{CLASSES.tuition}</span>
                    <span className="pb-1 text-right text-[13px] font-extrabold leading-tight text-[var(--sf-ink)]/80">
                      {CLASSES.tuitionUnit}
                    </span>
                  </div>
                  <DemoWebsiteButton variant="primary" className="mt-5 w-full" onClick={onCtaClick}>
                    {ctaLabel}
                    <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                  </DemoWebsiteButton>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
