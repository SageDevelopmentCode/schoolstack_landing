"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, Globe } from "lucide-react";
import { Draw, Pill, Squiggle, Tape, Tick } from "@/components/garden/ui";
import {
  FOUNDING_DISCOUNT,
  FOUNDING_SCHOOL_LIMIT,
  PRICING_BANDS,
  bandForStudents,
  formatPrice,
  getPlan,
  priceToday,
  setupFeeToday,
  type PlanId,
} from "@/lib/marketing/pricing";
import {
  RECAP_META,
  RECAP_PLAN_BLURBS,
  RECAP_PLAN_TERMS,
  RECAP_PLUS_INCLUDES,
  RECAP_PORTALS,
  RECAP_PORTALS_FOOTER,
  RECAP_PREMIUM_EXTRAS,
  RECAP_ROWS,
  RECAP_STUDENTS,
  RECAP_WEBSITE,
  type RecapPortal,
} from "./micahs-mission-recap-content";

const BAND = bandForStudents(RECAP_STUDENTS);
const BAND_LABEL = PRICING_BANDS.find((b) => b.id === BAND)?.label ?? "";

/** Standard and today's monthly price for a plan at Micah's size. */
function planPrices(id: PlanId) {
  const plan = getPlan(id);
  const standard = plan.prices[BAND];
  const today = priceToday(plan, BAND);
  return { plan, standard, today, discounted: standard !== null && today !== null && today < standard };
}

const PLUS = planPrices("plus");
const PREMIUM = planPrices("premium");
const STARTER = planPrices("starter");
const PLUS_SETUP_STANDARD = PLUS.plan.setupFee;
const PLUS_SETUP_TODAY = setupFeeToday(PLUS.plan);
const DISCOUNT_PCT = Math.round(FOUNDING_DISCOUNT * 100);

const PORTAL_TINT: Record<RecapPortal["id"], string> = {
  admin: "bg-[var(--sf-peach)]/60",
  teacher: "bg-[var(--sf-mint)]/70",
  family: "bg-[var(--sf-sky)]/80",
};

const card = "rounded-[26px] border-2 border-[var(--sf-ink)] bg-white";

function SectionHeading({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 [break-after:avoid]">
      <h3 className="sf-display text-[1.9rem] leading-[1] text-[var(--sf-ink)] @2xl:text-[2.3rem]">{children}</h3>
      {note ? (
        <p className="sf-hand m-0 text-xl text-[var(--sf-forest)]" aria-hidden="true">
          {note}
        </p>
      ) : null}
    </div>
  );
}

function Price({ standard, today, size = "sm" }: { standard: number | null; today: number | null; size?: "sm" | "lg" }) {
  if (today === null) return <span className="font-extrabold">Talk to us</span>;
  const crossed = standard !== null && standard > today;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      {crossed ? (
        <s className={`font-extrabold text-[var(--sf-soft)] decoration-[var(--sf-clay)] decoration-2 ${size === "lg" ? "text-2xl" : "text-base"}`}>
          {formatPrice(standard)}
        </s>
      ) : null}
      <span className={`sf-display tabular-nums text-[var(--sf-ink)] ${size === "lg" ? "text-[4rem] leading-[0.9] @2xl:text-[5rem]" : "text-[2rem] leading-none"}`}>
        {formatPrice(today)}
      </span>
      <span className={`text-sm font-extrabold text-[var(--sf-soft)] ${size === "sm" ? "basis-full" : ""}`}>/month</span>
    </span>
  );
}

/**
 * Micah's Mission meeting recap: what Dr. Em told us on Dec 18, what MudKitchen does about each,
 * the three portals, and her founding Plus price next to the other plans. Garden marketing look;
 * copy in micahs-mission-recap-content.ts. `print` (the PDF page) draws the squiggle up front
 * instead of animating it; `break-inside:avoid` keeps each card whole across PDF pages.
 */
