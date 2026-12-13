"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Tape } from "@/components/garden/ui";
import {
  SITE_BODY,
  SITE_CONTAINER,
  SITE_EASE,
  SITE_H2,
  SITE_LEAD,
  SITE_SECTION,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { FESTIVALS, SECTION_IDS } from "./content";
import { Bee } from "./motifs";

/** School-year months, September at the top of the wheel. */
const MONTHS = ["Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];
const SEASONS = [
  { from: 0, to: 3, color: "#F5D9BC" },
  { from: 3, to: 6, color: "var(--sf-sky)" },
  { from: 6, to: 9, color: "#DDEBD5" },
  { from: 9, to: 12, color: "var(--sf-butter)" },
] as const;
/** Festival photos sit on this ring (% of the wheel's half-width). */
const NODE_RADIUS = 82;
/** Neighbouring festivals (Sunflower Bridge and Michaelmas) are spread at least this far apart. */
const MIN_GAP_DEG = 24;

function polar(deg: number, r: number, c = 200) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
}

function arcPath(fromDeg: number, toDeg: number, r: number) {
  const a = polar(fromDeg, r);
  const b = polar(toDeg, r);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${toDeg - fromDeg > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/** Festival angles on the year wheel, nudged apart where two fall close together. */
function useFestivalAngles() {
  return useMemo(() => {
    const angles = FESTIVALS.items.map((f) => (f.day / 365) * 360);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 1; i < angles.length; i++) {
        const gap = angles[i] - angles[i - 1];
        if (gap < MIN_GAP_DEG) {
          const push = (MIN_GAP_DEG - gap) / 2;
          angles[i - 1] -= push;
          angles[i] += push;
        }
      }
    }
    return angles;
  }, []);
}

/**
 * The festival year as a wheel of the school year. Pick a festival (or step through
 * them) and the wheel turns it to the top, where the bee waits.
 */
export default function HoneycombFestivals() {
  const reduce = useReducedMotion();
  const items = FESTIVALS.items;
  const angles = useFestivalAngles();
  const [active, setActive] = useState(0);
  // Cumulative, so the wheel always turns the short way round.
  const [rotation, setRotation] = useState(-angles[0]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const festival = items[active];

  const select = (next: number, focus = false) => {
    const target = -angles[next];
    let delta = (target - rotation) % 360;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    setRotation(rotation + delta);
    setActive(next);
    if (focus) tabRefs.current[next]?.focus();
  };
  const step = (dir: 1 | -1) => select((active + dir + items.length) % items.length);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (active + 1) % items.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (active - 1 + items.length) % items.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next, true);
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 70, damping: 16 };

  return (
    <section id={SECTION_IDS.festivals} className={`scroll-mt-[88px] overflow-hidden ${SITE_SECTION}`}>
      <div className={SITE_CONTAINER}>
        <SiteReveal className="max-w-[760px]">
          <h2 className={`${SITE_H2} text-balance`}>
            {FESTIVALS.heading} <SiteAccent>{FESTIVALS.headingAccent}</SiteAccent>
          </h2>
          <p className={`${SITE_LEAD} mt-5`}>{FESTIVALS.subtitle}</p>
        </SiteReveal>

        <div className="mt-12 grid items-center gap-10 @4xl/site:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @4xl/site:gap-14">
          {/* The wheel */}
          <SiteReveal className="relative mx-auto w-full max-w-[350px] pt-10 @3xl/site:max-w-[460px] @4xl/site:max-w-[520px]">
            {/* The bee marks the top of the wheel. */}
            <motion.div
              className="absolute left-1/2 top-0 z-20 w-12 -translate-x-1/2 @3xl/site:w-14"
              animate={reduce ? undefined : { y: [0, -6, 0] }}
              transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden="true"
            >
              <Bee className="h-auto w-full rotate-[18deg]" />
            </motion.div>

            <div className="relative aspect-square">
              <motion.div className="absolute inset-0" initial={false} animate={{ rotate: rotation }} transition={spring}>
                <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  <circle cx="200" cy="200" r="196" fill="var(--sf-paper)" stroke="var(--sf-ink)" strokeWidth="3" />
                  {SEASONS.map((s) => (
                    <path
                      key={s.from}
                      d={arcPath(s.from * 30 + 1, s.to * 30 - 1, 164)}
                      stroke={s.color}
                      strokeWidth="50"
                      fill="none"
                    />
                  ))}
                  <circle cx="200" cy="200" r="139" fill="none" stroke="var(--sf-ink)" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="3 7" />
                  {MONTHS.map((m, i) => {
                    const mid = i * 30 + 15;
                    const p = polar(mid, 122);
                    const tick = polar(i * 30, 139);
                    const tickOut = polar(i * 30, 189);
                    return (
                      <g key={m}>
                        <line x1={tick.x} y1={tick.y} x2={tickOut.x} y2={tickOut.y} stroke="var(--sf-ink)" strokeOpacity="0.18" strokeWidth="2" />
                        <text
                          x={p.x}
                          y={p.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          transform={`rotate(${mid} ${p.x} ${p.y})`}
                          className="fill-[var(--sf-soft)] text-[13px] font-extrabold uppercase tracking-[0.1em]"
                        >
                          {m}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Festival photos */}
                <div role="tablist" aria-label="Festivals" onKeyDown={onKeyDown} className="absolute inset-0">
                  {items.map((f, i) => {
                    const selected = i === active;
                    const rad = ((angles[i] - 90) * Math.PI) / 180;
                    return (
                      <span
                        key={f.name}
                        className="absolute w-[17%] -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${50 + (NODE_RADIUS / 2) * Math.cos(rad)}%`,
                          top: `${50 + (NODE_RADIUS / 2) * Math.sin(rad)}%`,
                        }}
                      >
                        <motion.button
                          ref={(el) => {
                            tabRefs.current[i] = el;
                          }}
                          type="button"
                          role="tab"
                          id={`${baseId}-tab-${i}`}
                          aria-selected={selected}
                          aria-controls={`${baseId}-panel`}
                          aria-label={`${f.name}, ${f.date}`}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => select(i)}
                          initial={false}
                          animate={{ rotate: -rotation, scale: selected ? 1.22 : 1 }}
                          transition={spring}
                          className={`relative block aspect-square w-full cursor-pointer overflow-hidden rounded-full border-2 border-[var(--sf-ink)] bg-white transition-shadow duration-300 hover:shadow-[0_5px_0_0_var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/45 ${
                            selected ? "z-10 shadow-[0_4px_0_0_var(--sf-ink)] ring-4 ring-[var(--sf-school-primary)]" : "shadow-[0_2px_0_0_var(--sf-ink)]"
                          }`}
                        >
                          <Image src={f.image} alt="" fill sizes="90px" className="object-cover" />
                        </motion.button>
                      </span>
                    );
                  })}
                </div>
              </motion.div>

              {/* Centre: the chosen festival's name and date */}
              <div className="pointer-events-none absolute inset-[31%] flex items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-white text-center shadow-[0_4px_0_0_var(--sf-ink)]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={festival.name}
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.25 }}
                    className="px-2"
                    aria-hidden="true"
                  >
                    <span className="sf-hand block text-[clamp(0.95rem,2cqw,1.35rem)] leading-none text-[var(--sf-accent-ink)]">
                      {festival.virtue.toLowerCase()}
                    </span>
                    <span className="sf-display mt-1 block text-[clamp(0.85rem,1.6cqw,1.15rem)] leading-[1.05] text-[var(--sf-ink)]">
                      {festival.date}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </SiteReveal>

          {/* The chosen festival */}
          <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active}`} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={festival.name}
                initial={reduce ? false : { opacity: 0, y: 20, rotate: 2 }}
                animate={{ opacity: 1, y: 0, rotate: active % 2 === 0 ? -1.2 : 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
                transition={{ duration: 0.4, ease: SITE_EASE }}
                className="sf-polaroid relative mx-auto max-w-[520px] !pb-6"
              >
                <Tape color="var(--sf-butter)" className="-top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-3" />
                <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-[var(--sf-cream)]">
                  <Image src={festival.image} alt={festival.imageAlt} fill sizes="(min-width: 1024px) 500px, 90vw" className="object-cover" />
                </div>
                <figcaption className="px-2 pt-5">
                  <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-clay-deep)]">{festival.date}</p>
                  <h3 className="sf-display mt-2 text-[clamp(1.7rem,3cqw,2.4rem)] leading-[1] text-[var(--sf-ink)]">{festival.name}</h3>
                  <p className={`${SITE_BODY} mt-2 !text-[var(--sf-ink)]/80`}>{festival.desc}</p>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
            <div className="mx-auto mt-6 flex max-w-[520px] items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous festival"
                className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-white text-[var(--sf-ink)] shadow-[0_4px_0_0_var(--sf-ink)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_var(--sf-ink)] active:translate-y-1 active:shadow-[0_1px_0_0_var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35"
              >
                <ArrowLeft className="h-5 w-5" strokeWidth={2.6} aria-hidden />
              </button>
              <ol className="flex items-center gap-1.5" aria-hidden="true">
                {items.map((f, i) => (
                  <li
                    key={f.name}
                    className={`h-2.5 rounded-full border-2 border-[var(--sf-ink)] transition-all duration-300 ${
                      i === active ? "w-7 bg-[var(--sf-school-primary)]" : "w-2.5 bg-white"
                    }`}
                  />
                ))}
              </ol>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next festival"
                className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-clay)] text-[var(--sf-on-clay)] shadow-[0_4px_0_0_var(--sf-ink)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_var(--sf-ink)] active:translate-y-1 active:shadow-[0_1px_0_0_var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35"
              >
                <ArrowRight className="h-5 w-5" strokeWidth={2.6} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
