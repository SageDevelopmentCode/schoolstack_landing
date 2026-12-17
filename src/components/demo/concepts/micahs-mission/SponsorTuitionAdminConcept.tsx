"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HandHeart, Heart, Mail, Send, Sparkles } from "lucide-react";
import { Tick } from "@/components/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  BusyLabel,
  GardenField,
  GardenFilterChips,
  GardenNotice,
  GardenSelect,
  GardenSwitch,
  ROW_INTERACTIVE,
  useGardenFieldId,
} from "@/components/school-admin/garden/kit";
import { GardenAvatar, GardenFacts } from "@/components/school-admin/garden/blocks";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import {
  GCard,
  GChip,
  GKicker,
  G_FOCUS,
  G_TOGGLE,
  G_TOGGLE_OFF,
  G_TOGGLE_ON,
  gBtnButterSm,
  gBtnOutlineSm,
  gBtnPopSm,
} from "@/components/school-parent/garden/ui";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import {
  SPONSOR_DAY_CENTS,
  SPONSOR_FUND,
  SPONSOR_MONTH_CENTS,
  SPONSOR_RECENT_GIFTS,
  SPONSOR_SEMESTER,
  SPONSOR_SOURCES,
  SPONSOR_STUDENTS,
  sponsorStatus,
  usd,
  type SponsorSourceId,
  type SponsorStudent,
} from "./concept-fixtures";
import { EmailPreview, MoneyTween } from "./parts";

const STATUS_CHIP = {
  needs: { tone: "warning", label: "Needs a sponsor" },
  partial: { tone: "info", label: "Partly sponsored" },
  sponsored: { tone: "success", label: "Sponsored" },
} as const;

type Filter = "all" | "needs" | "partial" | "sponsored";
type ScriptFocus = "row" | "preset" | "source" | "preview" | "apply" | "thanks" | null;

/**
 * Concept A, admin side: "Sponsor a Student" under Tuition. The fund's balance, students
 * whose families asked for help, and a drawer that applies a sponsor gift straight to a
 * family's semester bill (full or partial, named or anonymous), with a preview of what the
 * family will see and a thank-you email to the sponsor.
 */
export default function SponsorTuitionAdminConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="my_school" subtab="tuition" testId="concept-sponsor-admin">
      {({ theme, schoolName, shortName }) => <SponsorAdminBody theme={theme} schoolName={schoolName} shortName={shortName} />}
    </ConceptAdminFrame>
  );
}

