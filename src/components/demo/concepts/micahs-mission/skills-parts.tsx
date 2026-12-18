"use client";

import type { ComponentType, ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { IMPACT_COLORS, type SkillStatus } from "./skills-fixtures";

/** One beat of a concept's "How it works" strip. */
export type HowBeat = { icon: ComponentType<{ className?: string }>; title: string; text: string };

/**
 * Three numbered beats across the top of a concept, so it reads in five seconds.
 * Stacks on phones; the numbers keep the order clear either way.
 */
export function HowItWorks({ beats, className = "" }: { beats: [HowBeat, HowBeat, HowBeat]; className?: string }) {
  return (
    <ol
      className={`m-0 grid list-none gap-2 rounded-[20px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white/80 p-2 sm:grid-cols-3 ${className}`}
      aria-label="How it works"
      data-testid="concept-how-it-works"
    >
      {beats.map((beat, i) => {
        const Icon = beat.icon;
        return (
          <li key={beat.title} className="flex items-start gap-3 rounded-[14px] px-3 py-2.5">
            <span
              aria-hidden
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-accent-wash)]"
            >
              <Icon className="h-4 w-4 text-[var(--sf-ink)]" />
              <span className="absolute -right-1.5 -top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[var(--sf-ink)] text-[10.5px] font-extrabold leading-none text-white">
                {i + 1}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-extrabold leading-snug text-[var(--sf-ink)]">{beat.title}</span>
              <span className="block text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">{beat.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Pill colours per status, used on screen and on the printed summary alike. */
export const STATUS_STYLES: Record<SkillStatus, { pill: string; dot: string; print: string }> = {
  "not-introduced": { pill: "bg-[var(--sf-ink)]/[0.06] text-[var(--sf-ink)]/60", dot: "bg-[var(--sf-ink)]/25", print: "#EEEAE3" },
  introduced: { pill: "bg-[var(--sf-sky)] text-[#24507a]", dot: "bg-[#5b8fc7]", print: "#DCEBF7" },
  progressing: { pill: "bg-[var(--sf-butter)] text-[#6b4f00]", dot: "bg-[#d9a400]", print: "#FBEBB5" },
  mastered: { pill: "bg-[var(--sf-mint)] text-[var(--sf-forest)]", dot: "bg-[var(--sf-forest)]", print: "#D5EEDD" },
  reteach: { pill: "bg-[var(--sf-peach)] text-[var(--sf-clay-deep)]", dot: "bg-[#e07a5f]", print: "#F9DCCF" },
  "reteach-2": { pill: "bg-[#f3c4b4] text-[#8a2d17]", dot: "bg-[#b4412f]", print: "#F3C4B4" },
};

const STATUS_TEXT: Record<SkillStatus, string> = {
  "not-introduced": "Not introduced",
  introduced: "Introduced",
  progressing: "Progressing",
  mastered: "Mastered",
  reteach: "Re-teach",
  "reteach-2": "Re-teach x 2",
};

export function StatusPill({ status, score, size = "md" }: { status: SkillStatus; score?: number; size?: "sm" | "md" }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-extrabold tabular-nums ${s.pill} ${
        size === "sm" ? "px-2 py-[1px] text-[11px]" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {STATUS_TEXT[status]}
      {score != null ? <span className="opacity-75">· {score}%</span> : null}
    </span>
  );
}

/** The report's sailboat: gold sails, navy hull, on a little wave. */
export function Sailboat({ className = "h-16 w-16", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <path d="M31 8 L31 44 L12 44 Z" fill={IMPACT_COLORS.gold} />
      <path d="M34 14 L34 44 L50 44 Z" fill={IMPACT_COLORS.gold} opacity="0.85" />
      <rect x="31" y="6" width="3" height="40" rx="1.5" fill={IMPACT_COLORS.navy} />
      <path d="M8 46 H56 L50 54 H14 Z" fill={IMPACT_COLORS.navy} />
      <path d="M4 58 Q12 54 20 58 T36 58 T52 58 T64 58" fill="none" stroke={IMPACT_COLORS.navy} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

/** A donut of slices (each `share` 0-1), with an optional centre. Plain SVG, so it prints. */
export function Donut({
  slices,
  size = 120,
  stroke = 18,
  label,
  center,
  animate = true,
}: {
  slices: { key: string; share: number; color: string }[];
  size?: number;
  stroke?: number;
  label: string;
  center?: ReactNode;
  animate?: boolean;
}) {
  const reduce = useReducedMotion() === true;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.share * c, 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEEAE3" strokeWidth={stroke} />
        {slices.map((slice, i) => {
          const len = Math.max(0, slice.share * c - (slices.length > 1 ? 2 : 0));
          const dash = `${len} ${c - len}`;
          const rot = (starts[i] / c) * 360 - 90;
          return (
            <motion.circle
              key={slice.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={slice.color}
              strokeWidth={stroke}
              strokeDasharray={dash}
              transform={`rotate(${rot} ${size / 2} ${size / 2})`}
              initial={animate && !reduce ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: reduce ? 0 : 0.08 * i, ease: PORTAL_EASE }}
            />
          );
        })}
      </svg>
      {center ? <div className="absolute inset-0 grid place-items-center text-center">{center}</div> : null}
    </div>
  );
}

/** Slice colours for the summary donuts (navy, gold, harbor-dark, sage). */
export const DONUT_COLORS = [IMPACT_COLORS.navy, IMPACT_COLORS.gold, "#6FA8BF", "#8DB596"];
