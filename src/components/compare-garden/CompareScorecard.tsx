"use client";

import Link from "next/link";
import { Reveal } from "@/components/garden/motion";
import { Tape } from "@/components/garden/ui";
import { CompareCellView, SourceLink } from "@/components/features-garden/FeatureSections";
import SectionIntro from "@/components/home-garden/SectionIntro";
import { comparePath } from "@/lib/marketing/compare";
import { COMPARE_SCORECARD, SCORECARD_COLUMNS, SCORECARD_COPY as C, SCORECARD_STRENGTHS } from "@/lib/marketing/compare-scorecard";
import type { CompareCell, Source } from "@/lib/marketing/features/types";

const STRENGTH_TINTS = ["bg-[var(--sf-sky)]", "bg-[var(--sf-mint)]", "bg-[var(--sf-lav)]", "bg-[var(--sf-peach)]"];

/**
 * Every vendor on one page, row by row: the Sycamore-style scorecard. Rows we lose are marked
 * honestly, and the "where others are stronger" cards say so in words.
 */
export default function CompareScorecard() {
  // Number each distinct source once, in reading order.
  const sources: Source[] = [];
  const noteFor = (cell: CompareCell) => {
    if (!cell.source) return undefined;
    const at = sources.findIndex((s) => s.url === cell.source!.url && s.label === cell.source!.label);
    if (at >= 0) return at + 1;
    sources.push(cell.source);
    return sources.length;
  };
  const rows = COMPARE_SCORECARD.map((row) => ({
    row,
    notes: Object.fromEntries(SCORECARD_COLUMNS.map((col) => [col.id, noteFor(row.cells[col.id])])) as Record<string, number | undefined>,
  }));
  const strengths = SCORECARD_STRENGTHS.map((s) => ({ ...s, note: noteFor({ value: "", source: s.source }) }));

  return (
    <section className="bg-[var(--sf-paper)] py-24 lg:py-32" aria-label={C.caption}>
      <div className="mx-auto max-w-[1320px] px-6 sm:px-10 lg:px-12">
        <SectionIntro
          lead={C.headlineLead}
          accent={C.headlineAccent}
          accentColor="text-[var(--sf-forest)]"
          squiggle="var(--sf-mint)"
          body={<p>{C.body}</p>}
        />

        <Reveal className="mt-14" y={40}>
          <div className="sf-paper overflow-x-auto rounded-[30px] border-2 border-[var(--sf-ink)] shadow-[0_8px_0_0_var(--sf-ink)]">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <caption className="sr-only">{C.caption}</caption>
              <thead>
                <tr className="border-b-2 border-[var(--sf-ink)]">
                  <th scope="col" className="sticky left-0 z-10 w-[170px] bg-[var(--sf-paper)] px-4 py-5">
                    <span className="sr-only">{C.rowHeader}</span>
                  </th>
                  {SCORECARD_COLUMNS.map((col) => (
                    <th
                      key={col.id}
                      scope="col"
                      className={`px-4 py-5 align-bottom ${col.id === "mudkitchen" ? "bg-[var(--sf-butter)]" : ""}`}
                    >
                      {col.id === "mudkitchen" ? (
                        <span className="sf-display text-xl leading-none text-[var(--sf-ink)]">{col.name}</span>
                      ) : (
                        <Link
                          href={comparePath(col.id)}
                          className="rounded-sm text-[15px] font-extrabold leading-tight text-[var(--sf-ink)] underline decoration-[var(--sf-moss)] decoration-2 underline-offset-4 hover:decoration-[var(--sf-forest)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                        >
                          {col.name}
                          <span className="sr-only">: full comparison</span>
                        </Link>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ row, notes }) => (
                  <tr key={row.label} className="border-b border-dashed border-[var(--sf-ink)]/20 last:border-b-0">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-[var(--sf-paper)] px-4 py-4 align-top text-[14.5px] font-extrabold leading-snug text-[var(--sf-ink)]"
                    >
                      {row.label}
                    </th>
                    {SCORECARD_COLUMNS.map((col) => (
                      <td key={col.id} className={`px-4 py-4 align-top ${col.id === "mudkitchen" ? "bg-[var(--sf-butter)]/60" : ""}`}>
                        <CompareCellView cell={row.cells[col.id]} footnote={notes[col.id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm font-bold text-[var(--sf-soft)] lg:hidden" aria-hidden="true">
            {C.scrollHint}
          </p>
        </Reveal>

        <h3 className="sf-display mt-20 text-4xl leading-[1.02] text-[var(--sf-ink)]">{C.strengthsTitle}</h3>
        <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[var(--sf-soft)]">{C.strengthsBody}</p>
        <Reveal as="ul" className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-4" stagger={0.08} y={30}>
          {strengths.map((s, i) => (
            <li
              key={s.title}
              className={`relative rounded-[26px] border-2 border-[var(--sf-ink)] p-6 shadow-[0_5px_0_0_var(--sf-ink)] ${STRENGTH_TINTS[i % STRENGTH_TINTS.length]}`}
              style={{ rotate: `${i % 2 ? 0.8 : -0.8}deg` }}
            >
              <Tape color="var(--sf-butter)" className="-top-3 left-1/2 w-20 -translate-x-1/2 -rotate-2" />
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sf-ink)]/70">{s.vendor}</p>
              <h4 className="sf-display mt-2 text-2xl leading-tight text-[var(--sf-ink)]">{s.title}</h4>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--sf-ink)]/80">
                {s.body}
                {s.note ? (
                  <sup className="ml-0.5">
                    <a href={`#scorecard-source-${s.note}`} className="font-bold text-[var(--sf-forest)] hover:underline" aria-label={`Source ${s.note}`}>
                      {s.note}
                    </a>
                  </sup>
                ) : null}
              </p>
            </li>
          ))}
        </Reveal>

        <div className="mt-14 max-w-4xl text-sm leading-relaxed text-[var(--sf-soft)]">
          <p>{C.checked}</p>
          <h3 className="mt-5 text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--sf-ink)]">{C.sources}</h3>
          <ol className="mt-3 space-y-1.5">
            {sources.map((s, i) => (
              <li key={`${s.url}-${i}`} id={`scorecard-source-${i + 1}`} className="scroll-mt-28">
                <span className="mr-2 font-extrabold text-[var(--sf-ink)]">{i + 1}.</span>
                <SourceLink source={s} />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
