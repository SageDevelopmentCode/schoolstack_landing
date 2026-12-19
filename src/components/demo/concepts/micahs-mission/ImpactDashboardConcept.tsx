"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  Calculator,
  Check,
  ChevronDown,
  ClipboardList,
  Copy,
  Download,
  GraduationCap,
  ImageDown,
  Info,
  Loader2,
  Tent,
  Users,
} from "lucide-react";
import { AdminGardenPage, AdminGardenPageHeader, gBtnOutlineXs } from "@/components/school-admin/garden/kit";
import { GardenAvatar } from "@/components/school-admin/garden/blocks";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { GCard, GChip, gBtnOutlineSm } from "@/components/school-parent/garden/ui";
import { downloadUrl, nodeToPng } from "@/components/admin/marketing/export-png";
import { bebasNeue } from "@/lib/fonts/local";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { ConceptTapHint } from "../ConceptTapHint";
import { SCRIPT_RING, revealInConcept, useConceptScript } from "../useConceptScript";
import { ConceptFootnote } from "./parts";
import { CLASSMATES, DATA_WINDOWS, IMPACT, IMPACT_COLORS, SCHOOL_DAYS_SO_FAR, type ImpactYear } from "./skills-fixtures";
import { HowItWorks, Sailboat } from "./skills-parts";

type KpiId = "served" | "growth" | "mastery" | "graduates" | "attendance" | "milestones";
type Focus = "year" | "how-growth" | "drill-growth" | "export" | "copy" | null;

const CAPS: CSSProperties = {
  fontFamily: "var(--font-bebas-neue), 'Arial Narrow', sans-serif",
  letterSpacing: "0.03em",
};

/** Made-up names for the drill-downs (the report's real students are never shown). */
const GRADUATES_2526 = [
  { name: "Marcus Hale", track: "College", strong: true },
  { name: "Brianna Cole", track: "College", strong: true },
  { name: "Devin Fair", track: "College", strong: false },
  { name: "Kiana Ross", track: "GED program at Hinds", strong: true },
  { name: "Terrell Moss", track: "GED program at Hinds", strong: false },
  { name: "Jada Pike", track: "GED program at Hinds", strong: false },
  { name: "Simone Banks", track: "Workforce", strong: true },
  { name: "Andre Lyle", track: "Ministry internship", strong: false },
];
const CADETS = [
  "Nevaeh Robinson",
  "Jaylen Price",
  "Gabriel Owens",
  "Leah Sims",
  "Tessa Pruitt",
  "Caleb Wright",
  "Amaya Brooks",
  "Malachi Dunn",
  "Zion Hart",
];

const HOW: Record<KpiId, (year: ImpactYear) => string> = {
  served: (y) =>
    y === "2025-26"
      ? "From your 2025-26 Impact Report. In MudKitchen this is every student enrolled on any day of the year, counted once."
      : "Every student enrolled on any day since Aug 12, counted once. Withdrawn students still count, like your report.",
  growth: (y) =>
    y === "2025-26"
      ? "From your report. In MudKitchen: for each grade band, Spring window mastery minus Fall window mastery, on the same skills. Accuracy is mastered marks ÷ skills taught."
      : `Fall window (${DATA_WINDOWS.fall.range}) is in. Growth needs the Spring window (${DATA_WINDOWS.spring.range}), so it appears in April.`,
  mastery: (y) =>
    y === "2025-26"
      ? "Your 2025-26 report gave mastery by grade band, not by subject. With the tracker, every subject gets its own number."
      : "Mastered skills ÷ skills taught, for every student, from the skills tracker. Skills not introduced yet don't count against anyone.",
  graduates: (y) =>
    y === "2025-26"
      ? "From your report. In MudKitchen each graduate's next step (college, GED program, workforce) is picked once on their record, and the STRONG Award is a checkbox."
      : "Graduation is in May. Each senior's next step is picked once on their record, so this fills in on its own.",
  attendance: (y) =>
    y === "2025-26"
      ? "Roll call wasn't in MudKitchen last year. This year it counts from your first day."
      : `Days present ÷ days enrolled, from each morning's roll call. ${SCHOOL_DAYS_SO_FAR} school days so far.`,
  milestones: (y) =>
    y === "2025-26"
      ? "From your report. In MudKitchen: camp signups from the Camp Wesley Pines event, cadets from the Civil Air Patrol group, baptisms logged by staff."
      : "Camp signups come from the Camp Wesley Pines event; cadets from the Civil Air Patrol group roster.",
};

