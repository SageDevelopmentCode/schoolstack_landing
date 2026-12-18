"use client";

import { SEEN_IN } from "./content";
import { Reveal } from "./kit";
import { MM_CONTAINER, MM_DISPLAY, MM_EYEBROW } from "./skin";

/** "As Seen In", from their Step Out of the Boat page, as a ruled press line. */
export default function MicahSeenIn() {
  return (
    <section aria-label="As seen in" className="bg-[var(--mm-paper)] py-14 @3xl/site:py-16">
      <div className={MM_CONTAINER}>
        <div className="flex items-center gap-4">
          <span className="h-px flex-1 bg-[var(--mm-navy)]/25" />
          <p className={`${MM_EYEBROW} text-[var(--mm-navy)]`}>As seen in</p>
          <span className="h-px flex-1 bg-[var(--mm-navy)]/25" />
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-y-6 @3xl/site:grid-cols-5">
          {SEEN_IN.map((item, i) => (
            <Reveal as="li" key={item.outlet} delay={i * 0.05} className="text-center">
              <span className={`${MM_DISPLAY} block text-[28px] text-[var(--mm-navy)]`}>{item.outlet}</span>
              <span className="mt-1 block text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--mm-soft)]">{item.detail}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
