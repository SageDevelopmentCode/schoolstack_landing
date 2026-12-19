"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Flag,
  Globe,
  Lock,
  Mail,
  Plus,
  Send,
  Trophy,
  Users,
} from "lucide-react";
import { Tick } from "@/components/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  BusyLabel,
  GardenField,
  GardenNotice,
  GardenSelect,
  gBtnOutlineXs,
  useGardenFieldId,
} from "@/components/school-admin/garden/kit";
import { G_TABLE, G_TD, G_TH, gRowClass } from "@/components/school-admin/garden/blocks";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { PORTAL_EASE, useCelebrate } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GChip,
  GKicker,
  GTabBar,
  G_FOCUS,
  G_INPUT,
  G_TOGGLE,
  G_TOGGLE_OFF,
  G_TOGGLE_ON,
  gBtnOutlineSm,
  gBtnPopSm,
  gLinkSm,
} from "@/components/school-parent/garden/ui";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { ConceptTapHint } from "../ConceptTapHint";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import {
  FUNDRAISERS,
  GOLF_ENTRY_FEES_CENTS,
  GOLF_SPONSORS,
  GOLF_TASKS,
  GOLF_TEAMS,
  GOLF_TEAM_SLOTS,
  GOLF_TIERS,
  OPEN_HOLES,
  sponsorTotalCents,
  usd,
  type EventSponsor,
  type FundraiserEvent,
  type SponsorTierId,
} from "./concept-fixtures";
import { EmailPreview, GoalRing, MoneyTween } from "./parts";

type Tab = "sponsors" | "teams" | "public" | "tasks";
type ScriptFocus = "golf" | "add" | "tier" | "name" | "confirm" | "receipt" | null;

const TIER_TINTS: Record<SponsorTierId, string> = {
  diamond: "bg-[var(--sf-sky)]",
  platinum: "bg-[var(--sf-lav)]",
  gold: "bg-[var(--sf-butter)]",
  bronze: "bg-[var(--sf-peach)]",
  hole: "bg-[var(--sf-mint)]",
};

/** Shared signs. Hole sponsors take one open hole, so they have no fixed placement. */
const DEFAULT_PLACEMENT: Record<Exclude<SponsorTierId, "hole">, string> = {
  diamond: "Check-in banner",
  platinum: "Cart signs",
  gold: "18th green",
  bronze: "Sponsor board",
};

/** The ring crosses halfway on the first new sponsor: that's the moment to celebrate. */
const STARTS_HALFWAY = GOLF_ENTRY_FEES_CENTS + sponsorTotalCents(GOLF_SPONSORS) >= FUNDRAISERS[0].goalCents / 2;

function tierOf(id: SponsorTierId) {
  return GOLF_TIERS.find((t) => t.id === id) ?? GOLF_TIERS[0];
}

function Monogram({ name, tier }: { name: string; tier: SponsorTierId }) {
  const letters = name
    .replace(/^The\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      aria-hidden
      className={`sf-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--sf-ink)]/20 text-[14px] text-[var(--sf-ink)]/75 ${TIER_TINTS[tier]}`}
    >
      {letters}
    </span>
  );
}

/**
 * Concept B: Fundraisers. Each event has a goal ring, the money raised and sponsors by tier.
 * The Golf Scramble opens into Sponsors / Teams / Public page / Tasks; "Add sponsor" walks
 * through a tier and the sponsor's details, fills the ring (with a halfway celebration) and
 * offers a receipt email.
 */
export default function FundraiserEventsConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="committees" testId="concept-fundraisers">
      {({ theme, schoolName, shortName }) => <FundraisersBody theme={theme} schoolName={schoolName} shortName={shortName} />}
    </ConceptAdminFrame>
  );
}

