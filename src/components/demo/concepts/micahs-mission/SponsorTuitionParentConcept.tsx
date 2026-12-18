"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDays, CreditCard, Heart, Landmark, Lock, Send } from "lucide-react";
import { Tick } from "@/components/garden/ui";
import ParentGardenFrame from "@/components/school-parent/garden/ParentGardenFrame";
import ParentGardenPageHeader from "@/components/school-parent/garden/ParentGardenPageHeader";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { PORTAL_EASE, useCelebrate } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GChip,
  GKicker,
  G_FOCUS,
  G_INPUT,
  G_LABEL,
  gBtnOutlineSm,
  gBtnPop,
  gBtnPopSm,
  gLinkSm,
} from "@/components/school-parent/garden/ui";
import { BusyLabel } from "@/components/school-admin/garden/kit";
import { PORTAL_HOME_CONTAINER_CLASS } from "@/lib/portal-home/layout";
import { parentToast } from "@/lib/school-parent/parent-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptParentFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import { MICAH_SEMESTERS, SPONSORED_FAMILY, SPONSOR_DAY_CENTS, SPONSOR_SEMESTER, usd } from "./concept-fixtures";
import { MoneyTween } from "./parts";

const PROFILE = {
  email: SPONSORED_FAMILY.email,
  displayName: SPONSORED_FAMILY.guardianName,
  profilePhotoUrl: null,
};

type Method = "bank" | "card";
type ScriptFocus = "sponsor" | "note" | "pay" | null;

/**
 * Concept A, family side: the Billing page shows the sponsored semester as a split line
 * ("Covered by a Micah's Mission sponsor") and the family pays only the rest, by bank or
 * card. A gentle "You're sponsored" note lets them thank the sponsor through the school.
 */
export default function SponsorTuitionParentConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptParentFrame demoSlug={demoSlug} tab="billing" userProfile={PROFILE} testId="concept-sponsor-parent">
      {({ theme, shortName }) => <SponsorParentBody theme={theme} shortName={shortName} />}
    </ConceptParentFrame>
  );
}

