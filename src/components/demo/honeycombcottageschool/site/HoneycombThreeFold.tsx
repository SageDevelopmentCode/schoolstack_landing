"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  SITE_BODY,
  SITE_CONTAINER,
  SITE_EASE,
  SITE_GUTTER,
  SITE_H2,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal, SiteStickyNote } from "@/components/sections/website-demo/garden/SiteKit";
import { SECTION_IDS, STORY, THREE_FOLD, type FoldKey } from "./content";
import { Bee, HEX_POINTS, HoneycombPattern } from "./motifs";

/** Zigzag honeycomb: hex `i` sits at these offsets (in hex widths / heights). */
const CELL_POS = [
  { left: 0, top: 0 },
  { left: 30, top: 33.333 },
  { left: 60, top: 0 },
] as const;

/**
 * Honeycomb's story, then its three-fold team (Board · teachers · parent volunteers)
 * as three honeycomb cells you can pick. A bee settles on the chosen cell.
 */
export default function HoneycombThreeFold() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<FoldKey>("head");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const folds = THREE_FOLD.folds;
  const index = folds.findIndex((f) => f.key === active);
  const fold = folds[index];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    let next = -1;
    if (delta) next = (index + delta + folds.length) % folds.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = folds.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(folds[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <section id={SECTION_IDS.story} className={`scroll-mt-[88px] ${SITE_GUTTER}`}>
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)]/45 py-16 @3xl/site:rounded-[44px] @3xl/site:py-24">
        <HoneycombPattern className="absolute inset-0 h-full w-full" opacity={0.08} />

        <div className={`relative ${SITE_CONTAINER}`}>
          {/* Our story */}
          <div className="grid gap-10 @4xl/site:grid-cols-[1.25fr_1fr] @4xl/site:items-center @4xl/site:gap-16">
            <SiteReveal>
              <h2 className={`${SITE_H2} text-balance`}>
                {STORY.heading} <SiteAccent>{STORY.headingAccent}</SiteAccent>
              </h2>
              {STORY.paragraphs.map((p) => (
                <p key={p.slice(0, 24)} className={`${SITE_BODY} mt-5 max-w-[620px] !text-[var(--sf-ink)]/80`}>
                  {p}
                </p>
              ))}
            </SiteReveal>
            <SiteReveal delay={0.15} className="flex flex-wrap justify-center gap-6 @4xl/site:justify-start">
              {STORY.stats.map((stat, i) => (
                <SiteStickyNote
                  key={stat.label}
                  tilt={i === 0 ? -3 : 2.5}
                  tint={i === 0 ? "bg-white" : "bg-[var(--sf-sky)]"}
                  tape={i}
                  className="w-[170px] !p-5 @3xl/site:w-[200px]"
                >
                  <span className="sf-display block text-[2.6rem] leading-none text-[var(--sf-ink)]">{stat.value}</span>
                  <span className="mt-2 block text-[12px] font-extrabold uppercase tracking-[0.14em] text-[var(--sf-ink)]/75">
                    {stat.label}
                  </span>
                </SiteStickyNote>
              ))}
            </SiteReveal>
          </div>

          {/* Head · Heart · Hands */}
          <div className="mt-16 grid gap-10 border-t-2 border-dashed border-[var(--sf-ink)]/20 pt-14 @3xl/site:mt-20 @3xl/site:pt-20 @4xl/site:grid-cols-[0.9fr_1.1fr] @4xl/site:gap-14">
            <div>
              <SiteReveal>
                <h3 className="sf-display text-balance text-[clamp(1.9rem,3.4cqw,3rem)] leading-[1] text-[var(--sf-ink)]">
                  {THREE_FOLD.heading} <SiteAccent>{THREE_FOLD.headingAccent}</SiteAccent>
                </h3>
                <p className={`${SITE_BODY} mt-4 max-w-[480px] !text-[var(--sf-ink)]/80`}>{THREE_FOLD.intro}</p>
              </SiteReveal>

              <div
                role="tablist"
                aria-label="Honeycomb's three-fold team"
                onKeyDown={onKeyDown}
                className="relative mx-auto mt-10 aspect-[100/53] w-full max-w-[340px] @4xl/site:mx-0 @4xl/site:max-w-[380px]"
              >
                {folds.map((f, i) => {
                  const selected = f.key === active;
                  return (
                    <button
                      key={f.key}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`${baseId}-tab-${f.key}`}
                      aria-selected={selected}
                      aria-controls={`${baseId}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(f.key)}
                      className="group absolute aspect-[100/88] w-[40%] cursor-pointer [clip-path:polygon(25%_0,75%_0,100%_50%,75%_100%,25%_100%,0_50%)] focus-visible:outline-none"
                      style={{ left: `${CELL_POS[i].left}%`, top: `${CELL_POS[i].top}%` }}
                    >
                      <svg viewBox="0 0 100 88" className="absolute inset-0 h-full w-full" aria-hidden="true">
                        <polygon
                          points={HEX_POINTS}
                          className={`transition-[fill] duration-300 ${
                            selected
                              ? "fill-[var(--sf-school-primary)]"
                              : "fill-white group-hover:fill-[var(--sf-peach)] group-focus-visible:fill-[var(--sf-peach)]"
                          }`}
                          stroke="var(--sf-ink)"
                          strokeWidth={selected ? 5 : 3.5}
                          strokeLinejoin="round"
                        />
                        <polygon
                          points={HEX_POINTS}
                          fill="none"
                          stroke="var(--sf-clay)"
                          strokeWidth="9"
                          strokeLinejoin="round"
                          className="opacity-0 group-focus-visible:opacity-60"
                        />
                      </svg>
                      <span className="relative flex h-full flex-col items-center justify-center px-3 text-center">
                        <span className="sf-display text-[clamp(1.2rem,2.2cqw,1.65rem)] leading-none text-[var(--sf-ink)]">
                          {f.label}
                        </span>
                        <span className="mt-1 text-[11px] font-extrabold leading-tight text-[var(--sf-ink)]/75 @3xl/site:text-[12px]">
                          {f.who}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {/* The bee lands on the chosen cell. */}
                <motion.div
                  className="pointer-events-none absolute z-10 w-[15%]"
                  initial={false}
                  animate={{
                    left: `${CELL_POS[index].left + 12.5}%`,
                    top: `${CELL_POS[index].top - 18}%`,
                    rotate: index === 1 ? -8 : 8,
                  }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 14 }}
                  aria-hidden="true"
                >
                  <Bee className="h-auto w-full" />
                </motion.div>
              </div>
            </div>

            <div
              role="tabpanel"
              id={`${baseId}-panel`}
              aria-labelledby={`${baseId}-tab-${active}`}
              className="relative min-h-[420px] @3xl/site:min-h-[360px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={fold.key}
                  initial={reduce ? false : { opacity: 0, y: 16, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: SITE_EASE }}
                  className="grid gap-6 rounded-[26px] border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] p-4 shadow-[0_8px_0_0_var(--sf-ink)] @3xl/site:grid-cols-[0.9fr_1.1fr] @3xl/site:p-5"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] border-2 border-[var(--sf-ink)] bg-[var(--sf-cream)] @3xl/site:aspect-auto @3xl/site:min-h-[300px]">
                    <Image src={fold.image} alt={fold.imageAlt} fill sizes="(min-width: 768px) 320px, 90vw" className="object-cover" />
                  </div>
                  <div className="flex flex-col justify-center px-1 pb-2 @3xl/site:py-4 @3xl/site:pr-3">
                    <p className="sf-hand text-[1.5rem] leading-none text-[var(--sf-accent-ink)]" aria-hidden="true">
                      the {fold.label.toLowerCase()}
                    </p>
                    <p className="sf-display mt-2 text-[1.9rem] leading-[1] text-[var(--sf-ink)]">{fold.who}</p>
                    {fold.body.map((line) => (
                      <p key={line.slice(0, 24)} className={`${SITE_BODY} mt-3 !text-[15.5px] !text-[var(--sf-ink)]/80`}>
                        {line}
                      </p>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
