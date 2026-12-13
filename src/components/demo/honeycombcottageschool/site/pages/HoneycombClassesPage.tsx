"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDays, MapPin } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import {
  SITE_BODY,
  SITE_CARD,
  SITE_CONTAINER,
  SITE_EASE,
  SITE_H2,
  SITE_SECTION,
  SITE_TINT_BG,
  tiltAt,
} from "@/components/sections/website-demo/site-garden-theme";
import { SiteAccent, SitePolaroid, SiteReveal, SiteSectionIntro } from "@/components/sections/website-demo/garden/SiteKit";
import HoneycombClasses from "../HoneycombClasses";
import { HexShape } from "../motifs";
import { CLASSES_PAGE as C } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

type RhythmKey = (typeof C.rhythms)[number]["key"];

/** Their Classes page: offerings and age cut-offs, costs, the three classes, a sample day, the Home Lesson. */
export default function HoneycombClassesPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <HoneycombPageHeader copy={C.header} {...pageHeaderProps(api)} />
      <Offerings />
      <Costs />
      <HoneycombClasses ctaLabel={api.config.programs.ctaLabel ?? api.config.hero.primaryCta} onCtaClick={api.onCtaClick} />
      <Rhythm />
    </>
  );
}

function Offerings() {
  return (
    <section className={`${SITE_CONTAINER} ${SITE_SECTION} !pt-10`}>
      <div className="grid gap-10 @4xl/site:grid-cols-[1.35fr_1fr] @4xl/site:gap-14">
        <div>
          <SiteSectionIntro heading={C.offeringsHeading} accent={C.offeringsAccent} subtitle={C.cutoffNote} />
          <ul className={`${SITE_CARD} mt-8 divide-y-2 divide-dashed divide-[var(--sf-ink)]/15 overflow-hidden`}>
            {C.offerings.map((o, i) => (
              <SiteReveal as="li" key={o.name} delay={i * 0.05} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--sf-accent-wash)]">
                <span className="relative flex h-12 w-14 shrink-0 items-center justify-center" aria-hidden="true">
                  <HexShape className="absolute inset-0 h-full w-full" fill={i % 2 ? "var(--sf-sky)" : "var(--sf-butter)"} strokeWidth={2.2} />
                  <span className="sf-display relative text-[1rem] leading-none text-[var(--sf-ink)]">{o.age}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[16px] font-extrabold text-[var(--sf-ink)]">{o.name}</span>
                  <span className="block text-[13.5px] font-semibold text-[var(--sf-soft)]">
                    Ages {o.age}
                    {o.note ? (
                      <>
                        {" · "}
                        <MapPin className="-mt-0.5 inline h-3.5 w-3.5" strokeWidth={2.4} aria-hidden /> {o.note}
                      </>
                    ) : null}
                  </span>
                </span>
              </SiteReveal>
            ))}
          </ul>
          <p className="sf-hand mt-4 text-[1.25rem] leading-snug text-[var(--sf-soft)]">{C.noGrades}</p>
        </div>

        <SiteReveal delay={0.1} className="@4xl/site:pt-28">
          <div className="rounded-[26px] border-2 border-[var(--sf-ink)] bg-[var(--sf-forest)] p-6 text-[var(--sf-on-forest)] shadow-[0_6px_0_0_var(--sf-ink)]" style={{ rotate: "1deg" }}>
            <span className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-butter)]">
              <CalendarDays className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              The school year
            </span>
            <dl className="mt-4 space-y-3.5">
              {C.schedule.map((row) => (
                <div key={row.label}>
                  <dt className="text-[13px] font-bold text-[var(--sf-on-forest)]/70">{row.label}</dt>
                  <dd className="text-[16.5px] font-extrabold">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 border-t-2 border-dashed border-[var(--sf-on-forest)]/25 pt-4 text-[13.5px] font-semibold leading-relaxed text-[var(--sf-on-forest)]/80">
              {C.scheduleNote}
            </p>
          </div>
        </SiteReveal>
      </div>
    </section>
  );
}

function Costs() {
  return (
    <section className={`${SITE_CONTAINER} pb-20 @3xl/site:pb-28`}>
      <SiteReveal>
        <h2 className={`${SITE_H2} text-balance`}>
          {C.costsHeading} <SiteAccent>{C.costsAccent}</SiteAccent>
        </h2>
      </SiteReveal>
      <ul className="mt-10 grid gap-5 @2xl/site:grid-cols-2 @5xl/site:grid-cols-4">
        {C.costs.map((cost, i) => (
          <SiteReveal as="li" key={cost.title} delay={i * 0.07}>
            <div
              className={`h-full rounded-[24px] border-2 border-[var(--sf-ink)] p-5 shadow-[0_5px_0_0_var(--sf-ink)] transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:!rotate-0 ${SITE_TINT_BG[i % SITE_TINT_BG.length]}`}
              style={{ rotate: tiltAt(i) }}
            >
              <p className="flex items-baseline gap-1.5">
                <span className="sf-display text-[2.3rem] leading-none text-[var(--sf-ink)]">{cost.amount}</span>
                <span className="text-[13px] font-extrabold text-[var(--sf-ink)]/70">{cost.unit}</span>
              </p>
              <h3 className="mt-3 text-[16px] font-extrabold text-[var(--sf-ink)]">{cost.title}</h3>
              <p className="mt-1.5 text-[14px] font-semibold leading-relaxed text-[var(--sf-ink)]/75">{cost.desc}</p>
            </div>
          </SiteReveal>
        ))}
      </ul>
      <div className="mt-8 grid gap-4 @4xl/site:grid-cols-2">
        {C.costsNotes.map((note) => (
          <SiteReveal key={note}>
            <p className={`${SITE_BODY} rounded-[20px] border-2 border-dashed border-[var(--sf-ink)]/30 bg-white/60 p-5 !text-[15px]`}>{note}</p>
          </SiteReveal>
        ))}
      </div>
    </section>
  );
}

/** Pick a class to see its sample day as a timeline. */
function Rhythm() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<RhythmKey>("early");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const index = C.rhythms.findIndex((r) => r.key === active);
  const rhythm = C.rhythms[index];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % C.rhythms.length;
    if (e.key === "ArrowLeft") next = (index - 1 + C.rhythms.length) % C.rhythms.length;
    if (next < 0) return;
    e.preventDefault();
    setActive(C.rhythms[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className={`${SITE_CONTAINER} ${SITE_SECTION}`}>
      <div className="grid gap-12 @5xl/site:grid-cols-[1.4fr_1fr] @5xl/site:gap-16">
        <div className="min-w-0">
          <SiteSectionIntro heading={C.rhythmHeading} accent={C.rhythmAccent} subtitle={C.rhythmNote} />

          <div role="tablist" aria-label="Sample daily rhythm" onKeyDown={onKeyDown} className="mt-8 inline-flex flex-wrap gap-1 rounded-full border-2 border-[var(--sf-ink)] bg-white p-1 shadow-[0_3px_0_0_var(--sf-ink)]">
            {C.rhythms.map((r, i) => {
              const selected = r.key === active;
              return (
                <button
                  key={r.key}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${r.key}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(r.key)}
                  className="relative cursor-pointer rounded-full px-4 py-2 text-[14px] font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                >
                  {selected ? (
                    <motion.span
                      layoutId={`${baseId}-pill`}
                      className="absolute inset-0 rounded-full bg-[var(--sf-butter)]"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
                    />
                  ) : null}
                  <span className={`relative ${selected ? "text-[var(--sf-ink)]" : "text-[var(--sf-soft)]"}`}>{r.label}</span>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active}`} className="mt-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.ol
                key={rhythm.key}
                className="relative ml-2 border-l-2 border-dashed border-[var(--sf-ink)]/25"
                initial={reduce ? false : "hidden"}
                animate="shown"
                exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
                variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.035 } } }}
              >
                {rhythm.rows.map(([time, what]) => (
                  <motion.li
                    key={time + what}
                    className="relative pb-4 pl-7 last:pb-0"
                    variants={{ hidden: { opacity: 0, x: -10 }, shown: { opacity: 1, x: 0, transition: { duration: 0.35, ease: SITE_EASE } } }}
                  >
                    <HexShape className="absolute -left-[9px] top-1 h-3.5 w-4" fill="var(--sf-school-primary)" strokeWidth={2} />
                    <span className="flex flex-col gap-0.5 @2xl/site:flex-row @2xl/site:gap-4">
                      <span className="sf-hand w-14 shrink-0 text-[1.3rem] leading-none text-[var(--sf-accent-ink)]">{time}</span>
                      <span className="text-[15px] font-bold leading-snug text-[var(--sf-ink)]">{what}</span>
                    </span>
                  </motion.li>
                ))}
              </motion.ol>
            </AnimatePresence>
          </div>
        </div>

        <SiteReveal delay={0.1} className="flex flex-col gap-10 @5xl/site:pt-24">
          <SitePolaroid
            src={C.homeLessonImage}
            alt={C.homeLessonImageAlt}
            sizes="(min-width: 1024px) 380px, 80vw"
            tilt={-2}
            tape={1}
            caption="the Home Lesson"
            className="mx-auto w-full max-w-[360px]"
          />
          <div className="rounded-[24px] border-2 border-[var(--sf-ink)] bg-[var(--sf-sky)] p-6 shadow-[0_5px_0_0_var(--sf-ink)]">
            <h3 className="sf-display text-[1.35rem] leading-[1.05] text-[var(--sf-ink)]">{C.homeLessonHeading}</h3>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-[var(--sf-ink)]/80">{C.homeLesson}</p>
          </div>
        </SiteReveal>
      </div>
    </section>
  );
}