function FundraisersBody({
  theme,
  schoolName,
  shortName,
}: {
  theme: ParentThemeTokens;
  schoolName: string;
  shortName: string;
}) {
  const reduce = useReducedMotion() === true;
  const [view, setView] = useState<"list" | "golf">("list");
  const [tab, setTab] = useState<Tab>("sponsors");
  const [sponsors, setSponsors] = useState<EventSponsor[]>(GOLF_SPONSORS);
  const [tasks, setTasks] = useState(GOLF_TASKS);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [focus, setFocus] = useState<ScriptFocus>(null);
  /** Set once the visitor opens Add sponsor themselves: the hints have done their job. */
  const [tried, setTried] = useState(false);

  // Add sponsor dialog
  const [addOpen, setAddOpen] = useState(false);
  const [addStep, setAddStep] = useState<1 | 2>(1);
  const [tier, setTier] = useState<SponsorTierId | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"paid" | "pledged">("paid");
  const [placement, setPlacement] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [placementError, setPlacementError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Receipt dialog
  const [receiptFor, setReceiptFor] = useState<EventSponsor | null>(null);
  const [sendingReceipt, setSendingReceipt] = useState(false);
  const [receipted, setReceipted] = useState<Set<string>>(() => new Set());

  // Public page preview
  const [publicTier, setPublicTier] = useState<SponsorTierId | null>(null);

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const golfBase = FUNDRAISERS[0];
  const golfGoal = golfBase.goalCents;
  const golfRaised = GOLF_ENTRY_FEES_CENTS + sponsorTotalCents(sponsors);
  const golf: FundraiserEvent = { ...golfBase, raisedCents: golfRaised, sponsorCount: sponsors.length };
  const events = [golf, ...FUNDRAISERS.slice(1)];
  const totalRaised = events.reduce((sum, e) => sum + e.raisedCents, 0);
  const totalGoal = events.reduce((sum, e) => sum + e.goalCents, 0);
  const totalSponsors = events.reduce((sum, e) => sum + e.sponsorCount, 0);
  const halfway = golfRaised >= golf.goalCents / 2;
  useCelebrate(halfway && !STARTS_HALFWAY, theme, "concept-micah-golf-halfway");

  const openSpots = GOLF_TEAMS.reduce((sum, t) => sum + (4 - t.players.length), 0);
  const takenHoles = sponsors.filter((s) => s.tier === "hole").map((s) => s.placement);
  const freeHoles = OPEN_HOLES.map((h) => `Hole ${h}`).filter((h) => !takenHoles.includes(h));

  const openAdd = useCallback(() => {
    setAddOpen(true);
    setAddStep(1);
    setTier(null);
    setName("");
    setEmail("");
    setStatus("paid");
    setNameError(null);
    setPlacementError(null);
  }, []);

  const pickTier = useCallback(
    (id: SponsorTierId) => {
      setTier(id);
      setPlacementError(null);
      setPlacement(id === "hole" ? (freeHoles[0] ?? "") : DEFAULT_PLACEMENT[id]);
    },
    [freeHoles],
  );

  const addSponsor = useCallback(() => {
    if (!tier) return;
    if (name.trim().length < 2) {
      setNameError("Add the sponsor's name as it should read on the sign.");
      return;
    }
    const sign = tier === "hole" ? placement : placement || DEFAULT_PLACEMENT[tier];
    if (tier === "hole" && !freeHoles.includes(sign)) {
      setPlacementError(
        freeHoles.length > 0
          ? "That hole already has a sign. Pick an open hole."
          : "Every open hole already has a sponsor.",
      );
      return;
    }
    setAdding(true);
    later(650, () => {
      const sponsor: EventSponsor = {
        id: `new-${Date.now()}`,
        name: name.trim(),
        tier,
        status,
        placement: sign,
        contact: email.trim() || "sponsor@example.com",
      };
      setSponsors((list) => [sponsor, ...list]);
      setAdding(false);
      setAddOpen(false);
      setTab("sponsors");
      setFlashId(sponsor.id);
      later(1900, () => setFlashId(null));
      const raised = golfRaised + tierOf(tier).cents;
      adminToast.success(`${sponsor.name} is a ${tierOf(tier).label} sponsor.`, {
        id: "concept-golf-sponsor-added",
        description: `${usd(raised)} raised · ${Math.round((raised / golfGoal) * 100)}% of the ${usd(golfGoal)} goal.`,
      });
    });
  }, [email, freeHoles, golfGoal, golfRaised, later, name, placement, status, tier]);

  const sendReceipt = useCallback(() => {
    if (!receiptFor) return;
    const target = receiptFor;
    setSendingReceipt(true);
    later(650, () => {
      setSendingReceipt(false);
      setReceiptFor(null);
      setReceipted((set) => new Set(set).add(target.id));
      adminToast.success(`Receipt sent to ${target.name}.`, {
        id: "concept-golf-receipt",
        description: `It went to ${target.contact} with their ${tierOf(target.tier).label} sign placement.`,
      });
    });
  }, [later, receiptFor]);

  const { interruptProps, done } = useConceptScript(
    "micahs-mission:fundraisers",
    useMemo(
      () => [
        { wait: 1100, run: () => setFocus("golf") },
        { wait: 1000, run: () => { setFocus(null); setView("golf"); } },
        { wait: 1100, run: () => setFocus("add") },
        { wait: 700, run: () => { setFocus(null); openAdd(); } },
        { wait: 800, run: () => setFocus("tier") },
        { wait: 500, run: () => pickTier("diamond") },
        { wait: 900, run: () => { setFocus(null); setAddStep(2); } },
        { wait: 500, run: () => setFocus("name") },
        { wait: 200, run: () => setName("Cypress") },
        { wait: 220, run: () => setName("Cypress Lane") },
        { wait: 220, run: () => setName("Cypress Lane Auto") },
        { wait: 400, run: () => setEmail("office@cypresslane.example") },
        { wait: 800, run: () => setFocus("confirm") },
        { wait: 600, run: () => { setFocus(null); document.querySelector<HTMLButtonElement>("[data-concept-add-sponsor]")?.click(); } },
        { wait: 2400, run: () => setFocus("receipt") },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [openAdd, pickTier],
    ),
  );

  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");
  /** The next thing to press, once the script is done: the golf tournament, then Add sponsor. */
  const hint = !done || tried || addOpen ? null : view === "list" ? "golf" : "add";
  const nameId = useGardenFieldId("sponsor-name");
  const emailId = useGardenFieldId("sponsor-email");
  const placementId = useGardenFieldId("sponsor-placement");
  const selectedTier = tier ? tierOf(tier) : null;

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-fundraisers-page">
        <AnimatePresence mode="wait" initial={false}>
          {view === "list" ? (
            <motion.div
              key="list"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: PORTAL_EASE }}
              className="flex flex-col gap-5"
            >
              <AdminGardenPageHeader
                kicker="Fundraising · 2027 season"
                title={
                  <>
                    Fundraisers with <span className="text-[var(--sf-clay)]">sponsors</span>
                  </>
                }
                subtitle={
                  <span className="tabular-nums">
                    {events.length} events · {usd(totalRaised)} raised of {usd(totalGoal)} · {totalSponsors} sponsors
                  </span>
                }
              />
              <div className="grid gap-4 lg:grid-cols-3">
                {events.map((event, i) => {
                  const counts = GOLF_TIERS.map((t) => ({
                    tier: t,
                    n: event.id === "golf" ? sponsors.filter((s) => s.tier === t.id).length : 0,
                  })).filter((c) => c.n > 0);
                  const clickable = event.id === "golf";
                  return (
                    <motion.div
                      key={event.id}
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 + i * 0.06, duration: 0.32, ease: PORTAL_EASE }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          clickable
                            ? setView("golf")
                            : adminToast.info(`${event.name} opens the same way.`, {
                                description: "This concept fills in the Golf Scramble first.",
                              })
                        }
                        className={`group relative flex h-full w-full flex-col gap-4 rounded-[24px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-5 text-left shadow-[0_3px_0_0_rgba(43,36,29,0.08)] transition-transform hover:-translate-y-0.5 ${G_FOCUS} ${
                          clickable ? ring("golf") : ""
                        }`}
                        data-testid={`concept-fundraiser-${event.id}`}
                      >
                        {clickable ? <ConceptTapHint show={hint === "golf"} label="Open the golf tournament" labelSide="left" /> : null}
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <GKicker>{event.when.split(" · ")[0]}</GKicker>
                            <GChip tone={event.raisedCents > 0 ? "success" : "neutral"}>{event.status}</GChip>
                          </span>
                          <span className="sf-display mt-1.5 block text-[1.3rem] leading-tight text-[var(--sf-ink)]">{event.name}</span>
                          <span className="mt-1 block text-[12.5px] font-semibold text-[var(--sf-soft)]">{event.where}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <GoalRing value={event.raisedCents} goal={event.goalCents} size={68} label={`${event.name} raised`} />
                          <span className="min-w-0">
                            <span className="sf-display block text-[1.5rem] leading-none text-[var(--sf-ink)]">
                              <MoneyTween cents={event.raisedCents} />
                            </span>
                            <span className="mt-1 block text-[12.5px] font-bold tabular-nums text-[var(--sf-soft)]">
                              of {usd(event.goalCents)} goal · {event.sponsorCount} {event.sponsorCount === 1 ? "sponsor" : "sponsors"}
                            </span>
                          </span>
                        </span>
                        <span className="flex min-h-[26px] flex-wrap gap-1.5">
                          {counts.length > 0 ? (
                            counts.map((c) => (
                              <span key={c.tier.id} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-extrabold text-[var(--sf-ink)]/75 ${TIER_TINTS[c.tier.id]}`}>
                                {c.tier.label} · {c.n}
                              </span>
                            ))
                          ) : (
                            <span className="text-[12.5px] font-semibold text-[var(--sf-soft)]">
                              {event.sponsorCount > 0 ? `${event.sponsorCount} early sponsors` : "Sponsor sign-up opens soon"}
                            </span>
                          )}
                        </span>
                        <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-extrabold text-[var(--sf-clay-deep)]">
                          Open <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </span>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
              <GCard index={3} kicker="Sponsor levels" title="What sponsors get at the Golf Scramble">
                <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-5">
                  {GOLF_TIERS.map((t) => (
                    <li key={t.id} className={`rounded-[16px] px-4 py-3 ${TIER_TINTS[t.id]}`}>
                      <span className="block text-[13px] font-extrabold text-[var(--sf-ink)]">{t.label}</span>
                      <span className="sf-display block text-[1.4rem] leading-tight text-[var(--sf-ink)]">{usd(t.cents)}</span>
                      <span className="mt-1 block text-[12px] font-semibold leading-snug text-[var(--sf-ink)]/70">{t.perk}</span>
                    </li>
                  ))}
                </ul>
              </GCard>
            </motion.div>
          ) : (
            <motion.div
              key="golf"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: PORTAL_EASE }}
              className="flex flex-col gap-5"
            >
              <button type="button" className={`${gLinkSm} self-start`} onClick={() => setView("list")}>
                <ArrowLeft className="h-4 w-4" aria-hidden /> All fundraisers
              </button>
              <AdminGardenPageHeader
                kicker={golf.when}
                title={
                  <>
                    4-Man <span className="text-[var(--sf-clay)]">Golf</span> Scramble
                  </>
                }
                subtitle={
                  <span className="tabular-nums">
                    {sponsors.length} sponsors · {GOLF_TEAMS.length} of {GOLF_TEAM_SLOTS} teams · {freeHoles.length} holes open for signs
                  </span>
                }
                actions={
                  <button
                    type="button"
                    className={`${gBtnPopSm} relative ${ring("add")}`}
                    onClick={() => {
                      if (done) setTried(true);
                      openAdd();
                    }}
                    data-testid="concept-golf-add-sponsor"
                  >
                    <ConceptTapHint show={hint === "add"} />
                    <Plus className="h-4 w-4" aria-hidden /> Add sponsor
                  </button>
                }
              />

              <section className="grid items-center gap-5 rounded-[24px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-5 shadow-[0_3px_0_0_rgba(43,36,29,0.08)] sm:grid-cols-[auto_1fr_auto]">
                <GoalRing value={golfRaised} goal={golf.goalCents} size={132} label="Golf Scramble raised">
                  <span>
                    <span className="sf-display block text-[1.6rem] leading-none tabular-nums text-[var(--sf-ink)]">
                      {Math.round((golfRaised / golf.goalCents) * 100)}%
                    </span>
                    <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">of goal</span>
                  </span>
                </GoalRing>
                <div className="min-w-0">
                  <GKicker>Raised so far</GKicker>
                  <p className="sf-display m-0 mt-1 text-[2.6rem] leading-none text-[var(--sf-ink)]" data-testid="concept-golf-raised">
                    <MoneyTween cents={golfRaised} />
                  </p>
                  <p className="m-0 mt-1.5 text-[13px] font-semibold tabular-nums text-[var(--sf-soft)]">
                    of {usd(golf.goalCents)} · {usd(sponsorTotalCents(sponsors))} from sponsors · {usd(GOLF_ENTRY_FEES_CENTS)} in team entries
                  </p>
                  {halfway ? (
                    <motion.p
                      initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="m-0 mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-mint)] px-3 py-1 text-[12.5px] font-extrabold text-[var(--sf-forest)]"
                    >
                      <Trophy className="h-3.5 w-3.5" aria-hidden /> Past halfway to the goal
                    </motion.p>
                  ) : null}
                </div>
                <dl className="m-0 grid grid-cols-3 gap-2 sm:grid-cols-1">
                  {[
                    { label: "Paid", value: sponsors.filter((s) => s.status === "paid").length },
                    { label: "Pledged", value: sponsors.filter((s) => s.status === "pledged").length },
                    { label: "Open spots", value: openSpots + (GOLF_TEAM_SLOTS - GOLF_TEAMS.length) * 4 },
                  ].map((item) => (
                    <div key={item.label} className="rounded-[14px] bg-[var(--sf-paper)] px-3 py-2 sm:min-w-[140px]">
                      <dt className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--sf-soft)]">{item.label}</dt>
                      <dd className="m-0 text-[18px] font-extrabold tabular-nums text-[var(--sf-ink)]">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <GTabBar
                ariaLabel="Golf Scramble"
                activeKey={tab}
                onChange={(key) => setTab(key as Tab)}
                items={[
                  { key: "sponsors", label: "Sponsors", suffix: <span className="tabular-nums opacity-70">{sponsors.length}</span> },
                  { key: "teams", label: "Teams", suffix: <span className="tabular-nums opacity-70">{GOLF_TEAMS.length}</span> },
                  { key: "public", label: "Public page" },
                  { key: "tasks", label: "Tasks", suffix: <span className="tabular-nums opacity-70">{tasks.filter((t) => !t.done).length}</span> },
                ]}
                data-testid="concept-golf-tabs"
              />

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: PORTAL_EASE }}
                  role="tabpanel"
                >
                  {tab === "sponsors" ? (
                    <GCard kicker="By level" title="Sponsors">
                      <div className="overflow-x-auto">
                        <table className={G_TABLE} data-testid="concept-golf-sponsors">
                          <thead>
                            <tr>
                              <th className={G_TH}>Sponsor</th>
                              <th className={G_TH}>Level</th>
                              <th className={G_TH}>Status</th>
                              <th className={G_TH}>
                                <span className="sr-only">Actions</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...sponsors]
                              .sort((a, b) => tierOf(b.tier).cents - tierOf(a.tier).cents)
                              .map((s, index) => {
                                const isNew = s.id.startsWith("new-");
                                const firstNew = isNew && sponsors[0]?.id === s.id;
                                return (
                                  <tr key={s.id} className={gRowClass({ flashed: flashId === s.id })}>
                                    <td className={G_TD}>
                                      <span className="flex items-center gap-3">
                                        <Monogram name={s.name} tier={s.tier} />
                                        <span className="min-w-0">
                                          <span className="block text-[14.5px] font-extrabold text-[var(--sf-ink)]">{s.name}</span>
                                          <span className="flex items-center gap-1 text-[12px] font-semibold text-[var(--sf-soft)]">
                                            <Flag className="h-3 w-3" aria-hidden />
                                            Sign: {s.placement}
                                          </span>
                                        </span>
                                      </span>
                                    </td>
                                    <td className={`${G_TD} whitespace-nowrap`}>
                                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-extrabold text-[var(--sf-ink)]/75 ${TIER_TINTS[s.tier]}`}>
                                        {tierOf(s.tier).label}
                                      </span>
                                      <span className="ml-2 text-[13.5px] font-extrabold tabular-nums">{usd(tierOf(s.tier).cents)}</span>
                                    </td>
                                    <td className={G_TD}>
                                      {s.status === "paid" ? <GChip tone="success">Paid</GChip> : <GChip tone="warning">Pledged</GChip>}
                                    </td>
                                    <td className={`${G_TD} whitespace-nowrap text-right`}>
                                      {receipted.has(s.id) ? (
                                        <span className="inline-flex items-center gap-1 text-[12.5px] font-extrabold text-[var(--sf-forest)]">
                                          <Check className="h-3.5 w-3.5" aria-hidden /> Receipt sent
                                        </span>
                                      ) : s.status === "paid" ? (
                                        <button
                                          type="button"
                                          className={`${gBtnOutlineXs} ${firstNew ? ring("receipt") : ""}`}
                                          onClick={() => setReceiptFor(s)}
                                          data-testid={`concept-golf-receipt-${index}`}
                                        >
                                          <Mail className="h-3.5 w-3.5" aria-hidden /> Send receipt
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          className={gBtnOutlineXs}
                                          onClick={() =>
                                            adminToast.success(`Reminder sent to ${s.name}.`, {
                                              description: "It links to the sponsor page so they can pay their pledge.",
                                            })
                                          }
                                        >
                                          <Send className="h-3.5 w-3.5" aria-hidden /> Remind
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </GCard>
                  ) : tab === "teams" ? (
                    <GCard
                      kicker={`${GOLF_TEAMS.length} of ${GOLF_TEAM_SLOTS} teams · 4 players each`}
                      title="Teams"
                      action={<span className="text-[13px] font-extrabold tabular-nums text-[var(--sf-soft)]">{openSpots} open spots on teams</span>}
                    >
                      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3" data-testid="concept-golf-teams">
                        {GOLF_TEAMS.map((team) => (
                          <li key={team.id} className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-paper)] p-4">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-[14.5px] font-extrabold text-[var(--sf-ink)]">{team.name}</span>
                              {team.players.length < 4 ? <GChip tone="warning">{4 - team.players.length} open</GChip> : <GChip tone="success">Full</GChip>}
                            </span>
                            <ol className="m-0 mt-2.5 grid list-none grid-cols-2 gap-1.5 p-0">
                              {Array.from({ length: 4 }, (_, i) => team.players[i]).map((player, i) => (
                                <li
                                  key={i}
                                  className={`truncate rounded-[10px] px-2.5 py-1.5 text-[12.5px] font-bold ${
                                    player ? "bg-white text-[var(--sf-ink)]/80" : "border-[1.5px] border-dashed border-[var(--sf-ink)]/20 text-[var(--sf-soft)]"
                                  }`}
                                >
                                  {player ?? "Open spot"}
                                </li>
                              ))}
                            </ol>
                          </li>
                        ))}
                        <li className="flex flex-col items-start justify-center gap-1 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/20 p-4">
                          <Users className="h-5 w-5 text-[var(--sf-soft)]" aria-hidden />
                          <span className="text-[14px] font-extrabold text-[var(--sf-ink)]">{GOLF_TEAM_SLOTS - GOLF_TEAMS.length} teams still open</span>
                          <span className="text-[12.5px] font-semibold text-[var(--sf-soft)]">Teams register on the public page.</span>
                        </li>
                      </ul>
                    </GCard>
                  ) : tab === "public" ? (
                    <GCard
                      kicker="What “Become a sponsor” on your website opens"
                      title="Public sign-up page"
                      action={<GChip tone="success">Live preview</GChip>}
                    >
                      <div className="overflow-hidden rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/15" data-testid="concept-golf-public">
                        <div className="flex items-center gap-2 border-b-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] px-4 py-2.5">
                          <span aria-hidden className="flex gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#e7a29a]" />
                            <span className="h-2.5 w-2.5 rounded-full bg-[#ecd37a]" />
                            <span className="h-2.5 w-2.5 rounded-full bg-[#a9cf9a]" />
                          </span>
                          <span className="ml-2 inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[var(--sf-soft)]">
                            <Lock className="h-3 w-3" aria-hidden />
                            micahsmissionschool.org/give/golf-scramble
                          </span>
                        </div>
                        <div className="bg-[var(--sf-cream)] px-6 py-7">
                          <p className="m-0 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-clay-deep)]">{shortName} · Fundraiser</p>
                          <h3 className="sf-display m-0 mt-1 text-[2rem] leading-tight text-[var(--sf-ink)]">4-Man Golf Scramble</h3>
                          <p className="m-0 mt-1 text-[14px] font-semibold text-[var(--sf-ink)]/75">
                            {golf.when}. Every sponsor helps a student say yes to another semester.
                          </p>
                          <div className="mt-5 grid gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
                            {GOLF_TIERS.map((t) => {
                              const on = publicTier === t.id;
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setPublicTier(t.id)}
                                  aria-pressed={on}
                                  className={`flex flex-col items-start rounded-[16px] border-[1.5px] bg-white p-3.5 text-left transition-all ${
                                    on ? "border-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]" : "border-[var(--sf-ink)]/12 hover:border-[var(--sf-ink)]/35"
                                  } ${G_FOCUS}`}
                                >
                                  <span className="text-[13px] font-extrabold text-[var(--sf-ink)]">{t.label}</span>
                                  <span className="sf-display text-[1.35rem] leading-tight text-[var(--sf-ink)]">{usd(t.cents)}</span>
                                  <span className="mt-1 text-[11.5px] font-semibold leading-snug text-[var(--sf-soft)]">{t.perk}</span>
                                  {t.id === "hole" ? (
                                    <span className="mt-1.5 text-[11.5px] font-extrabold text-[var(--sf-forest)]">{freeHoles.length} holes left</span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                          {publicTier ? (
                            <div className="mt-5 grid gap-3 rounded-[18px] bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                              <label className="text-[13px] font-extrabold text-[var(--sf-ink)]">
                                Business or family name
                                <input className={`${G_INPUT} mt-1.5`} placeholder="As it should read on the sign" />
                              </label>
                              <label className="text-[13px] font-extrabold text-[var(--sf-ink)]">
                                Email
                                <input className={`${G_INPUT} mt-1.5`} placeholder="you@example.com" type="email" />
                              </label>
                              <button
                                type="button"
                                className={gBtnOutlineSm}
                                onClick={() =>
                                  adminToast.info("Sponsors pay here and land in your Sponsors list.", {
                                    description: `A ${tierOf(publicTier).label} sponsor would pay ${usd(tierOf(publicTier).cents)} by card or bank.`,
                                  })
                                }
                              >
                                Continue to payment
                              </button>
                            </div>
                          ) : (
                            <p className="m-0 mt-4 text-[13px] font-semibold text-[var(--sf-soft)]">Pick a level to see the sponsor form.</p>
                          )}
                          <p className="m-0 mt-5 flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--sf-ink)]/60">
                            <Globe className="h-3.5 w-3.5" aria-hidden /> Teams of 4 can register on this page too.
                          </p>
                        </div>
                      </div>
                    </GCard>
                  ) : (
                    <GCard
                      kicker="From the Fundraising Committee"
                      title="Tasks"
                      action={
                        <button
                          type="button"
                          className={gLinkSm}
                          onClick={() =>
                            adminToast.info("These tasks live on the committee's board.", {
                              description: "Checking one off here checks it off there too.",
                            })
                          }
                        >
                          Open committee <ChevronRight className="h-4 w-4" aria-hidden />
                        </button>
                      }
                    >
                      <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="concept-golf-tasks">
                        {tasks.map((task) => (
                          <li key={task.id}>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={task.done}
                              onClick={() => {
                                setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)));
                                if (!task.done) {
                                  adminToast.success(`“${task.title}” is done.`, {
                                    description: `${tasks.filter((t) => !t.done).length - 1} tasks left before the scramble.`,
                                  });
                                }
                              }}
                              className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-[var(--sf-accent-wash)] ${G_FOCUS} focus-visible:ring-inset`}
                            >
                              {task.done ? (
                                <Tick className="h-6 w-6 shrink-0" />
                              ) : (
                                <span aria-hidden className="h-6 w-6 shrink-0 rounded-full border-2 border-[var(--sf-ink)]/30 bg-white" />
                              )}
                              <span className="min-w-0 flex-1">
                                <span className={`block text-[14.5px] font-extrabold ${task.done ? "text-[var(--sf-soft)] line-through" : "text-[var(--sf-ink)]"}`}>
                                  {task.title}
                                </span>
                                <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                                  {task.who} · due {task.due}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </GCard>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </AdminGardenPage>

      <GDialog
        theme={theme}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        closeDisabled={adding}
        size="lg"
        title="Add a sponsor"
        description="4-Man Golf Scramble"
        data-testid="concept-golf-add-dialog"
        headerExtra={
          <ol className="m-0 flex list-none items-center gap-2 p-0 text-[12.5px] font-extrabold">
            {["Level", "Sponsor"].map((label, i) => {
              const n = i + 1;
              const done = addStep > n;
              const current = addStep === n;
              return (
                <li key={label} className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] ${
                      done ? "border-[var(--sf-forest)] bg-[var(--sf-mint)] text-[var(--sf-forest)]" : current ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white" : "border-[var(--sf-ink)]/20 text-[var(--sf-soft)]"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
                  </span>
                  <span className={current ? "text-[var(--sf-ink)]" : "text-[var(--sf-soft)]"}>{label}</span>
                  {i === 0 ? <span aria-hidden className="mx-1 h-[2px] w-8 rounded-full bg-[var(--sf-ink)]/15" /> : null}
                </li>
              );
            })}
          </ol>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] font-semibold tabular-nums text-[var(--sf-soft)]">
              {selectedTier ? `${selectedTier.label} · ${usd(selectedTier.cents)}` : "Pick a level"}
            </span>
            <div className="flex gap-2">
              {addStep === 2 ? (
                <button type="button" className={gBtnOutlineSm} onClick={() => setAddStep(1)} disabled={adding}>
                  Back
                </button>
              ) : (
                <button type="button" className={gBtnOutlineSm} onClick={() => setAddOpen(false)}>
                  Cancel
                </button>
              )}
              {addStep === 1 ? (
                <button type="button" className={gBtnPopSm} disabled={!tier} onClick={() => setAddStep(2)}>
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  className={`${gBtnPopSm} ${ring("confirm")}`}
                  onClick={addSponsor}
                  disabled={adding}
                  aria-busy={adding || undefined}
                  data-concept-add-sponsor
                  data-testid="concept-golf-add-confirm"
                >
                  <BusyLabel busy={adding} busyLabel="Adding…" icon={<Plus className="h-4 w-4" aria-hidden />}>
                    Add sponsor
                  </BusyLabel>
                </button>
              )}
            </div>
          </div>
        }
      >
        {addStep === 1 ? (
          <div role="radiogroup" aria-label="Sponsor level" className={`grid gap-2.5 rounded-[18px] sm:grid-cols-2 ${ring("tier")}`}>
            {GOLF_TIERS.map((t) => {
              const on = tier === t.id;
              const taken = sponsors.filter((s) => s.tier === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => pickTier(t.id)}
                  className={`flex items-start gap-3 rounded-[16px] border-[1.5px] p-3.5 text-left transition-all ${
                    on ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)] shadow-[0_2px_0_0_var(--sf-ink)]" : "border-[var(--sf-ink)]/12 bg-white hover:border-[var(--sf-ink)]/35"
                  } ${G_FOCUS}`}
                >
                  <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${TIER_TINTS[t.id]}`}>
                    {on ? <Check className="h-5 w-5 text-[var(--sf-ink)]" /> : <Flag className="h-4 w-4 text-[var(--sf-ink)]/60" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[15px] font-extrabold text-[var(--sf-ink)]">{t.label}</span>
                      <span className="text-[14px] font-extrabold tabular-nums text-[var(--sf-ink)]/70">{usd(t.cents)}</span>
                    </span>
                    <span className="block text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">{t.perk}</span>
                    <span className="block text-[12px] font-bold text-[var(--sf-ink)]/55">
                      {t.id === "hole" ? `${freeHoles.length} holes left` : `${taken} so far`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <GardenField id={nameId} label="Name on the sign" required error={nameError}>
              <input
                id={nameId}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameError(null);
                }}
                className={`${G_INPUT} ${ring("name")}`}
                placeholder="Business, family or church"
                data-testid="concept-golf-sponsor-name"
              />
            </GardenField>
            <GardenField id={emailId} label="Email for the receipt" optional>
              <input id={emailId} type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={G_INPUT} placeholder="name@example.com" />
            </GardenField>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="m-0 mb-1.5 text-[13px] font-extrabold text-[var(--sf-ink)]">Payment</p>
                <div role="radiogroup" aria-label="Payment" className="flex gap-1.5">
                  {(["paid", "pledged"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={status === s}
                      onClick={() => setStatus(s)}
                      className={`${G_TOGGLE} ${status === s ? G_TOGGLE_ON : G_TOGGLE_OFF} ${G_FOCUS}`}
                    >
                      {s === "paid" ? "Paid" : "Pledged"}
                    </button>
                  ))}
                </div>
              </div>
              <GardenField id={placementId} label="Sign" error={placementError}>
                <GardenSelect
                  id={placementId}
                  value={placement}
                  error={placementError}
                  onChange={(value) => {
                    setPlacement(value);
                    setPlacementError(null);
                  }}
                  options={(tier === "hole" ? freeHoles : [DEFAULT_PLACEMENT[tier ?? "bronze"]]).map((p) => ({ value: p, label: p }))}
                />
              </GardenField>
            </div>
            <GardenNotice tone="info">Paid sponsors get a receipt email; pledged sponsors get a reminder with the payment link.</GardenNotice>
          </div>
        )}
      </GDialog>

      <GDialog
        theme={theme}
        open={Boolean(receiptFor)}
        onClose={() => setReceiptFor(null)}
        closeDisabled={sendingReceipt}
        size="lg"
        title="Send a receipt"
        description="Preview the email before it goes out."
        data-testid="concept-golf-receipt-dialog"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className={gBtnOutlineSm} onClick={() => setReceiptFor(null)} disabled={sendingReceipt}>
              Not now
            </button>
            <button type="button" className={gBtnPopSm} onClick={sendReceipt} disabled={sendingReceipt} aria-busy={sendingReceipt || undefined}>
              <BusyLabel busy={sendingReceipt} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                Send receipt
              </BusyLabel>
            </button>
          </div>
        }
      >
        {receiptFor ? (
          <EmailPreview
            from={`${schoolName} <info@micahsmissionschool.org>`}
            to={receiptFor.contact}
            subject="Thank you for sponsoring the 4-Man Golf Scramble"
          >
            <p className="m-0">Dear {receiptFor.name},</p>
            <p className="m-0">
              Thank you for your {tierOf(receiptFor.tier).label} sponsorship of {usd(tierOf(receiptFor.tier).cents, { cents: true })} for our 4-Man
              Golf Scramble on {golf.when.split(" · ")[0]}. Your sign: <strong>{receiptFor.placement}</strong>.
            </p>
            <div className="rounded-[12px] bg-[var(--sf-paper)] px-3 py-2 text-[13px]">
              <p className="m-0 font-extrabold">Receipt</p>
              <p className="m-0 tabular-nums">
                {tierOf(receiptFor.tier).label} sponsor · {usd(tierOf(receiptFor.tier).cents, { cents: true })} · paid
              </p>
            </div>
            <p className="m-0 text-[12.5px] text-[var(--sf-soft)]">
              {schoolName} is a 501(c)(3) nonprofit. Keep this email for your records, and ask your tax advisor how your sponsorship can be
              deducted.
            </p>
          </EmailPreview>
        ) : null}
      </GDialog>
    </div>
  );
}
