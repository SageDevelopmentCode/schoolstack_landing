"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarCheck, Clock, Mail, MapPin, Phone, ThumbsUp } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { MmButton, Reveal } from "../kit";
import { GoldSailboat } from "../motifs";
import { CONTACT } from "../pages-content";
import { MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

/**
 * Their Contact page, with one address, one email and their real Facebook page (the old
 * page had placeholder social links and a form that errored), plus a visit picker.
 */
export default function MicahContactPage({ api }: { api: WebsiteMainApi }) {
  const reduce = useReducedMotion();
  const [slot, setSlot] = useState<string | null>(null);
  const [booked, setBooked] = useState(false);

  const rows = [
    { icon: MapPin, label: "Visit", lines: CONTACT.address },
    { icon: Phone, label: "Call", lines: [CONTACT.phone] },
    { icon: Mail, label: "Email", lines: [CONTACT.email] },
    { icon: ThumbsUp, label: "Follow along", lines: [CONTACT.facebook] },
  ];

  return (
    <>
      <MicahPageHeader copy={CONTACT.header} page="08" {...pageHeaderProps(api)} />
      <section className="bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
        <div className={`${MM_CONTAINER} grid gap-10 @4xl/site:grid-cols-2`}>
          <div className="border-t border-[var(--mm-navy)]/25">
            {rows.map((r, i) => (
              <Reveal key={r.label} delay={i * 0.05} className="flex items-start gap-5 border-b border-[var(--mm-navy)]/25 py-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--mm-mist)] text-[var(--mm-navy)]">
                  <r.icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                </span>
                <div>
                  <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>{r.label}</p>
                  {r.lines.map((line) => (
                    <p key={line} className="mt-1 text-[17px] font-semibold text-[var(--mm-navy)] [overflow-wrap:anywhere]">
                      {line}
                    </p>
                  ))}
                </div>
              </Reveal>
            ))}
            <Reveal delay={0.2} className="flex items-start gap-5 border-b border-[var(--mm-navy)]/25 py-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--mm-mist)] text-[var(--mm-navy)]">
                <Clock className="h-5 w-5" strokeWidth={2} aria-hidden />
              </span>
              <dl className="w-full">
                <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>Hours</p>
                {CONTACT.hours.map((h) => (
                  <div key={h.day} className="mt-1 flex justify-between gap-4">
                    <dt className="text-[15.5px] text-[var(--mm-soft)]">{h.day}</dt>
                    <dd className="text-[15.5px] font-semibold text-[var(--mm-navy)]">{h.time}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Book a visit. */}
          <Reveal delay={0.1}>
            <div className="relative h-full overflow-hidden bg-[var(--mm-navy)] p-7 text-white @3xl/site:p-9">
              <GoldSailboat className="pointer-events-none absolute -right-2 bottom-4 h-28 w-24 opacity-90" />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mm-gold)] text-[var(--mm-navy-deep)]">
                <CalendarCheck className="h-6 w-6" strokeWidth={2} aria-hidden />
              </span>
              <h2 className={`${MM_DISPLAY} mt-5 text-[52px] text-white`}>{CONTACT.visitHeading}</h2>
              <p className="mt-3 max-w-[420px] text-[16px] leading-relaxed text-white/85">{CONTACT.visitBody}</p>

              <AnimatePresence mode="wait" initial={false}>
                {booked && slot ? (
                  <motion.div
                    key="booked"
                    className="relative mt-7 bg-white p-6 text-center text-[var(--mm-ink)]"
                    initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease: MM_EASE }}
                  >
                    <p className={`${MM_DISPLAY} text-[36px] text-[var(--mm-navy)]`}>See you {slot}!</p>
                    <p className="mt-2 text-[14px] text-[var(--mm-soft)]">We&apos;ll send a reminder the day before. Come to 900 Crawford Street.</p>
                    <button type="button" onClick={() => setBooked(false)} className="mt-3 cursor-pointer text-[13px] font-bold text-[var(--mm-navy)] underline decoration-[var(--mm-gold)] decoration-2 underline-offset-4">
                      Pick another time
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="pick" className="relative" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }}>
                    <p className={`${MM_EYEBROW} mt-7 !text-[10.5px] text-[var(--mm-gold)]`} id="visit-slots">
                      Next week
                    </p>
                    <div role="radiogroup" aria-labelledby="visit-slots" className="mt-3 grid max-w-[420px] grid-cols-2 gap-2">
                      {CONTACT.visitSlots.map((s) => {
                        const selected = s === slot;
                        return (
                          <button
                            key={s}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setSlot(s)}
                            className={`h-12 cursor-pointer border-[1.5px] text-[14px] font-bold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mm-gold)]/60 ${
                              selected ? "border-[var(--mm-gold)] bg-[var(--mm-gold)] text-[var(--mm-navy-deep)]" : "border-white/40 text-white hover:border-white"
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                    <MmButton tone="gold" className="mt-5 w-full max-w-[420px]" disabled={!slot} onClick={() => setBooked(true)}>
                      {slot ? `Book ${slot}` : "Pick a time"}
                    </MmButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
