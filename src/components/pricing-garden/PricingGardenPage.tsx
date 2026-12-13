"use client";

import { useId, useState } from "react";
import { Minus } from "lucide-react";
import HomeGardenShell from "@/components/garden/HomeGardenShell";
import { Reveal, WordsReveal } from "@/components/garden/motion";
import { Draw, Squiggle, Star, Sun, Tape, Tick, btnButter, btnOutline } from "@/components/garden/ui";
import GardenBookDemo from "@/components/home-garden/GardenBookDemo";
import GardenFaq from "@/components/home-garden/GardenFaq";
import SectionIntro from "@/components/home-garden/SectionIntro";
import PricingMarket from "@/components/pricing-garden/PricingMarket";
import { BOOK_DEMO_HASH_HREF } from "@/lib/marketing/book-demo";
import {
  DEFAULT_BAND,
  FOUNDING_OFFER_OPEN,
  PRICING_BANDS,
  PRICING_COMPARE_COPY,
  PRICING_COMPARE_GROUPS,
  PRICING_FAQ,
  PRICING_FAQ_COPY,
  PRICING_HERO_COPY,
  PRICING_PLANS,
  PRICING_RULES,
  PRICING_RULES_COPY,
  TRY_FREE_PATH,
  formatPrice,
  priceToday,
  setupFeeToday,
  showsFoundingPrice,
  type BandId,
  type PlanId,
  type PlanMark,
  type PricingPlan,
} from "@/lib/marketing/pricing";

/* Literal class maps so Tailwind sees every class. */
const PLAN_STYLE: Record<PlanId, { card: string; tilt: number; tape: string; dark: boolean }> = {
  starter: { card: "bg-white", tilt: -1.2, tape: "var(--sf-mint)", dark: false },
  plus: { card: "bg-[var(--sf-forest)] text-[var(--sf-cream)]", tilt: 0.6, tape: "var(--sf-peach)", dark: true },
  premium: { card: "bg-[var(--sf-lav)]", tilt: -0.8, tape: "var(--sf-butter)", dark: false },
};

const RULE_TINTS = [
  "bg-[var(--sf-butter)]",
  "bg-[var(--sf-mint)]",
  "bg-[var(--sf-sky)]",
  "bg-[var(--sf-lav)]",
  "bg-[var(--sf-peach)]",
  "bg-white",
  "bg-[var(--sf-mint)]",
  "bg-[var(--sf-butter)]",
];

