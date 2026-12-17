"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, animate } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { YEAR_PHOTOS } from "./report-content";
import { Reveal, RunningHead } from "./kit";
import { MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_REPORT_YEAR } from "./skin";

const HEIGHT = 340;
const GAP = 20;

/**
 * "A year at Micah's": the report's photos on one strip you can drag, swipe or step through
 * with the arrows, each with a numbered caption.
 */
export default function MicahYear() {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [limit, setLimit] = useState(0);
  const [index, setIndex] = useState(0);

  const widths = YEAR_PHOTOS.map((p) => Math.round((p.w / p.h) * HEIGHT));
  const offsets = widths.map((_, i) => widths.slice(0, i).reduce((a, w) => a + w + GAP, 0));

  useEffect(() => {
    const measure = () => {
      const t = track.current?.scrollWidth ?? 0;
      const v = viewport.current?.clientWidth ?? 0;
      setLimit(Math.max(0, t - v));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (viewport.current) ro.observe(viewport.current);
    return () => ro.disconnect();
  }, []);

  const go = (next: number) => {
    const i = Math.max(0, Math.min(YEAR_PHOTOS.length - 1, next));
    setIndex(i);
    const target = -Math.min(limit, offsets[i]);
    if (reduce) x.set(target);
    else animate(x, target, { duration: 0.7, ease: MM_EASE });
  };

  const settle = () => {
    const pos = -x.get();
    let nearest = 0;
    offsets.forEach((o, i) => {
      if (Math.abs(o - pos) < Math.abs(offsets[nearest] - pos)) nearest = i;
    });
    setIndex(nearest);
  };

  return (
    <section id="year" aria-label="A year at Micah's, in photos" className="relative overflow-hidden bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
      <div className={MM_CONTAINER}>
        <RunningHead page="07" />
        <div className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>The {MM_REPORT_YEAR} school year</p>
            <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.6rem)] text-[var(--mm-navy)]`}>A year at Micah&apos;s.</h2>
          </Reveal>
          <div className="flex items-center gap-4">
            <p className={`${MM_DISPLAY} text-[28px] text-[var(--mm-navy)]`} aria-live="polite">
              {String(index + 1).padStart(2, "0")}
              <span className="text-[var(--mm-navy)]/60"> / {String(YEAR_PHOTOS.length).padStart(2, "0")}</span>
            </p>
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="Previous photo"
              className="flex h-12 w-12 cursor-pointer items-center justify-center border-[1.5px] border-[var(--mm-navy)] text-[var(--mm-navy)] transition-colors hover:bg-[var(--mm-navy)] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === YEAR_PHOTOS.length - 1}
              aria-label="Next photo"
              className="flex h-12 w-12 cursor-pointer items-center justify-center bg-[var(--mm-navy)] text-white transition-colors hover:bg-[var(--mm-navy-deep)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <div ref={viewport} className={`${MM_CONTAINER} mt-10 overflow-visible`}>
        <motion.div
          ref={track}
          className="flex w-max cursor-grab active:cursor-grabbing"
          style={{ x, gap: GAP }}
          drag="x"
          dragConstraints={{ left: -limit, right: 0 }}
          dragElastic={0.08}
          onDragEnd={settle}
        >
          {YEAR_PHOTOS.map((p, i) => (
            <figure key={p.src} className="shrink-0 select-none" style={{ width: widths[i] }}>
              <div className="relative overflow-hidden bg-[var(--mm-mist)]" style={{ height: HEIGHT }}>
                <Image src={p.src} alt={p.alt} fill sizes={`${widths[i]}px`} className="pointer-events-none object-cover" draggable={false} />
              </div>
              <figcaption className="mt-3 flex items-baseline gap-3">
                <span className={`${MM_DISPLAY} text-[20px] text-[var(--mm-navy)]`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>{p.caption}</span>
              </figcaption>
            </figure>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
