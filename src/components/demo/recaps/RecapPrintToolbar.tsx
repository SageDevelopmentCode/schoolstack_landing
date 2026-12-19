"use client";

import { Printer } from "lucide-react";

/** On-screen bar above the print page: hidden when printing. */
export default function RecapPrintToolbar() {
  return (
    <div className="recap-print-toolbar sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]/95 px-5 py-3 backdrop-blur">
      <p className="m-0 text-sm font-bold text-[var(--sf-soft)]">US Letter. Turn on “Background graphics” when you save.</p>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--sf-clay)] px-4 py-2 text-sm font-extrabold text-white shadow-[0_4px_0_0_var(--sf-clay-deep)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/40 active:translate-y-0.5"
      >
        <Printer className="h-4 w-4" strokeWidth={2.4} aria-hidden />
        Save as PDF
      </button>
    </div>
  );
}