function SponsorAdminBody({
  theme,
  schoolName,
  shortName,
}: {
  theme: ParentThemeTokens;
  schoolName: string;
  shortName: string;
}) {
  const [students, setStudents] = useState<SponsorStudent[]>(SPONSOR_STUDENTS);
  const [givenCents, setGivenCents] = useState<number>(SPONSOR_FUND.givenCents);
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [amount, setAmount] = useState(0);
  const [source, setSource] = useState<SponsorSourceId>("anonymous");
  const [showName, setShowName] = useState(false);
  const [phase, setPhase] = useState<"edit" | "saving" | "done">("edit");
  const [flashId, setFlashId] = useState<string | null>(null);
  const [thanksOpen, setThanksOpen] = useState(false);
  const [sendingThanks, setSendingThanks] = useState(false);
  const [appliedGiftCents, setAppliedGiftCents] = useState(0);
  const [focus, setFocus] = useState<ScriptFocus>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const availableCents = SPONSOR_FUND.raisedCents - givenCents;
  const student = students.find((s) => s.id === openId) ?? null;
  const roomCents = student ? SPONSOR_SEMESTER.cents - student.sponsoredCents : 0;
  const amountError =
    student && phase === "edit"
      ? amount > availableCents
        ? `Only ${usd(availableCents)} is left in the fund.`
        : amount > roomCents
          ? `${student.firstName}'s semester has ${usd(roomCents)} left to cover.`
          : null
      : null;
  const sourceMeta = SPONSOR_SOURCES.find((s) => s.id === source) ?? SPONSOR_SOURCES[0];

  const counts = useMemo(() => {
    const c = { needs: 0, partial: 0, sponsored: 0 };
    for (const s of students) c[sponsorStatus(s)] += 1;
    return c;
  }, [students]);
  const waitingCents = students.reduce((sum, s) => sum + Math.max(0, s.requestedCents - s.sponsoredCents), 0);
  const visible = filter === "all" ? students : students.filter((s) => sponsorStatus(s) === filter);
  const next = students.find((s) => sponsorStatus(s) === "needs");

  const openStudent = useCallback(
    (id: string, startAmount?: number) => {
      const target = students.find((s) => s.id === id);
      if (!target) return;
      setOpenId(id);
      setPhase("edit");
      setSource("anonymous");
      setShowName(false);
      setAppliedGiftCents(0);
      setAmount(startAmount ?? Math.max(0, target.requestedCents - target.sponsoredCents));
    },
    [students],
  );

  const apply = useCallback(() => {
    if (!student || amount <= 0 || amountError) return;
    setPhase("saving");
    const id = student.id;
    const given = amount;
    later(750, () => {
      setStudents((list) => list.map((s) => (s.id === id ? { ...s, sponsoredCents: s.sponsoredCents + given } : s)));
      setAppliedGiftCents(given);
      setGivenCents((g) => g + given);
      setPhase("done");
      setFlashId(id);
      later(1800, () => setFlashId(null));
      const left = SPONSOR_FUND.raisedCents - givenCents - given;
      const full = student.sponsoredCents + given >= student.requestedCents;
      adminToast.success(full ? `${student.firstName} ${student.lastName} is sponsored.` : `${usd(given)} sponsored for ${student.firstName} ${student.lastName}.`, {
        id: "concept-sponsor-applied",
        description: `${usd(given)} comes off the ${student.family}'s Spring bill. ${usd(left)} is left in the fund.`,
      });
    });
  }, [amount, amountError, givenCents, later, student]);

  const sendThanks = useCallback(() => {
    setSendingThanks(true);
    later(650, () => {
      setSendingThanks(false);
      setThanksOpen(false);
      adminToast.success(`Thank-you sent to ${sourceMeta.id === "anonymous" ? "the Dec 12 donor" : sourceMeta.label}.`, {
        id: "concept-sponsor-thanks",
        description: "It names the program and grade, never the student.",
      });
    });
  }, [later, sourceMeta]);

  const { interruptProps } = useConceptScript(
    "micahs-mission:sponsor-admin",
    useMemo(
      () => [
        { wait: 1100, run: () => setFocus("row") },
        { wait: 900, run: () => openStudent("josiah-carter", 0) },
        { wait: 700, run: () => setFocus("preset") },
        { wait: 300, run: () => setAmount(SPONSOR_MONTH_CENTS) },
        { wait: 350, run: () => setAmount(200_000) },
        { wait: 350, run: () => setAmount(300_000) },
        { wait: 900, run: () => setFocus("source") },
        { wait: 1000, run: () => setFocus("preview") },
        { wait: 1500, run: () => setFocus("apply") },
        { wait: 700, run: () => setFocus(null) },
        { wait: 0, run: () => document.querySelector<HTMLButtonElement>("[data-concept-apply]")?.click() },
        { wait: 1900, run: () => setFocus("thanks") },
        { wait: 2400, run: () => setFocus(null) },
      ],
      [openStudent],
    ),
  );

  const amountId = useGardenFieldId("sponsor-amount");
  const sourceId = useGardenFieldId("sponsor-source");
  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");
  const days = Math.floor(amount / SPONSOR_DAY_CENTS);
  const presets = [
    { label: "1 day", cents: SPONSOR_DAY_CENTS },
    { label: "1 week", cents: SPONSOR_DAY_CENTS * 5 },
    { label: "1 month", cents: SPONSOR_MONTH_CENTS },
    ...(student && student.requestedCents - student.sponsoredCents > 0
      ? [{ label: "Their request", cents: student.requestedCents - student.sponsoredCents }]
      : []),
    { label: "Full semester", cents: roomCents },
  ];
  const youPay = SPONSOR_SEMESTER.cents - (student?.sponsoredCents ?? 0) - (phase === "done" ? 0 : amount);

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-sponsor-admin-page">
        <AdminGardenPageHeader
          kicker={<>Tuition · Sponsor a Student</>}
          title={
            <>
              Sponsor a <span className="text-[var(--sf-clay)]">Student</span>
            </>
          }
          subtitle={
            <span className="tabular-nums">
              {counts.needs} {counts.needs === 1 ? "student is" : "students are"} waiting on a sponsor ·{" "}
              {usd(availableCents)} ready to give · {SPONSOR_SEMESTER.label} semester
            </span>
          }
        />

        <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div className="flex min-w-0 flex-col gap-5">
            {next ? (
              <button
                type="button"
                onClick={() => openStudent(next.id)}
                className={`group flex w-full flex-col items-start gap-3 rounded-[22px] border-2 border-[var(--sf-ink)] bg-[var(--sf-clay)] px-5 py-4 text-left text-white shadow-[0_4px_0_0_var(--sf-ink)] transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between ${G_FOCUS}`}
                data-testid="concept-sponsor-next"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span aria-hidden className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] text-[var(--sf-ink)]">
                    <HandHeart className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/75">Next to sponsor</span>
                    <span className="mt-0.5 block text-[16px] font-extrabold">
                      {next.firstName} {next.lastName} asked for {usd(next.requestedCents - next.sponsoredCents)} toward {SPONSOR_SEMESTER.label}
                    </span>
                    <span className="block text-[13px] font-semibold text-white/80">
                      {next.grade} · {next.program} · due {SPONSOR_SEMESTER.due}
                    </span>
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[var(--sf-ink)] bg-white px-4 py-2.5 text-sm font-extrabold text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]">
                  Sponsor {next.firstName}
                </span>
              </button>
            ) : (
              <GardenNotice tone="success" title="Every request this semester has a sponsor.">
                New requests from families show up here.
              </GardenNotice>
            )}

            <GCard
              index={1}
              kicker={`${SPONSOR_SEMESTER.label} semester`}
              title="Families who asked for help"
              action={
                <span className="text-[13px] font-extrabold tabular-nums text-[var(--sf-soft)]">
                  {usd(waitingCents)} still needed
                </span>
              }
            >
              <GardenFilterChips
                ariaLabel="Filter by sponsorship"
                value={filter}
                onChange={(key) => setFilter(key as Filter)}
                className="mb-3"
                options={[
                  { key: "all", label: "All", count: students.length },
                  ...(counts.needs ? [{ key: "needs", label: "Needs a sponsor", count: counts.needs }] : []),
                  ...(counts.partial ? [{ key: "partial", label: "Partly", count: counts.partial }] : []),
                  ...(counts.sponsored ? [{ key: "sponsored", label: "Sponsored", count: counts.sponsored }] : []),
                ]}
              />
              <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="concept-sponsor-list">
                {visible.map((s) => {
                  const status = sponsorStatus(s);
                  const pct = Math.min(100, Math.round((s.sponsoredCents / s.requestedCents) * 100));
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => openStudent(s.id)}
                        className={`${ROW_INTERACTIVE} ${flashId === s.id ? "bg-[var(--sf-mint)]" : ""} ${
                          s.id === "josiah-carter" ? ring("row") : ""
                        }`}
                        data-testid={`concept-sponsor-row-${s.id}`}
                      >
                        <GardenAvatar name={`${s.firstName} ${s.lastName}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-extrabold text-[var(--sf-ink)]">
                            {s.firstName} {s.lastName}
                          </span>
                          <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                            {s.grade} · {s.program}
                          </span>
                        </span>
                        <span className="hidden w-32 shrink-0 xl:block">
                          <span className="mt-1 block h-2 overflow-hidden rounded-full border-[1.5px] border-[var(--sf-ink)]/70 bg-white">
                            <span
                              className={`block h-full transition-[width] duration-700 ${status === "sponsored" ? "bg-[var(--sf-forest)]" : "bg-[var(--sf-clay)]"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <GChip tone={STATUS_CHIP[status].tone}>
                            {status === "sponsored" ? <Heart className="h-3 w-3" aria-hidden /> : null}
                            {STATUS_CHIP[status].label}
                          </GChip>
                          <span className="text-[12px] font-extrabold tabular-nums text-[var(--sf-soft)]">
                            {usd(s.sponsoredCents)} of {usd(s.requestedCents)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
                {visible.length === 0 ? (
                  <li className="px-3 py-4 text-[13.5px] font-semibold text-[var(--sf-soft)]">
                    No students match this filter.{" "}
                    <button type="button" className="font-extrabold text-[var(--sf-clay-deep)] underline" onClick={() => setFilter("all")}>
                      Show everyone
                    </button>
                  </li>
                ) : null}
              </ul>
            </GCard>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <GCard index={2} tone="dark" kicker="Sponsor a Student fund · 2026–27" title="Ready to give">
              <p className="sf-display m-0 text-[2.8rem] leading-none text-white" data-testid="concept-sponsor-available">
                <MoneyTween cents={availableCents} />
              </p>
              <p className="m-0 mt-1 text-[13px] font-semibold text-white/75">
                {usd(SPONSOR_DAY_CENTS)} covers a day · {usd(SPONSOR_MONTH_CENTS)} covers a month
              </p>
              <div
                className="mt-4 flex h-3 overflow-hidden rounded-full bg-white/15"
                role="img"
                aria-label={`${usd(givenCents)} given to families, ${usd(availableCents)} ready to give`}
              >
                <span className="h-full bg-[var(--sf-butter)] transition-[width] duration-700" style={{ width: `${(givenCents / SPONSOR_FUND.raisedCents) * 100}%` }} />
              </div>
              <dl className="m-0 mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "Raised", value: <MoneyTween cents={SPONSOR_FUND.raisedCents} /> },
                  { label: "Given", value: <MoneyTween cents={givenCents} /> },
                  { label: "Donors", value: SPONSOR_FUND.donorCount },
                ].map((item) => (
                  <div key={item.label} className="rounded-[14px] bg-white/10 px-3 py-2">
                    <dt className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/65">{item.label}</dt>
                    <dd className="m-0 mt-0.5 text-[16px] font-extrabold tabular-nums text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className={`${gBtnButterSm} mt-4 self-start`} onClick={() => adminToast.info("Gift log is part of this concept.", { description: "Gifts from your PayPal giving page and checks you log would list here." })}>
                Log a gift
              </button>
            </GCard>

            <GCard index={3} kicker="Recent gifts" title="Thank you, sponsors">
              <ul className="m-0 flex list-none flex-col divide-y-[1.5px] divide-dashed divide-[var(--sf-ink)]/10 p-0">
                {SPONSOR_RECENT_GIFTS.map((gift) => (
                  <li key={gift.id} className="flex items-center gap-3 py-2.5">
                    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sf-peach)] text-[var(--sf-clay-deep)]">
                      <Heart className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-extrabold text-[var(--sf-ink)]">{gift.name}</span>
                      <span className="block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">
                        {gift.note} · {gift.when}
                      </span>
                    </span>
                    <span className="text-[14px] font-extrabold tabular-nums text-[var(--sf-ink)]">{usd(gift.cents)}</span>
                  </li>
                ))}
              </ul>
            </GCard>
          </div>
        </div>
      </AdminGardenPage>

      <GSidePanel
        theme={theme}
        open={Boolean(student)}
        onClose={() => {
          if (phase !== "saving") setOpenId(null);
        }}
        size="xl"
        testId="concept-sponsor-panel"
        panelId="concept-sponsor-panel"
        kicker={`${SPONSOR_SEMESTER.label} semester · due ${SPONSOR_SEMESTER.due}`}
        title={student ? `Sponsor ${student.firstName} ${student.lastName}` : "Sponsor a student"}
        subtitle={student ? `${student.grade} · ${student.program} · ${student.family}` : undefined}
        headerAside={student ? <GChip tone={STATUS_CHIP[sponsorStatus(student)].tone}>{STATUS_CHIP[sponsorStatus(student)].label}</GChip> : null}
        footer={
          student ? (
            phase === "done" ? (
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className={gBtnOutlineSm} onClick={() => setOpenId(null)}>
                  Done
                </button>
                <button
                  type="button"
                  className={`${gBtnPopSm} ${ring("thanks")}`}
                  onClick={() => setThanksOpen(true)}
                  data-testid="concept-sponsor-thanks"
                >
                  <Mail className="h-4 w-4" aria-hidden />
                  Send thank-you to sponsor
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button type="button" className={gBtnOutlineSm} onClick={() => setOpenId(null)} disabled={phase === "saving"}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={`${gBtnPopSm} ${ring("apply")}`}
                  onClick={apply}
                  disabled={phase === "saving" || amount <= 0 || Boolean(amountError)}
                  aria-busy={phase === "saving" || undefined}
                  data-concept-apply
                  data-testid="concept-sponsor-apply"
                >
                  <BusyLabel busy={phase === "saving"} busyLabel="Applying…" icon={<HandHeart className="h-4 w-4" aria-hidden />}>
                    Apply sponsorship
                  </BusyLabel>
                </button>
              </div>
            )
          ) : null
        }
      >
        {student && phase === "done" ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3 rounded-[18px] border-[1.5px] border-[var(--sf-forest)]/25 bg-[var(--sf-mint)] p-4">
              <Tick className="h-8 w-8 shrink-0" />
              <div>
                <p className="m-0 text-[16px] font-extrabold text-[var(--sf-ink)]">
                  {student.firstName}’s {SPONSOR_SEMESTER.label} bill is updated
                </p>
                <p className="m-0 mt-1 text-[13.5px] font-semibold text-[var(--sf-ink)]/75">
                  The {student.family} now sees the sponsor’s share on their Billing page and pays only the rest.
                </p>
              </div>
            </div>
            <GardenFacts
              items={[
                { label: "Sponsored", value: usd(student.sponsoredCents) },
                { label: "Family pays", value: usd(SPONSOR_SEMESTER.cents - student.sponsoredCents) },
                { label: "Credited to", value: sourceMeta.label },
                { label: "Family sees", value: showName && source !== "anonymous" ? sourceMeta.label : "A Micah's Mission sponsor" },
              ]}
            />
            <GardenNotice tone="info" icon={Sparkles}>
              A thank-you tells the sponsor what their gift did, by program and grade, without naming the child.
            </GardenNotice>
          </div>
        ) : student ? (
          <div className="flex flex-col gap-6">
            <section aria-label="Sponsorship amount">
              <GardenField
                id={amountId}
                label="How much will the sponsor cover?"
                error={amountError}
                hint={`${usd(roomCents)} of the ${usd(SPONSOR_SEMESTER.cents)} semester is open · ${usd(availableCents)} in the fund`}
              >
                <div className="flex items-end justify-between gap-3">
                  <p className="sf-display m-0 text-[2.6rem] leading-none text-[var(--sf-ink)]">
                    <MoneyTween cents={amount} />
                  </p>
                  <p className="m-0 pb-1 text-[13px] font-extrabold tabular-nums text-[var(--sf-soft)]">
                    {days} school {days === 1 ? "day" : "days"} at {usd(SPONSOR_DAY_CENTS)}
                  </p>
                </div>
                <input
                  id={amountId}
                  type="range"
                  min={0}
                  max={roomCents}
                  step={SPONSOR_DAY_CENTS}
                  value={Math.min(amount, roomCents)}
                  onChange={(event) => setAmount(Number(event.target.value))}
                  className="mt-3 w-full cursor-pointer accent-[var(--sf-clay)]"
                  aria-valuetext={usd(amount)}
                  data-garden-skip
                  data-testid="concept-sponsor-slider"
                />
              </GardenField>
              <div className={`mt-3 flex flex-wrap gap-1.5 rounded-full ${ring("preset")}`} role="group" aria-label="Giving levels">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAmount(preset.cents)}
                    aria-pressed={amount === preset.cents}
                    className={`${G_TOGGLE} ${amount === preset.cents ? G_TOGGLE_ON : G_TOGGLE_OFF} ${G_FOCUS}`}
                  >
                    {preset.label} · {usd(preset.cents)}
                  </button>
                ))}
              </div>
            </section>

            <section aria-label="Sponsor" className={`flex flex-col gap-3 rounded-[16px] ${ring("source")}`}>
              <GardenField id={sourceId} label="Credit it to">
                <GardenSelect
                  id={sourceId}
                  value={source}
                  onChange={(value) => {
                    setSource(value as SponsorSourceId);
                    if (value === "anonymous") setShowName(false);
                  }}
                  options={SPONSOR_SOURCES.map((s) => ({ value: s.id, label: s.label }))}
                />
              </GardenField>
              <GardenSwitch
                checked={showName}
                onChange={setShowName}
                disabled={source === "anonymous"}
                label="Show the sponsor's name to the family"
                description={source === "anonymous" ? "This gift is anonymous, so the family sees “a Micah's Mission sponsor”." : "Off: the family sees “a Micah's Mission sponsor”."}
              />
            </section>

            <section
              aria-label="What the family will see"
              className={`rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-4 ${ring("preview")}`}
              data-testid="concept-sponsor-bill-preview"
            >
              <GKicker>What the {student.family} will see</GKicker>
              <dl className="m-0 mt-3 flex flex-col gap-2 text-[14px]">
                <div className="flex justify-between gap-3">
                  <dt className="font-bold text-[var(--sf-ink)]/80">{SPONSOR_SEMESTER.label} semester</dt>
                  <dd className="m-0 font-extrabold tabular-nums">{usd(SPONSOR_SEMESTER.cents)}</dd>
                </div>
                {student.sponsoredCents > 0 ? (
                  <div className="flex justify-between gap-3">
                    <dt className="font-bold text-[var(--sf-forest)]">Sponsor (already applied)</dt>
                    <dd className="m-0 font-extrabold tabular-nums text-[var(--sf-forest)]">−{usd(student.sponsoredCents)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3 rounded-[10px] bg-[var(--sf-mint)] px-2 py-1.5">
                  <dt className="flex items-center gap-1.5 font-extrabold text-[var(--sf-forest)]">
                    <Heart className="h-3.5 w-3.5" aria-hidden />
                    {showName && source !== "anonymous" ? `Covered by ${sourceMeta.label}` : "Covered by a Micah's Mission sponsor"}
                  </dt>
                  <dd className="m-0 font-extrabold tabular-nums text-[var(--sf-forest)]">−{usd(amount)}</dd>
                </div>
                <div className="mt-1 flex justify-between gap-3 border-t-[1.5px] border-dashed border-[var(--sf-ink)]/15 pt-2.5">
                  <dt className="text-[15px] font-extrabold text-[var(--sf-ink)]">They pay</dt>
                  <dd className="sf-display m-0 text-[1.5rem] leading-none text-[var(--sf-ink)]">
                    <MoneyTween cents={Math.max(0, youPay)} />
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        ) : null}
      </GSidePanel>

      <GDialog
        theme={theme}
        open={thanksOpen}
        onClose={() => setThanksOpen(false)}
        closeDisabled={sendingThanks}
        size="lg"
        title="Thank your sponsor"
        description="Preview the email before it goes out."
        data-testid="concept-sponsor-thanks-dialog"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={gBtnOutlineSm} onClick={() => setThanksOpen(false)} disabled={sendingThanks}>
              Not now
            </button>
            <button type="button" className={gBtnPopSm} onClick={sendThanks} disabled={sendingThanks} aria-busy={sendingThanks || undefined}>
              <BusyLabel busy={sendingThanks} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                Send thank-you
              </BusyLabel>
            </button>
          </div>
        }
      >
        {student ? (
          <EmailPreview
            from={`${schoolName} <info@micahsmissionschool.org>`}
            to={sourceMeta.email ?? "The Dec 12 donor (address kept private)"}
            subject="Your gift is in a classroom this spring"
          >
            <p className="m-0">{sourceMeta.id === "anonymous" ? "Dear friend," : `Dear ${sourceMeta.label.replace(/^The /, "")},`}</p>
            <p className="m-0">
              Thank you for giving to Sponsor a Student. Your gift of {usd(appliedGiftCents)} covers{" "}
              {Math.floor(appliedGiftCents / SPONSOR_DAY_CENTS)} school days this {SPONSOR_SEMESTER.label} semester for a{" "}
              {student.grade} student in our {student.program}.
            </p>
            <p className="m-0">
              Because of you, a family that asked for help can say yes to another semester with us.
            </p>
            <p className="m-0">With gratitude,<br />The {shortName} team</p>
          </EmailPreview>
        ) : null}
      </GDialog>
    </div>
  );
}