function BandPicker({ band, onChange }: { band: BandId; onChange: (b: BandId) => void }) {
  const labelId = useId();
  return (
    <div className="mt-10 flex flex-col items-center gap-4">
      <p id={labelId} className="text-base font-extrabold text-[var(--sf-ink)]">
        {PRICING_HERO_COPY.bandQuestion}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid w-full max-w-xs grid-cols-2 gap-1.5 rounded-[26px] border-2 border-[var(--sf-ink)] bg-white p-1.5 shadow-[0_4px_0_0_var(--sf-ink)] sm:flex sm:w-auto sm:max-w-none sm:justify-center sm:gap-2 sm:rounded-full"
        onKeyDown={(e) => {
          const i = PRICING_BANDS.findIndex((b) => b.id === band);
          const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const next = PRICING_BANDS[(i + step + PRICING_BANDS.length) % PRICING_BANDS.length];
          onChange(next.id);
          (e.currentTarget.querySelector(`[data-band="${next.id}"]`) as HTMLElement | null)?.focus();
        }}
      >
        {PRICING_BANDS.map((b) => {
          const active = b.id === band;
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              data-band={b.id}
              onClick={() => onChange(b.id)}
              className={`rounded-full px-4 py-2 text-[15px] font-extrabold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/35 sm:px-5 ${
                active ? "bg-[var(--sf-ink)] text-[var(--sf-cream)]" : "text-[var(--sf-ink)] hover:bg-[var(--sf-butter)]/60"
              }`}
            >
              {b.label}
              <span className="sr-only"> students</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlanPrice({ plan, band }: { plan: PricingPlan; band: BandId }) {
  const { dark } = PLAN_STYLE[plan.id];
  const standard = plan.prices[band];
  const price = priceToday(plan, band);
  const founding = showsFoundingPrice(plan);
  const soft = dark ? "text-[var(--sf-cream)]/80" : "text-[var(--sf-soft)]";

  if (price === null || standard === null) {
    return (
      <div className="mt-6" aria-live="polite">
        <p className="sf-display text-[2.6rem] leading-none">{PRICING_HERO_COPY.talkToUs}</p>
        <p className={`mt-2 text-[15px] leading-snug ${soft}`}>{PRICING_HERO_COPY.talkToUsBody}</p>
      </div>
    );
  }

  return (
    <div className="mt-6" aria-live="polite">
      {founding ? (
        <p className={`flex items-center gap-3 text-lg font-extrabold leading-none ${soft}`}>
          <span>
            <span className="sr-only">{PRICING_HERO_COPY.standardPrice}: </span>
            <s className="decoration-2">
              {formatPrice(standard)}
              {PRICING_HERO_COPY.perMonth}
            </s>
          </span>
          <span
            className="whitespace-nowrap rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-2.5 py-1 text-[12.5px] font-extrabold leading-none text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]"
            style={{ rotate: "-4deg" }}
            aria-hidden="true"
          >
            {PRICING_HERO_COPY.foundingSticker} · {PRICING_HERO_COPY.foundingStickerWhy}
          </span>
        </p>
      ) : null}
      <p className={`flex items-baseline gap-1 ${founding ? "mt-2.5" : ""}`}>
        {founding ? <span className="sr-only">{PRICING_HERO_COPY.foundingPriceLabel}: </span> : null}
        <span className="sf-display whitespace-nowrap text-[3.4rem] leading-none">{formatPrice(price)}</span>
        <span className={`text-lg font-extrabold ${soft}`}>{PRICING_HERO_COPY.perMonth}</span>
      </p>
      <p className={`mt-2 text-[15px] font-bold ${soft}`}>
        {plan.flat ? `${PRICING_HERO_COPY.anySize} · ` : null}
        {plan.setupFee === 0 ? (
          PRICING_HERO_COPY.noSetupFee
        ) : founding ? (
          <>
            {"+ "}
            <span className="sr-only">{PRICING_HERO_COPY.standardPrice} </span>
            <s className="decoration-2">{formatPrice(plan.setupFee)}</s>{" "}
            <span className="sr-only">{PRICING_HERO_COPY.foundingSetup}: </span>
            {formatPrice(setupFeeToday(plan))} {PRICING_HERO_COPY.setupFee}
          </>
        ) : (
          `+ ${formatPrice(plan.setupFee)} ${PRICING_HERO_COPY.setupFee}`
        )}
      </p>
    </div>
  );
}

function PlanCard({ plan, band }: { plan: PricingPlan; band: BandId }) {
  const style = PLAN_STYLE[plan.id];
  const soft = style.dark ? "text-[var(--sf-cream)]/85" : "text-[var(--sf-ink)]/80";
  const href = plan.cta.href === "try" ? TRY_FREE_PATH : BOOK_DEMO_HASH_HREF;
  const btn = style.dark ? btnButter : btnOutline;

  return (
    <div
      className={`relative flex h-full flex-col rounded-[32px] border-2 border-[var(--sf-ink)] p-7 shadow-[0_10px_0_0_var(--sf-ink)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:!rotate-0 sm:p-8 ${style.card}`}
      style={{ rotate: `${style.tilt}deg` }}
    >
      {/* The badge takes the tape's place on the top edge. */}
      {plan.badge ? (
        <span className="absolute -top-[18px] left-1/2 -translate-x-1/2 -rotate-2 whitespace-nowrap rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-4 py-1 text-[14px] font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]">
          ⭐ {plan.badge}
        </span>
      ) : (
        <Tape color={style.tape} className="-top-3 left-1/2 w-24 -translate-x-1/2 -rotate-2" />
      )}
      <h3 className="sf-display mt-3 text-[2rem] leading-[1.02]">{plan.name}</h3>
      <p className={`mt-2 min-h-[3.5rem] text-[15.5px] leading-relaxed ${soft}`}>{plan.tagline}</p>
      <PlanPrice plan={plan} band={band} />

      <div className={`mt-7 border-t-2 border-dashed pt-6 ${style.dark ? "border-white/25" : "border-[var(--sf-ink)]/20"}`}>
        {plan.includesLead ? <p className={`text-sm font-extrabold uppercase tracking-[0.14em] ${style.dark ? "text-[var(--sf-butter)]" : "text-[var(--sf-clay-deep)]"}`}>{plan.includesLead}</p> : null}
        <ul className="mt-4 space-y-3">
          {plan.includes.map((item) => (
            <li key={item} className="flex items-start gap-3 text-[15.5px] font-bold leading-snug">
              <Tick className="mt-[-1px] h-6 w-6" fill={style.dark ? "var(--sf-butter)" : "var(--sf-mint)"} />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto pt-8">
        <a href={href} className={`${btn} w-full`}>
          {plan.cta.label}
        </a>
      </div>
    </div>
  );
}

function Hero() {
  const [band, setBand] = useState<BandId>(DEFAULT_BAND);
  return (
    <section aria-label="Pricing" className="sf-grid relative overflow-hidden pb-24 pt-32 lg:pb-32 lg:pt-40">
      <Draw className="absolute left-[8%] top-32 hidden w-14 lg:block" delay={0.8}>
        <Sun />
      </Draw>
      <Draw className="absolute right-[9%] top-44 hidden w-11 lg:block" delay={1}>
        <Star color="var(--sf-forest)" />
      </Draw>
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[var(--sf-clay-deep)]">{PRICING_HERO_COPY.eyebrow}</p>
          <h1 className="sf-display mt-5 text-[13vw] leading-[0.9] text-[var(--sf-ink)] sm:text-7xl lg:text-[5.4rem]">
            <WordsReveal as="span" text={PRICING_HERO_COPY.headlineLead} immediate className="block" />
            <span className="relative isolate inline-block text-[var(--sf-clay)]">
              <Draw className="pointer-events-none absolute -bottom-2 left-0 -z-10 w-full" delay={0.6}>
                <Squiggle className="h-5 w-full" color="var(--sf-butter)" />
              </Draw>
              <WordsReveal as="span" text={PRICING_HERO_COPY.headlineAccent} immediate delay={0.2} />
            </span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg font-semibold leading-relaxed text-[var(--sf-soft)]">{PRICING_HERO_COPY.body}</p>
          {FOUNDING_OFFER_OPEN ? (
            <div
              className="mx-auto mt-8 inline-flex max-w-xl flex-col items-center gap-1 rounded-2xl border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-5 py-3.5 text-[var(--sf-ink)] shadow-[0_4px_0_0_var(--sf-ink)]"
              style={{ rotate: "-1deg" }}
            >
              <p className="text-[16px] font-extrabold">
                <span aria-hidden="true">🌼 </span>
                {PRICING_HERO_COPY.foundingBadge}
              </p>
              <p className="text-[15px] font-semibold leading-snug text-[var(--sf-ink)]/80">{PRICING_HERO_COPY.foundingBody}</p>
            </div>
          ) : null}
        </div>

        <BandPicker band={band} onChange={setBand} />

        <Reveal className="mx-auto mt-16 grid max-w-6xl gap-10 lg:grid-cols-3 lg:gap-7" stagger={0.1} y={50}>
          {PRICING_PLANS.map((plan) => (
            <PlanCard key={plan.id} plan={plan} band={band} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Mark({ mark, planName }: { mark: PlanMark; planName: string }) {
  if (mark === true) {
    return (
      <span className="inline-flex justify-center">
        <Tick className="h-7 w-7" fill="var(--sf-mint)" />
        <span className="sr-only">Included in {planName}</span>
      </span>
    );
  }
  if (mark === false) {
    return (
      <span className="inline-flex justify-center text-[var(--sf-ink)]/35">
        <Minus size={18} strokeWidth={2.6} aria-hidden />
        <span className="sr-only">Not in {planName}</span>
      </span>
    );
  }
  return <span className="text-[14px] font-extrabold text-[var(--sf-clay-deep)]">{mark}</span>;
}

function Compare() {
  return (
    <section className="bg-[var(--sf-paper)] py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-6 sm:px-10 lg:px-16">
        <SectionIntro
          lead={PRICING_COMPARE_COPY.headlineLead}
          accent={PRICING_COMPARE_COPY.headlineAccent}
          squiggle="var(--sf-mint)"
          accentColor="text-[var(--sf-forest)]"
          body={<p>{PRICING_COMPARE_COPY.body}</p>}
        />
        <Reveal className="mt-14" y={40}>
          <div className="sf-paper overflow-x-auto rounded-[32px] border-2 border-[var(--sf-ink)] shadow-[0_10px_0_0_var(--sf-ink)]">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">What each MudKitchen plan includes</caption>
              <thead>
                <tr className="border-b-2 border-[var(--sf-ink)]">
                  <th scope="col" className="p-5 text-sm font-extrabold uppercase tracking-[0.14em] text-[var(--sf-soft)]">
                    {PRICING_COMPARE_COPY.featureColumn}
                  </th>
                  {PRICING_PLANS.map((p) => (
                    <th key={p.id} scope="col" className="w-[19%] p-5 text-center">
                      <span className="sf-display text-xl leading-tight text-[var(--sf-ink)]">{p.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              {PRICING_COMPARE_GROUPS.map((group) => (
                <tbody key={group.heading}>
                  <tr>
                    <th colSpan={4} scope="colgroup" className="bg-[var(--sf-butter)]/45 px-5 py-3 text-[15px] font-extrabold text-[var(--sf-ink)]">
                      {group.heading}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label} className="border-t border-dashed border-[var(--sf-ink)]/20">
                      <th scope="row" className="px-5 py-4 text-[15.5px] font-bold text-[var(--sf-ink)]">
                        {row.label}
                      </th>
                      {PRICING_PLANS.map((p) => (
                        <td key={p.id} className="px-5 py-4 text-center">
                          <Mark mark={row.marks[p.id]} planName={p.name} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Rules() {
  return (
    <section className="bg-[var(--sf-mint)]/45 py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-16">
        <SectionIntro
          lead={PRICING_RULES_COPY.headlineLead}
          accent={PRICING_RULES_COPY.headlineAccent}
          squiggle="var(--sf-butter)"
          body={<p>{PRICING_RULES_COPY.body}</p>}
        />
        <Reveal as="ul" className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" stagger={0.06} y={40}>
          {PRICING_RULES.map((rule, i) => (
            <li
              key={rule.title}
              className={`rounded-[26px] border-2 border-[var(--sf-ink)] p-6 shadow-[0_5px_0_0_var(--sf-ink)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:!rotate-0 hover:-translate-y-1 ${RULE_TINTS[i % RULE_TINTS.length]}`}
              style={{ rotate: `${i % 2 === 0 ? -1 : 1.1}deg` }}
            >
              <span className="text-3xl" aria-hidden="true">
                {rule.emoji}
              </span>
              <h3 className="sf-display mt-3 text-2xl leading-tight text-[var(--sf-ink)]">{rule.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--sf-ink)]/80">{rule.body}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export default function PricingGardenPage() {
  return (
    <HomeGardenShell>
      <Hero />
      <Compare />
      <Rules />
      <PricingMarket />
      <GardenFaq items={PRICING_FAQ} copy={PRICING_FAQ_COPY} idPrefix="pricing-faq" className="bg-[var(--sf-lav)]/40" />
      <GardenBookDemo />
    </HomeGardenShell>
  );
}
