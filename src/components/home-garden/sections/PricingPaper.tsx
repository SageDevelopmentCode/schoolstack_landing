"use client";

import { CUSTOM_COPY, PRICING_COPY } from "@/components/home/home-copy";
import { BOOK_DEMO_HASH_HREF } from "@/lib/marketing/book-demo";
import { Magnetic, Reveal } from "@/components/garden/motion";
import StarRating from "@/components/garden/StarRating";
import { Tape, Tick, btnButter, btnOutline, btnPop } from "@/components/garden/ui";
import { TUITION_RATING } from "@/lib/marketing/social-proof";
import { FOUNDING_OFFER_OPEN, HOME_PRICING_COPY, PRICING_PATH, PRICING_PLANS, formatPrice, fromPrice, fromPriceToday, showsFoundingPrice } from "@/lib/marketing/pricing";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOME_COMPARE_COPY } from "@/components/compare-garden/compare-copy";
import { COMPARE_PATH, comparePath } from "@/lib/marketing/compare";
import { RIVALS } from "@/lib/marketing/features/rivals";
import SectionIntro from "../SectionIntro";

const PLAN_TINTS = { starter: "bg-white", plus: "bg-[var(--sf-butter)]", premium: "bg-[var(--sf-lav)]" } as const;

const STICKER_TINTS = ["bg-[var(--sf-butter)]", "bg-[var(--sf-mint)]", "bg-[var(--sf-sky)]", "bg-[var(--sf-lav)]", "bg-[var(--sf-peach)]", "bg-white"];

