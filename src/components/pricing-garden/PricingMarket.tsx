"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Magnetic, Reveal } from "@/components/garden/motion";
import { Tick, btnPop } from "@/components/garden/ui";
import SectionIntro from "@/components/home-garden/SectionIntro";
import { BOOK_DEMO_HASH_HREF } from "@/lib/marketing/book-demo";
import { COMPARE_PATH } from "@/lib/marketing/compare";
import {
  PRICING_CALC_DEFAULT_STUDENTS,
  PRICING_CALC_DEFAULT_TUITION,
  PRICING_CALC_STUDENTS,
  PRICING_MARKET_COPY,
  PRICING_NOT_LISTED,
  PRICING_TERMS_VENDORS,
  formatDollars,
  pricingTermsRows,
  vendorReceipt,
  type CostVendor,
  type VendorReceipt,
} from "@/lib/marketing/pricing";

const COPY = PRICING_MARKET_COPY;
const MAX_TUITION = 100000;

const RECEIPT_VENDORS: readonly CostVendor[] = ["mudkitchen", "schoolcues", "sycamore"];
const R = COPY.receipt;

function StudentsPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="text-[15px] font-extrabold text-[var(--sf-ink)]">
        {COPY.studentsQuestion}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="mt-2.5 inline-flex gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-white p-1.5 shadow-[0_4px_0_0_var(--sf-ink)]"
        onKeyDown={(e) => {
          const i = PRICING_CALC_STUDENTS.indexOf(value as (typeof PRICING_CALC_STUDENTS)[number]);
          const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const next = PRICING_CALC_STUDENTS[(i + step + PRICING_CALC_STUDENTS.length) % PRICING_CALC_STUDENTS.length];
          onChange(next);
          (e.currentTarget.querySelector(`[data-students="${next}"]`) as HTMLElement | null)?.focus();
        }}
      >
        {PRICING_CALC_STUDENTS.map((n) => {
          const active = n === value;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              data-students={n}
              onClick={() => onChange(n)}
              className={`min-w-[3.25rem] rounded-full px-3.5 py-1.5 text-[15px] font-extrabold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35 ${
                active ? "bg-[var(--sf-ink)] text-[var(--sf-cream)]" : "text-[var(--sf-ink)] hover:bg-[var(--sf-butter)]/60"
              }`}
            >
              {n}
              <span className="sr-only"> students</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TuitionField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-extrabold text-[var(--sf-ink)]">
        {COPY.tuitionLabel}
      </label>
      <div className="mt-2.5 flex w-44 items-center rounded-2xl border-2 border-[var(--sf-ink)] bg-white px-3.5 shadow-[0_4px_0_0_var(--sf-ink)] focus-within:ring-4 focus-within:ring-[var(--sf-clay)]/30">
        <span className="text-lg font-extrabold text-[var(--sf-soft)]" aria-hidden="true">
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value.toLocaleString("en-US")}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            onChange(Math.min(MAX_TUITION, digits ? Number(digits) : 0));
          }}
          className="w-full bg-transparent py-2 pl-1 text-lg font-extrabold text-[var(--sf-ink)] outline-none"
        />
      </div>
    </div>
  );
}

function ReceiptRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-[15px] font-bold leading-tight text-[var(--sf-ink)]/80">
        {label}
        {note ? <span className="block text-[12.5px] font-bold text-[var(--sf-soft)]">{note}</span> : null}
      </dt>
      <dd className="whitespace-nowrap text-[15px] font-extrabold text-[var(--sf-ink)]">{value}</dd>
    </div>
  );
}

