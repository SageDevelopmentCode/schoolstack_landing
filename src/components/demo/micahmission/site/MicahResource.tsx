"use client";

import { Coffee, UtensilsCrossed } from "lucide-react";
import { RESOURCE_CENTER } from "./report-content";
import { PHOTO } from "./content";
import { MatPhoto, Reveal, RunningHead, Scripture, Tag } from "./kit";
import { Waves } from "./motifs";
import { MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "./skin";

/** "Expanding our Resource Center": Safe Harbor Sips and Micah's Table, in their words. */
export default function MicahResource() {
  const { sips, table } = RESOURCE_CENTER;
  return (
    <section id="resource-center" className={`relative overflow-hidden bg-[var(--mm-mist)] ${MM_SECTION}`}>
      <Waves className="pointer-events-none absolute -right-10 top-16 h-8 w-[460px] opacity-70" />
      <div className={MM_CONTAINER}>
        <RunningHead page="08" />
        <Reveal className="mt-12 max-w-[760px]">
          <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{RESOURCE_CENTER.eyebrow}</p>
          <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.6rem)] text-[var(--mm-navy)]`}>
            {RESOURCE_CENTER.title} {RESOURCE_CENTER.titleAccent}
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-8 @5xl/site:grid-cols-[1.15fr_0.85fr]">
          <Reveal className="relative bg-[var(--mm-navy)] p-6 text-white @3xl/site:p-10">
            <div className="flex flex-wrap items-center gap-3">
              <Tag tone="gold">
                <Coffee className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
                {sips.kicker}
              </Tag>
              <Tag tone="mist">Coming soon</Tag>
            </div>
            <p className={`${MM_DISPLAY} mt-5 text-[clamp(3rem,6cqw,4.6rem)] text-[var(--mm-gold)]`}>{sips.name}</p>
            <p className="mt-4 max-w-[560px] text-[15.5px] leading-relaxed text-white/85">{sips.body}</p>
            <p className={`${MM_EYEBROW} mt-6 !text-[11px] text-white`}>{sips.tagline}</p>
            <div className="mt-8 border-t border-white/20 pt-6">
              <blockquote>
                <p className="[font-family:var(--font-instrument-serif),Georgia,serif] text-[clamp(1.2rem,2cqw,1.45rem)] italic leading-snug text-white">&ldquo;{sips.verse}&rdquo;</p>
                <cite className={`${MM_EYEBROW} mt-2 block !text-[10.5px] not-italic text-white/70`}>{sips.verseRef}</cite>
              </blockquote>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="flex flex-col bg-[var(--mm-paper)] p-6 @3xl/site:p-10">
            <Tag tone="navy" className="self-start">
              <UtensilsCrossed className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
              Ministry
            </Tag>
            <p className={`${MM_DISPLAY} mt-5 text-[clamp(3rem,6cqw,4.4rem)] text-[var(--mm-navy)]`}>{table.name}</p>
            <Scripture text={table.body} className="mt-3" />
            <ul className="mt-6 grid grid-cols-2 gap-px bg-[var(--mm-navy)]/15">
              {table.values.map((v) => (
                <li key={v} className="bg-[var(--mm-paper)] py-3 text-center text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--mm-navy)]">
                  {v}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex items-end gap-4 pt-8">
              <MatPhoto src={PHOTO("report-chapel-pews")} alt="Families gathered in the chapel pews" className="h-[120px] w-[170px] shrink-0" rotate={-2} sizes="180px" />
              <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>{table.kicker}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