function SponsorParentBody({ theme, shortName }: { theme: ParentThemeTokens; shortName: string }) {
  const reduce = useReducedMotion() === true;
  const family = SPONSORED_FAMILY;
  const balanceCents = family.semesterCents - family.sponsorCents;
  const [focus, setFocus] = useState<ScriptFocus>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<Method>("bank");
  const [payPhase, setPayPhase] = useState<"review" | "paying" | "paid">("review");
  const [paid, setPaid] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);
  const [thanksText, setThanksText] = useState("");
  const [thanksSending, setThanksSending] = useState(false);
  const [thanked, setThanked] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const [revealedOverride, setRevealed] = useState<boolean | null>(null);
  const { willPlay, interruptProps } = useConceptScript(
    "micahs-mission:sponsor-parent",
    useMemo(
      () => [
        { wait: 1000, run: () => setRevealed(true) },
        { wait: 200, run: () => setFocus("sponsor") },
        { wait: 1900, run: () => setFocus("note") },
        { wait: 2200, run: () => setFocus("pay") },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [],
    ),
    // willPlay never flips, so a click in the first second must still reveal.
    // Otherwise the bill stays at the full semester while the dialog charges the rest.
    { onStop: () => setRevealed(true) },
  );
  // The sponsor's share slides in on the first visit; otherwise it's already there.
  const revealed = revealedOverride ?? !willPlay;
  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");
  useCelebrate(paid, theme, "concept-micah-sponsor-paid");

  const pay = useCallback(() => {
    setPayPhase("paying");
    later(1100, () => {
      setPayPhase("paid");
      setPaid(true);
      parentToast.success("Payment received.", {
        id: "concept-sponsor-paid",
        description: `${SPONSOR_SEMESTER.label} is paid in full. Your receipt is on its way to ${family.email}.`,
      });
    });
  }, [family.email, later]);

  const sendThanks = useCallback(() => {
    setThanksSending(true);
    later(700, () => {
      setThanksSending(false);
      setThanksOpen(false);
      setThanked(true);
      parentToast.success("Your note is on its way.", {
        id: "concept-sponsor-note",
        description: "The school passes it to your sponsor, so names stay private.",
      });
    });
  }, [later]);

  const owed = paid ? 0 : revealed ? balanceCents : family.semesterCents;

  return (
    <div className="flex min-h-0 flex-1 flex-col" {...interruptProps}>
      <ParentGardenFrame theme={theme}>
        <div className={PORTAL_HOME_CONTAINER_CLASS}>
          <ParentGardenPageHeader
            kicker="Billing / tuition"
            title={
              <>
                Tuition for <span className="text-[var(--sf-clay)]">the {family.familyName} family</span>
              </>
            }
            subtitle={`2026–27 · ${family.student.firstName}, ${family.student.grade} · ${family.student.program}`}
          />

          <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
            <GCard
              index={1}
              kicker={`${SPONSOR_SEMESTER.label} semester · due ${SPONSOR_SEMESTER.due}`}
              title={paid ? "All paid. Thank you!" : "What you owe"}
              action={paid ? <GChip tone="success">Paid</GChip> : <GChip tone="warning">Due {SPONSOR_SEMESTER.due.replace(", 2027", "")}</GChip>}
              data-testid="concept-sponsor-parent-bill"
            >
              <dl className="m-0 flex flex-col gap-2.5 text-[15px]">
                <div className="flex justify-between gap-3">
                  <dt className="font-bold text-[var(--sf-ink)]/80">
                    {SPONSOR_SEMESTER.label} tuition · {family.student.firstName}
                  </dt>
                  <dd className="m-0 font-extrabold tabular-nums">{usd(family.semesterCents)}</dd>
                </div>
                <AnimatePresence initial={false}>
                  {revealed ? (
                    <motion.div
                      key="sponsor"
                      initial={reduce ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      transition={{ duration: 0.45, ease: PORTAL_EASE }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`flex items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-[var(--sf-forest)]/20 bg-[var(--sf-mint)] px-3 py-2.5 ${ring("sponsor")}`}
                        data-testid="concept-sponsor-parent-line"
                      >
                        <dt className="flex min-w-0 items-center gap-2 font-extrabold text-[var(--sf-forest)]">
                          <Heart className="h-4 w-4 shrink-0 fill-current" aria-hidden />
                          Covered by a {shortName} sponsor
                        </dt>
                        <dd className="m-0 font-extrabold tabular-nums text-[var(--sf-forest)]">−{usd(family.sponsorCents)}</dd>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                {paid ? (
                  <div className="flex justify-between gap-3">
                    <dt className="font-bold text-[var(--sf-ink)]/80">You paid · {method === "bank" ? family.bank : family.card}</dt>
                    <dd className="m-0 font-extrabold tabular-nums">−{usd(balanceCents)}</dd>
                  </div>
                ) : null}
                <div className="mt-1 flex items-end justify-between gap-3 border-t-[1.5px] border-dashed border-[var(--sf-ink)]/15 pt-3">
                  <dt className="text-[16px] font-extrabold text-[var(--sf-ink)]">{paid ? "Balance" : "Your balance"}</dt>
                  <dd className="sf-display m-0 text-[2.4rem] leading-none text-[var(--sf-ink)]" data-testid="concept-sponsor-parent-balance">
                    <MoneyTween cents={owed} />
                  </dd>
                </div>
              </dl>

              {paid ? (
                <div className="mt-5 flex items-center gap-3 rounded-[16px] bg-[var(--sf-mint)] px-4 py-3">
                  <Tick className="h-7 w-7 shrink-0" />
                  <p className="m-0 text-[14px] font-bold text-[var(--sf-ink)]/85">
                    {SPONSOR_SEMESTER.label} is paid in full. Next up: Summer 2027, {usd(MICAH_SEMESTERS[2].cents)} due {MICAH_SEMESTERS[2].due}.
                  </p>
                </div>
              ) : (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className={`${gBtnPop} ${ring("pay")}`}
                    onClick={() => {
                      setPayPhase("review");
                      setPayOpen(true);
                    }}
                    data-testid="concept-sponsor-parent-pay"
                  >
                    Pay {usd(owed)}
                  </button>
                  <span className="text-[13px] font-semibold text-[var(--sf-soft)]">Bank or card · you only pay your share</span>
                </div>
              )}
            </GCard>

            <div className="flex min-w-0 flex-col gap-5">
              <section
                className={`relative rounded-[24px] border-[1.5px] border-[#5b8fc7]/25 bg-[var(--sf-sky)] p-5 shadow-[0_3px_0_0_rgba(43,36,29,0.08)] ${ring("note")}`}
                aria-labelledby="concept-sponsored-note"
                data-testid="concept-sponsor-parent-note"
              >
                <span aria-hidden className="absolute left-1/2 top-0 h-3.5 w-14 -translate-x-1/2 -translate-y-1/2 rotate-2 rounded-sm bg-white/75" />
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[var(--sf-clay-deep)] ring-2 ring-[var(--sf-ink)]">
                    <Heart className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="concept-sponsored-note" className="sf-display m-0 text-[1.35rem] leading-tight text-[var(--sf-ink)]">
                      You’re sponsored this spring
                    </h2>
                    <p className="m-0 mt-1.5 text-[14px] font-semibold leading-relaxed text-[var(--sf-ink)]/80">
                      Someone in the {shortName} community gave toward {family.student.firstName}’s {SPONSOR_SEMESTER.label} semester.
                      There’s nothing you need to do for their part.
                    </p>
                    {thanked ? (
                      <p className="m-0 mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-extrabold text-[var(--sf-forest)]">
                        <Tick className="h-5 w-5" /> Thank-you note sent
                      </p>
                    ) : (
                      <button type="button" className={`${gLinkSm} mt-3`} onClick={() => setThanksOpen(true)} data-testid="concept-sponsor-parent-thank">
                        Say thank you
                      </button>
                    )}
                  </div>
                </div>
              </section>

              <GCard index={2} kicker="2026–27" title="Your semesters">
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {MICAH_SEMESTERS.map((semester) => {
                    const isSpring = semester.id === SPONSOR_SEMESTER.id;
                    const isFall = semester.id === "fall-2026";
                    const done = isFall || (isSpring && paid);
                    return (
                      <li key={semester.id} className="flex items-center gap-3 rounded-[14px] bg-[var(--sf-paper)] px-3 py-2.5">
                        {done ? (
                          <Tick className="h-6 w-6 shrink-0" />
                        ) : (
                          <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[var(--sf-ink)]/25 bg-white">
                            <CalendarDays className="h-3 w-3 text-[var(--sf-ink)]/50" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14.5px] font-extrabold text-[var(--sf-ink)]">{semester.label}</span>
                          <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                            {isFall
                              ? "Paid Aug 4"
                              : isSpring
                                ? revealed
                                  ? `${usd(family.sponsorCents)} sponsored · ${paid ? "paid" : `${usd(balanceCents)} due ${semester.due.replace(", 2027", "")}`}`
                                  : `Due ${semester.due.replace(", 2027", "")}`
                                : `Due ${semester.due.replace(", 2027", "")}`}
                          </span>
                        </span>
                        <span className="text-[14px] font-extrabold tabular-nums text-[var(--sf-ink)]">{usd(semester.cents)}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="m-0 mt-3 text-[12.5px] font-semibold text-[var(--sf-soft)] tabular-nums">
                  {usd(MICAH_SEMESTERS.reduce((sum, s) => sum + s.cents, 0))} for the year · {usd(family.sponsorCents)} from a sponsor (
                  {family.sponsorCents / SPONSOR_DAY_CENTS} school days)
                </p>
              </GCard>
            </div>
          </div>
        </div>
      </ParentGardenFrame>

      <GDialog
        theme={theme}
        open={payOpen}
        onClose={() => setPayOpen(false)}
        closeDisabled={payPhase === "paying"}
        size="lg"
        title={payPhase === "paid" ? "Payment sent" : `Pay ${usd(balanceCents)} for ${SPONSOR_SEMESTER.label}`}
        description={payPhase === "paid" ? undefined : "Your sponsor's share is already taken off."}
        data-testid="concept-sponsor-parent-pay-dialog"
        footer={
          payPhase === "paid" ? (
            <div className="flex justify-end">
              <button type="button" className={gBtnPopSm} onClick={() => setPayOpen(false)}>
                Done
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                <Lock className="h-3.5 w-3.5" aria-hidden /> Paid securely through Stripe
              </span>
              <div className="flex gap-2">
                <button type="button" className={gBtnOutlineSm} onClick={() => setPayOpen(false)} disabled={payPhase === "paying"}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={gBtnPopSm}
                  onClick={pay}
                  disabled={payPhase === "paying"}
                  aria-busy={payPhase === "paying" || undefined}
                  data-testid="concept-sponsor-parent-confirm"
                >
                  <BusyLabel busy={payPhase === "paying"} busyLabel="Paying…">
                    Pay {usd(balanceCents, { cents: true })}
                  </BusyLabel>
                </button>
              </div>
            </div>
          )
        }
      >
        {payPhase === "paid" ? (
          <div className="flex flex-col items-start gap-3">
            <Tick className="h-12 w-12" />
            <p className="m-0 text-[16px] font-extrabold text-[var(--sf-ink)]">
              {usd(balanceCents, { cents: true })} paid from {method === "bank" ? family.bank : family.card}.
            </p>
            <p className="m-0 text-[14px] font-semibold text-[var(--sf-soft)]">
              {SPONSOR_SEMESTER.label} is paid in full. We emailed a receipt to {family.email}.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div role="radiogroup" aria-label="Pay with" className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  { id: "bank", icon: Landmark, label: "Bank account", meta: family.bank },
                  { id: "card", icon: CreditCard, label: "Card", meta: family.card },
                ] as const
              ).map((option) => {
                const on = method === option.id;
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMethod(option.id)}
                    className={`flex items-center gap-3 rounded-[16px] border-[1.5px] px-4 py-3 text-left transition-all ${
                      on ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)] shadow-[0_2px_0_0_var(--sf-ink)]" : "border-[var(--sf-ink)]/15 bg-white hover:border-[var(--sf-ink)]/35"
                    } ${G_FOCUS}`}
                  >
                    <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-[var(--sf-clay)] text-white" : "bg-[var(--sf-ink)]/[0.06] text-[var(--sf-ink)]/70"}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">{option.label}</span>
                      <span className="block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">{option.meta}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="rounded-[16px] bg-[var(--sf-paper)] px-4 py-3">
              <GKicker>Summary</GKicker>
              <dl className="m-0 mt-2 flex flex-col gap-1.5 text-[14px]">
                <div className="flex justify-between">
                  <dt className="font-bold text-[var(--sf-ink)]/80">{SPONSOR_SEMESTER.label} tuition</dt>
                  <dd className="m-0 font-extrabold tabular-nums">{usd(family.semesterCents)}</dd>
                </div>
                <div className="flex justify-between text-[var(--sf-forest)]">
                  <dt className="font-bold">Sponsor</dt>
                  <dd className="m-0 font-extrabold tabular-nums">−{usd(family.sponsorCents)}</dd>
                </div>
                <div className="flex justify-between border-t-[1.5px] border-dashed border-[var(--sf-ink)]/15 pt-1.5">
                  <dt className="font-extrabold">Today</dt>
                  <dd className="m-0 font-extrabold tabular-nums">{usd(balanceCents, { cents: true })}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </GDialog>

      <GDialog
        theme={theme}
        open={thanksOpen}
        onClose={() => setThanksOpen(false)}
        closeDisabled={thanksSending}
        size="md"
        title="Thank your sponsor"
        description="The school passes your note on, so names stay private both ways."
        data-testid="concept-sponsor-parent-thanks-dialog"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className={gBtnOutlineSm} onClick={() => setThanksOpen(false)} disabled={thanksSending}>
              Cancel
            </button>
            <button
              type="button"
              className={gBtnPopSm}
              onClick={sendThanks}
              disabled={thanksSending || thanksText.trim().length === 0}
              aria-busy={thanksSending || undefined}
            >
              <BusyLabel busy={thanksSending} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                Send note
              </BusyLabel>
            </button>
          </div>
        }
      >
        <label htmlFor="concept-sponsor-thanks-text" className={G_LABEL}>
          Your note
        </label>
        <textarea
          id="concept-sponsor-thanks-text"
          rows={4}
          value={thanksText}
          onChange={(event) => setThanksText(event.target.value)}
          placeholder={`Thank you for helping ${family.student.firstName} stay at ${shortName} this spring…`}
          className={`${G_INPUT} resize-none`}
        />
      </GDialog>
    </div>
  );
}
