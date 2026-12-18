"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { FOUNDER, SECTION_IDS } from "./content";
import { MmButton, Reveal, RunningHead } from "./kit";
import { GoldSailboat, QuoteMark } from "./motifs";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION, MM_SERIF } from "./skin";

/** Meet the Administrator: Dr. Em's portrait on a harbor panel, her path and her own words. */
export default function MicahFounder({ onReadStory }: { onReadStory: () => void }) {
  return (
    <section id={SECTION_IDS.founder} className={`relative scroll-mt-[88px] overflow-hidden bg-[var(--mm-paper)] ${MM_SECTION}`}>
      <div className={MM_CONTAINER}>
        <RunningHead page="09" />
        <div className="mt-12 grid items-center gap-14 @5xl/site:grid-cols-[0.85fr_1.15fr] @5xl/site:gap-20">
          <Reveal className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute -right-5 -top-5 bottom-10 left-10 bg-[var(--mm-mist)]" aria-hidden="true" />
            <div className="relative bg-white p-[7px] shadow-[0_30px_60px_-30px_rgba(19,40,64,0.55)]">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image src={FOUNDER.image} alt={FOUNDER.imageAlt} fill sizes="420px" className="object-cover object-top" />
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 bg-[var(--mm-navy)] px-5 py-4 text-white">
              <p className={`${MM_EYEBROW} !text-[10px] text-[var(--mm-gold)]`}>Founder</p>
              <p className={`${MM_DISPLAY} mt-1 text-[26px] text-white`}>Chief Visionary Officer</p>
            </div>
            <GoldSailboat className="absolute -right-4 bottom-12 h-20 w-16" />
          </Reveal>

          <div>
            <Reveal>
              <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{FOUNDER.eyebrow}</p>
              <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.6rem)] text-[var(--mm-navy)]`}>
                {FOUNDER.heading} {FOUNDER.headingAccent}
              </h2>
              <p className="mt-6 text-[17px] font-bold text-[var(--mm-navy)]">
                {FOUNDER.name}
                <span className="block text-[14px] font-medium text-[var(--mm-soft)]">{FOUNDER.title}</span>
              </p>
              {FOUNDER.paragraphs.map((p) => (
                <p key={p} className={`${MM_BODY} mt-4 max-w-[620px]`}>
                  {p}
                </p>
              ))}
            </Reveal>
            <ul className="mt-7 grid gap-px bg-[var(--mm-navy)]/15 @2xl/site:grid-cols-2">
              {FOUNDER.credentials.map((c) => (
                <li key={c} className="bg-[var(--mm-paper)] py-3 pr-4 text-[13.5px] font-semibold leading-snug text-[var(--mm-navy)] @2xl/site:odd:pr-6 @2xl/site:even:pl-6">
                  {c}
                </li>
              ))}
            </ul>
            <Reveal delay={0.1} className="relative mt-10 pl-16">
              <QuoteMark className="absolute left-0 top-0 h-10 w-12" />
              <p className={`${MM_SERIF} text-[clamp(1.5rem,2.6cqw,2rem)] leading-snug text-[var(--mm-navy)]`}>{FOUNDER.quote}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{FOUNDER.signature}</span>
                {FOUNDER.hashtags.map((h) => (
                  <span key={h} className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--mm-soft)]">
                    {h}
                  </span>
                ))}
              </p>
            </Reveal>
            <MmButton tone="outline" className="mt-9" onClick={onReadStory}>
              Read her story
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
            </MmButton>
          </div>
        </div>
      </div>
    </section>
  );
}
