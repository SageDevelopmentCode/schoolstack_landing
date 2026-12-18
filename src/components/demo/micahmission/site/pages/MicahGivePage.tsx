"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, HeartHandshake, MapPin, Megaphone, PartyPopper, Signpost, Ticket } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { MatPhoto, MmButton, Reveal, RunningHead, SectionHead, Tag } from "../kit";
import { GoldSailboat, Sunburst } from "../motifs";
import { GIVE, type Fundraiser } from "../pages-content";
import { GIVING } from "../report-content";
import { MM_BODY, MM_CONTAINER, MM_DISPLAY, MM_EASE, MM_EYEBROW, MM_SECTION } from "../skin";
import MicahPageHeader, { pageHeaderProps } from "./MicahPageHeader";

const PERK_ICONS = [Megaphone, Ticket, Signpost];
const FIELD =
  "h-12 w-full border-0 border-b-[1.5px] border-[var(--mm-navy)]/35 bg-transparent px-0 text-[15.5px] text-[var(--mm-ink)] placeholder:text-[var(--mm-soft)] focus:border-[var(--mm-navy)] focus:outline-none focus:ring-0";

/** Their giving page from the Impact Report: legacy, yearly (tax credit) and monthly giving. */
function ThreeWays() {
  const { legacy, yearly, monthly } = GIVING;
  return (
    <section className={`relative overflow-hidden bg-[var(--mm-navy)] text-white ${MM_SECTION}`}>
      <Sunburst className="pointer-events-none absolute -top-4 left-1/2 w-[880px] -translate-x-1/2 opacity-40" />
      <div className={`${MM_CONTAINER} relative`}>
        <RunningHead page="08" label="Ways to give" tone="light" />
        <SectionHead className="mt-10" tone="light" eyebrow="Every student fully funded" title="Three ways to give." />
        <div className="mt-12 grid gap-px bg-white/15 @4xl/site:grid-cols-3">
          <Reveal className="flex flex-col bg-[var(--mm-navy)] p-6 @3xl/site:p-8">
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{legacy.tag}</p>
            <h3 className={`${MM_DISPLAY} mt-3 text-[40px] text-white`}>{legacy.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/80">{legacy.body}</p>
            <div className="mt-auto pt-8">
              <p className={`${MM_EYEBROW} !text-[10px] text-white/70`}>Goal</p>
              <p className={`${MM_DISPLAY} text-[64px] text-[var(--mm-gold)]`}>${legacy.goal.toLocaleString("en-US")}</p>
              <p className="text-[13.5px] text-white/75">With {legacy.partner}</p>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="flex flex-col bg-[var(--mm-navy)] p-6 @3xl/site:p-8">
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{yearly.tag}</p>
            <h3 className={`${MM_DISPLAY} mt-3 text-[40px] text-white`}>{yearly.title}</h3>
            <Tag tone="gold" className="mt-2 self-start">
              {yearly.kicker}
            </Tag>
            <p className="mt-3 text-[15px] leading-relaxed text-white/80">{yearly.body}</p>
            <ul className="mt-auto space-y-4 pt-8">
              {yearly.options.map((o) => (
                <li key={o.label} className="border-t border-white/20 pt-3">
                  <p className={`${MM_EYEBROW} !text-[10px] text-white/70`}>{o.label}</p>
                  <p className={`${MM_DISPLAY} text-[40px] text-[var(--mm-gold)]`}>{o.value}</p>
                  <p className="text-[13px] text-white/75">{o.note}</p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.16} className="flex flex-col bg-[var(--mm-navy)] p-6 @3xl/site:p-8">
            <p className={`${MM_EYEBROW} text-[var(--mm-gold)]`}>{monthly.tag}</p>
            <h3 className={`${MM_DISPLAY} mt-3 text-[40px] text-white`}>{monthly.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/80">{monthly.kicker}: what one student&apos;s year costs.</p>
            <dl className="mt-auto pt-8">
              {monthly.costs.map((c) => (
                <div key={c.term} className="flex items-baseline justify-between border-t border-white/20 py-3">
                  <dt className="text-[14px] font-semibold text-white/85">{c.term}</dt>
                  <dd className={`${MM_DISPLAY} text-[34px] text-white`}>{c.amount}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** The gift picker: one level, then their own PayPal giving. */
function GiftLevels() {
  const [picked, setPicked] = useState(2);
  const level = GIVE.levels[picked];
  return (
    <div className="grid gap-8 @4xl/site:grid-cols-[1.3fr_1fr] @4xl/site:items-start">
      <div role="radiogroup" aria-label="Gift amount" className="grid grid-cols-2 gap-px bg-[var(--mm-navy)]/15 @3xl/site:grid-cols-3">
        {GIVE.levels.map((l, i) => {
          const selected = i === picked;
          return (
            <button
              key={`${l.amount}-${l.label}-${l.term}`}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPicked(i)}
              className={`relative cursor-pointer p-4 text-left transition-colors duration-200 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mm-gold)]/60 ${
                selected ? "bg-[var(--mm-navy)] text-white" : "bg-[var(--mm-paper)] hover:bg-white"
              }`}
            >
              <span className={`${MM_EYEBROW} !text-[10px] ${selected ? "text-[var(--mm-gold)]" : "text-[var(--mm-soft)]"}`}>{l.term}</span>
              <span className={`${MM_DISPLAY} mt-1 block text-[40px] ${selected ? "text-white" : "text-[var(--mm-navy)]"}`}>{l.amount}</span>
              <span className={`block text-[13.5px] font-semibold ${selected ? "text-white/85" : "text-[var(--mm-soft)]"}`}>{l.label}</span>
            </button>
          );
        })}
      </div>
      <div className="bg-white p-6 shadow-[0_30px_60px_-34px_rgba(19,40,64,0.5)]" aria-live="polite">
        <p className={`${MM_EYEBROW} !text-[10.5px] text-[var(--mm-soft)]`}>Your gift</p>
        <p className={`${MM_DISPLAY} mt-2 text-[64px] text-[var(--mm-navy)]`}>{level.amount}</p>
        <p className="text-[15px] font-semibold text-[var(--mm-soft)]">
          {level.label} · {level.term}
        </p>
        <p className={`${MM_BODY} mt-4 border-t border-[var(--mm-navy)]/15 pt-4 !text-[14.5px]`}>{GIVE.fundNote}</p>
        <MmButton tone="navy" className="mt-5 w-full">
          <HeartHandshake className="h-4 w-4" strokeWidth={2.4} aria-hidden />
          {GIVE.giveCta}
        </MmButton>
        <p className="mt-3 text-center text-[12px] text-[var(--mm-soft)]">Secure giving through PayPal, as today.</p>
      </div>
    </div>
  );
}

type SheetStep = "tier" | "details" | "done";

/** "Become a sponsor": pick a tier, add your details, done. A sign-up, not a payment. */
function SponsorSheet({ event, onClose }: { event: Fundraiser; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<SheetStep>("tier");
  const [tier, setTier] = useState(0);
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const picked = event.tiers[tier];
  const stepIndex = step === "tier" ? 0 : step === "details" ? 1 : 2;
  const slide = {
    initial: reduce ? false : { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: reduce ? undefined : { opacity: 0, x: -16 },
  } as const;

  return (
    <motion.div
      className="mt-4 overflow-hidden bg-white shadow-[0_30px_60px_-30px_rgba(19,40,64,0.55)]"
      initial={reduce ? false : { opacity: 0, y: 16, height: 0 }}
      animate={{ opacity: 1, y: 0, height: "auto" }}
      exit={reduce ? undefined : { opacity: 0, y: 10, height: 0 }}
      transition={{ duration: 0.45, ease: MM_EASE }}
    >
      <div className="flex items-center justify-between gap-4 bg-[var(--mm-navy)] px-6 py-4 text-white">
        <div>
          <p className={`${MM_EYEBROW} !text-[10px] text-[var(--mm-gold)]`}>Become a sponsor</p>
          <p className={`${MM_DISPLAY} mt-1 text-[28px] text-white`}>{event.name}</p>
        </div>
        <ol className="flex items-center gap-1.5" aria-label="Steps">
          {["Tier", "Details", "Done"].map((label, i) => (
            <li
              key={label}
              className={`h-1.5 transition-all duration-300 ${i <= stepIndex ? "w-8 bg-[var(--mm-gold)]" : "w-3 bg-white/35"}`}
              aria-label={`${label}${i === stepIndex ? " (current)" : ""}`}
            />
          ))}
        </ol>
      </div>

      <div className="p-6">
        <AnimatePresence mode="wait" initial={false}>
          {step === "tier" ? (
            <motion.div key="tier" {...slide}>
              <p className="text-[15px] font-bold text-[var(--mm-navy)]">Choose a sponsorship</p>
              <div role="radiogroup" aria-label="Sponsorship tier" className="mt-3 grid gap-2 @2xl/site:grid-cols-2">
                {event.tiers.map((t, i) => {
                  const selected = i === tier;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setTier(i)}
                      className={`flex cursor-pointer items-center justify-between border-[1.5px] px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--mm-gold)]/60 ${
                        selected ? "border-[var(--mm-navy)] bg-[var(--mm-mist)]" : "border-[var(--mm-navy)]/20 bg-white hover:border-[var(--mm-navy)]/50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-[15px] font-semibold text-[var(--mm-navy)]">
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[var(--mm-navy)] ${selected ? "bg-[var(--mm-navy)]" : "bg-white"}`}>
                          {selected ? <Check className="h-3 w-3 text-white" strokeWidth={4} aria-hidden /> : null}
                        </span>
                        {t.name}
                      </span>
                      <span className={`${MM_DISPLAY} text-[26px] text-[var(--mm-navy)]`}>{t.amount}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex justify-end gap-3">
                <MmButton tone="outline" className="!h-11" onClick={onClose}>
                  Cancel
                </MmButton>
                <MmButton tone="navy" className="!h-11" onClick={() => setStep("details")}>
                  Continue
                  <ArrowRight className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                </MmButton>
              </div>
            </motion.div>
          ) : step === "details" ? (
            <motion.form
              key="details"
              {...slide}
              onSubmit={(e) => {
                e.preventDefault();
                setStep("done");
              }}
            >
              <p className="text-[15px] font-bold text-[var(--mm-navy)]">
                {picked.name} sponsor · {picked.amount}
              </p>
              <div className="mt-3 grid gap-5 @2xl/site:grid-cols-2">
                <input className={FIELD} placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
                <input className={FIELD} placeholder="Business (for the sign)" aria-label="Business name" value={business} onChange={(e) => setBusiness(e.target.value)} />
                <input className={`${FIELD} @2xl/site:col-span-2`} type="email" placeholder="Email for your receipt" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <p className="mt-4 text-[12.5px] text-[var(--mm-soft)]">Mr. Dee will reach out about your logo and sign. Pay by PayPal or check.</p>
              <div className="mt-5 flex justify-between gap-3">
                <MmButton tone="outline" className="!h-11" onClick={() => setStep("tier")}>
                  <ArrowLeft className="h-4 w-4" strokeWidth={2.6} aria-hidden />
                  Back
                </MmButton>
                <MmButton type="submit" tone="navy" className="!h-11">
                  Sign up as a sponsor
                </MmButton>
              </div>
            </motion.form>
          ) : (
            <motion.div
              key="done"
              className="py-4 text-center"
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: MM_EASE }}
            >
              <motion.span
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--mm-gold)]"
                initial={reduce ? false : { rotate: -20, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 14 }}
              >
                <PartyPopper className="h-8 w-8 text-[var(--mm-navy-deep)]" strokeWidth={2} aria-hidden />
              </motion.span>
              <p className={`${MM_DISPLAY} mt-4 text-[40px] text-[var(--mm-navy)]`}>Thank you{name ? `, ${name.split(" ")[0]}` : ""}!</p>
              <p className={`${MM_BODY} mx-auto mt-2 max-w-[420px] !text-[15px]`}>
                You&apos;re a {picked.name} sponsor of the {event.name}
                {business ? ` for ${business}` : ""}. A receipt is on its way{email ? ` to ${email}` : ""}.
              </p>
              <MmButton tone="outline" className="mt-5 !h-11" onClick={onClose}>
                Done
              </MmButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/** Give: Sponsor a Student levels, the report's three ways to give, then the fundraisers with a sponsor sign-up for each. */
export default function MicahGivePage({ api }: { api: WebsiteMainApi }) {
  const [open, setOpen] = useState<Fundraiser["key"] | null>(null);

  const openSheet = (key: Fundraiser["key"]) => {
    setOpen(key);
    // Let the sheet mount, then bring it into view inside the site's own scroller.
    window.setTimeout(() => api.scrollToSection(`sponsor-${key}`), 80);
  };

  return (
    <>
      <MicahPageHeader copy={GIVE.header} page="07" {...pageHeaderProps(api)} />

      <section className="bg-[var(--mm-paper)] pb-20 @3xl/site:pb-28">
        <div className={MM_CONTAINER}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <SectionHead title={`${GIVE.levelsHeading} ${GIVE.levelsAccent}`} />
            <p className="max-w-[420px] text-[14px] font-medium text-[var(--mm-soft)]">{GIVE.fundName}</p>
          </div>
          <GiftLevels />
        </div>
      </section>

      <ThreeWays />

      <section className={`bg-[var(--mm-mist)] ${MM_SECTION}`}>
        <div className={MM_CONTAINER}>
          <RunningHead page="09" />
          <SectionHead className="mt-10" eyebrow="Fundraisers" title={`${GIVE.fundraisersHeading} ${GIVE.fundraisersAccent}`} lead={GIVE.fundraisersLead} />
          <ul className="mt-12 grid gap-10">
            {GIVE.fundraisers.map((f, i) => (
              <Reveal as="li" key={f.key} delay={i * 0.06}>
                <article className="grid bg-white @4xl/site:grid-cols-[0.9fr_1.1fr]">
                  <div className="relative min-h-[240px]">
                    <div className="absolute inset-0">
                      <MatPhoto src={f.image} alt={f.imageAlt} className="h-full w-full !shadow-none" sizes="(min-width: 1024px) 480px, 90vw" />
                    </div>
                    <span className={`${MM_EYEBROW} absolute left-5 top-5 bg-[var(--mm-gold)] px-3 py-1.5 !text-[10.5px] text-[var(--mm-navy-deep)]`}>{f.when}</span>
                  </div>
                  <div className="p-6 @3xl/site:p-9">
                    <span className={`${MM_DISPLAY} text-[22px] text-[var(--mm-navy)]/70`}>0{i + 1}</span>
                    <h3 className={`${MM_DISPLAY} text-[clamp(2.4rem,4cqw,3.2rem)] text-[var(--mm-navy)]`}>{f.name}</h3>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--mm-soft)]">
                      <MapPin className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                      {f.where}
                    </p>
                    <p className={`${MM_BODY} mt-3 !text-[15px]`}>{f.blurb}</p>
                    <ul className="mt-5 grid grid-cols-2 gap-2 @3xl/site:grid-cols-3" aria-label="Sponsorship tiers">
                      {f.tiers.map((t) => (
                        <li key={t.name} className="bg-[var(--mm-mist)] px-3 py-2.5">
                          <span className={`${MM_EYEBROW} block !text-[9.5px] !tracking-[0.16em] text-[var(--mm-soft)]`}>{t.name}</span>
                          <span className={`${MM_DISPLAY} text-[24px] text-[var(--mm-navy)]`}>{t.amount}</span>
                        </li>
                      ))}
                    </ul>
                    {f.perks ? (
                      <ul className="mt-4 flex flex-wrap gap-4" aria-label="Sponsor benefits">
                        {f.perks.map((p, j) => {
                          const Icon = PERK_ICONS[j] ?? Megaphone;
                          return (
                            <li key={p} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--mm-soft)]">
                              <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
                              {p}
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                    <MmButton
                      tone={open === f.key ? "outline" : "navy"}
                      className="mt-7"
                      onClick={() => (open === f.key ? setOpen(null) : openSheet(f.key))}
                      aria-expanded={open === f.key}
                    >
                      <GoldSailboat className="h-5 w-4" />
                      {open === f.key ? "Close" : GIVE.sponsorCta}
                    </MmButton>
                  </div>
                </article>
                <div id={`sponsor-${f.key}`} className="scroll-mt-[96px]">
                  <AnimatePresence>{open === f.key ? <SponsorSheet key="sheet" event={f} onClose={() => setOpen(null)} /> : null}</AnimatePresence>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
