"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Award, Check } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import MicahResource from "../MicahResource";
import { CountUp, MatPhoto, Reveal, RunningHead, Scripture, SectionHead, Tag } from "../kit";
import { AccreditedSeal, GoldSailboat, Sunburst } from "../motifs";
import { IMPACT } from "../pages-content";
import { ACADEMICS, BEYOND, HEADLINE_STATS, MORE_STATS, REPORT_PHOTO, YEAR_HIGHLIGHTS } from "../report-content";
import { MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_REPORT_YEAR, MM_SECTION } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

/** Paired bars: growth from Fall to Spring, and accuracy of mastery, for one grade band. */
function BandChart() {
  const reduce = useReducedMotion();
  const grow = (pct: number, delay: number) => ({
    initial: reduce ? false : { height: 0 },
    whileInView: { height: `${pct}%` },
    viewport: { once: true },
    transition: { duration: 1.1, delay, ease: MM_EASE },
    style: reduce ? { height: `${pct}%` } : undefined,
  });
  return (
    <figure className="bg-white p-6 shadow-[0_30px_60px_-34px_rgba(19,40,64,0.5)] @3xl/site:p-8">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>Across the academics</span>
        <span className="flex items-center gap-4 text-[12.5px] font-semibold text-[var(--mm-soft)]">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[var(--mm-gold)]" aria-hidden="true" /> Growth, Fall to Spring
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 bg-[var(--mm-navy)]" aria-hidden="true" /> Accuracy of mastery
          </span>
        </span>
      </figcaption>
      <div className="mt-8 grid h-[260px] grid-cols-2 gap-10 border-b-2 border-[var(--mm-navy)] px-2">
        {ACADEMICS.map((a, i) => (
          <div key={a.band} className="flex items-end justify-center gap-4">
            <div className="flex h-full w-16 flex-col justify-end">
              <span className={`${MM_DISPLAY} mb-1 text-center text-[30px] text-[var(--mm-navy)]`}>+{a.growth}%</span>
              {/* Growth on its own scale (x5), so +3% stays visible next to 85%. */}
              <motion.div className="w-full bg-[var(--mm-gold)]" {...grow(Math.min(100, a.growth * 5), i * 0.15)} />
            </div>
            <div className="flex h-full w-16 flex-col justify-end">
              <span className={`${MM_DISPLAY} mb-1 text-center text-[30px] text-[var(--mm-navy)]`}>{a.mastery}%</span>
              <motion.div className="w-full bg-[var(--mm-navy)]" {...grow(a.mastery * 0.78, 0.1 + i * 0.15)} />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-10 px-2 pt-3">
        {ACADEMICS.map((a) => (
          <p key={a.band} className={`${MM_DISPLAY} text-center text-[26px] text-[var(--mm-navy)]`}>
            {a.band}
          </p>
        ))}
      </div>
      <p className="mt-4 text-[12.5px] text-[var(--mm-soft)]">Growth bars are drawn on their own scale so small gains stay visible.</p>
    </figure>
  );
}

/** One "beyond academics" spread: photo, title, quote and what happened. */
function Spread({ item, page, flip = false, extra }: { item: (typeof BEYOND)["sel"] | (typeof BEYOND)["spiritual"]; page: string; flip?: boolean; extra?: React.ReactNode }) {
  return (
    <section className={`${flip ? "bg-[var(--mm-mist)]" : "bg-[var(--mm-paper)]"} ${MM_SECTION}`}>
      <div className={MM_CONTAINER}>
        <RunningHead page={page} />
        <div className={`mt-10 grid items-center gap-12 @4xl/site:grid-cols-2 ${flip ? "@4xl/site:[&>*:first-child]:order-2" : ""}`}>
          <Reveal className="relative">
            <div className={`absolute -top-4 bottom-8 ${flip ? "-left-4 right-8" : "-right-4 left-8"} bg-[var(--mm-navy)]`} aria-hidden="true" />
            <MatPhoto src={item.photo} alt={item.photoAlt} className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 560px, 90vw" />
          </Reveal>
          <div>
            <SectionHead title={item.title} />
            <Scripture className="mt-6" text={item.quote} cite={item.cite} />
            <ul className="mt-8 border-t border-[var(--mm-navy)]/25">
              {item.items.map((t) => (
                <li key={t} className="flex items-start gap-3 border-b border-[var(--mm-navy)]/25 py-3.5 text-[15.5px] font-medium text-[var(--mm-navy)]">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--mm-navy)]" strokeWidth={2.6} aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            {extra}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Impact: their 2025-26 Impact Report as a page. Headline numbers, the year in a list,
 * growth by grade band, social-emotional and spiritual learning, Civil Air Patrol and the
 * Resource Center. The "Updated live" tag is where MudKitchen's Impact view would feed it.
 */
export default function MicahImpactPage({ api }: { api: WebsiteMainApi }) {
  const cap = BEYOND.cap;
  return (
    <>
      <MicahPageHeader copy={IMPACT.header} page="05" {...pageHeaderProps(api)} />

      {/* 82 students served. */}
      <section className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
        <Sunburst className="pointer-events-none absolute top-0 left-1/2 w-[1000px] -translate-x-1/2 opacity-45" />
        <div className={`${MM_CONTAINER} relative`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>The {MM_REPORT_YEAR} school year</p>
            <Tag tone="gold">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--mm-navy)] opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--mm-navy)]" />
              </span>
              Updated live from our school records
            </Tag>
          </div>
          <Reveal className="mt-10 text-center">
            <CountUp value={82} className={`${MM_DISPLAY} block text-[clamp(8rem,22cqw,15rem)] leading-[0.8] text-[var(--mm-gold)]`} />
            <p className={`${MM_DISPLAY} mt-2 text-[clamp(2.4rem,5cqw,3.6rem)] text-white`}>Students served</p>
          </Reveal>
          <ul className="mx-auto mt-12 grid max-w-[980px] gap-x-10 @3xl/site:grid-cols-2">
            {YEAR_HIGHLIGHTS.map((h, i) => (
              <Reveal as="li" key={h} delay={i * 0.04} className="flex items-start gap-3 border-t border-white/20 py-3.5 text-[15.5px] text-white/90">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--mm-gold)]" aria-hidden="true" />
                {h}
              </Reveal>
            ))}
          </ul>
          <ul className="mt-14 grid grid-cols-2 gap-px bg-white/15 @4xl/site:grid-cols-4">
            {[...HEADLINE_STATS.slice(1), ...MORE_STATS.slice(0, 1)].map((s, i) => (
              <Reveal as="li" key={s.label} delay={i * 0.06} className="bg-[var(--mm-navy)] p-5">
                <CountUp value={s.value} suffix={s.suffix} className={`${MM_DISPLAY} block text-[56px] text-white`} />
                <p className="text-[13.5px] font-semibold text-white/80">{s.label}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Graduates and growth. */}
      <section className={`bg-[var(--mm-paper)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="06" />
          <div className="mt-10 grid gap-12 @5xl/site:grid-cols-[0.9fr_1.1fr] @5xl/site:items-center">
            <div>
              <SectionHead eyebrow="Academics" title="Growth for every grade band." lead="Teachers gather data in a Fall window (the first 40 days of school) and a Spring window (the last month, with the final project-based assessment). Growth is the change between them." />
              <div className="mt-10 grid grid-cols-3 gap-px bg-[var(--mm-navy)]/15">
                {[
                  { n: 3, label: "Accepted into college" },
                  { n: 3, label: "Moved on to Hinds for the GED" },
                  { n: 4, label: "STRONG Award graduates" },
                ].map((g) => (
                  <div key={g.label} className="bg-[var(--mm-paper)] p-4">
                    <CountUp value={g.n} className={`${MM_DISPLAY} block text-[52px] text-[var(--mm-navy)]`} />
                    <p className="text-[13px] font-semibold leading-snug text-[var(--mm-soft)]">{g.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex items-center gap-5">
                <AccreditedSeal className="h-24 w-[72px] shrink-0" />
                <p className="text-[14.5px] font-medium leading-relaxed text-[var(--mm-navy)]">Accredited by the Middle States Association Commissions on Elementary and Secondary Schools.</p>
              </div>
            </div>
            <Reveal delay={0.1}>
              <BandChart />
            </Reveal>
          </div>
        </div>
      </section>

      <Spread item={BEYOND.sel} page="07" flip />
      <Spread item={BEYOND.spiritual} page="08" />

      {/* Civil Air Patrol. */}
      <section className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="09" tone="light" />
          <div className="mt-10 grid items-start gap-12 @4xl/site:grid-cols-[1.1fr_0.9fr]">
            <div>
              <SectionHead tone="light" eyebrow={cap.counts} title={cap.title} />
              <ul className="mt-8 flex flex-wrap gap-2">
                {cap.values.map((v) => (
                  <li key={v} className={`${MM_EYEBROW} border border-[var(--mm-gold)] px-3 py-1.5 !text-[10.5px] text-[var(--mm-gold)]`}>
                    {v}
                  </li>
                ))}
              </ul>
              <ul className="mt-8 border-t border-white/20">
                {cap.items.map((t) => (
                  <Reveal as="li" key={t} className="flex items-start gap-3 border-b border-white/20 py-3.5 text-[15px] text-white/90">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mm-gold)]" strokeWidth={2.2} aria-hidden />
                    {t}
                  </Reveal>
                ))}
              </ul>
            </div>
            <Reveal delay={0.1} className="relative">
              <MatPhoto src={cap.photo} alt={cap.photoAlt} className="aspect-[6/5] w-full" rotate={2} sizes="(min-width: 1024px) 480px, 90vw" />
              <MatPhoto src={REPORT_PHOTO("field-trip")} alt="Students and teachers on a sports field wearing ribbons" className="absolute -bottom-10 -left-8 aspect-[2/1] w-[60%]" rotate={-3} sizes="300px" />
              <GoldSailboat className="absolute -right-4 -top-10 h-24 w-20" />
            </Reveal>
          </div>
        </div>
      </section>

      <MicahResource />
    </>
  );
}
