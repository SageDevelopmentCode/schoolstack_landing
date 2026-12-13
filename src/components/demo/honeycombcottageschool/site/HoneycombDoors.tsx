"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { SITE_CONTAINER, SITE_EASE, tiltAt } from "@/components/sections/website-demo/site-garden-theme";
import { DOORS, SECTION_IDS, type Door } from "./content";
import { HexShape } from "./motifs";

const DOOR_TINTS = [
  "bg-[var(--sf-butter)]",
  "bg-white",
  "bg-[var(--sf-sky)]",
  "bg-[var(--sf-peach)]",
] as const;

/**
 * The four cards from the top of Honeycomb's home page as tall arched doorways.
 * Each lifts and straightens on hover or focus and opens its page, like on their site.
 */
export default function HoneycombDoors({ onOpen }: { onOpen: (door: Door) => void }) {
  const reduce = useReducedMotion();
  return (
    <section id={SECTION_IDS.doors} aria-label="Explore Honeycomb" className="relative pb-20 pt-6 @3xl/site:pb-28">
      <ul className={`${SITE_CONTAINER} grid grid-cols-2 gap-x-4 gap-y-8 @3xl/site:gap-x-6 @4xl/site:grid-cols-4`}>
        {DOORS.map((door, i) => (
          <motion.li
            key={door.title}
            initial={reduce ? false : { opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: i * 0.09, ease: SITE_EASE }}
          >
            <button
              type="button"
              onClick={() => onOpen(door)}
              className="group flex w-full cursor-pointer flex-col items-center text-center transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-2 hover:!rotate-0 focus-visible:-translate-y-2 focus-visible:!rotate-0 focus-visible:outline-none"
              style={{ rotate: tiltAt(i) }}
            >
              <span
                className={`relative block w-full overflow-hidden rounded-t-[999px] rounded-b-[26px] border-2 border-[var(--sf-ink)] p-2 shadow-[0_6px_0_0_var(--sf-ink)] transition-shadow duration-300 group-hover:shadow-[0_12px_0_0_var(--sf-ink)] group-focus-visible:shadow-[0_12px_0_0_var(--sf-ink)] group-focus-visible:ring-4 group-focus-visible:ring-[var(--sf-clay)]/35 ${DOOR_TINTS[i % DOOR_TINTS.length]}`}
              >
                <span className="relative block aspect-[3/4.4] overflow-hidden rounded-t-[999px] rounded-b-[18px] border-2 border-[var(--sf-ink)] bg-[var(--sf-cream)]">
                  <Image
                    src={door.image}
                    alt={door.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 280px, 45vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07] group-focus-visible:scale-[1.07]"
                  />
                </span>
                <span className="absolute left-1/2 top-[54%] flex h-11 w-12 -translate-x-1/2 items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
                  <HexShape className="absolute inset-0 h-full w-full" fill="var(--sf-school-primary)" />
                  <ArrowRight className="relative h-5 w-5 text-[var(--sf-ink)]" strokeWidth={2.6} />
                </span>
              </span>
              <span className="sf-display mt-4 block text-[1.15rem] leading-[1.05] text-[var(--sf-ink)] @3xl/site:text-[1.5rem]">
                {door.title}
              </span>
              <span className="mt-1.5 block max-w-[240px] text-[13px] font-bold leading-snug text-[var(--sf-soft)] @3xl/site:text-[14.5px]">
                {door.blurb}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