/** Pricing on notebook paper, then the custom-build options as a wall of stickers. */
export default function PricingPaper() {
  return (
    <>
      <section id="pricing" className="relative bg-[var(--sf-peach)]/40 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-16">
          <SectionIntro
            lead={PRICING_COPY.headlineLead}
            accent={PRICING_COPY.headlineAccent}
            squiggle="var(--sf-butter)"
            body={<p>{HOME_PRICING_COPY.body}</p>}
          />
          <Reveal className="mx-auto mt-16 max-w-5xl" y={60}>
            <div className="sf-paper relative grid overflow-hidden rounded-[36px] border-2 border-[var(--sf-ink)] shadow-[0_12px_0_0_var(--sf-ink)] lg:grid-cols-[1.2fr_0.8fr]">
              <Tape color="var(--sf-mint)" className="-top-1 left-12 w-28 -rotate-3" />
              <div className="p-8 sm:p-12">
                <ul className="grid gap-4">
                  {PRICING_PLANS.map((plan) => {
                    const from = fromPriceToday(plan);
                    const founding = showsFoundingPrice(plan);
                    return (
                      <li
                        key={plan.id}
                        className={`flex flex-col gap-3 rounded-[24px] border-2 border-[var(--sf-ink)] p-5 shadow-[0_4px_0_0_var(--sf-ink)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 ${PLAN_TINTS[plan.id]}`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <h3 className="sf-display text-[1.7rem] leading-none text-[var(--sf-ink)]">{plan.name}</h3>
                            {plan.badge ? (
                              <span className="rounded-full border-2 border-[var(--sf-ink)] bg-white px-2.5 py-0.5 text-[12.5px] font-extrabold text-[var(--sf-ink)]">
                                ⭐ {plan.badge}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1.5 max-w-sm text-[15px] leading-snug text-[var(--sf-ink)]/75">{plan.tagline}</p>
                        </div>
                        <p className="shrink-0 whitespace-nowrap text-[var(--sf-ink)]">
                          {plan.flat ? null : <span className="mr-1 text-sm font-extrabold text-[var(--sf-soft)]">{HOME_PRICING_COPY.from}</span>}
                          {founding ? (
                            <span className="mr-1.5 text-lg font-extrabold text-[var(--sf-soft)]">
                              <span className="sr-only">{HOME_PRICING_COPY.standardPrice} </span>
                              <s className="decoration-2">{formatPrice(fromPrice(plan))}</s>
                            </span>
                          ) : null}
                          <span className="sf-display text-[2.2rem] leading-none">{formatPrice(from)}</span>
                          <span className="text-base font-extrabold text-[var(--sf-soft)]">{HOME_PRICING_COPY.perMonth}</span>
                        </p>
                      </li>
                    );
                  })}
                </ul>
                {FOUNDING_OFFER_OPEN ? (
                  <p className="mt-5 rounded-2xl border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-4 py-3 text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">
                    <span aria-hidden="true">🌼 </span>
                    {HOME_PRICING_COPY.foundingNote}
                  </p>
                ) : null}
                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                  {HOME_PRICING_COPY.promises.map((promise) => (
                    <li key={promise} className="flex items-center gap-2 text-[16px] font-extrabold text-[var(--sf-ink)]">
                      <Tick className="h-6 w-6" fill="var(--sf-mint)" />
                      {promise}
                    </li>
                  ))}
                </ul>
                <StarRating
                  className="mt-7 border-t-2 border-dashed border-[var(--sf-ink)]/20 pt-5"
                  label={`Tuition checkout: ${TUITION_RATING.label}`}
                  srLabel={TUITION_RATING.srLabel}
                />
                <div className="mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <Magnetic>
                    <a href={BOOK_DEMO_HASH_HREF} className={btnPop}>
                      {PRICING_COPY.cta}
                    </a>
                  </Magnetic>
                  <a href={PRICING_PATH} className={btnOutline}>
                    {HOME_PRICING_COPY.seeAll}
                  </a>
                </div>
              </div>
              <div className="relative flex flex-col justify-center gap-4 border-t-2 border-dashed border-[var(--sf-ink)]/20 bg-[var(--sf-forest)] p-8 text-[var(--sf-cream)] sm:p-12 lg:border-l-2 lg:border-t-0">
                <span className="text-4xl" aria-hidden="true">
                  🏫
                </span>
                <p className="sf-display text-3xl leading-[1.05]">{PRICING_COPY.customQuestion}</p>
                <p className="text-[var(--sf-cream)]/80">{PRICING_COPY.customBody}</p>
                <a href={BOOK_DEMO_HASH_HREF} className={`${btnButter} mt-2 self-start`}>
                  {PRICING_COPY.customCta}
                </a>
              </div>
            </div>
          </Reveal>

          {/* How we compare: every rival's comparison page, one tap away. */}
          <nav aria-label="Comparisons" className="mx-auto mt-12 max-w-5xl">
            <p className="text-center text-[16px] font-extrabold text-[var(--sf-ink)]">{HOME_COMPARE_COPY.lead}</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-2.5">
              {RIVALS.map((rival, i) => (
                <li key={rival.id}>
                  <Link
                    href={comparePath(rival.id)}
                    className="inline-block rounded-full border-2 border-[var(--sf-ink)] bg-white px-4 py-1.5 text-[15px] font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)] transition-transform duration-300 hover:-translate-y-0.5 hover:!rotate-0 focus-visible:!rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                    style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg` }}
                  >
                    {rival.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={COMPARE_PATH}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-forest)] px-4 py-1.5 text-[15px] font-extrabold text-[var(--sf-cream)] shadow-[0_3px_0_0_var(--sf-forest-deep)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
                >
                  {HOME_COMPARE_COPY.all}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </section>

      <section id="custom" className="relative overflow-hidden py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 sm:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-16">
          <div>
            <SectionIntro
              lead={CUSTOM_COPY.headlineLead}
              accent={CUSTOM_COPY.headlineAccent}
              squiggle="var(--sf-lav)"
              align="left"
              headingClassName="text-5xl md:text-6xl"
              body={<p>{CUSTOM_COPY.body}</p>}
            />
            <a href={BOOK_DEMO_HASH_HREF} className={`${btnOutline} mt-9`}>
              {CUSTOM_COPY.cta}
            </a>
          </div>
          <Reveal as="ul" className="flex flex-wrap justify-center gap-3 lg:gap-4" stagger={0.04} y={30}>
            {CUSTOM_COPY.tags.map((t, i) => (
              <li
                key={t}
                className={`sf-wiggle rounded-2xl border-2 border-[var(--sf-ink)] px-5 py-3 text-base font-extrabold text-[var(--sf-ink)] shadow-[0_4px_0_0_var(--sf-ink)] ${STICKER_TINTS[i % STICKER_TINTS.length]}`}
                style={{ rotate: `${(((i * 37) % 9) - 4) * 1.1}deg` }}
              >
                {t}
              </li>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
