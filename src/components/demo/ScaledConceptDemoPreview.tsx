"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Sparkles } from "lucide-react";
import DemoPreviewFrame from "@/components/demo/DemoPreviewFrame";
import DemoScaledCanvas from "@/components/demo/shared/DemoScaledCanvas";
import { getConceptLoader, type DemoConceptProps } from "@/components/demo/concepts/registry";
import type { DemoConceptId, DemoConceptRole } from "@/data/school-demos/walkthroughs/shared";

/** Every concept says it's built for this school, so nothing is passed off as shipped. */
function ConceptPill({ schoolShortName }: { schoolShortName?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-3 py-1 text-[12px] font-extrabold leading-none text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
      style={{ fontFamily: "var(--font-sf-body), ui-rounded, system-ui, sans-serif" }}
      data-testid="demo-concept-pill"
    >
      <Sparkles className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
      Built for {schoolShortName ?? "your school"}
    </span>
  );
}

type Loaded =
  | { key: string; Component: ComponentType<DemoConceptProps> }
  | { key: string; missing: true }
  | { key: string; failed: true };

/**
 * `preview: "concept"` steps: a new-feature mockup drawn in the real Garden portal chrome,
 * scaled like the other previews and labelled as a concept. Concepts load lazily from the
 * registry by `${demoSlug}:${concept}`.
 */
export default function ScaledConceptDemoPreview({
  demoSlug,
  concept,
  conceptRole = "admin",
  schoolShortName,
}: {
  demoSlug: string;
  concept?: DemoConceptId;
  conceptRole?: DemoConceptRole;
  schoolShortName?: string;
}) {
  const key = `${demoSlug}:${concept ?? ""}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const loader = getConceptLoader(demoSlug, concept);
    let cancelled = false;
    if (!loader) {
      queueMicrotask(() => {
        if (!cancelled) setLoaded({ key, missing: true });
      });
    } else {
      void loader()
        .then((mod) => {
          if (!cancelled) setLoaded({ key, Component: mod.default });
        })
        .catch(() => {
          if (!cancelled) setLoaded({ key, failed: true });
        });
    }
    return () => {
      cancelled = true;
    };
  }, [attempt, concept, demoSlug, key]);

  const current = loaded?.key === key ? loaded : null;

  return (
    <DemoPreviewFrame variant="concept" conceptRole={conceptRole} badge={<ConceptPill schoolShortName={schoolShortName} />}>
      {current && "Component" in current ? (
        <DemoScaledCanvas>
          <current.Component demoSlug={demoSlug} />
        </DemoScaledCanvas>
      ) : current && "failed" in current ? (
        <div className="grid h-full place-items-center content-center gap-3 bg-[var(--sf-cream)] p-8 text-center text-sm font-bold text-[var(--sf-soft)]">
          <p>This concept didn’t load.</p>
          <button
            type="button"
            className="inline-flex items-center rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-3 py-1 text-[12px] font-extrabold leading-none text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
            style={{ fontFamily: "var(--font-sf-body), ui-rounded, system-ui, sans-serif" }}
            onClick={() => {
              setLoaded(null);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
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
