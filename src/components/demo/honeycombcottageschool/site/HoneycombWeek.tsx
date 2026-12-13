"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, Clock } from "lucide-react";
import {
  SITE_BODY,
  SITE_CONTAINER,
  SITE_EASE,
  SITE_H2,
  SITE_LEAD,
  SITE_SECTION,
  tiltAt,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { SECTION_IDS, WEEK } from "./content";
import { HexShape } from "./motifs";

const [HEADING_LEAD, HEADING_ACCENT] = (() => {
  const at = WEEK.heading.indexOf(", ");
  return at > 0 ? [WEEK.heading.slice(0, at + 1), WEEK.heading.slice(at + 2)] : [WEEK.heading, ""];
})();

/** Honey, teal-sky, paper and cream cards (the theme's rotated pastel is pink for this palette). */
const CARD_TINTS = ["bg-[var(--sf-butter)]", "bg-[var(--sf-sky)]", "bg-white", "bg-[var(--sf-peach)]"] as const;

/** A small cottage for the school days. Decorative. */
function CottageIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 28" className={className} aria-hidden="true" fill="none">
      <path d="M3 13 L16 3 L29 13" stroke="var(--sf-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 11.5 V25 H26 V11.5" fill="#ffffff" stroke="var(--sf-ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M13.5 25 V18.5 H18.5 V25" fill="var(--sf-school-primary)" stroke="var(--sf-ink)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M21.5 6.5 V3.5 H24.5 V8.8" stroke="var(--sf-ink)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The hybrid week as a Mon–Fri strip: three honey cottage days between two home days.
 * Pick a day to see what happens; the panel swaps like turning a page.
 */
export default function HoneycombWeek() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(1);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const day = WEEK.days[active];
  const atCottage = day.where === "cottage";

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = WEEK.days.length;
    let next = -1;
    if (e.key === "ArrowRight") next = (active + 1) % count;
    if (e.key === "ArrowLeft") next = (active - 1 + count) % count;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = count - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section id={SECTION_IDS.week} className={`scroll-mt-[88px] ${SITE_SECTION}`}>
      <div className={SITE_CONTAINER}>
        <SiteReveal className="max-w-[760px]">
          <h2 className={`${SITE_H2} text-balance`}>
            {HEADING_LEAD} {HEADING_ACCENT ? <SiteAccent>{HEADING_ACCENT}</SiteAccent> : null}
          </h2>
          <p className={`${SITE_LEAD} mt-5 max-w-[600px]`}>{WEEK.subtitle}</p>
        </SiteReveal>

        {/* Mon–Fri strip */}
        <SiteReveal delay={0.1} className="mt-12">
          <div
            role="tablist"
            aria-label="A week at Honeycomb"
            onKeyDown={onKeyDown}
            className="grid grid-cols-5 gap-1.5 @2xl/site:gap-3 @4xl/site:gap-4"
          >
            {WEEK.days.map((d, i) => {
              const selected = i === active;
              const cottage = d.where === "cottage";
              return (
                <button
                  key={d.day}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${i}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  aria-label={`${d.day}, ${cottage ? "at the cottage" : "at home"}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(i)}
                  className={`group relative flex cursor-pointer flex-col items-center gap-1.5 rounded-[18px] border-2 border-[var(--sf-ink)] px-1 pb-3 pt-3 transition-[translate,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35 @2xl/site:rounded-[24px] @2xl/site:pb-4 @2xl/site:pt-4 ${
                    selected
                      ? "-translate-y-1.5 shadow-[0_8px_0_0_var(--sf-ink)]"
                      : "shadow-[0_3px_0_0_var(--sf-ink)] hover:-translate-y-1 hover:shadow-[0_6px_0_0_var(--sf-ink)]"
                  } ${cottage ? (selected ? "bg-[var(--sf-school-primary)]" : "bg-[var(--sf-butter)]") : selected ? "bg-[var(--sf-sky)]" : "bg-white"}`}
                >
                  <span className="sf-display text-[1.05rem] leading-none text-[var(--sf-ink)] @2xl/site:text-[1.5rem]">
                    {d.short}
                  </span>
                  <span className="flex h-8 items-center justify-center @2xl/site:h-10">
                    {cottage ? (
                      <CottageIcon className="h-6 w-7 @2xl/site:h-8 @2xl/site:w-9" />
                    ) : (
                      <BookOpen className="h-5 w-5 text-[var(--sf-ink)] @2xl/site:h-7 @2xl/site:w-7" strokeWidth={2.2} aria-hidden />
                    )}
                  </span>
                  <span className="hidden text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-ink)]/75 @3xl/site:block">
                    {cottage ? "Cottage" : "Home"}
                  </span>
                  {selected ? (
                    <motion.span
                      layoutId={`${baseId}-pip`}
                      className="absolute -bottom-[13px] left-1/2 h-3 w-4 -translate-x-1/2"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
                      aria-hidden="true"
                    >
                      <HexShape className="h-full w-full" fill="var(--sf-ink)" strokeWidth={1} />
                    </motion.span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {/* Bracket under the cottage days. */}
          <div className="mt-5 grid grid-cols-5 gap-1.5 @2xl/site:gap-3 @4xl/site:gap-4" aria-hidden="true">
            <span />
            <span className="col-span-3 flex items-center gap-2">
              <span className="h-3 flex-1 rounded-bl-lg border-b-2 border-l-2 border-[var(--sf-ink)]/35" />
              <span className="sf-hand whitespace-nowrap text-[1.05rem] leading-none text-[var(--sf-accent-ink)] @2xl/site:text-[1.3rem]">
                at the cottage
              </span>
              <span className="h-3 flex-1 rounded-br-lg border-b-2 border-r-2 border-[var(--sf-ink)]/35" />
            </span>
            <span />
          </div>
        </SiteReveal>

        {/* What happens that day */}
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${active}`}
          className="mt-8 min-h-[560px] @3xl/site:min-h-[340px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={day.day}
              initial={reduce ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: SITE_EASE }}
              className="grid gap-6 rounded-[26px] border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] p-4 shadow-[0_6px_0_0_var(--sf-ink)] @3xl/site:grid-cols-[1fr_300px] @3xl/site:p-8 @4xl/site:grid-cols-[1fr_380px]"
            >
              <div className="flex flex-col justify-center">
                <span
                  className={`inline-flex w-fit items-center gap-2 rounded-full border-2 border-[var(--sf-ink)] px-3 py-1 text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-ink)] ${
                    atCottage ? "bg-[var(--sf-butter)]" : "bg-[var(--sf-sky)]"
                  }`}
                >
                  {day.day} · {atCottage ? "At the cottage" : "At home"}
                </span>
                <h3 className="sf-display mt-4 text-[clamp(1.7rem,3cqw,2.5rem)] leading-[1] text-[var(--sf-ink)]">{day.title}</h3>
                <p className={`${SITE_BODY} mt-3 max-w-[560px] !text-[var(--sf-ink)]/80`}>{day.desc}</p>
                {day.note ? (
                  <p className={`${SITE_BODY} mt-3 max-w-[560px] !text-[15px]`}>{day.note}</p>
                ) : null}
                {atCottage ? (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {["Drop-off 8:45–9:00", "Pick-up 1:15–1:30"].map((t) => (
                      <li
                        key={t}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold text-[var(--sf-ink)] ring-2 ring-[var(--sf-ink)]/15"
                      >
                        <Clock className="h-3.5 w-3.5 text-[var(--sf-accent-ink)]" strokeWidth={2.6} aria-hidden />
                        {t}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <div
                className="sf-polaroid relative mx-auto w-full max-w-[340px] transition-[rotate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:!rotate-0"
                style={{ rotate: tiltAt(active + 1) }}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-[var(--sf-cream)] @3xl/site:aspect-[4/3.6]">
                  <Image src={day.image} alt={day.imageAlt} fill sizes="(min-width: 768px) 380px, 90vw" className="object-cover" />
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        {WEEK.serviceNote ? (
          <p className="mt-4 text-[14px] font-bold text-[var(--sf-soft)]">{WEEK.serviceNote}</p>
        ) : null}

        {/* From the Philosophy page */}
        <div className="mt-16 @3xl/site:mt-20">
          <SiteReveal>
            <h3 className="sf-display text-[clamp(1.7rem,3cqw,2.5rem)] leading-[1] text-[var(--sf-ink)]">
              {WEEK.philosophyHeading}
            </h3>
            <p className="mt-2 text-[14px] font-bold text-[var(--sf-soft)]">{WEEK.philosophySource}</p>
          </SiteReveal>
          <ul className="mt-8 grid gap-4 @2xl/site:grid-cols-2 @4xl/site:grid-cols-4">
            {WEEK.philosophy.map((item, i) => (
              <SiteReveal
                as="li"
                key={item.title}
                delay={i * 0.07}
                className={`rounded-[22px] border-2 border-[var(--sf-ink)] p-5 shadow-[0_4px_0_0_var(--sf-ink)] ${CARD_TINTS[i % CARD_TINTS.length]}`}
              >
                <HexShape className="h-6 w-7" fill="#ffffff" strokeWidth={2.5} />
                <p className="sf-display mt-3 text-[1.25rem] leading-[1.05] text-[var(--sf-ink)]">{item.title}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--sf-ink)]/80">{item.desc}</p>
              </SiteReveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
