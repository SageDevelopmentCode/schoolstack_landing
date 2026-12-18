"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HeartHandshake, Sprout, Sun } from "lucide-react";
import { SECTION_IDS, WORDS } from "./content";
import { FULL_CIRCLE } from "./report-content";
import { Reveal, RunningHead, SectionHead } from "./kit";
import { MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SECTION, MM_SERIF } from "./skin";

const ICONS = { social: HeartHandshake, daily: Sprout, spiritual: Sun } as const;

/**
 * "Learning Full-Circle to Serve Full-Circle": the three strands beyond academics, then
 * "Choose your word", where each student and teacher picks a Fruit of the Spirit and a verse.
 * The words are a radio group, so arrow keys move between them.
 */
export default function MicahFullCircle() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const word = WORDS.items[index];
  const move = (delta: number) => {
    const next = (index + delta + WORDS.items.length) % WORDS.items.length;
    setIndex(next);
    chips.current[next]?.focus();
  };

  return (
    <section id={SECTION_IDS.word} className={`relative bg-[var(--mm-paper)] ${MM_SECTION}`}>
      <div className={MM_CONTAINER}>
        <RunningHead page="05" />
        <SectionHead
          className="mt-12"
          eyebrow="The whole child"
          title={
            <>
              Learning full circle
              <br />
              to serve full circle.
            </>
          }
          lead="Academics are one part of a Micah's day. Teachers track social-emotional growth, daily living skills and spiritual growth too, in small groups, the kitchen and garden, and in reflection."
        />

        <ul className="mt-12 grid gap-px bg-[var(--mm-navy)]/15 @3xl/site:grid-cols-3">
          {FULL_CIRCLE.map((strand, i) => {
            const Icon = ICONS[strand.key as keyof typeof ICONS];
            return (
              <Reveal as="li" key={strand.key} delay={i * 0.08} className="bg-[var(--mm-paper)] p-6 @3xl/site:p-8">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mm-mist)] text-[var(--mm-navy)]">
                    <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                  </span>
                  <span className={`${MM_DISPLAY} text-[40px] text-[var(--mm-navy)]/60`}>0{i + 1}</span>
                </div>
                <p className={`${MM_DISPLAY} mt-5 text-[34px] text-[var(--mm-navy)]`}>{strand.title}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--mm-soft)]">{strand.where}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {strand.skills.map((s) => (
                    <li key={s} className="border border-[var(--mm-navy)]/30 px-3 py-1 text-[12.5px] font-semibold text-[var(--mm-navy)]">
                      {s}
                    </li>
                  ))}
                </ul>
              </Reveal>
            );
          })}
        </ul>

        <div className="mt-20 grid items-center gap-12 bg-[var(--mm-navy)] p-6 text-white @3xl/site:p-12 @5xl/site:grid-cols-[1fr_1.05fr]">
          <div>
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{WORDS.eyebrow}</p>
            <p className={`${MM_DISPLAY} mt-3 text-[clamp(2.4rem,5cqw,3.6rem)] text-white`}>
              {WORDS.heading} {WORDS.headingAccent}
            </p>
            <p className="mt-4 text-[15.5px] leading-relaxed text-white/80">{WORDS.lead}</p>
            <p className={`${MM_EYEBROW} mt-8 !text-[10.5px] text-white/70`} id="word-picker-label">
              {WORDS.prompt}
            </p>
            <div
              role="radiogroup"
              aria-labelledby="word-picker-label"
              className="mt-3 flex flex-wrap gap-2"
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                  e.preventDefault();
                  move(1);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                  e.preventDefault();
                  move(-1);
                }
              }}
            >
              {WORDS.items.map((item, i) => {
                const selected = i === index;
                return (
                  <button
                    key={item.word}
                    ref={(el) => {
                      chips.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setIndex(i)}
                    className={`cursor-pointer border px-3.5 py-2 text-[12px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mm-gold)]/50 ${
                      selected ? "border-[var(--mm-gold)] bg-[var(--mm-gold)] text-[var(--mm-navy-deep)]" : "border-white/35 text-white hover:border-white"
                    }`}
                  >
                    {item.word}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={word.word}
                className="relative bg-[var(--mm-paper)] p-8 text-[var(--mm-ink)] @3xl/site:p-10"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: MM_EASE }}
              >
                <span className="absolute inset-y-0 left-0 w-2" style={{ backgroundColor: word.color }} aria-hidden="true" />
                <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>My word</p>
                <p className={`${MM_DISPLAY} mt-1 text-[clamp(3.6rem,8cqw,5.4rem)] text-[var(--mm-navy)]`}>{word.word}</p>
                <blockquote className={`${MM_SERIF} mt-4 text-[clamp(1.4rem,2.6cqw,1.9rem)] leading-snug text-[var(--mm-navy)]`}>&ldquo;{word.verse}&rdquo;</blockquote>
                <figcaption className={`${MM_EYEBROW} mt-4 !text-[11px] text-[var(--mm-soft)]`}>{word.ref}</figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
