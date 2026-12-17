"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Sparkles } from "lucide-react";
import DemoPreviewFrame from "@/components/demo/DemoPreviewFrame";
import DemoScaledCanvas from "@/components/demo/shared/DemoScaledCanvas";
import { getConceptLoader, type DemoConceptProps } from "@/components/demo/concepts/registry";
import type { DemoConceptId, DemoConceptRole } from "@/data/school-demos/walkthroughs/shared";

/** Every concept says so, so nothing is passed off as shipped. */
function ConceptPill() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-3 py-1 text-[12px] font-extrabold leading-none text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
      style={{ fontFamily: "var(--font-sf-body), ui-rounded, system-ui, sans-serif" }}
      data-testid="demo-concept-pill"
    >
      <Sparkles className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
      Concept · what we’d build for you
    </span>
  );
}

type Loaded = { key: string; Component: ComponentType<DemoConceptProps> } | { key: string; missing: true };

/**
 * `preview: "concept"` steps: a new-feature mockup drawn in the real Garden portal chrome,
 * scaled like the other previews and labelled as a concept. Concepts load lazily from the
 * registry by `${demoSlug}:${concept}`.
 */
export default function ScaledConceptDemoPreview({
  demoSlug,
  concept,
  conceptRole = "admin",
}: {
  demoSlug: string;
  concept?: DemoConceptId;
  conceptRole?: DemoConceptRole;
}) {
  const key = `${demoSlug}:${concept ?? ""}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const loader = getConceptLoader(demoSlug, concept);
    let cancelled = false;
    if (!loader) {
      queueMicrotask(() => {
        if (!cancelled) setLoaded({ key, missing: true });
      });
    } else {
      void loader().then((mod) => {
        if (!cancelled) setLoaded({ key, Component: mod.default });
      });
    }
    return () => {
      cancelled = true;
    };
  }, [concept, demoSlug, key]);

  const current = loaded?.key === key ? loaded : null;

  return (
    <DemoPreviewFrame variant="concept" conceptRole={conceptRole} badge={<ConceptPill />}>
      {current && "Component" in current ? (
        <DemoScaledCanvas>
          <current.Component demoSlug={demoSlug} />
        </DemoScaledCanvas>
      ) : current ? (
        <div className="grid h-full place-items-center bg-[var(--sf-cream)] p-8 text-center text-sm font-bold text-[var(--sf-soft)]">
          This concept isn’t ready for this school yet.
        </div>
      ) : (
        <div className="h-full animate-pulse bg-[var(--sf-cream)]" aria-hidden="true" />
      )}
    </DemoPreviewFrame>
  );
}
