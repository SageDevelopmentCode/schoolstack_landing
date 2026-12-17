"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ACADEMICS, HEADLINE_STATS, MORE_STATS } from "./report-content";
import { CountUp, MmButton, Reveal, RunningHead } from "./kit";
import { Sunburst } from "./motifs";
import { MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_REPORT_YEAR, MM_SECTION } from "./skin";

/** One growth band: growth and mastery accuracy as bars that fill when seen. */
function GrowthBand({ band, growth, mastery, delay }: { band: string; growth: number; mastery: number; delay: number }) {
  const reduce = useReducedMotion();
  const bar = (pct: number, color: string, d: number) => (
    <div className="h-2 flex-1 overflow-hidden bg-white/12">
      <motion.div
        className="h-full origin-left"
        style={{ background: color, width: `${pct}%` }}
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, delay: d, ease: MM_EASE }}
      />
    </div>
  );
  return (
    <Reveal delay={delay} className="border-t border-white/20 pt-5">
      <p className={`${MM_DISPLAY} text-[34px] text-white`}>{band}</p>
      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-4">
          <span className={`${MM_EYEBROW} w-[120px] shrink-0 !text-[10px] text-white/70`}>Growth</span>
          {bar(Math.min(100, growth * 6), "var(--mm-gold)", delay)}
          <span className={`${MM_DISPLAY} w-14 text-right text-[26px] text-[var(--mm-gold)]`}>+{growth}%</span>
        </div>
        <div className="flex items-center gap-4">
          <span className={`${MM_EYEBROW} w-[120px] shrink-0 !text-[10px] text-white/70`}>Mastery accuracy</span>
          {bar(mastery, "#9CC7DA", delay + 0.15)}
          <span className={`${MM_DISPLAY} w-14 text-right text-[26px] text-white`}>{mastery}%</span>
        </div>
      </div>
    </Reveal>
  );
}

/** "82 students served": the report's numbers, counted up on navy. */
export default function MicahNumbers({ onOpenImpact }: { onOpenImpact: () => void }) {
  return (
    <section id="numbers" className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
      <Sunburst className="pointer-events-none absolute top-10 left-1/2 w-[900px] -translate-x-1/2 opacity-40" />
      <div className={`${MM_CONTAINER} relative`}>
        <RunningHead page="02" label="Impact report" tone="light" />
        <div className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>The {MM_REPORT_YEAR} school year</p>
            <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6.4cqw,5rem)] text-white`}>
              A year of
              <span className="text-[var(--mm-gold)]"> stepping out.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <MmButton tone="gold" onClick={onOpenImpact}>
              Read the Impact Report
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
            </MmButton>
          </Reveal>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 @4xl/site:grid-cols-4">
          {HEADLINE_STATS.map((s, i) => (
            <Reveal as="li" key={s.label} delay={i * 0.08} className="border-l-2 border-[var(--mm-gold)] pl-5">
              <CountUp value={s.value} suffix={s.suffix} className={`${MM_DISPLAY} block text-[clamp(4.2rem,9cqw,7rem)] text-[var(--mm-gold)]`} />
              <p className="mt-1 text-[15px] font-bold uppercase tracking-[0.14em] text-white">{s.label}</p>
              {s.note ? <p className="mt-1 text-[13.5px] text-white/70">{s.note}</p> : null}
            </Reveal>
          ))}
        </ul>

        <div className="mt-16 grid gap-12 @5xl/site:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>Across the academics</p>
            <div className="mt-5 grid gap-8 @3xl/site:grid-cols-2">
              {ACADEMICS.map((a, i) => (
                <GrowthBand key={a.band} {...a} delay={i * 0.12} />
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-px self-start bg-white/15">
            {MORE_STATS.map((s, i) => (
              <Reveal as="li" key={s.label} delay={0.1 + i * 0.06} className="bg-[var(--mm-navy)] p-5">
                <CountUp value={s.value} suffix={s.suffix} className={`${MM_DISPLAY} block text-[46px] text-white`} />
                <p className="mt-1 text-[13px] font-semibold text-white/75">{s.label}</p>
              </Reveal>
            ))}
          </ul>
        </div>
        <p className="mt-12 text-[12.5px] text-white/60">From Micah&apos;s Mission&apos;s {MM_REPORT_YEAR} Impact Report. Growth is measured from the Fall data window to the Spring data window.</p>
      </div>
    </section>
  );
}
