"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { ANCHORED } from "./report-content";
import { Reveal, RunningHead, Scripture } from "./kit";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SECTION } from "./skin";

const C = 200;
const RING_R = 186;
const NODE_R = 126;
const NODE_SIZE = 31;
/** Node angles, clockwise from "Overall School Climate" near eleven o'clock. */
const angleOf = (i: number) => -115 + i * (360 / 7);
const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  // Rounded, so the server and client render the same numbers.
  return { x: Math.round((C + Math.cos(a) * r) * 100) / 100, y: Math.round((C + Math.sin(a) * r) * 100) / 100 };
};
/** The ring's text path starts at six o'clock and runs clockwise, so all three labels read upright. */
const RING_PATH = `M ${C} ${C + RING_R} A ${RING_R} ${RING_R} 0 1 1 ${C} ${C - RING_R} A ${RING_R} ${RING_R} 0 1 1 ${C} ${C + RING_R}`;
/** Where each ring label is centered along that path (top, right, left). */
const RING_OFFSETS = ["50%", "79%", "21%"];

/** A tiny sail for the node badges. */
function NodeSail({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 7} ${y - 19})`} aria-hidden="true">
      <path d="M7 0 L7 12 L1 12 Z" fill="#1B2733" opacity="0.85" />
      <path d="M8 2 L13 12 L8 12 Z" fill="#1B2733" opacity="0.55" />
      <path d="M0 13 L14 13 L12 16 L2 16 Z" fill="#1B2733" opacity="0.85" />
    </g>
  );
}

/** Splits a node title into lines that fit its circle. */
function lines(title: string): string[] {
  const words = title.split(" ");
  if (words.length <= 1) return words;
  if (words.length === 2) return words;
  return [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")];
}

/**
 * "Anchored in Purpose, Sailing Toward Growth": their core-values wheel rebuilt as a live
 * diagram. Tap or focus a sail to read it; it tours itself once in view (not with reduced motion).
 */
export default function MicahAnchored() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px" });
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const node = ANCHORED.nodes[active];

  useEffect(() => {
    if (reduce || touched || !inView) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % ANCHORED.nodes.length), 3200);
    return () => window.clearInterval(id);
  }, [reduce, touched, inView]);

  const pick = (i: number) => {
    setTouched(true);
    setActive(i);
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(i);
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      pick((i + 1) % ANCHORED.nodes.length);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      pick((i + ANCHORED.nodes.length - 1) % ANCHORED.nodes.length);
    }
  };

  return (
    <section id="anchored" className={`relative bg-[var(--mm-paper)] ${MM_SECTION}`}>
      <div className={MM_CONTAINER}>
        <RunningHead page="03" />
        <div className="mt-12 grid gap-14 @5xl/site:grid-cols-[0.95fr_1.05fr] @5xl/site:items-center">
          <div>
            <Reveal>
              <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{ANCHORED.eyebrow}</p>
              <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.6rem)] text-[var(--mm-navy)]`}>
                {ANCHORED.title}
                <br />
                <span className="bg-[var(--mm-mist)] px-2">{ANCHORED.titleAccent}</span>
              </h2>
            </Reveal>
            <Reveal delay={0.08} className="mt-8 bg-[var(--mm-mist)] p-6 @3xl/site:p-8">
              <Scripture text={ANCHORED.quote} cite={ANCHORED.quoteCite} />
            </Reveal>
            <div className="mt-8 min-h-[150px]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={node.key}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: MM_EASE }}
                  className="border-l-4 pl-5"
                  style={{ borderColor: node.color }}
                >
                  <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>
                    Sail {active + 1} of {ANCHORED.nodes.length}
                  </p>
                  <p className={`${MM_DISPLAY} mt-1 text-[38px] text-[var(--mm-navy)]`}>{node.title}</p>
                  <p className={`${MM_BODY} mt-2 max-w-[460px]`}>{node.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <Reveal delay={0.1}>
            <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[540px]">
              <div className="absolute inset-[6%] rounded-full bg-[var(--mm-mist)]/60" aria-hidden="true" />
              <svg viewBox="0 0 400 400" className="relative h-full w-full" role="group" aria-label="Core values wheel: choose a sail">
                <defs>
                  <path id="mm-ring-path" d={RING_PATH} />
                  <marker id="mm-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M0 1 L8 5 L0 9" fill="none" stroke="#1B2733" strokeWidth="1.6" strokeLinecap="round" />
                  </marker>
                </defs>
                <circle cx={C} cy={C} r={RING_R} fill="none" stroke="#1B2733" strokeWidth="17" />
                {ANCHORED.ring.map((r, i) => (
                  <text key={r.label} fontSize="9.6" fontWeight="700" letterSpacing="1.6" fill="#ffffff" dominantBaseline="central">
                    <textPath href="#mm-ring-path" startOffset={RING_OFFSETS[i]} textAnchor="middle">
                      {`${r.label}: ${r.value}`.toUpperCase()}
                    </textPath>
                  </text>
                ))}

                {/* Clockwise arrows between the sails. */}
                {ANCHORED.nodes.map((n, i) => {
                  const a0 = angleOf(i) + 17;
                  const a1 = angleOf(i + 1) - 17;
                  const p0 = polar(a0, 160);
                  const p1 = polar(a1, 160);
                  return <path key={`arc-${n.key}`} d={`M ${p0.x} ${p0.y} A 160 160 0 0 1 ${p1.x} ${p1.y}`} fill="none" stroke="#1B2733" strokeWidth="1.6" markerEnd="url(#mm-arrow)" opacity="0.55" />;
                })}

                {ANCHORED.nodes.map((n, i) => {
                  const p = polar(angleOf(i), NODE_R);
                  const on = i === active;
                  return <line key={`spoke-${n.key}`} x1={C} y1={C} x2={p.x} y2={p.y} stroke={n.color} strokeWidth={on ? 4 : 2.5} opacity={on ? 1 : 0.75} />;
                })}

                <circle cx={C} cy={C} r="54" fill="#ffffff" stroke={ANCHORED.nodes[active].color} strokeWidth="4" style={{ transition: "stroke 300ms" }} />
                {ANCHORED.center.map((line, i) => (
                  <text key={line} x={C} y={C - 21 + i * 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B2733">
                    {line}
                  </text>
                ))}

                {ANCHORED.nodes.map((n, i) => {
                  const p = polar(angleOf(i), NODE_R);
                  const on = i === active;
                  const label = lines(n.title);
                  return (
                    <g
                      key={n.key}
                      role="button"
                      tabIndex={0}
                      aria-label={n.title}
                      aria-pressed={on}
                      onClick={() => pick(i)}
                      onKeyDown={(e) => onKey(e, i)}
                      onMouseEnter={() => pick(i)}
                      className="cursor-pointer outline-none [&:focus-visible_circle.mm-node]:stroke-[var(--mm-gold)]"
                      style={{ transformOrigin: `${p.x}px ${p.y}px`, transform: on ? "scale(1.14)" : "scale(1)", transition: reduce ? undefined : "transform 300ms cubic-bezier(0.22,1,0.36,1)" }}
                    >
                      <circle className="mm-node" cx={p.x} cy={p.y} r={NODE_SIZE} fill={n.color} stroke={on ? "#1B2733" : "#ffffff"} strokeWidth={on ? 3 : 2.5} />
                      <NodeSail x={p.x} y={p.y - 2} />
                      {label.map((l, j) => (
                        <text key={l} x={p.x} y={p.y + 6 + j * 8.4} textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#1B2733">
                          {l}
                        </text>
                      ))}
                    </g>
                  );
                })}
              </svg>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
