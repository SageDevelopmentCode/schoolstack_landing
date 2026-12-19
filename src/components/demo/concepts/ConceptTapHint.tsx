"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MousePointerClick } from "lucide-react";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";

const LABEL_SIDE = {
  below: "left-1/2 top-full mt-1.5 -translate-x-1/2",
  above: "bottom-full left-1/2 mb-1.5 -translate-x-1/2",
  left: "right-full top-1/2 mr-1.5 -translate-y-1/2",
  right: "left-full top-1/2 ml-1.5 -translate-y-1/2",
} as const;

/**
 * A quiet "you can press this" mark for concept steps: a small clay dot with a slow, soft
 * ping, on the corner of the next thing to press, plus an optional tiny caption. Put it
 * inside a `relative` target and position it with `className` (default: top-right corner).
 * Show it only once the concept's script is `done`, so it never competes with the script.
 * Decorative (`aria-hidden`): the target keeps its own label. No ping under reduced motion.
 */
export function ConceptTapHint({
  show,
  label,
  labelSide = "below",
  className = "-right-1 -top-1",
}: {
  show: boolean;
  label?: string;
  labelSide?: keyof typeof LABEL_SIDE;
  className?: string;
}) {
  const reduce = useReducedMotion() === true;
  return (
    <AnimatePresence>
      {show ? (
        <motion.span
          key="hint"
          aria-hidden
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1, transition: { delay: reduce ? 0 : 0.9, duration: 0.35, ease: PORTAL_EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className={`pointer-events-none absolute z-10 flex h-3 w-3 ${className}`}
          data-concept-hint
        >
          {reduce ? null : (
            <motion.span
              className="absolute inset-0 rounded-full bg-[var(--sf-clay)]"
              initial={{ scale: 1, opacity: 0.45 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <span className="relative h-3 w-3 rounded-full border-2 border-white bg-[var(--sf-clay)] shadow-[0_1px_2px_rgba(43,36,29,0.35)]" />
          {label ? (
            <span
              className={`absolute inline-flex items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-[var(--sf-ink)]/10 bg-white px-2 py-0.5 text-[11.5px] font-extrabold text-[var(--sf-ink)]/75 shadow-[0_2px_6px_-2px_rgba(43,36,29,0.25)] ${LABEL_SIDE[labelSide]}`}
            >
              <MousePointerClick className="h-3 w-3" strokeWidth={2.4} />
              {label}
            </span>
          ) : null}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}
