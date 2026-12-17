"use client";

import Image from "next/image";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { FOUNDER, PHOTO } from "../content";
import MicahSeenIn from "../MicahSeenIn";
import { MatPhoto, Reveal, RunningHead, SectionHead } from "../kit";
import { GoldSailboat, QuoteMark, Waves } from "../motifs";
import { STORY } from "../pages-content";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EYEBROW, MM_SECTION, MM_SERIF } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

/** Their Step Out of the Boat page: Dr. Em's story in four chapters, credentials, and a close in her words. */
export default function MicahStoryPage({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <MicahPageHeader copy={STORY.header} page="06" {...pageHeaderProps(api)} />

      {/* Four chapters on a voyage line. */}
      <section className="bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
        <div className={MM_CONTAINER}>
          <SectionHead eyebrow="The voyage" title="Four chapters." />
          <ol className="relative mt-14">
            <span
              className="absolute bottom-0 left-[17px] top-0 border-l-2 border-dashed border-[var(--mm-navy)]/30 @4xl/site:left-1/2"
              aria-hidden="true"
            />
            {STORY.chapters.map((c, i) => {
              const left = i % 2 === 0;
              return (
                <Reveal as="li" key={c.title} delay={0.05} className="relative grid pb-12 last:pb-0 @4xl/site:grid-cols-2">
                  <span
                    className={`absolute left-0 top-1 flex h-9 w-9 items-center justify-center bg-[var(--mm-navy)] pt-0.5 ${MM_DISPLAY} text-[18px] text-[var(--mm-gold)] @4xl/site:left-1/2 @4xl/site:-translate-x-1/2`}
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div className={`pl-14 @4xl/site:pl-0 ${left ? "@4xl/site:pr-16 @4xl/site:text-right" : "@4xl/site:col-start-2 @4xl/site:pl-16"}`}>
                    <p className={`${MM_EYEBROW} text-[var(--mm-soft)]`}>{c.kicker}</p>
                    <h3 className={`${MM_DISPLAY} mt-2 text-[clamp(2rem,3.6cqw,2.8rem)] text-[var(--mm-navy)]`}>{c.title}</h3>
                    <p className={`${MM_BODY} mt-3 !text-[15.5px]`}>{c.body}</p>
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Credentials and the cross. */}
      <section className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={`${MM_CONTAINER} grid items-center gap-12 @4xl/site:grid-cols-[1.2fr_0.8fr]`}>
          <div>
            <RunningHead page="07" />
            <SectionHead className="mt-10" title={STORY.timelineHeading} />
            <dl className="mt-10 border-t border-[var(--mm-navy)]/25">
              {STORY.timeline.map((t, i) => (
                <Reveal key={t.when} delay={i * 0.06} className="grid grid-cols-[120px_1fr] gap-4 border-b border-[var(--mm-navy)]/25 py-4 @3xl/site:grid-cols-[180px_1fr]">
                  <dt className={`${MM_DISPLAY} text-[26px] text-[var(--mm-navy)]`}>{t.when}</dt>
                  <dd className="self-center text-[15.5px] font-medium text-[var(--mm-ink)]">{t.what}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
          <Reveal className="relative mx-auto w-full max-w-[320px]">
            <div className="flex aspect-square items-center justify-center bg-white p-10 shadow-[0_30px_60px_-34px_rgba(19,40,64,0.5)]">
              <Image src={FOUNDER.mark} alt="A cross with the word Hope" width={400} height={336} className="h-auto w-full" />
            </div>
            <MatPhoto src={PHOTO("report-chapel-guitar")} alt="A guest leading chapel with an acoustic guitar" className="absolute -bottom-10 -left-10 h-[150px] w-[130px]" rotate={-4} sizes="140px" />
          </Reveal>
        </div>
      </section>

      {/* The close, in her words. */}
      <section className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
        <Waves className="absolute inset-x-0 top-8 h-6 w-full" color="#ffffff" />
        <div className={`${MM_CONTAINER} grid items-center gap-10 @4xl/site:grid-cols-[1fr_auto]`}>
          <Reveal>
            <p className={`${MM_DISPLAY} text-[clamp(3rem,8cqw,6.4rem)] text-white`}>
              {STORY.closeHeading} <span className="text-[var(--mm-gold)]">{STORY.closeAccent}</span>
            </p>
            <div className="relative mt-8 max-w-[720px] pl-16">
              <QuoteMark className="absolute left-0 top-0 h-10 w-12" />
              <p className={`${MM_SERIF} text-[clamp(1.4rem,2.4cqw,1.8rem)] leading-snug text-white`}>{STORY.close}</p>
              <p className={`${MM_EYEBROW} mt-4 text-[var(--mm-gold)]`}>{STORY.closeSignature}</p>
            </div>
          </Reveal>
          <GoldSailboat className="mx-auto h-56 w-48" />
        </div>
      </section>

      <MicahSeenIn />
    </>
  );
}