/** One company's first year on a paper receipt, with a single bar on the shared scale. */
function Receipt({ receipt, max, lowest }: { receipt: VendorReceipt; max: number; lowest: boolean }) {
  const ours = receipt.vendor === "mudkitchen";
  const from = receipt.atLeast ? `${R.from} ` : "";
  return (
    <article
      className={`relative flex flex-col rounded-[22px] border-2 border-[var(--sf-ink)] p-6 shadow-[0_6px_0_0_var(--sf-ink)] ${
        ours ? "bg-[var(--sf-butter)]" : "bg-white"
      }`}
    >
      {lowest ? (
        <span
          className="absolute -top-4 right-5 whitespace-nowrap rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-mint)] px-3 py-1 text-[13px] font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
          style={{ rotate: "4deg" }}
        >
          ★ {R.lowest}
        </span>
      ) : null}
      <h3 className="sf-display text-[1.45rem] leading-tight text-[var(--sf-ink)]">
        {R.vendors[receipt.vendor].name}
        <span className="mt-0.5 block font-[family-name:var(--font-sf-body)] text-[13px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">
          {R.vendors[receipt.vendor].plan}
        </span>
      </h3>
      <dl className="mt-3">
        <ReceiptRow label={R.monthly} value={`${from}${formatDollars(receipt.monthly)}/mo`} />
        <ReceiptRow label={R.setup} value={formatDollars(receipt.setup)} />
        <ReceiptRow
          label={R.extraPaymentFees}
          note={R.feesNotes[receipt.vendor]}
          value={formatDollars(receipt.extraPaymentFees)}
        />
        <div className="mt-3 border-t-2 border-dashed border-[var(--sf-ink)]/30 pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[15px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-ink)]">{R.firstYear}</dt>
            <dd className="sf-display whitespace-nowrap text-[2.2rem] leading-none text-[var(--sf-ink)]">
              {receipt.atLeast ? (
                <span className="mr-1 font-[family-name:var(--font-sf-body)] text-[13px] font-extrabold tracking-normal text-[var(--sf-soft)]">
                  {COPY.atLeastPrefix}
                </span>
              ) : null}
              {formatDollars(receipt.firstYear)}
            </dd>
          </div>
          <div className="mt-3 h-3 w-full rounded-full bg-[var(--sf-ink)]/10" aria-hidden="true">
            <div
              className={`h-full rounded-full ${ours ? "bg-[var(--sf-forest)]" : "bg-[#9C8F82]"}`}
              style={{ width: `${Math.max(3, (receipt.firstYear / max) * 100)}%` }}
            />
          </div>
        </div>
        <div className="mt-4 space-y-0.5 border-t-2 border-dashed border-[var(--sf-ink)]/30 pt-3">
          <ReceiptRow label={R.term} value={receipt.term} />
          <ReceiptRow label={R.owedBeforeLeaving} value={`${receipt.atLeast ? `${COPY.atLeastPrefix} ` : ""}${formatDollars(receipt.owedBeforeLeaving)}`} />
        </div>
      </dl>
    </article>
  );
}

