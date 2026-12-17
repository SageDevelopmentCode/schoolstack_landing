"use client";

import { Coffee } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { MODEL } from "../content";
import { Reveal, RunningHead, SectionHead, Tag } from "../kit";
import { GoldSailboat } from "../motifs";
import { SERVICES } from "../pages-content";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

/** Their Services page: the eight services, the microschool model, partners, Safe Harbor Sips and Fairwinds. */
export default function MicahServicesPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <MicahPageHeader copy={SERVICES.header} page="04" {...pageHeaderProps(api)} />

      <section className="bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
        <div className={MM_CONTAINER}>
          <SectionHead title={`${SERVICES.listHeading} ${SERVICES.listAccent}`} />
          <ul className="mt-12 grid gap-px bg-[var(--mm-navy)]/15 @3xl/site:grid-cols-2 @5xl/site:grid-cols-4">
            {SERVICES.services.map((s, i) => (
              <Reveal as="li" key={s.title} delay={(i % 4) * 0.06} className="bg-[var(--mm-paper)] p-6">
                <span className={`${MM_DISPLAY} text-[44px] text-[var(--mm-navy)]/60`}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className={`${MM_DISPLAY} mt-1 text-[28px] text-[var(--mm-navy)]`}>{s.title}</h3>
                <p className={`${MM_BODY} mt-2 !text-[14.5px]`}>{s.body}</p>
                {s.detail ? <p className="mt-3 border-l-[3px] border-[var(--mm-gold)] bg-[var(--mm-mist)] p-3 text-[13px] font-semibold leading-snug text-[var(--mm-navy)]">{s.detail}</p> : null}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Their microschool model: seven pieces around one boat. */}
      <section id="model" className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="05" />
          <div className="mt-10 grid gap-12 @5xl/site:grid-cols-[0.8fr_1.2fr] @5xl/site:items-center">
            <div>
              <SectionHead eyebrow="Our microschool model" title={`${MODEL.heading} ${MODEL.headingAccent}`} lead={MODEL.lead} />
              <Reveal className="mt-10 hidden @5xl/site:block">
                <GoldSailboat className="h-52 w-44" />
              </Reveal>
            </div>
            <ol className="grid gap-px bg-[var(--mm-navy)]/15 @3xl/site:grid-cols-2">
              {MODEL.pieces.map((p, i) => (
                <Reveal as="li" key={p.n} delay={i * 0.05} className={`flex gap-4 bg-[var(--mm-mist)] p-5 ${i === MODEL.pieces.length - 1 ? "@3xl/site:col-span-2" : ""}`}>
                  <span className={`${MM_DISPLAY} flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--mm-navy)] pt-1 text-[22px] text-[var(--mm-gold)]`}>{p.n}</span>
                  <span>
                    <span className="block text-[15.5px] font-bold text-[var(--mm-navy)]">{p.title}</span>
                    <span className="mt-1 block text-[14px] leading-relaxed text-[var(--mm-soft)]">{p.body}</span>
                  </span>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Partners. */}
      <section className={`bg-[var(--mm-paper)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <SectionHead align="center" eyebrow="Across Vicksburg" title={`${SERVICES.partnersHeading} ${SERVICES.partnersAccent}`} />
          <ul className="mx-auto mt-12 grid max-w-[1040px] grid-cols-1 border-t border-[var(--mm-navy)]/20 @2xl/site:grid-cols-2 @4xl/site:grid-cols-3">
            {SERVICES.partners.map((p, i) => (
              <Reveal as="li" key={p} delay={i * 0.03} className="flex items-center gap-3 border-b border-[var(--mm-navy)]/20 px-2 py-4">
                <span className="h-2 w-2 rotate-45 bg-[var(--mm-gold)]" aria-hidden="true" />
                <span className="text-[15px] font-semibold text-[var(--mm-navy)]">{p}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Safe Harbor Sips, coming soon. */}
      <section className="bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
        <div className={MM_CONTAINER}>
          <Reveal>
            <div className="relative grid items-center gap-6 overflow-hidden bg-[var(--mm-navy)] p-7 text-white @4xl/site:grid-cols-[auto_1fr_auto] @4xl/site:p-10">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--mm-gold)] text-[var(--mm-navy-deep)]">
                <Coffee className="h-9 w-9" strokeWidth={2} aria-hidden />
              </span>
              <div>
                <Tag tone="gold">{SERVICES.comingSoon.eyebrow}</Tag>
                <h3 className={`${MM_DISPLAY} mt-3 text-[clamp(2.2rem,4cqw,3.2rem)] text-white`}>{SERVICES.comingSoon.title}</h3>
                <p className="mt-3 max-w-[640px] text-[15.5px] leading-relaxed text-white/85">{SERVICES.comingSoon.body}</p>
              </div>
              <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{SERVICES.comingSoon.tag}</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Fairwinds curriculum bundles. */}
      <section className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="06" />
          <SectionHead className="mt-10" eyebrow="For homeschool families" title={SERVICES.fairwinds.heading} lead={SERVICES.fairwinds.lead} />
          <Reveal className="mt-12">
            <ul className="grid gap-x-10 bg-white p-2 @3xl/site:grid-cols-2 @3xl/site:p-6">
              {SERVICES.fairwinds.bundles.map((b) => (
                <li key={b.name} className="flex items-baseline justify-between gap-4 border-b border-[var(--mm-navy)]/15 px-3 py-4">
                  <span>
                    <span className="block text-[15px] font-semibold text-[var(--mm-navy)]">{b.name}</span>
                    <span className="block text-[13px] text-[var(--mm-soft)]">{b.hours}</span>
                  </span>
                  <span className={`${MM_DISPLAY} text-[30px] text-[var(--mm-navy)]`}>{b.price}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>
    </>
  );
}