export default function MicahsMissionRecap({ print = false }: { print?: boolean }) {
  const squiggle = <Squiggle className="h-4 w-full" color="var(--sf-butter)" />;
  // Tilted text prints with wobbly letters (each glyph snaps to the PDF grid), so print stays straight.
  const tilt = (deg: string) => (print ? undefined : { rotate: deg });
  return (
    <div className="sf-grid @container min-h-full" data-testid="micahs-mission-recap">
      <div
        className={`mx-auto flex max-w-[960px] flex-col px-5 @2xl:px-10 ${print ? "gap-10 pb-2 pt-4" : "gap-14 pb-20 pt-10 @2xl:pt-12"}`}
      >
        {/* Header */}
        <header>
          <p className="m-0 text-[12px] font-extrabold uppercase tracking-[0.2em] text-[var(--sf-soft)]">{RECAP_META.eyebrow}</p>
          <h2 className="sf-display mt-4 max-w-[16ch] text-[2.6rem] leading-[0.95] text-[var(--sf-ink)] @2xl:text-[3.8rem]">
            {RECAP_META.lead}{" "}
            <span className="relative isolate inline-block text-[var(--sf-clay)]">
              {print ? (
                <span className="pointer-events-none absolute -bottom-2 left-0 -z-10 w-full" aria-hidden="true">
                  {squiggle}
                </span>
              ) : (
                <Draw className="pointer-events-none absolute -bottom-2 left-0 -z-10 w-full" delay={0.2}>
                  {squiggle}
                </Draw>
              )}
              {RECAP_META.accent}
            </span>
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--sf-soft)]">{RECAP_META.intro}</p>
        </header>

        {/* What we heard → How MudKitchen helps */}
        <section aria-labelledby="recap-heard">
          <SectionHeading note="your words → our fix">
            <span id="recap-heard">What we heard</span>
          </SectionHeading>
          <div className="mb-2 hidden grid-cols-[1fr_40px_1.25fr] gap-3 px-1 text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-soft)] @2xl:grid">
            <span>{RECAP_META.columnHeard}</span>
            <span />
            <span>{RECAP_META.columnHelps}</span>
          </div>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {RECAP_ROWS.map((row, i) => (
              <li key={row.id} className="grid items-stretch gap-2 [break-inside:avoid] @2xl:grid-cols-[1fr_40px_1.25fr] @2xl:gap-3">
                <div
                  className="relative rounded-[18px] bg-[var(--sf-butter)]/55 px-4 py-3.5 text-[15px] font-bold leading-snug text-[var(--sf-ink)]/85"
                  style={tilt(i % 2 ? "0.4deg" : "-0.4deg")}
                >
                  {row.heard}
                </div>
                <div className="flex items-center justify-center text-[var(--sf-clay)]" aria-hidden="true">
                  <ArrowDown className="h-5 w-5 @2xl:hidden" strokeWidth={2.6} />
                  <ArrowRight className="hidden h-6 w-6 @2xl:block" strokeWidth={2.6} />
                </div>
                <div className={`${card} flex items-center px-4 py-3.5 shadow-[0_4px_0_0_var(--sf-ink)]`}>
                  <p className="m-0 text-[15px] font-semibold leading-snug text-[var(--sf-ink)]">{row.helps}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* One platform, three portals */}
        <section aria-labelledby="recap-portals">
          <SectionHeading>
            <span id="recap-portals">
              One platform, <span className="text-[var(--sf-forest)]">three portals</span>
            </span>
          </SectionHeading>
          <div className="grid gap-4 @2xl:grid-cols-3">
            {RECAP_PORTALS.map((portal, i) => (
              <div
                key={portal.id}
                className={`relative rounded-[26px] border-2 border-[var(--sf-ink)] px-5 pb-5 pt-6 shadow-[0_5px_0_0_var(--sf-ink)] [break-inside:avoid] ${PORTAL_TINT[portal.id]}`}
                style={tilt(i === 1 ? "0.6deg" : "-0.6deg")}
              >
                <Tape className="-top-3 left-1/2 -translate-x-1/2 -rotate-3" color={i === 1 ? "var(--sf-lav)" : "var(--sf-butter)"} />
                <p className="sf-display m-0 text-[1.5rem] leading-none text-[var(--sf-ink)]">{portal.title}</p>
                <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
                  {portal.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-[14.5px] font-bold leading-snug text-[var(--sf-ink)]/85">
                      <Tick className="mt-0.5 h-5 w-5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="m-0 mt-4 text-[14px] font-extrabold text-[var(--sf-soft)]">{RECAP_PORTALS_FOOTER}</p>
        </section>

        {/* Website */}
        <section aria-labelledby="recap-website" className="flex items-start gap-4 rounded-[26px] bg-[var(--sf-sky)] px-5 py-5 [break-inside:avoid] @2xl:px-7">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white ring-2 ring-[var(--sf-ink)]">
            <Globe className="h-5 w-5 text-[#24507a]" strokeWidth={2.4} aria-hidden />
          </span>
          <div>
            <h3 id="recap-website" className="m-0 text-[17px] font-extrabold text-[var(--sf-ink)]">
              {RECAP_WEBSITE.title}
            </h3>
            <p className="m-0 mt-1 text-[14.5px] font-semibold leading-relaxed text-[var(--sf-ink)]/80">{RECAP_WEBSITE.body}</p>
          </div>
        </section>
        {/* Your plan */}
        <section aria-labelledby="recap-plan">
          <SectionHeading>
            <span id="recap-plan">
              Your plan: <span className="text-[var(--sf-clay)]">{PLUS.plan.name}</span>
            </span>
          </SectionHeading>

          <div className={`${card} relative px-5 pb-6 pt-7 shadow-[0_8px_0_0_var(--sf-ink)] [break-inside:avoid] @2xl:px-8`} data-testid="recap-plan-hero">
            <Tape className="-top-3 left-8 -rotate-2" />
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <Pill tint="forest">Founding school price</Pill>
                <div className="mt-4">
                  <Price standard={PLUS.standard} today={PLUS.today} size="lg" />
                </div>
                <p className="m-0 mt-2 text-[15px] font-extrabold text-[var(--sf-clay-deep)]">
                  {DISCOUNT_PCT}% off for as long as you stay
                </p>
              </div>
              <div className="rounded-[20px] bg-[var(--sf-peach)]/60 px-5 py-4">
                <p className="m-0 text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-clay-deep)]">One-time setup</p>
                <p className="m-0 mt-1 flex items-baseline gap-2">
                  {PLUS_SETUP_TODAY < PLUS_SETUP_STANDARD ? (
                    <s className="text-lg font-extrabold text-[var(--sf-soft)] decoration-[var(--sf-clay)] decoration-2">
                      {formatPrice(PLUS_SETUP_STANDARD)}
                    </s>
                  ) : null}
                  <span className="sf-display text-[2.2rem] leading-none text-[var(--sf-ink)]">{formatPrice(PLUS_SETUP_TODAY)}</span>
                </p>
                <p className="m-0 mt-1 text-[13px] font-bold text-[var(--sf-ink)]/75">Half off for founding schools</p>
              </div>
            </div>
            <ul className="m-0 mt-6 flex list-none flex-wrap gap-2 border-t-2 border-dashed border-[var(--sf-ink)]/15 p-0 pt-5">
              <li className="rounded-full bg-[var(--sf-sky)] px-3 py-1 text-[13px] font-extrabold text-[#24507a]">
                {BAND_LABEL} students · about {RECAP_STUDENTS} at Micah’s
              </li>
              {RECAP_PLAN_TERMS.map((term) => (
                <li key={term} className="rounded-full bg-[var(--sf-mint)] px-3 py-1 text-[13px] font-extrabold text-[var(--sf-forest)]">
                  {term}
                </li>
              ))}
            </ul>
            <p className="m-0 mt-4 text-[13px] font-bold text-[var(--sf-soft)]">
              Founding pricing is only open to our first {FOUNDING_SCHOOL_LIMIT} schools.
            </p>
          </div>

          {/* Compare: all three plans at Micah's size */}
          <p className="m-0 mb-3 mt-8 text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-soft)] [break-after:avoid]">
            Every plan at {BAND_LABEL} students
          </p>
          <div className="grid gap-3 [break-inside:avoid] @2xl:grid-cols-3" data-testid="recap-plan-compare">
            {[
              { key: "starter" as const, prices: STARTER },
              { key: "plus" as const, prices: PLUS },
              { key: "premium" as const, prices: PREMIUM },
            ].map(({ key, prices }) => {
              const mine = key === "plus";
              return (
                <div
                  key={key}
                  className={`relative rounded-[22px] px-4 py-4 ${
                    mine
                      ? "border-[3px] border-[var(--sf-clay)] bg-white shadow-[0_5px_0_0_var(--sf-clay-deep)]"
                      : "border-2 border-[var(--sf-ink)]/15 bg-[var(--sf-paper)]"
                  }`}
                >
                  {mine ? (
                    <span className="absolute -top-3 right-4 rounded-full bg-[var(--sf-clay)] px-2.5 py-0.5 text-[11.5px] font-extrabold text-white">
                      Your plan
                    </span>
                  ) : null}
                  <p className={`sf-display m-0 text-[1.35rem] leading-none ${mine ? "text-[var(--sf-ink)]" : "text-[var(--sf-ink)]/80"}`}>
                    {prices.plan.name}
                  </p>
                  <p className="m-0 mt-1 text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">{RECAP_PLAN_BLURBS[key]}</p>
                  <div className="mt-3">
                    <Price standard={prices.standard} today={prices.today} />
                  </div>
                  {key === "premium" ? (
                    <p className="m-0 mt-2 inline-flex items-center gap-1 text-[12.5px] font-extrabold text-[var(--sf-clay-deep)]">
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden /> Its top perks are added to your plan
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div
            className="relative mt-6 rounded-[26px] border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] [break-inside:avoid] px-5 py-6 shadow-[0_5px_0_0_var(--sf-ink)] @2xl:px-7"
            style={tilt("0.8deg")}
            data-testid="recap-premium-extras"
          >
            <Tape className="-top-3 right-8 rotate-3" color="var(--sf-peach)" />
            <h3 className="sf-display m-0 text-[1.6rem] leading-none text-[var(--sf-ink)]">Added from Premium, free</h3>
            <ul className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
              {RECAP_PREMIUM_EXTRAS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[14.5px] font-bold leading-snug text-[var(--sf-ink)]">
                  <span className="mt-0.5 shrink-0 rounded-full bg-[var(--sf-ink)] px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[var(--sf-butter)]">
                    Premium
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="m-0 mt-5 border-t-2 border-dashed border-[var(--sf-ink)]/20 pt-4 text-[13px] font-bold text-[var(--sf-ink)]/75">
              {PREMIUM.plan.name} is {PREMIUM.today !== null ? formatPrice(PREMIUM.today) : ""}/month even at the founding rate. You get
              these on {PLUS.plan.name} at no extra cost.
            </p>
          </div>
        </section>

        {/* Everything in Plus */}
        <section aria-labelledby="recap-includes">
          <div className={`${card} px-5 py-6 shadow-[0_5px_0_0_var(--sf-ink)] [break-inside:avoid] @2xl:px-7`}>
            <h3 id="recap-includes" className="sf-display m-0 text-[1.6rem] leading-none text-[var(--sf-ink)]">
              Everything in {PLUS.plan.name}
            </h3>
            <ul className="m-0 mt-5 grid list-none gap-x-5 gap-y-2.5 p-0 @xl:grid-cols-2">
              {RECAP_PLUS_INCLUDES.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[14.5px] font-bold leading-snug text-[var(--sf-ink)]/85">
                  <Tick className="mt-0.5 h-5 w-5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

      </div>
    </div>
  );
}
