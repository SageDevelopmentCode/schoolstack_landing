"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "framer-motion";

/** One scripted beat: wait `wait` ms after the previous beat, then `run`. */
export type ConceptScriptBeat = { wait: number; run: () => void };

const PLAYED_KEY = (id: string) => `mk-concept-script:${id}`;

function alreadyPlayed(id: string): boolean {
  try {
    return sessionStorage.getItem(PLAYED_KEY(id)) === "1";
  } catch {
    return false;
  }
}

function markPlayed(id: string) {
  try {
    sessionStorage.setItem(PLAYED_KEY(id), "1");
  } catch {
    // Storage unavailable: it plays again next time, which is fine.
  }
}

/**
 * A concept's short guided path, auto-played the first time it opens in this browser
 * session (like the walkthrough's `animateNewSubmission` steps). It never plays under
 * reduced motion, and stops the moment the visitor clicks or types inside the concept
 * (spread `interruptProps` on the concept's root), leaving the state where it is.
 * Pass `onStop` when a cancelled beat must still settle, such as a reveal the rest
 * of the screen already assumes. It runs only when an interrupt clears pending beats,
 * not when the script finishes on its own.
 */
export function useConceptScript(
  id: string,
  beats: ConceptScriptBeat[],
  options?: { onStop?: () => void },
) {
  const reduce = useReducedMotion() === true;
  const [playing, setPlaying] = useState(false);
  /** Whether the script will run on this mount: start from its first frame, not the end state. */
  const [willPlay] = useState(
    () =>
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !alreadyPlayed(id),
  );
  const timers = useRef<number[]>([]);
  const beatsRef = useRef(beats);
  const onStopRef = useRef(options?.onStop);
  useEffect(() => {
    beatsRef.current = beats;
    onStopRef.current = options?.onStop;
  }, [beats, options?.onStop]);

  const clear = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  }, []);

  useEffect(() => {
    if (reduce || alreadyPlayed(id)) return;
    const list = beatsRef.current;
    let at = 0;
    list.forEach((beat, index) => {
      at += beat.wait;
      timers.current.push(
        window.setTimeout(() => {
          // Marked on the first beat, not on mount, so a dev double-mount still plays once.
          if (index === 0) {
            markPlayed(id);
            setPlaying(true);
          }
          beatsRef.current[index]?.run();
          if (index === list.length - 1) setPlaying(false);
        }, at),
      );
    });
    return clear;
  }, [clear, id, reduce]);

  const stop = useCallback(() => {
    const pending = timers.current.length > 0;
    clear();
    setPlaying(false);
    if (pending) onStopRef.current?.();
  }, [clear]);

  const interruptProps = {
    onPointerDownCapture: (event: PointerEvent) => {
      if (event.isTrusted && timers.current.length > 0) stop();
    },
    onKeyDownCapture: (event: KeyboardEvent) => {
      if (event.isTrusted && timers.current.length > 0) stop();
    },
  };

  return { playing, willPlay, stop, interruptProps };
}

/** The ring a scripted beat puts on the control it is "pressing", so viewers can follow along. */
export const SCRIPT_RING =
  "outline outline-[3px] outline-offset-[3px] outline-[var(--sf-clay)]/55 transition-[outline-color] duration-300";

/** Scrolls a scripted beat's target into view inside the concept (so phones can follow along). */
export function revealInConcept(selector: string, block: ScrollLogicalPosition = "center") {
  const el = document.querySelector(selector);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block, inline: "nearest" });
}
