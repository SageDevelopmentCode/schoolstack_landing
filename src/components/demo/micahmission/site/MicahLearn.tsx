"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PBL_MODEL, type ModelSpot } from "./report-content";
import { Reveal, RunningHead } from "./kit";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SECTION, MM_SERIF } from "./skin";

/** Where each hotspot sits on the 440x420 drawing. */
const SPOT_AT: Record<string, { x: number; y: number }> = {
  feedback: { x: 152, y: 206 },
  reflection: { x: 214, y: 92 },
  development: { x: 214, y: 196 },
  build: { x: 286, y: 206 },
  inquiry: { x: 330, y: 291 },
  prior: { x: 128, y: 372 },
  strengths: { x: 220, y: 392 },
  career: { x: 312, y: 372 },
};

const GROUP_LABEL: Record<ModelSpot["group"], string> = {
  sail: "The sails",
  hull: "The hull",
  water: "What anchors us",
};

/**
 * "How we learn": their Project-based Assessment Model sailboat, drawn as a diagram with
 * numbered hotspots. Tap one (or use the list beside it) to read that part of a project.
 */
export default function MicahLearn() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState("inquiry");
  const spot = PBL_MODEL.spots.find((s) => s.key === active) ?? PBL_MODEL.spots[0];

  return (
    <section id="learn" className={`relative overflow-hidden bg-[var(--mm-mist)] ${MM_SECTION}`}>
      <div className={MM_CONTAINER}>
        <RunningHead page="04" />
        <div className="mt-12 grid gap-14 @5xl/site:grid-cols-[1.05fr_0.95fr] @5xl/site:items-center">
          <Reveal className="order-2 @5xl/site:order-1">
            <div className="relative mx-auto w-full max-w-[560px]">
              <svg viewBox="0 0 440 420" className="h-auto w-full" role="group" aria-label="Project-based assessment model: choose a part of the boat">
                {/* Water and the anchor line. */}
                <rect x="0" y="318" width="440" height="102" fill="var(--mm-navy)" opacity="0.92" />
                <path d="M0 318 C40 308 80 308 120 318 S200 328 240 318 S320 308 360 318 S420 326 440 318" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.5" />
                <line x1="220" y1="312" x2="220" y2="356" stroke="var(--mm-gold)" strokeWidth="2" strokeDasharray="4 4" />
                {/* Mast and sails. */}
                <line x1="220" y1="40" x2="220" y2="262" stroke="#7A5A2E" strokeWidth="4" strokeLinecap="round" />
                <path d="M214 50 C170 110 130 190 96 250 L214 250 Z" fill="var(--mm-gold)" />
                <path d="M226 60 C262 120 300 190 336 250 L226 250 Z" fill="#ffffff" stroke="#D9CDB4" strokeWidth="1.5" />
                <path d="M222 40 L252 52 L222 64 Z" fill="var(--mm-navy)" />
                {/* Hull with the gold stripe. */}
                <path d="M70 262 L370 262 C364 292 344 312 312 314 L128 314 C96 312 76 292 70 262 Z" fill="var(--mm-navy)" stroke="#ffffff" strokeWidth="2" />
                <path d="M78 274 L362 274" stroke="var(--mm-gold)" strokeWidth="3" />
                <text x="200" y="300" textAnchor="middle" fontSize="12.5" fontWeight="700" letterSpacing="2.4" fill="#ffffff">
                  INQUIRY &amp; RESEARCH
                </text>

                {PBL_MODEL.spots.map((s, i) => {
                  const at = SPOT_AT[s.key];
                  const on = s.key === active;
                  const onWater = s.group === "water";
                  return (
                    <g
                      key={s.key}
                      role="button"
                      tabIndex={0}
                      aria-label={s.title}
                      aria-pressed={on}
                      onClick={() => setActive(s.key)}
                      onMouseEnter={() => setActive(s.key)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActive(s.key);
                        }
                      }}
                      className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[var(--mm-gold)]"
                    >
                      <circle cx={at.x} cy={at.y} r="19" fill="transparent" stroke="transparent" strokeWidth="3" />
                      {on && !reduce ? (
                        <motion.circle
                          cx={at.x}
                          cy={at.y}
                          r="14"
                          fill="none"
                          stroke={onWater ? "#ffffff" : "var(--mm-navy)"}
                          strokeWidth="2"
                          initial={{ scale: 1, opacity: 0.8 }}
                          animate={{ scale: 1.9, opacity: 0 }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                          style={{ transformOrigin: `${at.x}px ${at.y}px` }}
                        />
                      ) : null}
                      <circle
                        cx={at.x}
                        cy={at.y}
                        r="14"
                        fill={on ? "var(--mm-navy)" : onWater ? "var(--mm-gold)" : "#ffffff"}
                        stroke={on ? "var(--mm-gold)" : "var(--mm-navy)"}
                        strokeWidth="2.5"
                      />
                      <text x={at.x} y={at.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={on ? "#ffffff" : "var(--mm-navy)"}>
                        {i + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className={`${MM_SERIF} mt-5 text-center text-[clamp(1.25rem,2.2cqw,1.6rem)] text-[var(--mm-navy)]`}>{PBL_MODEL.caption}</p>
            </div>
          </Reveal>

          <div className="order-1 @5xl/site:order-2">
            <Reveal>
              <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>{PBL_MODEL.eyebrow}</p>
              <h2 className={`${MM_DISPLAY} mt-3 text-[clamp(2.8rem,6cqw,4.6rem)] text-[var(--mm-navy)]`}>
                {PBL_MODEL.title}
                <br />
                {PBL_MODEL.titleAccent}
              </h2>
              <p className={`${MM_BODY} mt-5`}>{PBL_MODEL.lead}</p>
            </Reveal>

            <div className="mt-8 min-h-[132px] bg-white p-6 shadow-[0_18px_40px_-26px_rgba(19,40,64,0.5)]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={spot.key}
                  initial={reduce ? false : { opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.3, ease: MM_EASE }}
                >
                  <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>{GROUP_LABEL[spot.group]}</p>
                  <p className={`${MM_DISPLAY} mt-1 text-[32px] text-[var(--mm-navy)]`}>{spot.title}</p>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--mm-soft)]">{spot.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <ol className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1 @3xl/site:grid-cols-2">
              {PBL_MODEL.spots.map((s, i) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => setActive(s.key)}
                    aria-pressed={s.key === active}
                    className={`flex w-full cursor-pointer items-baseline gap-3 border-b py-2 text-left text-[14px] transition-colors ${
                      s.key === active ? "border-[var(--mm-navy)] font-bold text-[var(--mm-navy)]" : "border-[var(--mm-navy)]/15 text-[var(--mm-soft)] hover:text-[var(--mm-navy)]"
                    }`}
                  >
                    <span className={`${MM_DISPLAY} text-[18px] text-[var(--mm-navy)]`}>{String(i + 1).padStart(2, "0")}</span>
                    <span className="[overflow-wrap:anywhere]">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
