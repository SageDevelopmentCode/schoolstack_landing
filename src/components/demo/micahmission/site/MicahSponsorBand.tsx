"use client";

import { ArrowRight } from "lucide-react";
import { SECTION_IDS, SPONSOR_BAND } from "./content";
import { GIVE } from "./pages-content";
import { MatPhoto, MmButton, Reveal } from "./kit";
import { Sunburst } from "./motifs";
import { MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "./skin";

/** Sponsor a Student, on navy: the gift levels and a way into the Give page. */
export default function MicahSponsorBand({ onGive }: { onGive: () => void }) {
  return (
    <section id={SECTION_IDS.sponsor} aria-label={SPONSOR_BAND.eyebrow} className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
      <Sunburst className="pointer-events-none absolute -bottom-10 right-[-120px] w-[620px] opacity-70" />
      <div className={`${MM_CONTAINER} relative grid items-center gap-12 @5xl/site:grid-cols-[1.2fr_0.8fr]`}>
        <Reveal>
          <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{SPONSOR_BAND.eyebrow}</p>
          <p className="mt-1 text-[13.5px] text-white/75">{GIVE.fundName}</p>
          <h2 className={`${MM_DISPLAY} mt-4 text-[clamp(2.8rem,6.4cqw,5rem)] text-white`}>
            {SPONSOR_BAND.heading} <span className="text-[var(--mm-gold)]">{SPONSOR_BAND.headingAccent}</span>
          </h2>
          <p className="mt-5 max-w-[560px] text-[16.5px] leading-relaxed text-white/85">{SPONSOR_BAND.body}</p>
          <ul className="mt-8 grid max-w-[560px] grid-cols-3 gap-px bg-white/20">
            {SPONSOR_BAND.levels.map((l) => (
              <li key={l.label} className="bg-[var(--mm-navy)] px-4 py-4">
                <span className={`${MM_DISPLAY} block text-[40px] text-[var(--mm-gold)]`}>{l.amount}</span>
                <span className="text-[13px] font-semibold text-white/80">{l.label}</span>
              </li>
            ))}
          </ul>
          <MmButton tone="gold" className="mt-9" onClick={onGive}>
            {SPONSOR_BAND.cta}
            <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
          </MmButton>
        </Reveal>
        <Reveal delay={0.1} className="relative mx-auto w-full max-w-[400px]">
          <MatPhoto src={SPONSOR_BAND.image} alt={SPONSOR_BAND.imageAlt} className="aspect-[4/5] w-full" rotate={2} sizes="400px" />
          <p className={`${MM_EYEBROW} absolute -bottom-8 left-0 !text-[10px] text-white/70`}>#raisethesails · #buildtheboat · #stepoutoftheboat</p>
        </Reveal>
      </div>
    </section>
  );
}