/**
 * Impact dashboard (admin concept). "Impact · 2026-27 SY so far" with a toggle to 2025-26 (the
 * school's published Impact Report numbers). Every number has "How we got this" and a
 * drill-down to (fictional) students. Export for Canva draws chart cards in the report's look
 * and downloads them as PNGs, or copies the numbers as a list.
 */
export default function ImpactDashboardConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="dashboard" testId="concept-impact-dashboard">
      {({ theme, schoolName }) => <ImpactBody theme={theme} schoolName={schoolName} />}
    </ConceptAdminFrame>
  );
}

function ImpactBody({ theme, schoolName }: { theme: ParentThemeTokens; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const [year, setYear] = useState<ImpactYear>("2026-27");
  const [how, setHow] = useState<KpiId | null>(null);
  const [drill, setDrill] = useState<KpiId | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [focus, setFocus] = useState<Focus>(null);
  /** Which tap hint the visitor is on: 0 the other year, 1 "How we got this" on growth, 2 Copy, 3 none. */
  const [hintStep, setHintStep] = useState(0);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const n = IMPACT[year];
  const soFar = year === "2026-27";

  const list = useMemo(() => exportList(year), [year]);

  const copyList = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(list);
      setCopied(true);
      setCopyFallback(null);
      later(2000, () => setCopied(false));
      adminToast.success("Numbers copied.", {
        id: "concept-impact-copy",
        description: "Paste them into Canva or an email.",
      });
    } catch {
      setCopyFallback(list);
      adminToast.error("Couldn't copy to the clipboard.", {
        id: "concept-impact-copy-error",
        description: "The list is below the cards, ready to select and copy by hand.",
      });
    }
  }, [later, list]);

  const download = useCallback(
    async (id: string, label: string) => {
      const node = cardRefs.current[id];
      if (!node) return;
      setExporting(id);
      try {
        const url = await nodeToPng(node, node.offsetWidth, node.offsetHeight, {
          pixelRatio: 1080 / node.offsetWidth,
        });
        downloadUrl(url, `micahs-mission-impact-${year}-${id}.png`);
        adminToast.success(`${label} card downloaded.`, {
          id: "concept-impact-png",
          description: "1080 × 1080 PNG, ready to drop into Canva.",
        });
      } catch {
        adminToast.error("Couldn't make the PNG.", {
          id: "concept-impact-png-error",
          description: "Nothing was downloaded. Try again, or use Copy as list.",
          action: {
            label: "Retry",
            onClick: () => document.querySelector<HTMLButtonElement>(`[data-concept-impact-download="${id}"]`)?.click(),
          },
        });
      } finally {
        setExporting(null);
      }
    },
    [year],
  );

  const { interruptProps, done } = useConceptScript(
    "micahs-mission:impact-dashboard",
    useMemo(
      () => [
        { wait: 1400, run: () => setFocus("year") },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            setYear("2025-26");
          },
        },
        {
          wait: 1700,
          run: () => {
            revealInConcept("[data-testid=concept-impact-kpi-growth]");
            setFocus("how-growth");
          },
        },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            setHow("growth");
          },
        },
        { wait: 2400, run: () => setFocus("drill-growth") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            setDrill("growth");
          },
        },
        { wait: 2600, run: () => setDrill(null) },
        {
          wait: 700,
          run: () => {
            revealInConcept("[data-concept-impact-export]", "start");
            setFocus("export");
          },
        },
        { wait: 2200, run: () => setFocus("copy") },
        { wait: 2200, run: () => setFocus(null) },
      ],
      [],
    ),
  );
  const ring = (key: Focus) => (focus === key ? SCRIPT_RING : "");
  const hint = !done ? null : (["year", "how", "copy"] as const)[hintStep] ?? null;
  /** Pressing a hinted control (or one further along) moves the hint on. */
  const passHint = (step: number) => {
    if (done) setHintStep((s) => Math.max(s, step + 1));
  };

  const kpiProps = (id: KpiId) => ({
    howOpen: how === id,
    onHow: () => {
      if (id === "growth") passHint(1);
      setHow(how === id ? null : id);
    },
    howText: HOW[id](year),
    onDrill: () => setDrill(id),
  });

  return (
    <div className={`contents ${bebasNeue.variable}`} {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-impact-page" className={bebasNeue.variable}>
        <div className={`rounded-full ${ring("year")}`}>
          <AdminGardenPageHeader
            kicker="Dashboard · Impact"
            title={
              <>
                Impact · <span className="text-[var(--sf-clay)]">{soFar ? "2026-27 SY so far" : "2025-26"}</span>
              </>
            }
            subtitle={
              soFar
                ? `Fall window closed ${DATA_WINDOWS.fall.closed} · Spring window opens ${DATA_WINDOWS.spring.opens} · Counted from roll call, skills and records`
                : "Your published 2025-26 Impact Report, in the same dashboard"
            }
            tabs={{
              items: [
                {
                  key: "2026-27",
                  label: "2026-27 so far",
                  testId: "concept-impact-year-2026-27",
                  suffix: <ConceptTapHint show={hint === "year" && year !== "2026-27"} className="-right-2.5 -top-1" />,
                },
                {
                  key: "2025-26",
                  label: "2025-26",
                  testId: "concept-impact-year-2025-26",
                  suffix: <ConceptTapHint show={hint === "year" && year !== "2025-26"} className="-right-2.5 -top-1" />,
                },
              ],
              activeKey: year,
              onChange: (key) => {
                passHint(0);
                setYear(key as ImpactYear);
                setHow(null);
              },
              ariaLabel: "School year",
            }}
          />
        </div>

        <HowItWorks
          beats={[
            {
              icon: ClipboardList,
              title: "Teachers keep records",
              text: "Roll call, skill marks, events and rosters.",
            },
            {
              icon: Calculator,
              title: "MudKitchen does the math",
              text: "Every number shows how it was counted.",
            },
            {
              icon: ImageDown,
              title: "Export for Canva",
              text: "Chart cards in your report's look, or a plain list.",
            },
          ]}
        />

        <div
          className="flex flex-wrap items-center gap-3 rounded-[20px] px-5 py-3.5"
          style={{
            background: IMPACT_COLORS.harbor,
            color: IMPACT_COLORS.navy,
          }}
        >
          <Sailboat className="h-10 w-10" />
          <p className="m-0 text-[1.6rem] uppercase leading-none" style={CAPS}>
            MudKitchen does the math. Canva tells the story.
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={year}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: PORTAL_EASE }}
            className="@container"
            data-testid="concept-impact-kpis"
          >
            <div className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
              <Kpi id="served" icon={Users} label="Students served" {...kpiProps("served")}>
                <BigNumber value={n.served} />
                <p className="m-0 text-[13px] font-semibold text-[var(--sf-soft)]">{n.servedNote}</p>
              </Kpi>

              <Kpi
                id="growth"
                icon={BarChart3}
                label="Fall → Spring growth, by grade band"
                {...kpiProps("growth")}
                howRing={ring("how-growth")}
                drillRing={ring("drill-growth")}
                howHint={hint === "how" && how !== "growth"}
              >
                <GrowthBars year={year} />
              </Kpi>

              <Kpi id="mastery" icon={Check} label="% mastered, by subject" {...kpiProps("mastery")}>
                {n.mastery ? (
                  <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                    {n.mastery.map((m, i) => (
                      <li
                        key={m.subject}
                        className="grid grid-cols-[64px_1fr_40px] items-center gap-2 text-[13px] font-extrabold text-[var(--sf-ink)]"
                      >
                        {m.subject}
                        <span className="h-3 overflow-hidden rounded-full bg-[var(--sf-ink)]/[0.07]">
                          <motion.span
                            className="block h-full rounded-full"
                            style={{ background: IMPACT_COLORS.navy }}
                            initial={reduce ? false : { width: 0 }}
                            animate={{ width: `${m.pct}%` }}
                            transition={{
                              duration: 0.7,
                              delay: reduce ? 0 : 0.06 * i,
                              ease: PORTAL_EASE,
                            }}
                          />
                        </span>
                        <span className="text-right tabular-nums">{m.pct}%</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-ink)]/80">
                    Your report gave mastery by grade band: <b>K-7 86%</b> and <b>8-12 85%</b>. With the tracker, every subject gets its own
                    number.
                  </p>
                )}
                <p className="m-0 mt-2 text-[12px] font-semibold text-[var(--sf-soft)]">Based on skills taught, like your summaries.</p>
              </Kpi>

              <Kpi id="graduates" icon={GraduationCap} label="Graduates, by next step" {...kpiProps("graduates")}>
                {n.graduates ? (
                  <>
                    <BigNumber value={n.graduates.total} suffix="graduates" />
                    <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                      {[
                        {
                          label: "Accepted into college",
                          value: n.graduates.college,
                        },
                        {
                          label: "Transferred to Hinds for the GED program",
                          value: n.graduates.ged,
                        },
                        {
                          label: "“STRONG” Award",
                          value: n.graduates.strong,
                          of: n.graduates.total,
                        },
                      ].map((row) => (
                        <li key={row.label} className="flex items-center gap-2 text-[13px] font-semibold text-[var(--sf-ink)]/85">
                          <span className="flex gap-0.5" aria-hidden>
                            {Array.from({ length: n.graduates!.total }).map((_, i) => (
                              <span
                                key={i}
                                className="h-3 w-2 rounded-[3px]"
                                style={{
                                  background: i < row.value ? IMPACT_COLORS.gold : "rgba(30,58,85,0.12)",
                                }}
                              />
                            ))}
                          </span>
                          <span className="font-extrabold tabular-nums text-[var(--sf-ink)]">
                            {row.of ? `${row.value} of ${row.of}` : row.value}
                          </span>
                          <span className="min-w-0">{row.label}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-ink)]/80">
                    Graduation is in May. Tracks fill in as each senior’s next step is picked on their record.
                  </p>
                )}
              </Kpi>

              <Kpi id="attendance" icon={ClipboardList} label="Attendance, from roll call" {...kpiProps("attendance")}>
                {n.attendance != null ? (
                  <>
                    <BigNumber value={n.attendance} suffix="%" />
                    <p className="m-0 text-[13px] font-semibold tabular-nums text-[var(--sf-soft)]">
                      Average daily attendance · {SCHOOL_DAYS_SO_FAR} school days so far
                    </p>
                  </>
                ) : (
                  <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-ink)]/80">
                    Not tracked in MudKitchen in 2025-26. This year it counts from the first morning’s roll call.
                  </p>
                )}
              </Kpi>

              <Kpi id="milestones" icon={Tent} label="Milestones" {...kpiProps("milestones")}>
                <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
                  {n.milestones.map((m) => (
                    <li key={m.id} className="rounded-[14px] bg-[var(--sf-paper)] px-3 py-2">
                      <p className="m-0 text-[24px] font-extrabold leading-none tabular-nums text-[var(--sf-ink)]">
                        <Counter value={m.value} />
                      </p>
                      <p className="m-0 mt-0.5 text-[12.5px] font-extrabold text-[var(--sf-ink)]">{m.label}</p>
                      <p className="m-0 text-[11.5px] font-semibold text-[var(--sf-soft)]">{m.note}</p>
                    </li>
                  ))}
                </ul>
              </Kpi>
            </div>
          </motion.div>
        </AnimatePresence>

        <section
          className={`scroll-mt-4 rounded-[24px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-5 shadow-[0_3px_0_0_rgba(43,36,29,0.08)] sm:p-6 ${ring("export")}`}
          aria-labelledby="impact-export"
          data-concept-impact-export
          data-testid="concept-impact-export"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">Export for Canva</p>
              <h2 id="impact-export" className="sf-display m-0 mt-1 text-[1.4rem] leading-[1.05] text-[var(--sf-ink)]">
                Chart cards in your report’s look
              </h2>
            </div>
            <button
              type="button"
              className={`${gBtnOutlineSm} relative ${ring("copy")}`}
              onClick={() => {
                passHint(2);
                void copyList();
              }}
              data-testid="concept-impact-copy"
            >
              <ConceptTapHint show={hint === "copy"} />
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied" : "Copy as list"}
            </button>
          </div>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
            {exportCards(year, schoolName).map((card) => (
              <div key={card.id} className="flex flex-col items-center gap-2">
                <div
                  ref={(el) => {
                    cardRefs.current[card.id] = el;
                  }}
                  className={`${bebasNeue.variable} relative flex aspect-square w-full max-w-[300px] flex-col overflow-hidden rounded-[6px] p-6`}
                  style={{
                    background: IMPACT_COLORS.harbor,
                    color: IMPACT_COLORS.navy,
                    fontFamily: "Helvetica, Arial, sans-serif",
                  }}
                  data-garden-skip
                  data-testid={`concept-impact-card-${card.id}`}
                >
                  {card.body}
                  <div className="mt-auto flex items-end justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">
                      {schoolName} · {year}
                    </span>
                    <Sailboat className="h-10 w-10" />
                  </div>
                </div>
                <button
                  type="button"
                  className={gBtnOutlineXs}
                  onClick={() => void download(card.id, card.label)}
                  data-concept-impact-download={card.id}
                  disabled={exporting === card.id}
                  aria-busy={exporting === card.id || undefined}
                >
                  {exporting === card.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {exporting === card.id ? "Making PNG…" : "Download PNG"}
                </button>
              </div>
            ))}
          </div>
          {copyFallback ? (
            <textarea
              readOnly
              value={copyFallback}
              rows={8}
              aria-label="Impact numbers as a list"
              className="mt-4 w-full rounded-[14px] border-[1.5px] border-[var(--sf-ink)]/15 bg-[var(--sf-paper)] p-3 text-[13px] font-semibold text-[var(--sf-ink)]"
            />
          ) : null}
        </section>

        <ConceptFootnote>
          2025-26 numbers are from your published Impact Report. 2026-27 numbers and every student name are made up for this demo.
          Roll call and enrollments are in MudKitchen today; the skills, milestones and Canva export are what we’re building for you.
        </ConceptFootnote>
      </AdminGardenPage>

      <GSidePanel
        theme={theme}
        open={drill !== null}
        onClose={() => setDrill(null)}
        testId="concept-impact-drill"
        panelId="concept-impact-drill"
        kicker={drill ? `${year} · the students behind the number` : undefined}
        title={drill ? DRILL_TITLES[drill] : "Students"}
        subtitle="Names here are made up for this demo."
        headerAside={<GChip tone="neutral">Fictional</GChip>}
      >
        {drill ? <DrillList kpi={drill} year={year} /> : null}
      </GSidePanel>
    </div>
  );
}

