"use client";

import { useId, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";

/** Flat-topped hexagon points in a 100 × 88 box. */
export const HEX_POINTS = "25,2 75,2 98,44 75,86 25,86 2,44";

/** A hexagon cell, the honeycomb motif from Honeycomb's logo. Decorative. */
export function HexShape({
  className = "",
  fill = "var(--sf-butter)",
  stroke = "var(--sf-ink)",
  strokeWidth = 3,
  style,
}: {
  className?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 100 88" className={className} style={style} aria-hidden="true" preserveAspectRatio="none">
      <polygon
        points={HEX_POINTS}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Faint honeycomb outline pattern for section backgrounds. Decorative. */
export function HoneycombPattern({
  className = "",
  color = "var(--sf-ink)",
  opacity = 0.07,
}: {
  className?: string;
  color?: string;
  opacity?: number;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`pointer-events-none ${className}`} aria-hidden="true">
      <defs>
        <pattern id={`hc-${id}`} width="60" height="104" patternUnits="userSpaceOnUse">
          <path
            d="M15 0 L45 0 L60 26 L45 52 L15 52 L0 26 Z M15 52 L0 78 L15 104 M45 52 L60 78 L45 104"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#hc-${id})`} opacity={opacity} />
    </svg>
  );
}

/** A little honeybee with fluttering wings. Decorative. */
export function Bee({ className = "", flutter = true }: { className?: string; flutter?: boolean }) {
  const reduce = useReducedMotion();
  const animateWings = flutter && !reduce;
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden="true" overflow="visible">
      <motion.g
        style={{ transformOrigin: "22px 17px", transformBox: "view-box" }}
        animate={animateWings ? { scaleY: [1, 0.45, 1] } : undefined}
        transition={animateWings ? { duration: 0.14, repeat: Infinity, ease: "linear" } : undefined}
      >
        <ellipse cx="17" cy="9" rx="7" ry="9.5" transform="rotate(-24 17 9)" fill="#ffffff" fillOpacity="0.85" stroke="var(--sf-ink)" strokeWidth="1.6" />
        <ellipse cx="27" cy="8.5" rx="6" ry="8.5" transform="rotate(18 27 8.5)" fill="#ffffff" fillOpacity="0.85" stroke="var(--sf-ink)" strokeWidth="1.6" />
      </motion.g>
      <ellipse cx="22" cy="24" rx="13" ry="9.5" fill="var(--sf-school-primary)" stroke="var(--sf-ink)" strokeWidth="1.8" />
      <path d="M17 15.6 C15 20 15 28 17 32.4 M24 14.6 C22 20 22 28 24 33.4" stroke="var(--sf-ink)" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M9.2 24.5 L4.5 25.5 L9.2 26.6" fill="var(--sf-ink)" stroke="var(--sf-ink)" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="37" cy="22" r="6" fill="var(--sf-ink)" />
      <circle cx="39" cy="20.6" r="1.4" fill="#ffffff" />
      <path d="M38 16.5 C39 12 41 10.5 43.5 10.5 M35.5 16.4 C35.5 12 37 9.5 39 8.5" stroke="var(--sf-ink)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/**
 * A bee drifting on a slow looping path. `path` is the x/y keyframes in px;
 * with reduced motion it rests at the first point.
 */
export function DriftingBee({
  className = "",
  size = "h-10 w-12",
  path,
  duration = 16,
  delay = 0,
}: {
  className?: string;
  size?: string;
  path: { x: number[]; y: number[]; rotate?: number[] };
  duration?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`pointer-events-none absolute ${className}`}
      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
      animate={
        reduce
          ? { x: path.x[0], y: path.y[0] }
          : { opacity: 1, scale: 1, x: path.x, y: path.y, rotate: path.rotate ?? 0 }
      }
      transition={
        reduce
          ? { duration: 0 }
          : {
              opacity: { delay, duration: 0.6 },
              scale: { delay, type: "spring", stiffness: 260, damping: 16 },
              x: { delay, duration, repeat: Infinity, ease: "easeInOut" },
              y: { delay, duration: duration * 0.62, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" },
              rotate: { delay, duration, repeat: Infinity, ease: "easeInOut" },
            }
      }
      aria-hidden="true"
    >
      <Bee className={size} />
    </motion.div>
  );
}
