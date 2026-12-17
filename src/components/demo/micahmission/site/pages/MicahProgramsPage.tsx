"use client";

import { ArrowDown, Backpack, Droplets, Sandwich } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import MicahPrograms from "../MicahPrograms";
import { MmButton, Reveal, RunningHead, SectionHead } from "../kit";
import { PROGRAMS_PAGE } from "../pages-content";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

const BRING_ICONS = [Sandwich, Backpack, Droplets];

/**
 * Their Enrollment page, rebuilt: the three programs, tuition in one clear place, and the
 * four steps to enroll, so no one has to email for a registration packet.
 */
export default function MicahProgramsPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <MicahPageHeader copy={PROGRAMS_PAGE.header} page="03" {...pageHeaderProps(api)} />
      <MicahPrograms ctaLabel={api.config.programs.ctaLabel} onCtaClick={api.onCtaClick} id="programs" showIntro={false} />

      {/* Tuition by the day. */}
      <section className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={`${MM_CONTAINER} grid gap-12 @4xl/site:grid-cols-[1fr_1.1fr] @4xl/site:items-center`}>
          <div>
            <RunningHead page="04" />
            <SectionHead className="mt-10" eyebrow="Tuition" title={`${PROGRAMS_PAGE.tuitionHeading} ${PROGRAMS_PAGE.tuitionAccent}`} lead={PROGRAMS_PAGE.tuitionLead} />
          </div>
          <Reveal>
            <dl className="bg-white p-2 shadow-[0_30px_60px_-34px_rgba(19,40,64,0.55)]">
              {PROGRAMS_PAGE.byDay.map((row, i) => (
                <div key={row.label} className={`flex items-baseline justify-between gap-4 px-5 py-5 ${i > 0 ? "border-t border-[var(--mm-navy)]/15" : ""}`}>
                  <dt className="text-[15.5px] font-semibold text-[var(--mm-navy)]">{row.label}</dt>
                  <dd className={`${MM_DISPLAY} text-[34px] text-[var(--mm-navy)]`}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* The four steps. */}
      <section className={`bg-[var(--mm-paper)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="05" />
          <SectionHead className="mt-10" eyebrow="Enrollment" title={`${PROGRAMS_PAGE.stepsHeading} ${PROGRAMS_PAGE.stepsAccent}`} />
          <ol className="mt-12 grid gap-px bg-[var(--mm-navy)]/15 @3xl/site:grid-cols-2 @5xl/site:grid-cols-4">
            {PROGRAMS_PAGE.steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 0.08} className="flex flex-col bg-[var(--mm-paper)] p-6">
                <span className={`${MM_DISPLAY} text-[64px] text-[var(--mm-navy)]`}>0{i + 1}</span>
                <h3 className={`${MM_DISPLAY} mt-2 text-[30px] text-[var(--mm-navy)]`}>{step.title}</h3>
                <p className={`${MM_BODY} mt-2 !text-[15px]`}>{step.body}</p>
                {i === 0 ? (
                  <MmButton tone="navy" className="mt-auto !h-11 self-start" onClick={api.scrollToForm}>
                    Apply below
                    <ArrowDown className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                  </MmButton>
                ) : null}
                {i === 3 ? (
                  <ul className="mt-auto flex flex-wrap gap-2 pt-4" aria-label="What to bring">
                    {PROGRAMS_PAGE.bring.map((b, j) => {
                      const Icon = BRING_ICONS[j];
                      return (
                        <li key={b} className={`${MM_EYEBROW} inline-flex items-center gap-1.5 bg-[var(--mm-mist)] px-2.5 py-1.5 !text-[10px] !tracking-[0.14em] text-[var(--mm-navy)]`}>
                          <Icon className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
                          {b}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