const DRILL_TITLES: Record<KpiId, string> = {
  served: "Students served",
  growth: "Mastery by grade band",
  mastery: "Mastery by student",
  graduates: "Graduates and next steps",
  attendance: "Attendance by student",
  milestones: "Civil Air Patrol cadets",
};

function Kpi({
  id,
  icon: Icon,
  label,
  children,
  howOpen,
  onHow,
  howText,
  onDrill,
  howRing = "",
  drillRing = "",
  howHint = false,
}: {
  id: KpiId;
  icon: typeof Users;
  label: string;
  children: ReactNode;
  howOpen: boolean;
  onHow: () => void;
  howText: string;
  onDrill: () => void;
  howRing?: string;
  drillRing?: string;
  /** Show the tap hint on "How we got this". */
  howHint?: boolean;
}) {
  const reduce = useReducedMotion() === true;
  return (
    <GCard
      kicker={
        <span className="inline-flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
        </span>
      }
      data-testid={`concept-impact-kpi-${id}`}
    >
      <div className="flex-1">{children}</div>
      <AnimatePresence initial={false}>
        {howOpen ? (
          <motion.p
            key="how"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: PORTAL_EASE }}
            className="m-0 mt-3 overflow-hidden rounded-[14px] bg-[var(--sf-sky)]/60 px-3 py-2.5 text-[12.5px] font-semibold text-[#24507a]"
            data-testid={`concept-impact-how-${id}`}
          >
            {howText}
          </motion.p>
        ) : null}
      </AnimatePresence>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={`${gBtnOutlineXs} relative ${howRing}`}
          onClick={onHow}
          aria-expanded={howOpen}
          data-testid={`concept-impact-how-toggle-${id}`}
        >
          <ConceptTapHint show={howHint} />
          <Info className="h-3.5 w-3.5" aria-hidden /> How we got this
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${howOpen ? "rotate-180" : ""}`} aria-hidden />
        </button>
        <button type="button" className={`${gBtnOutlineXs} ${drillRing}`} onClick={onDrill} data-testid={`concept-impact-drill-${id}`}>
          <Users className="h-3.5 w-3.5" aria-hidden /> See students
        </button>
      </div>
    </GCard>
  );
}

function BigNumber({ value, suffix }: { value: number; suffix?: string }) {
  return (
    <p className="sf-display m-0 text-[3rem] leading-none tabular-nums text-[var(--sf-ink)]">
      <Counter value={value} />
      {suffix ? <span className={`${suffix === "%" ? "" : "ml-2"} text-[1.1rem] text-[var(--sf-soft)]`}>{suffix}</span> : null}
    </p>
  );
}

/** Counts up to `value` (DOM writes); shows the final number first for reduced motion. */
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion() === true;
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || value === 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      el.textContent = String(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = String(value);
    };
  }, [reduce, value]);
  return <span ref={ref}>{value}</span>;
}

function GrowthBars({ year }: { year: ImpactYear }) {
  const reduce = useReducedMotion() === true;
  const rows = IMPACT[year].growth;
  const soFar = year === "2026-27";
  const H = 112;
  const base = H + 24;
  return (
    <div>
      <svg
        viewBox="0 0 260 168"
        className="w-full max-w-[300px]"
        role="img"
        aria-label={rows
          .map((r) =>
            soFar
              ? `${r.band}: Fall ${r.fall}% mastery, Spring not in yet`
              : `${r.band}: ${r.growth}% growth, ${r.accuracy}% accuracy of mastery`,
          )
          .join("; ")}
      >
        <line x1="10" x2="250" y1={base} y2={base} stroke="rgba(43,36,29,0.2)" strokeWidth="1.5" />
        {rows.map((r, i) => {
          const x = 34 + i * 120;
          const value = soFar ? (r.fall ?? 0) : r.accuracy;
          const h = (value / 100) * H;
          return (
            <g key={r.band}>
              <motion.rect
                x={x}
                width="40"
                rx="6"
                fill={IMPACT_COLORS.navy}
                initial={reduce ? false : { height: 0, y: base }}
                animate={{ height: h, y: base - h }}
                transition={{
                  duration: 0.7,
                  delay: reduce ? 0 : 0.1 * i,
                  ease: PORTAL_EASE,
                }}
              />
              <text x={x + 20} y={base - h + 15} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">
                {value}%
              </text>
              {soFar ? (
                <rect
                  x={x + 46}
                  y={base - 0.8 * H}
                  width="40"
                  height={0.8 * H}
                  rx="6"
                  fill="none"
                  stroke={IMPACT_COLORS.navy}
                  strokeOpacity="0.35"
                  strokeDasharray="4 4"
                />
              ) : (
                <g>
                  <rect x={x + 44} y={base - h - 4} width="44" height="20" rx="10" fill={IMPACT_COLORS.gold} />
                  <text x={x + 66} y={base - h + 10} textAnchor="middle" fontSize="11" fontWeight="800" fill={IMPACT_COLORS.navy}>
                    +{r.growth}%
                  </text>
                </g>
              )}
              <text x={x + 40} y={base + 18} textAnchor="middle" fontSize="12" fontWeight="800" fill="#2b241d">
                {r.band}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-bold text-[var(--sf-soft)]">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: IMPACT_COLORS.navy }} />{" "}
          {soFar ? "Fall window mastery" : "Accuracy of mastery"}
        </span>
        {soFar ? (
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-dashed"
              style={{ borderColor: "rgba(30,58,85,0.4)" }}
            />{" "}
            Spring, from Apr 6
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: IMPACT_COLORS.gold }} /> Fall to Spring growth
          </span>
        )}
      </p>
      {soFar ? (
        <p className="m-0 mt-1.5 text-[13px] font-semibold text-[var(--sf-ink)]/80">
          Only the Fall window is in. Spring opens {DATA_WINDOWS.spring.opens}, and growth shows up then.
        </p>
      ) : (
        <p className="m-0 mt-1.5 text-[13px] font-semibold text-[var(--sf-ink)]/80">
          {rows.map((r) => `${r.band}: ${r.growth}% growth, ${r.accuracy}% accuracy of mastery`).join(" · ")}
        </p>
      )}
    </div>
  );
}

function DrillList({ kpi, year }: { kpi: KpiId; year: ImpactYear }) {
  const soFar = year === "2026-27";
  if (kpi === "graduates") {
    if (soFar)
      return <p className="m-0 text-[14px] font-semibold text-[var(--sf-soft)]">No graduates yet this year. Seniors graduate in May.</p>;
    return (
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {GRADUATES_2526.map((g) => (
          <li key={g.name} className="flex items-center gap-3 rounded-[12px] px-2 py-2 odd:bg-[var(--sf-paper)]">
            <GardenAvatar name={g.name} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">{g.name}</span>
              <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">{g.track}</span>
            </span>
            {g.strong ? <GChip tone="warning">STRONG Award</GChip> : null}
          </li>
        ))}
      </ul>
    );
  }
  if (kpi === "milestones") {
    return (
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {CADETS.slice(0, soFar ? 9 : 8).map((name) => (
          <li key={name} className="flex items-center gap-3 rounded-[12px] px-2 py-2 odd:bg-[var(--sf-paper)]">
            <GardenAvatar name={name} size="sm" />
            <span className="flex-1 text-[14px] font-extrabold text-[var(--sf-ink)]">{name}</span>
            <GChip tone="info">Cadet</GChip>
          </li>
        ))}
      </ul>
    );
  }
  const rows = kpi === "growth" ? [...CLASSMATES].sort((a, b) => a.band.localeCompare(b.band)) : CLASSMATES;
  return (
    <div className="flex flex-col gap-2">
      {kpi === "served" ? (
        <p className="m-0 text-[12.5px] font-semibold text-[var(--sf-soft)]">
          Showing {CLASSMATES.length} of {IMPACT[year].served}.
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {rows.map((s) => {
          const value =
            kpi === "attendance"
              ? soFar
                ? `${Math.round((s.present / SCHOOL_DAYS_SO_FAR) * 100)}% · ${s.present} of ${SCHOOL_DAYS_SO_FAR} days`
                : "Not tracked last year"
              : kpi === "served"
                ? s.program
                : `ELA ${s.ela}% · Math ${s.math}%`;
          return (
            <li key={s.id} className="flex items-center gap-3 rounded-[12px] px-2 py-2 odd:bg-[var(--sf-paper)]">
              <GardenAvatar name={`${s.firstName} ${s.lastName}`} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">
                  {s.firstName} {s.lastName}
                </span>
                <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">
                  {s.grade === "K" ? "Kindergarten" : `${s.grade} grade`}
                  {kpi === "growth" ? ` · ${s.band}` : ""}
                </span>
              </span>
              <span className="text-right text-[12.5px] font-extrabold tabular-nums text-[var(--sf-ink)]">{value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Export cards                                                        */
/* ------------------------------------------------------------------ */

function exportCards(year: ImpactYear, schoolName: string): { id: string; label: string; body: ReactNode }[] {
  void schoolName;
  const n = IMPACT[year];
  const soFar = year === "2026-27";
  const big = (v: ReactNode) => (
    <p className="m-0 text-[96px] leading-[0.9]" style={CAPS}>
      {v}
    </p>
  );
  const head = (t: string) => (
    <p className="m-0 text-[30px] uppercase leading-none" style={CAPS}>
      {t}
    </p>
  );
  const cards: { id: string; label: string; body: ReactNode }[] = [
    {
      id: "served",
      label: "Students served",
      body: (
        <>
          {big(n.served)}
          {head("Students served")}
          <p className="m-0 mt-2 text-[14px] font-bold">{n.servedNote}</p>
        </>
      ),
    },
    {
      id: "growth",
      label: "Growth",
      body: (
        <>
          {head(soFar ? "Fall mastery" : "Growth by grade")}
          <div className="mt-3 flex flex-col gap-2.5">
            {n.growth.map((g) => (
              <div key={g.band}>
                <p className="m-0 flex items-baseline justify-between text-[15px] font-extrabold">
                  <span>{g.band}</span>
                  <span className="text-[40px] leading-none" style={CAPS}>
                    {soFar ? `${g.fall}%` : `${g.growth}%`}
                  </span>
                </p>
                <div className="h-3 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${soFar ? g.fall : g.accuracy}%`,
                      background: IMPACT_COLORS.gold,
                    }}
                  />
                </div>
                <p className="m-0 mt-0.5 text-[11px] font-bold">{soFar ? "Fall window" : `${g.accuracy}% accuracy of mastery`}</p>
              </div>
            ))}
          </div>
        </>
      ),
    },
  ];
  if (n.graduates) {
    cards.push({
      id: "graduates",
      label: "Graduates",
      body: (
        <>
          {big(n.graduates.total)}
          {head("Graduates")}
          <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-[14px] font-bold">
            <li>{n.graduates.strong} received the “STRONG” Award</li>
            <li>{n.graduates.college} accepted into college</li>
            <li>{n.graduates.ged} transferred to Hinds for the GED</li>
          </ul>
        </>
      ),
    });
  } else if (n.attendance != null) {
    cards.push({
      id: "attendance",
      label: "Attendance",
      body: (
        <>
          {big(`${n.attendance}%`)}
          {head("Attendance")}
          <p className="m-0 mt-2 text-[14px] font-bold">Average daily attendance, {SCHOOL_DAYS_SO_FAR} school days so far</p>
        </>
      ),
    });
  }
  cards.push({
    id: "milestones",
    label: "Milestones",
    body: (
      <>
        {head("Milestones")}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {n.milestones.map((m) => (
            <div key={m.id} className="rounded-[4px] bg-white/70 px-2 py-1.5">
              <p className="m-0 text-[32px] leading-none" style={CAPS}>
                {m.value}
              </p>
              <p className="m-0 text-[11px] font-extrabold uppercase">{m.label}</p>
              <p className="m-0 text-[10px] font-semibold">{m.note}</p>
            </div>
          ))}
        </div>
      </>
    ),
  });
  return cards;
}

