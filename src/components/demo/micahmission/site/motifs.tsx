"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Drawn motifs from Micah's Mission's Impact Report: the gold and navy sailboat on every page,
 * the sunburst behind "82 students served", soft waves, and big gold quote marks. All
 * decorative (aria-hidden).
 */

/** The report's sailboat: a tall gold mainsail, a sailcloth jib, a navy hull with a gold stripe. */
export function GoldSailboat({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <path d="M50 6 L50 92" stroke="#7A5A2E" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M48 10 C36 34 24 62 14 86 L48 86 Z" fill="var(--mm-gold)" />
      <path d="M48 10 C42 34 38 62 34 86 L48 86 Z" fill="#000" opacity="0.06" />
      <path d="M53 22 C64 42 74 64 82 86 L53 86 Z" fill="#F7EFDF" stroke="#E2D5BC" strokeWidth="1" />
      <path d="M8 92 L92 92 C90 101 82 108 70 108 L28 108 C18 108 11 101 8 92 Z" fill="var(--mm-navy)" />
      <path d="M10 96 L90 96" stroke="var(--mm-gold)" strokeWidth="2.2" />
    </svg>
  );
}

/** A sailboat rocking gently on the water. Still under reduced motion. */
export function BobbingSailboat({ className = "", delay = 0 }: { className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`pointer-events-none ${className}`}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -5, 0, -2, 0], rotate: [0, -2.5, 1.5, -1, 0] }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              opacity: { delay, duration: 0.7 },
              y: { delay, duration: 7, repeat: Infinity, ease: "easeInOut" },
              rotate: { delay, duration: 7, repeat: Infinity, ease: "easeInOut" },
            }
      }
      style={{ transformOrigin: "50% 90%" }}
      aria-hidden="true"
    >
      <GoldSailboat className="h-full w-full" />
    </motion.div>
  );
}

/** Two soft lines of water. */
export function Waves({ className = "", color = "var(--mm-navy)" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 240 24" preserveAspectRatio="none" className={className} aria-hidden="true" fill="none">
      <path d="M0 8 C20 2 40 2 60 8 S100 14 120 8 S160 2 180 8 S220 14 240 8" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
      <path d="M0 18 C20 12 40 12 60 18 S100 24 120 18 S160 12 180 18 S220 24 240 18" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.25" />
    </svg>
  );
}

/** The faint sunburst behind the report's headline numbers. */
export function Sunburst({ className = "" }: { className?: string }) {
  // An upper half-fan, rising from the bottom center.
  const rays = Array.from({ length: 13 }, (_, i) => -180 + (i * 180) / 12);
  return (
    <svg viewBox="-100 -100 200 110" className={className} aria-hidden="true">
      {rays.map((deg) => {
        const r = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={(Math.cos(r) * 34).toFixed(2)}
            y1={(Math.sin(r) * 34).toFixed(2)}
            x2={(Math.cos(r) * 96).toFixed(2)}
            y2={(Math.sin(r) * 96).toFixed(2)}
            stroke="var(--mm-gold)"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.22"
          />
        );
      })}
    </svg>
  );
}

/** Big gold quote marks, as the report frames its quotes. */
export function QuoteMark({ className = "", close = false }: { className?: string; close?: boolean }) {
  return (
    <svg viewBox="0 0 60 44" className={className} aria-hidden="true" style={close ? { transform: "rotate(180deg)" } : undefined}>
      <path
        d="M24 4 C12 8 4 18 4 30 C4 37 9 42 15 42 C21 42 25 37 25 31 C25 25 21 21 15 21 C14 21 13 21 12 22 C13 15 18 10 26 8 Z M56 4 C44 8 36 18 36 30 C36 37 41 42 47 42 C53 42 57 37 57 31 C57 25 53 21 47 21 C46 21 45 21 44 22 C45 15 50 10 58 8 Z"
        fill="var(--mm-gold)"
      />
    </svg>
  );
}

/** The seal's scalloped edge, rounded so server and client render the same string. */
const SEAL_POINTS = Array.from({ length: 24 }, (_, i) => {
  const a = (i * Math.PI * 2) / 24;
  const r = i % 2 === 0 ? 48 : 43;
  return `${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`;
}).join(" ");

/** A drawn accreditation seal (not the association's own mark). */
export function AccreditedSeal({ className = "" }: { className?: string }) {
  const points = SEAL_POINTS;
  return (
    <svg viewBox="0 0 100 130" className={className} aria-hidden="true">
      <path d="M30 78 L22 126 L36 116 L44 128 L50 84 Z" fill="var(--mm-navy)" />
      <path d="M70 78 L78 126 L64 116 L56 128 L50 84 Z" fill="var(--mm-navy-deep)" />
      <polygon points={points} fill="var(--mm-gold)" />
      <circle cx="50" cy="50" r="36" fill="#FFF8E6" stroke="var(--mm-navy)" strokeWidth="2" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="var(--mm-gold)" strokeWidth="1.2" strokeDasharray="2 2.6" />
      <text x="50" y="40" textAnchor="middle" fontSize="7.2" fontWeight="700" letterSpacing="1.2" fill="var(--mm-navy)">
        MIDDLE STATES
      </text>
      <text x="50" y="57" textAnchor="middle" fontSize="13" fontFamily="var(--font-bebas-neue), Impact, sans-serif" letterSpacing="0.6" fill="var(--mm-navy)">
        ACCREDITED
      </text>
      <text x="50" y="67" textAnchor="middle" fontSize="5.6" fontWeight="600" letterSpacing="0.8" fill="var(--mm-navy)">
        K–12 · 2025–26
      </text>
    </svg>
  );
}
