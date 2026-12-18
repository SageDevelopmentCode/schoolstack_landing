"use client";

import { ArrowRight } from "lucide-react";
import { PROGRAMS, SECTION_IDS } from "./content";
import { MatPhoto, MmButton, Reveal, RunningHead, SectionHead } from "./kit";
import { GoldSailboat } from "./motifs";
import { MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "./skin";

/** One small square per seat, so families can see how few there are. */
function Seats({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex flex-wrap gap-1" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="h-2.5 w-2.5 bg-[var(--mm-navy)]" />
        ))}
      </span>
      <span className="text-[13px] font-bold text-[var(--mm-navy)]">{count} seats</span>
    </div>
  );
}

/**
 * Their three programs as numbered editorial cards (photo, price, seats, what's taught), then
 * the semester tuition on one navy strip.
 */
export default function MicahPrograms({
  ctaLabel,
  onCtaClick,
  id = SECTION_IDS.programs,
  showIntro = true,
}: {
  ctaLabel: string;
  onCtaClick: () => void;
  id?: string;
  showIntro?: boolean;
}) {
  return (
    <section id={id} className={`relative scroll-mt-[88px] bg-[var(--mm-paper)] ${showIntro ? MM_SECTION : "pb-20 pt-6 @3xl/site:pb-28"}`}>
      <div className={MM_CONTAINER}>
        {showIntro ? (
          <>
            <RunningHead page="06" />
            <SectionHead className="mt-12" eyebrow="Programs & tuition" title={`${PROGRAMS.heading} ${PROGRAMS.headingAccent}`} lead={PROGRAMS.subtitle} />
          </>
        ) : null}

        <ul className={`${showIntro ? "mt-12" : ""} grid gap-8 @4xl/site:grid-cols-3`}>
          {PROGRAMS.items.map((program, i) => (
            <Reveal as="li" key={program.key} delay={i * 0.08} className="flex">
              <article className="group flex w-full flex-col bg-white shadow-[0_24px_50px_-34px_rgba(19,40,64,0.55)]">
                <div className="relative">
                  <MatPhoto src={program.image} alt={program.imageAlt} className="aspect-[16/10] w-full !shadow-none" sizes="(min-width: 1024px) 380px, 90vw" />
                  <span className={`${MM_DISPLAY} absolute -bottom-6 right-5 bg-[var(--mm-gold)] px-3 pt-1.5 text-[34px] text-[var(--mm-navy-deep)]`}>0{i + 1}</span>
                </div>
                <div className="flex flex-1 flex-col p-6 pt-8">
                  <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>
                    {program.grades} · {program.how}
                  </p>
                  <h3 className={`${MM_DISPLAY} mt-2 text-[36px] text-[var(--mm-navy)]`}>{program.title}</h3>
                  <p className="mt-3 flex items-baseline gap-2 border-y border-[var(--mm-navy)]/15 py-3">
                    <span className={`${MM_DISPLAY} text-[46px] text-[var(--mm-navy)]`}>{program.price}</span>
                    <span className="text-[14.5px] font-semibold text-[var(--mm-soft)]">{program.priceUnit}</span>
                    {program.extra ? <span className="ml-auto text-right text-[12.5px] font-semibold text-[var(--mm-soft)]">or {program.extra}</span> : null}
                  </p>
                  <div className="mt-4">
                    <Seats count={program.seats} />
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-[var(--mm-soft)]">{program.desc}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="What's taught">
                    {program.subjects.map((s) => (
                      <li key={s} className="bg-[var(--mm-mist)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--mm-navy)]">
                        {s}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-6">
                    <MmButton tone="outline" className="w-full" onClick={onCtaClick}>
                      {ctaLabel}
                      <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                    </MmButton>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mt-14">
          <div className="flex flex-col gap-6 bg-[var(--mm-navy)] p-6 text-white @4xl/site:flex-row @4xl/site:items-center @4xl/site:p-8">
            <div className="flex items-center gap-4 @4xl/site:w-[32%]">
              <GoldSailboat className="h-14 w-12 shrink-0" />
              <p className="text-[14.5px] font-semibold leading-snug text-white/90">{PROGRAMS.semesterNote}</p>
            </div>
            <dl className="grid flex-1 grid-cols-2 gap-px bg-white/15 @2xl/site:grid-cols-4">
              {PROGRAMS.semesters.map((s) => (
                <div key={s.term} className="bg-[var(--mm-navy)] px-4 py-3">
                  <dt className={`${MM_EYEBROW} !text-[10px] text-white/70`}>{s.term}</dt>
                  <dd className={`${MM_DISPLAY} mt-1 text-[34px] text-white`}>{s.amount}</dd>
                </div>
              ))}
              <div className="bg-[var(--mm-gold)] px-4 py-3">
                <dt className={`${MM_EYEBROW} !text-[10px] text-[var(--mm-navy-deep)]`}>A full year</dt>
                <dd className={`${MM_DISPLAY} mt-1 text-[34px] text-[var(--mm-navy-deep)]`}>{PROGRAMS.semesterTotal}</dd>
              </div>
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
