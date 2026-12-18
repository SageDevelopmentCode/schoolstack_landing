"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import Image from "next/image";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { GoldSailboat } from "./motifs";
import { MM_BODY, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SERIF, MM_YEAR } from "./skin";

/**
 * The editorial kit for Micah's site, in their Impact Report's language: running heads with a
 * page number, condensed caps headings, harbor-blue panels, photos in white mats, and numbers
 * that count up. Everything rests still under reduced motion.
 */

/** "MICAH'S MISSION  //  2026–27 SY" with a page number and the sailboat, like every report page. */
export function RunningHead({ page, label = "Micah's Mission", tone = "ink" }: { page: string; label?: string; tone?: "ink" | "light" }) {
  const color = tone === "light" ? "text-white/80" : "text-[var(--mm-ink)]/70";
  return (
    <div className={`flex items-center gap-3 ${MM_EYEBROW} ${color} @2xl/site:gap-4`} aria-hidden="true">
      <span className="whitespace-nowrap">{label}</span>
      <span className="h-px flex-1 bg-current opacity-30" />
      <span className="hidden @2xl/site:inline">{"//"}</span>
      <span className="hidden h-px flex-1 bg-current opacity-30 @2xl/site:block" />
      <span className="whitespace-nowrap">{MM_YEAR}</span>
      <span className={`${MM_DISPLAY} ml-2 text-[22px] tracking-[0.06em]`}>{page}</span>
      <GoldSailboat className="h-7 w-6" />
    </div>
  );
}

/** A section opener: small number, eyebrow, big condensed heading, optional lead. */
export function SectionHead({
  n,
  eyebrow,
  title,
  lead,
  align = "left",
  tone = "ink",
  className = "",
}: {
  n?: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: "left" | "center";
  tone?: "ink" | "light";
  className?: string;
}) {
  const light = tone === "light";
  return (
    <Reveal className={`${align === "center" ? "mx-auto text-center" : ""} max-w-[760px] ${className}`}>
      {n || eyebrow ? (
        <p className={`${MM_EYEBROW} flex items-center gap-3 ${align === "center" ? "justify-center" : ""} ${light ? "text-[var(--mm-gold)]" : "text-[var(--mm-navy)]"}`}>
          {n ? <span className={`${MM_DISPLAY} text-[20px] tracking-[0.08em]`}>{n}</span> : null}
          {n && eyebrow ? <span className="h-px w-8 bg-current opacity-50" /> : null}
          {eyebrow ? <span>{eyebrow}</span> : null}
        </p>
      ) : null}
      <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.6rem,6.2cqw,4.6rem)] ${light ? "text-white" : "text-[var(--mm-navy)]"}`}>{title}</h2>
      {lead ? <p className={`${MM_BODY} mt-5 !text-[17px] ${light ? "!text-white/85" : ""}`}>{lead}</p> : null}
    </Reveal>
  );
}

/** Fades and lifts children in when they scroll into view. */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 22,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "li" | "section" | "figure";
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.75, delay, ease: MM_EASE }}
    >
      {children}
    </Tag>
  );
}

/** A number that counts up once it scrolls into view. Shows the final value under reduced motion. */
export function CountUp({ value, prefix = "", suffix = "", className = "" }: { value: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, { duration: 1.6, ease: MM_EASE, onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, value]);
  return (
    <span ref={ref} className={className} aria-label={`${prefix}${value}${suffix}`}>
      <span aria-hidden="true">
        {prefix}
        {reduce || !inView ? (reduce ? value : 0) : shown}
        {suffix}
      </span>
    </span>
  );
}

type ButtonTone = "navy" | "gold" | "outline" | "light";

const BUTTON_TONES: Record<ButtonTone, string> = {
  navy: "bg-[var(--mm-navy)] text-white hover:bg-[var(--mm-navy-deep)]",
  gold: "bg-[var(--mm-gold)] text-[var(--mm-navy-deep)] hover:bg-[#F6C35F]",
  outline: "border-[1.5px] border-[var(--mm-navy)] bg-transparent text-[var(--mm-navy)] hover:bg-[var(--mm-navy)] hover:text-white",
  light: "border-[1.5px] border-white/70 bg-transparent text-white hover:bg-white hover:text-[var(--mm-navy)]",
};

/** Square-shouldered editorial buttons in spaced caps. */
export function MmButton({
  tone = "navy",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ButtonTone }) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2.5 rounded-[3px] px-6 text-[12.5px] font-bold uppercase tracking-[0.2em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mm-gold)]/60 disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_TONES[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

/** A photo in a white mat with a soft shadow, the way the report lays photos over its panels. */
export function MatPhoto({
  src,
  alt,
  className = "",
  sizes = "(min-width: 1024px) 480px, 90vw",
  priority = false,
  caption,
  rotate = 0,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  caption?: string;
  rotate?: number;
}) {
  return (
    <figure className={`${/\babsolute\b/.test(className) ? "" : "relative"} bg-white p-[6px] shadow-[0_18px_40px_-18px_rgba(19,40,64,0.45)] ${className}`} style={rotate ? { rotate: `${rotate}deg` } : undefined}>
      <div className="relative h-full w-full overflow-hidden">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
      {caption ? (
        <figcaption className={`${MM_EYEBROW} absolute -bottom-3 left-4 bg-[var(--mm-navy)] px-2.5 py-1 !text-[10px] !tracking-[0.22em] text-white`}>{caption}</figcaption>
      ) : null}
    </figure>
  );
}

/** A scripture or quote set in serif italic between gold quote marks. */
export function Scripture({ text, cite, className = "", size = "md", tone = "ink" }: { text: string; cite?: string; className?: string; size?: "md" | "lg"; tone?: "ink" | "light" }) {
  return (
    <blockquote className={className}>
      <p className={`${MM_SERIF} ${size === "lg" ? "text-[clamp(1.7rem,3.4cqw,2.6rem)]" : "text-[clamp(1.35rem,2.4cqw,1.75rem)]"} leading-[1.25] ${tone === "light" ? "text-white" : "text-[var(--mm-navy)]"}`}>
        <span aria-hidden="true" className="mr-1 text-[var(--mm-gold)]">“</span>
        {text}
        <span aria-hidden="true" className="ml-0.5 text-[var(--mm-gold)]">”</span>
      </p>
      {cite ? <cite className={`${MM_EYEBROW} mt-3 block not-italic ${tone === "light" ? "text-white/75" : "text-[var(--mm-soft)]"}`}>{cite}</cite> : null}
    </blockquote>
  );
}

/** A spaced-caps tag (the report's small labels). */
export function Tag({ children, tone = "mist", className = "" }: { children: ReactNode; tone?: "mist" | "gold" | "navy"; className?: string }) {
  const tones = {
    mist: "bg-[var(--mm-mist)] text-[var(--mm-navy)]",
    gold: "bg-[var(--mm-gold)] text-[var(--mm-navy-deep)]",
    navy: "bg-[var(--mm-navy)] text-white",
  };
  return <span className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em] ${tones[tone]} ${className}`}>{children}</span>;
}
