"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { usd } from "./concept-fixtures";

/**
 * A money figure that glides from its last value to the new one (DOM writes, no re-renders).
 * Renders the final value first, so reduced motion and screen readers just see the number.
 */
export function MoneyTween({ cents, className = "" }: { cents: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(cents);
  const reduce = useReducedMotion() === true;
  useEffect(() => {
    const el = ref.current;
    const from = last.current;
    last.current = cents;
    if (!el || reduce || from === cents) return;
    const controls = animate(from, cents, {
      duration: 1.1,
      ease: PORTAL_EASE,
      onUpdate: (v) => {
        el.textContent = usd(Math.round(v / 100) * 100);
      },
    });
    return () => {
      controls.stop();
      el.textContent = usd(cents);
    };
  }, [cents, reduce]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {usd(cents)}
    </span>
  );
}

/** Goal ring: ink-outlined track, accent arc (forest once met), big % in the middle. */
export function GoalRing({
  value,
  goal,
  size = 96,
  label,
  children,
}: {
  value: number;
  goal: number;
  size?: number;
  label: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion() === true;
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  const stroke = Math.max(8, Math.round(size / 9));
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const met = pct >= 1;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${Math.round(pct * 100)}% of goal`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="#fff" stroke="var(--sf-ink)" strokeOpacity={0.1} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={met ? "var(--sf-forest)" : "var(--sf-clay)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          initial={false}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={reduce ? { duration: 0 } : { duration: 1.1, ease: PORTAL_EASE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {children ?? (
          <span className="sf-display text-[1.25rem] leading-none tabular-nums text-[var(--sf-ink)]">
            {Math.round(pct * 100)}%
          </span>
        )}
      </div>
    </div>
  );
}

/** An email, drawn as it would arrive: From / To / Subject, then the body on paper. */
export function EmailPreview({
  from,
  to,
  subject,
  children,
}: {
  from: string;
  to: string;
  subject: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white">
      <dl className="m-0 grid grid-cols-[72px_1fr] gap-x-3 gap-y-1 border-b-[1.5px] border-[var(--sf-ink)]/[0.08] bg-[var(--sf-paper)] px-4 py-3 text-[13px]">
        <dt className="font-extrabold text-[var(--sf-soft)]">From</dt>
        <dd className="m-0 min-w-0 truncate font-bold text-[var(--sf-ink)]">{from}</dd>
        <dt className="font-extrabold text-[var(--sf-soft)]">To</dt>
        <dd className="m-0 min-w-0 truncate font-bold text-[var(--sf-ink)]">{to}</dd>
        <dt className="font-extrabold text-[var(--sf-soft)]">Subject</dt>
        <dd className="m-0 min-w-0 font-extrabold text-[var(--sf-ink)]">{subject}</dd>
      </dl>
      <div className="flex flex-col gap-3 px-5 py-4 text-[14px] font-semibold leading-relaxed text-[var(--sf-ink)]/85">{children}</div>
    </div>
  );
}

/** Small "Concept" note for copy that describes how a concept would work. */
export function ConceptFootnote({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 text-[12px] font-semibold leading-snug text-[var(--sf-soft)]">{children}</p>
  );
}