function exportList(year: ImpactYear): string {
  const n = IMPACT[year];
  const lines = [`Impact ${year}${year === "2026-27" ? " (so far)" : ""}`, `Students served: ${n.served} (${n.servedNote})`];
  for (const g of n.growth) {
    lines.push(
      g.growth != null
        ? `${g.band}: ${g.growth}% growth, ${g.accuracy}% accuracy of mastery`
        : `${g.band}: ${g.fall}% mastery in the Fall window (Spring opens Apr 6)`,
    );
  }
  if (n.mastery) lines.push(`Mastered, by subject: ${n.mastery.map((m) => `${m.subject} ${m.pct}%`).join(", ")}`);
  if (n.graduates) {
    lines.push(`Graduates: ${n.graduates.total}`);
    lines.push(`  ${n.graduates.strong} received the "STRONG" Award`);
    lines.push(`  ${n.graduates.college} accepted into college`);
    lines.push(`  ${n.graduates.ged} transferred to Hinds for the GED program`);
  }
  if (n.attendance != null) lines.push(`Attendance: ${n.attendance}% (roll call, ${SCHOOL_DAYS_SO_FAR} school days)`);
  for (const m of n.milestones) lines.push(`${m.label}: ${m.value} (${m.note})`);
  return lines.join("\n");
}
