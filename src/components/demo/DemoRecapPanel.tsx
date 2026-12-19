"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Download } from "lucide-react";
import { getRecapLoader, getRecapPdf } from "@/components/demo/recaps/registry";

type Loaded = { slug: string; Component: ComponentType } | { slug: string; missing: true };

/**
 * `preview: "recap"` steps: the school's meeting recap, drawn as a MudKitchen Garden page
 * (like the contact panel, not inside a portal frame). Loads lazily from the recap registry.
 * When the school has an exported PDF, a Download PDF button floats at the top right.
 */
export default function DemoRecapPanel({ demoSlug }: { demoSlug: string }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const loader = getRecapLoader(demoSlug);
    let cancelled = false;
    if (!loader) {
      queueMicrotask(() => {
        if (!cancelled) setLoaded({ slug: demoSlug, missing: true });
      });
    } else {
      void loader()
        .then((mod) => {
          if (!cancelled) setLoaded({ slug: demoSlug, Component: mod.default });
        })
        .catch(() => {
          if (!cancelled) setLoaded({ slug: demoSlug, missing: true });
        });
    }
    return () => {
      cancelled = true;
    };
  }, [demoSlug]);

  const current = loaded?.slug === demoSlug ? loaded : null;
  const pdf = getRecapPdf(demoSlug);

  return (
    <div className="h-full overflow-y-auto bg-[var(--sf-cream)] font-[family-name:var(--font-sf-body)] text-[var(--sf-ink)]" data-testid="demo-recap-panel">
      {pdf && current && "Component" in current ? (
        <div className="pointer-events-none sticky top-0 z-10 flex h-0 items-start justify-end overflow-visible">
          <a
            href={pdf.href}
            download={pdf.filename}
            className="pointer-events-auto mr-4 mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-white px-3.5 py-1.5 text-[13px] font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)] transition hover:-translate-y-0.5 hover:shadow-[0_5px_0_0_var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30 active:translate-y-0.5 active:shadow-[0_1px_0_0_var(--sf-ink)]"
            data-testid="demo-recap-download"
          >
            <Download className="h-4 w-4" strokeWidth={2.5} aria-hidden />
            Download PDF
          </a>
        </div>
      ) : null}
      {current && "Component" in current ? (
        <current.Component />
      ) : current ? (
        <div className="grid h-full place-items-center p-8 text-center text-sm font-bold text-[var(--sf-soft)]">
          This recap didn’t load. Refresh the page to try again.
        </div>
      ) : (
        <div className="h-full animate-pulse bg-[var(--sf-cream)]" aria-hidden="true" />
      )}
    </div>
  );
}