function TermsTable({ students }: { students: number }) {
  const rows = pricingTermsRows(students);
  return (
    <div className="overflow-x-auto rounded-[28px] border-2 border-[var(--sf-ink)] bg-white shadow-[0_6px_0_0_var(--sf-ink)]">
      <table className="w-full min-w-[620px] border-collapse text-left">
        <caption className="px-5 pt-5 text-left">
          <span className="sf-display block text-[1.7rem] leading-tight text-[var(--sf-ink)]">{COPY.termsTitle}</span>
          <span className="mt-1 block text-[14.5px] text-[var(--sf-soft)]">{COPY.termsCaption}</span>
        </caption>
        <thead>
          <tr className="border-b-2 border-[var(--sf-ink)]">
            <th scope="col" className="p-5">
              <span className="sr-only">Detail</span>
            </th>
            {PRICING_TERMS_VENDORS.map((v) => (
              <th
                key={v.id}
                scope="col"
                className={`w-[24%] p-5 align-bottom ${v.id === "mudkitchen" ? "bg-[var(--sf-butter)]/60" : ""}`}
              >
                <span className="sf-display block text-lg leading-tight text-[var(--sf-ink)]">{v.name}</span>
                {v.source ? (
                  <a
                    href={v.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[13px] font-extrabold text-[var(--sf-clay-deep)] underline decoration-[var(--sf-moss)] underline-offset-4 hover:decoration-[var(--sf-clay)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                  >
                    {COPY.sourceLabel}
                    <ExternalLink size={12} aria-hidden />
                    <span className="sr-only">(opens {v.name}&rsquo;s pricing page in a new tab)</span>
                  </a>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-dashed border-[var(--sf-ink)]/20">
              <th scope="row" className="px-5 py-3.5 text-[15px] font-bold text-[var(--sf-ink)]">
                {row.label}
              </th>
              {PRICING_TERMS_VENDORS.map((v) => {
                const cell = row.cells[v.id];
                const muted = cell === PRICING_NOT_LISTED;
                return (
                  <td
                    key={v.id}
                    className={`px-5 py-3.5 text-[15px] font-extrabold ${v.id === "mudkitchen" ? "bg-[var(--sf-butter)]/60" : ""} ${
                      muted ? "text-[var(--sf-soft)]" : "text-[var(--sf-ink)]"
                    }`}
                  >
                    {cell === true ? (
                      <span className="inline-flex">
                        <Tick className="h-6 w-6" fill="var(--sf-mint)" />
                        <span className="sr-only">Included</span>
                      </span>
                    ) : (
                      cell
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PricingMarket() {
  const [students, setStudents] = useState<number>(PRICING_CALC_DEFAULT_STUDENTS);
  const [tuition, setTuition] = useState<number>(PRICING_CALC_DEFAULT_TUITION);

  const receipts = RECEIPT_VENDORS.map((vendor) => vendorReceipt(vendor, students, tuition)).filter(
    (r): r is VendorReceipt => r !== null,
  );
  const max = Math.max(...receipts.map((r) => r.firstYear), 1);
  // "Lowest" only for a known total, and only when no starting price ("at least") could be lower.
  const knownLowest = Math.min(...receipts.filter((r) => !r.atLeast).map((r) => r.firstYear));
  const lowestTotal = receipts.some((r) => r.atLeast && r.firstYear < knownLowest) ? null : knownLowest;
  const ours = receipts.find((r) => r.vendor === "mudkitchen")?.firstYear ?? 0;
  const sycamore = receipts.find((r) => r.vendor === "sycamore")?.firstYear ?? 0;
  const savings = sycamore - ours;

  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-6 sm:px-10 lg:px-16">
        <SectionIntro
          lead={COPY.headlineLead}
          accent={COPY.headlineAccent}
          squiggle="var(--sf-lav)"
          body={<p>{COPY.body}</p>}
        />

        <Reveal className="mt-14" y={40}>
          <div className="sf-paper rounded-[32px] border-2 border-[var(--sf-ink)] p-6 shadow-[0_10px_0_0_var(--sf-ink)] sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-end sm:gap-10">
              <StudentsPicker value={students} onChange={setStudents} />
              <TuitionField value={tuition} onChange={setTuition} />
            </div>

            {savings > 0 ? (
              <p
                aria-live="polite"
                className="mt-8 inline-block rounded-2xl border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-4 py-2.5 text-[17px] font-extrabold text-[var(--sf-ink)] shadow-[0_4px_0_0_var(--sf-ink)]"
                style={{ rotate: "-1deg" }}
              >
                {COPY.savingsLead} <span className="sf-display text-[1.5rem]">{formatDollars(savings)}</span> {COPY.savingsTail}
              </p>
            ) : null}

            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6" aria-live="polite">
              {receipts.map((r) => (
                <Receipt key={r.vendor} receipt={r} max={max} lowest={!r.atLeast && r.firstYear === lowestTotal} />
              ))}
            </div>
            <p className="mt-7 max-w-3xl text-[14px] leading-relaxed text-[var(--sf-soft)]">
              {COPY.foundingNote ? `${COPY.foundingNote} ` : null}
              {COPY.feesCaption}
              {receipts.some((r) => r.atLeast) ? ` ${COPY.atLeastNote}` : null}
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-12" y={30}>
          <TermsTable students={students} />
        </Reveal>

        <p className="mt-8 max-w-3xl text-[15px] leading-relaxed text-[var(--sf-ink)]/80">
          {COPY.othersNote}{" "}
          {COPY.othersLinks.map((link, i) => (
            <span key={link.href}>
              {i > 0 ? " · " : null}
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-extrabold text-[var(--sf-clay-deep)] underline decoration-[var(--sf-moss)] underline-offset-4 hover:decoration-[var(--sf-clay)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
              >
                {link.name}
                <span className="sr-only"> pricing (opens in a new tab)</span>
              </a>
            </span>
          ))}
        </p>
        <p className="mt-3 text-[13.5px] font-bold text-[var(--sf-soft)]">{COPY.checked}</p>
        <p className="mt-6">
          <Link
            href={COMPARE_PATH}
            className="inline-flex items-center gap-1.5 rounded-full font-extrabold text-[var(--sf-forest)] underline decoration-[var(--sf-moss)] decoration-2 underline-offset-4 hover:decoration-[var(--sf-forest)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
          >
            {COPY.compareLink}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </p>

        <div className="mt-14 flex justify-center">
          <Magnetic>
            <a href={BOOK_DEMO_HASH_HREF} className={btnPop}>
              {COPY.cta}
            </a>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
