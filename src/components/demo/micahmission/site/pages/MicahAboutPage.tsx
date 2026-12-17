"use client";

import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { HEALTH } from "../content";
import { Reveal, RunningHead, Scripture, SectionHead } from "../kit";
import { AccreditedSeal, GoldSailboat } from "../motifs";
import { ABOUT } from "../pages-content";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

const HEALTH_TINTS = ["#A8CF96", "#8FB4DC", "#F5A766", "#C9A98A"];

/** Their About Us page: mission and vision, who they serve, three things to know, accreditation and the whole child. */
export default function MicahAboutPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <MicahPageHeader copy={ABOUT.header} page="02" {...pageHeaderProps(api)} />

      {/* Mission and vision. */}
      <section className="bg-[var(--mm-paper)] pb-20">
        <div className={`${MM_CONTAINER} grid gap-px bg-[var(--mm-navy)]/15 @4xl/site:grid-cols-[1.2fr_1fr]`}>
          <Reveal className="bg-[var(--mm-paper)] p-6 @3xl/site:p-10 @3xl/site:pl-0">
            <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>Our mission</p>
            <p className="mt-4 text-[clamp(1.2rem,2cqw,1.45rem)] font-medium leading-snug text-[var(--mm-ink)]">{ABOUT.mission}</p>
          </Reveal>
          <Reveal delay={0.08} className="relative overflow-hidden bg-[var(--mm-navy)] p-6 text-white @3xl/site:p-10">
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>Our vision</p>
            <p className="mt-4 [font-family:var(--font-instrument-serif),Georgia,serif] text-[clamp(1.8rem,3.4cqw,2.5rem)] italic leading-tight">&ldquo;{ABOUT.vision}&rdquo;</p>
            <p className={`${MM_EYEBROW} mt-4 !text-[11px] text-white/75`}>{ABOUT.visionRef}</p>
            <GoldSailboat className="absolute -bottom-2 right-4 h-24 w-20 opacity-90" />
          </Reveal>
        </div>
      </section>

      {/* Who they serve, in their own words. */}
      <section className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={`${MM_CONTAINER} grid gap-12 @4xl/site:grid-cols-[0.9fr_1.1fr]`}>
          <div>
            <RunningHead page="03" />
            <SectionHead className="mt-10" title={`${ABOUT.serveHeading} ${ABOUT.serveAccent}`} lead={ABOUT.serveLead} />
          </div>
          <ul className="grid self-end border-t border-[var(--mm-navy)]/25 @2xl/site:grid-cols-2 @2xl/site:gap-x-8">
            {ABOUT.serves.map((s, i) => (
              <Reveal as="li" key={s} delay={i * 0.03} className="flex items-baseline gap-4 border-b border-[var(--mm-navy)]/25 py-3.5">
                <span className={`${MM_DISPLAY} w-7 text-[18px] text-[var(--mm-navy)]`}>{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[15.5px] font-semibold text-[var(--mm-navy)]">{s}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Three things to know. */}
      <section className={`bg-[var(--mm-paper)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="04" />
          <SectionHead className="mt-10" title={`${ABOUT.pointsHeading} ${ABOUT.pointsAccent}`} />
          <ol className="mt-12 grid gap-10 @4xl/site:grid-cols-3">
            {ABOUT.points.map((p, i) => (
              <Reveal as="li" key={p.n} delay={i * 0.08} className="border-t-[3px] border-[var(--mm-navy)] pt-5">
                <span className={`${MM_DISPLAY} text-[64px] text-[var(--mm-navy)]`}>{p.n}</span>
                <h3 className={`${MM_DISPLAY} mt-2 text-[30px] text-[var(--mm-navy)]`}>{p.title}</h3>
                <p className={`${MM_BODY} mt-3 !text-[15.5px]`}>{p.body}</p>
              </Reveal>
            ))}
          </ol>

          <Reveal className="mt-16 flex flex-col items-center gap-8 bg-[var(--mm-mist)] p-8 @3xl/site:flex-row @3xl/site:p-10">
            <AccreditedSeal className="h-40 w-[124px] shrink-0" />
            <div>
              <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>Accreditation</p>
              <p className={`${MM_DISPLAY} mt-2 text-[clamp(2rem,4cqw,3rem)] text-[var(--mm-navy)]`}>Accredited through Middle States.</p>
              <p className={`${MM_BODY} mt-3 max-w-[640px]`}>
                Micah&apos;s Mission is accredited by the Middle States Association Commissions on Elementary and Secondary Schools, from Kindergarten to 12th grade.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* The whole child: their four kinds of health. */}
      <section className={`bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="05" tone="light" />
          <SectionHead className="mt-10" tone="light" eyebrow="Hybrid Learning and Resource Center" title={`${HEALTH.heading} ${HEALTH.headingAccent}`} />
          <ul className="mt-12 grid gap-px bg-white/15 @3xl/site:grid-cols-2 @5xl/site:grid-cols-4">
            {HEALTH.areas.map((area, i) => (
              <Reveal as="li" key={area.key} delay={i * 0.06} className="bg-[var(--mm-navy)] p-6">
                <span className="block h-1.5 w-12" style={{ background: HEALTH_TINTS[i] }} aria-hidden="true" />
                <h3 className={`${MM_DISPLAY} mt-4 text-[30px] text-white`}>{area.title}</h3>
                <ul className="mt-4 space-y-2">
                  {area.items.map((item) => (
                    <li key={item} className="text-[14.5px] leading-snug text-white/85">
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </ul>
          <Scripture className="mt-14" tone="light" text="Act justly, love mercy, and walk humbly with your God." cite="Micah 6:8" />
        </div>
      </section>
    </>
  );
}
