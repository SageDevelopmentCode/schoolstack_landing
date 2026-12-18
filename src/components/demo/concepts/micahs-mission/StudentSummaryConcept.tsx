"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Download,
  Ear,
  Eye,
  FileText,
  Hand,
  Layers,
  Loader2,
  PenLine,
  Send,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";
import { Tick } from "@/components/garden/ui";
import { AdminGardenPage, AdminGardenPageHeader, BusyLabel, gBtnOutlineXs } from "@/components/school-admin/garden/kit";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { GCard, GChip, G_FOCUS, G_TOGGLE, G_TOGGLE_OFF, G_TOGGLE_ON, gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import { bebasNeue } from "@/lib/fonts/local";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, revealInConcept, useConceptScript } from "../useConceptScript";
import { ConceptFootnote, EmailPreview } from "./parts";
import {
  ACCOMMODATION_SUBJECTS,
  CIRCLE_LEVELS,
  CLASSMATES,
  DATA_WINDOWS,
  FULL_CIRCLE,
  IMPACT_COLORS,
  JOSIAH,
  JOSIAH_ACCOMMODATIONS,
  JOSIAH_MARKS_LATEST,
  JOSIAH_RUBRIC,
  RUBRIC_TEACHER_NOTE,
  SCHOOL_CONTACT,
  SKILLS,
  SUBJECTS,
  TAUGHT_WAYS,
  areaBreakdown,
  isTaught,
  rubricAverage,
  subjectMastery,
  type SubjectId,
} from "./skills-fixtures";
import { DONUT_COLORS, Donut, HowItWorks, STATUS_STYLES, Sailboat, StatusPill } from "./skills-parts";

type Window = "fall" | "spring" | "both";
type Focus = "student" | "window" | "generate" | "pages" | "share" | "email" | null;

const MARKS = JOSIAH_MARKS_LATEST;
const TAUGHT_COUNT = SKILLS.filter((s) => isTaught(MARKS[s.id]?.status ?? "not-introduced")).length;

const STAGES = [
  `Reading ${SKILLS.length} skills and their latest marks`,
  `Drawing ELA and Math charts from ${TAUGHT_COUNT} skills taught`,
  `Adding ${JOSIAH_ACCOMMODATIONS.length} supports across ${ACCOMMODATION_SUBJECTS.length} subjects`,
  `Scoring the Daily Living rubric (${JOSIAH_RUBRIC.length} tasks)`,
  "Adding Full Circle and teacher notes",
  "Laying out 8 pages",
];

const PAGES = [
  { id: "cover", label: "Cover" },
  { id: "supports", label: "Supports" },
  { id: "ela", label: "ELA" },
  { id: "math", label: "Math" },
  { id: "taught", label: "How taught" },
  { id: "circle", label: "Full Circle" },
  { id: "rubric", label: "Rubric" },
  { id: "dates", label: "Data dates" },
] as const;
type PageId = (typeof PAGES)[number]["id"];

const WINDOW_LABEL: Record<Window, string> = {
  fall: "Semester I",
  spring: "Semester II",
  both: "Semester I & Semester II",
};

/**
 * Student Summary (admin concept). Pick a student and a data window, watch MudKitchen build
 * the school's own 8-page summary from what teachers marked (skills, rubric, Full Circle,
 * supports), then share it to the family portal, download it, or build all 14 at once.
 */
export default function StudentSummaryConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="my_school" subtab="students" testId="concept-student-summary">
      {({ theme, schoolName }) => <SummaryBody theme={theme} schoolName={schoolName} />}
    </ConceptAdminFrame>
  );
}

function SummaryBody({ theme, schoolName }: { theme: ParentThemeTokens; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const [studentId, setStudentId] = useState("josiah");
  const [win, setWin] = useState<Window>("fall");
  const [stage, setStage] = useState<number | null>(null);
  const [page, setPage] = useState<PageId>("cover");
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchDone, setBatchDone] = useState(0);
  const [focus, setFocus] = useState<Focus>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const picked = CLASSMATES.find((s) => s.id === studentId) ?? CLASSMATES[0];
  const isJosiah = picked.id === "josiah";
  const ready = stage !== null && stage >= STAGES.length;
  const building = stage !== null && stage < STAGES.length;
  const canGenerate = isJosiah && win !== "spring" && !building;

  const generate = useCallback(() => {
    setShared(false);
    setPage("cover");
    if (reduce) {
      setStage(STAGES.length);
      return;
    }
    setStage(0);
    STAGES.forEach((_, i) => later(600 * (i + 1), () => setStage(i + 1)));
  }, [later, reduce]);

  const share = useCallback(() => {
    setSharing(true);
    later(700, () => {
      setSharing(false);
      setShared(true);
      adminToast.success("Shared with the Carter family.", {
        id: "concept-summary-share",
        description: "It's in their portal under Josiah › Documents. Danielle gets an email.",
      });
    });
  }, [later]);

  const runBatch = useCallback(() => {
    setBatchOpen(true);
    if (reduce) {
      setBatchDone(CLASSMATES.length);
      return;
    }
    setBatchDone(0);
    CLASSMATES.forEach((_, i) => later(220 * (i + 1), () => setBatchDone(i + 1)));
  }, [later, reduce]);

  const { interruptProps } = useConceptScript(
    "micahs-mission:student-summary",
    useMemo(
      () => [
        {
          wait: 1000,
          run: () => {
            revealInConcept("[data-concept-summary-generate]");
            setFocus("student");
          },
        },
        { wait: 900, run: () => setFocus("window") },
        { wait: 900, run: () => setFocus("generate") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-summary-generate]")?.click();
          },
        },
        {
          wait: 900,
          run: () => revealInConcept("[data-testid=concept-summary-preview]", "start"),
        },
        { wait: 600 * STAGES.length + 500, run: () => setFocus("pages") },
        { wait: 600, run: () => setPage("ela") },
        { wait: 1900, run: () => setPage("rubric") },
        {
          wait: 1900,
          run: () => {
            revealInConcept("[data-concept-summary-share]");
            setFocus("share");
          },
        },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-summary-share]")?.click();
          },
        },
        {
          wait: 1300,
          run: () => {
            revealInConcept("[data-testid=concept-summary-email]");
            setFocus("email");
          },
        },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [],
    ),
  );
  const ring = (key: Focus) => (focus === key ? SCRIPT_RING : "");

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-summary-page">
        <AdminGardenPageHeader
          kicker="My School · Students"
          title={
            <>
              Student <span className="text-[var(--sf-clay)]">summaries</span>
            </>
          }
          subtitle={
            <span className="tabular-nums">
              2026-27 · {CLASSMATES.length} students · Fall window closed {DATA_WINDOWS.fall.closed} · Spring window{" "}
              {DATA_WINDOWS.spring.range}
            </span>
          }
        />

        <HowItWorks
          beats={[
            {
              icon: Users,
              title: "Pick a student and a window",
              text: "Fall, Spring or both semesters.",
            },
            {
              icon: Sparkles,
              title: "MudKitchen builds it",
              text: "From the skills, rubric, Full Circle and supports teachers marked.",
            },
            {
              icon: Share2,
              title: "Share or print",
              text: "To the family portal, as a PDF, or all 14 at once.",
            },
          ]}
        />

        <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]" data-testid="concept-summary-before-after">
          <div className="flex items-start gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/20 bg-white/70 px-4 py-3">
            <PenLine className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sf-soft)]" aria-hidden />
            <span>
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--sf-soft)]">Before</span>
              <span className="block text-[15px] font-extrabold text-[var(--sf-ink)]">Built by hand in Canva</span>
              <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                Every skill, score and chart copied in, page by page, for each student.
              </span>
            </span>
          </div>
          <div className="hidden items-center md:flex" aria-hidden>
            <ArrowRight className="h-6 w-6 text-[var(--sf-clay)]" />
          </div>
          <div className="flex items-start gap-3 rounded-[18px] border-[1.5px] border-[var(--sf-forest)]/25 bg-[var(--sf-mint)]/70 px-4 py-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sf-forest)]" aria-hidden />
            <span>
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--sf-forest)]">With MudKitchen</span>
              <span className="block text-[15px] font-extrabold text-[var(--sf-ink)]">Built from what teachers marked</span>
              <span className="block text-[12.5px] font-semibold text-[var(--sf-ink)]/70">
                Same pages, same format. Change a mark, rebuild in seconds.
              </span>
            </span>
          </div>
        </div>

        <div className="@container">
          <div className="grid items-start gap-5 @5xl:grid-cols-[340px_minmax(0,1fr)]">
            <GCard index={1} kicker="Generate" title="Student Summary">
              <div className="@container">
                <div className="grid gap-x-5 gap-y-4 @xl:grid-cols-2 @5xl:grid-cols-1">
                  <div>
                    <p className="m-0 text-[12.5px] font-extrabold text-[var(--sf-ink)]">1. Student</p>
                    <ul
                      className={`m-0 mt-1.5 flex max-h-[220px] list-none flex-col gap-0.5 overflow-y-auto rounded-[14px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] p-1 ${ring("student")}`}
                      role="radiogroup"
                      aria-label="Student"
                    >
                      {CLASSMATES.map((s) => {
                        const on = s.id === studentId;
                        return (
                          <li key={s.id}>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setStudentId(s.id)}
                              className={`flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-left ${G_FOCUS} ${
                                on ? "bg-white shadow-[0_2px_0_0_rgba(43,36,29,0.12)]" : "hover:bg-white/60"
                              }`}
                              data-testid={`concept-summary-student-${s.id}`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-[13.5px] font-extrabold text-[var(--sf-ink)]">
                                  {s.firstName} {s.lastName}
                                </span>
                                <span className="block text-[11.5px] font-semibold text-[var(--sf-soft)]">
                                  {s.grade === "K" ? "Kindergarten" : `${s.grade} grade`} · working at{" "}
                                  {s.functional === "K" ? "K" : s.functional}
                                </span>
                              </span>
                              {on ? <Check className="h-4 w-4 shrink-0 text-[var(--sf-clay-deep)]" aria-hidden /> : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div>
                    <p className="m-0 text-[12.5px] font-extrabold text-[var(--sf-ink)]">2. Data window</p>
                    <div
                      className={`mt-1.5 flex flex-wrap gap-1.5 rounded-full ${ring("window")}`}
                      role="radiogroup"
                      aria-label="Data window"
                    >
                      {(["fall", "spring", "both"] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          role="radio"
                          aria-checked={win === w}
                          onClick={() => setWin(w)}
                          className={`${G_TOGGLE} ${win === w ? G_TOGGLE_ON : G_TOGGLE_OFF}`}
                          data-testid={`concept-summary-window-${w}`}
                        >
                          {w === "fall" ? "Fall" : w === "spring" ? "Spring" : "Both"}
                        </button>
                      ))}
                    </div>
                    <p className="m-0 mt-1.5 text-[12px] font-semibold text-[var(--sf-soft)]">
                      {win === "spring"
                        ? `No Spring marks yet: the window is ${DATA_WINDOWS.spring.range}. Pick Both to get Fall now, with Spring ready to fill in.`
                        : win === "both"
                          ? `Fall marks now; the Spring column fills in ${DATA_WINDOWS.spring.range}.`
                          : `${DATA_WINDOWS.fall.range}, the first 40 days of school.`}
                    </p>

                    {!isJosiah ? (
                      <div className="mt-4 rounded-[14px] border-[1.5px] border-dashed border-[var(--sf-ink)]/18 bg-white p-3">
                        <p className="m-0 text-[13px] font-extrabold text-[var(--sf-ink)]">
                          {picked.firstName}’s summary works the same way
                        </p>
                        <p className="m-0 mt-0.5 text-[12px] font-semibold text-[var(--sf-soft)]">
                          This concept builds Josiah’s in full. Or build every student’s at once below.
                        </p>
                        <button type="button" className={`${gBtnOutlineXs} mt-2`} onClick={() => setStudentId("josiah")}>
                          Pick Josiah
                        </button>
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-col gap-2">
                      <button
                        type="button"
                        className={`${gBtnPopSm} ${ring("generate")}`}
                        onClick={generate}
                        disabled={!canGenerate}
                        aria-busy={building || undefined}
                        data-concept-summary-generate
                        data-testid="concept-summary-generate"
                      >
                        <BusyLabel busy={building} busyLabel="Building…" icon={<FileText className="h-4 w-4" aria-hidden />}>
                          Generate summary
                        </BusyLabel>
                      </button>
                      <button type="button" className={gBtnOutlineSm} onClick={runBatch} data-testid="concept-summary-batch">
                        <Layers className="h-4 w-4" aria-hidden /> Generate for all {CLASSMATES.length}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </GCard>

            <GCard
              index={2}
              kicker={ready ? `${JOSIAH.firstName} ${JOSIAH.lastName} · ${WINDOW_LABEL[win]}` : "Preview"}
              title={ready ? "Ready to share" : building ? "Building the summary…" : "Your summary appears here"}
              action={
                ready ? (
                  <GChip tone="success">
                    <Check className="h-3 w-3" aria-hidden /> 8 pages
                  </GChip>
                ) : null
              }
              data-testid="concept-summary-preview"
            >
              {stage === null ? (
                <div
                  className="flex flex-col items-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/18 px-6 py-10 text-center"
                  style={{ background: IMPACT_COLORS.harbor }}
                >
                  <Sailboat className="h-16 w-16" />
                  <p className="m-0 max-w-[420px] text-[14px] font-semibold text-[var(--sf-ink)]/75">
                    Pick Josiah and Fall, then tap Generate summary. You get the same 8 pages you make in Canva today: cover, supports, ELA
                    and Math, how skills were taught, Full Circle, the rubric and the data dates.
                  </p>
                </div>
              ) : building ? (
                <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-live="polite" data-testid="concept-summary-stages">
                  {STAGES.map((label, i) => {
                    const done = i < (stage ?? 0);
                    const current = i === stage;
                    return (
                      <li
                        key={label}
                        className={`flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-extrabold transition-colors ${
                          current
                            ? "bg-[var(--sf-accent-wash)] text-[var(--sf-ink)]"
                            : done
                              ? "text-[var(--sf-ink)]/80"
                              : "text-[var(--sf-soft)]"
                        }`}
                      >
                        {done ? (
                          <Tick className="h-6 w-6 shrink-0" />
                        ) : current ? (
                          <Loader2 className="h-6 w-6 shrink-0 animate-spin text-[var(--sf-clay)]" aria-hidden />
                        ) : (
                          <span aria-hidden className="h-6 w-6 shrink-0 rounded-full border-2 border-[var(--sf-ink)]/20" />
                        )}
                        {label}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="flex flex-col gap-4">
                  <div
                    className={`flex gap-1.5 overflow-x-auto rounded-full pb-1 [scrollbar-width:none] ${ring("pages")}`}
                    role="tablist"
                    aria-label="Pages"
                  >
                    {PAGES.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={page === p.id}
                        onClick={() => setPage(p.id)}
                        className={`${G_TOGGLE} shrink-0 ${page === p.id ? G_TOGGLE_ON : G_TOGGLE_OFF}`}
                        data-testid={`concept-summary-page-${p.id}`}
                      >
                        <span className="tabular-nums opacity-70">{i + 1}</span>
                        &nbsp;{p.label}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-[18px] bg-[var(--sf-ink)]/[0.06] p-3 sm:p-5">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={page}
                        initial={reduce ? false : { opacity: 0, y: 10, rotate: -0.6 }}
                        animate={{ opacity: 1, y: 0, rotate: 0 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.28, ease: PORTAL_EASE }}
                        className={`${bebasNeue.variable} mx-auto w-full max-w-[600px]`}
                        data-garden-skip
                      >
                        <SummaryPage page={page} win={win} schoolName={schoolName} />
                        <p className="m-0 mt-2 text-center text-[11.5px] font-bold text-[var(--sf-soft)]">
                          Page {PAGES.findIndex((p) => p.id === page) + 1} of {PAGES.length}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      className={gBtnOutlineSm}
                      onClick={() =>
                        adminToast.success("Student summary saved.", {
                          id: "concept-summary-download",
                          description: "josiah-carter-student-summary-2026-27.pdf, 8 pages, is in your downloads.",
                        })
                      }
                    >
                      <Download className="h-4 w-4" aria-hidden /> Download PDF
                    </button>
                    <button
                      type="button"
                      className={`${gBtnPopSm} ${ring("share")}`}
                      onClick={share}
                      disabled={sharing || shared}
                      aria-busy={sharing || undefined}
                      data-concept-summary-share
                      data-testid="concept-summary-share"
                    >
                      {shared ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden /> Shared with family
                        </>
                      ) : (
                        <BusyLabel busy={sharing} busyLabel="Sharing…" icon={<Send className="h-4 w-4" aria-hidden />}>
                          Share to family portal
                        </BusyLabel>
                      )}
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {shared ? (
                      <motion.div
                        key="email"
                        initial={reduce ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        transition={{ duration: 0.35, ease: PORTAL_EASE }}
                        className={`overflow-hidden rounded-[18px] ${ring("email")}`}
                        data-testid="concept-summary-email"
                      >
                        <p className="m-0 mb-2 text-[12.5px] font-extrabold text-[var(--sf-soft)]">The email Danielle gets</p>
                        <EmailPreview
                          from={`${JOSIAH.teacher} via ${schoolName}`}
                          to={`${JOSIAH.guardian} <${JOSIAH.guardianEmail}>`}
                          subject={`Josiah’s Student Summary: ${WINDOW_LABEL[win]}`}
                        >
                          <p className="m-0">Hi Danielle,</p>
                          <p className="m-0">
                            Josiah’s Student Summary for {WINDOW_LABEL[win]} is ready. Open your family portal and go to Josiah › Documents
                            to read it or print it.
                          </p>
                          <p className="m-0">
                            He mastered Blends this week, and he is building great habits in the kitchen and garden. Ask him about his
                            letter tiles!
                          </p>
                          <p className="m-0">
                            {JOSIAH.teacher}
                            <br />
                            {schoolName} · <span className="whitespace-nowrap">{SCHOOL_CONTACT.phone}</span>
                          </p>
                        </EmailPreview>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              )}
            </GCard>
          </div>
        </div>

        <ConceptFootnote>
          Concept: the pages follow your own Student Summary. Josiah and his classmates are made up for this demo. Families already see
          shared documents in their portal today.
        </ConceptFootnote>
      </AdminGardenPage>

      <GDialog
        theme={theme}
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        size="lg"
        title={batchDone < CLASSMATES.length ? `Building ${CLASSMATES.length} summaries…` : `${CLASSMATES.length} summaries are ready`}
        description={
          batchDone < CLASSMATES.length ? undefined : `${WINDOW_LABEL[win === "spring" ? "both" : win]}, in your Student Summary format.`
        }
        data-testid="concept-summary-batch-dialog"
        footer={
          batchDone < CLASSMATES.length ? null : (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={gBtnOutlineSm}
                onClick={() =>
                  adminToast.success(`${CLASSMATES.length} summaries saved as one PDF.`, {
                    id: "concept-summary-batch-download",
                    description: "One student per section, ready to print.",
                  })
                }
              >
                <Download className="h-4 w-4" aria-hidden /> Download all
              </button>
              <button
                type="button"
                className={gBtnPopSm}
                onClick={() => {
                  setBatchOpen(false);
                  adminToast.success(`Shared with ${CLASSMATES.length} families.`, {
                    id: "concept-summary-batch-share",
                    description: "Each family sees only their own child's summary.",
                  });
                }}
              >
                <Send className="h-4 w-4" aria-hidden /> Share all to family portals
              </button>
            </div>
          )
        }
      >
        <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2" aria-live="polite">
          {CLASSMATES.map((s, i) => {
            const done = i < batchDone;
            return (
              <li
                key={s.id}
                className={`flex items-center gap-2.5 rounded-[12px] px-2.5 py-1.5 ${done ? "bg-[var(--sf-mint)]/60" : "bg-[var(--sf-paper)]"}`}
              >
                {done ? (
                  <Tick className="h-5 w-5 shrink-0" />
                ) : i === batchDone ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[var(--sf-clay)]" aria-hidden />
                ) : (
                  <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--sf-ink)]/20" />
                )}
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold text-[var(--sf-ink)]">
                  {s.firstName} {s.lastName}
                </span>
                <span className="text-[11.5px] font-bold tabular-nums text-[var(--sf-soft)]">
                  ELA {s.ela}% · Math {s.math}%
                </span>
              </li>
            );
          })}
        </ul>
      </GDialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The printed pages                                                   */
/* ------------------------------------------------------------------ */

const PAPER =
  "relative flex w-full flex-col overflow-hidden rounded-[6px] bg-white p-5 text-[12px] leading-snug text-[#1E3A55] shadow-[0_14px_30px_-16px_rgba(43,36,29,0.5)] ring-1 ring-[var(--sf-ink)]/10 sm:aspect-[8.5/11] sm:p-7";
const CAPS: CSSProperties = {
  fontFamily: "var(--font-bebas-neue), 'Arial Narrow', 'Roboto Condensed', sans-serif",
  letterSpacing: "0.04em",
};

function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-3">
      <p className="m-0 text-[26px] uppercase leading-none" style={CAPS}>
        {children}
      </p>
      {sub ? <p className="m-0 mt-1 text-[11px] font-semibold italic text-[#1E3A55]/70">{sub}</p> : null}
    </div>
  );
}

function PageFooter({ schoolName }: { schoolName: string }) {
  return (
    <p className="m-0 mt-auto flex items-center justify-between gap-2 border-t border-[#1E3A55]/15 pt-2 text-[9.5px] font-semibold text-[#1E3A55]/60">
      <span>
        {JOSIAH.firstName} {JOSIAH.lastName} · Student Summary 2026-27
      </span>
      <span>{schoolName}</span>
    </p>
  );
}

function SummaryPage({ page, win, schoolName }: { page: PageId; win: Window; schoolName: string }) {
  if (page === "cover") {
    return (
      <div
        className={`${PAPER} items-center justify-center text-center`}
        style={{ background: IMPACT_COLORS.harbor }}
        data-testid="concept-summary-cover"
      >
        <Sailboat className="h-28 w-28" title="Sailboat" />
        <p className="m-0 mt-3 text-[13px] font-extrabold uppercase tracking-[0.2em]">{schoolName}</p>
        <p className="m-0 mt-2 text-[46px] uppercase leading-none" style={CAPS}>
          Student Summary
        </p>
        <p className="m-0 mt-1 text-[13px] font-bold">2026-27 · {WINDOW_LABEL[win]}</p>
        <p className="m-0 mt-5 text-[22px] font-extrabold">
          {JOSIAH.firstName} {JOSIAH.lastName}
        </p>
        <div className="mt-4 grid w-full max-w-[360px] grid-cols-2 gap-2">
          <div className="rounded-[10px] bg-white px-3 py-2.5">
            <p className="m-0 text-[15px] uppercase" style={CAPS}>
              Functional Level
            </p>
            <p className="m-0 text-[17px] font-extrabold">{JOSIAH.functionalLevel}</p>
          </div>
          <div className="rounded-[10px] bg-white px-3 py-2.5">
            <p className="m-0 text-[15px] uppercase" style={CAPS}>
              Grade Level
            </p>
            <p className="m-0 text-[17px] font-extrabold">{JOSIAH.gradeLevel}</p>
          </div>
        </div>
        <p className="m-0 mt-5 text-[11.5px] font-semibold">
          {JOSIAH.program} · Teacher: {JOSIAH.teacher}
        </p>
      </div>
    );
  }
  if (page === "supports") {
    return (
      <div className={PAPER}>
        <PageTitle sub="The supports Josiah uses, by subject. Saved once on his profile.">Accommodations</PageTitle>
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr style={{ background: IMPACT_COLORS.harbor }}>
              <th className="px-2 py-1.5 text-left font-extrabold">Support</th>
              {ACCOMMODATION_SUBJECTS.map((s) => (
                <th key={s} className="px-1 py-1.5 text-center font-extrabold">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {JOSIAH_ACCOMMODATIONS.map((a) => (
              <tr key={a.id} className="border-b border-[#1E3A55]/10">
                <td className="px-2 py-2 font-semibold">{a.label}</td>
                {ACCOMMODATION_SUBJECTS.map((s) => (
                  <td key={s} className="px-1 py-2 text-center">
                    {a.subjects[s] ? (
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-white"
                        style={{ background: IMPACT_COLORS.navy }}
                        aria-label="Yes"
                      >
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                    ) : (
                      <span className="text-[#1E3A55]/30" aria-label="No">
                        ·
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <PageFooter schoolName={schoolName} />
      </div>
    );
  }
  if (page === "ela" || page === "math") {
    return <SubjectPage subject={page} win={win} schoolName={schoolName} />;
  }
  if (page === "taught") {
    const counts = TAUGHT_WAYS.map((w) => ({
      ...w,
      skills: SKILLS.filter((s) => MARKS[s.id]?.taught?.includes(w.id)),
    }));
    const icons = { see: Eye, hear: Ear, do: Hand } as const;
    return (
      <div className={PAPER}>
        <PageTitle sub="From the “how it was taught” teachers noted when they marked a skill.">
          Skills: Taught Visually, Auditorily, &amp; Kinesthetically
        </PageTitle>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {counts.map((c) => {
            const Icon = icons[c.id];
            return (
              <div key={c.id} className="rounded-[10px] p-3" style={{ background: IMPACT_COLORS.harbor }}>
                <Icon className="h-5 w-5" aria-hidden />
                <p className="m-0 mt-1 text-[18px] uppercase" style={CAPS}>
                  {c.hint}
                </p>
                <p className="m-0 text-[26px] font-extrabold tabular-nums leading-none">{c.skills.length}</p>
                <p className="m-0 text-[10.5px] font-semibold">skills</p>
                <ul className="m-0 mt-1.5 list-disc pl-4 text-[10.5px]">
                  {c.skills.slice(0, 4).map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="m-0 mt-3 text-[11px] font-semibold">
          Josiah does his best work when he can see it and do it: letter tiles, the bead line, and building before writing.
        </p>
        <PageFooter schoolName={schoolName} />
      </div>
    );
  }
  if (page === "circle") {
    return (
      <div className={PAPER}>
        <PageTitle sub="Social-emotional, daily living and spiritual growth.">Learning Full-Circle to Serve Full-Circle</PageTitle>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {FULL_CIRCLE.map((g) => (
            <div key={g.id} className="flex flex-col rounded-[10px] p-3" style={{ background: IMPACT_COLORS.harbor }}>
              <p className="m-0 text-[17px] uppercase leading-tight" style={CAPS}>
                {g.title}
              </p>
              <p className="m-0 text-[10px] font-semibold italic">({g.where})</p>
              <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                {g.items.map((item) => (
                  <li key={item.id} className="rounded-[8px] bg-white px-2 py-1.5">
                    <p className="m-0 text-[11.5px] font-extrabold">{item.label}</p>
                    <p
                      className="m-0 text-[10.5px] font-semibold"
                      style={{
                        color: item.level === "consistent" ? "#2f6b45" : "#8a6500",
                      }}
                    >
                      {CIRCLE_LEVELS.find((l) => l.id === item.level)?.label}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <PageFooter schoolName={schoolName} />
      </div>
    );
  }
  if (page === "rubric") {
    const avg = rubricAverage(JOSIAH_RUBRIC);
    return (
      <div className={PAPER} data-testid="concept-summary-rubric">
        <PageTitle>Rubric: Daily Living Real-World</PageTitle>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr style={{ background: IMPACT_COLORS.harbor }}>
              <th className="px-2 py-1 text-left font-extrabold">Task</th>
              <th className="px-1 py-1 text-center font-extrabold">Rubric Score</th>
              <th className="px-1 py-1 text-center font-extrabold">Student’s Score</th>
              <th className="hidden px-2 py-1 text-left font-extrabold sm:table-cell">Subjects</th>
            </tr>
          </thead>
          <tbody>
            {JOSIAH_RUBRIC.map((t) => (
              <tr key={t.id} className="border-b border-[#1E3A55]/10">
                <td className="px-2 py-1 font-semibold">{t.task}</td>
                <td className="px-1 py-1 text-center tabular-nums">10</td>
                <td className="px-1 py-1 text-center font-extrabold tabular-nums">{t.score}</td>
                <td className="hidden px-2 py-1 sm:table-cell">{t.subjects}</td>
              </tr>
            ))}
            <tr style={{ background: IMPACT_COLORS.gold }}>
              <td className="px-2 py-1.5 font-extrabold">TOTAL SCORE</td>
              <td className="px-1 py-1.5 text-center tabular-nums">10</td>
              <td className="px-1 py-1.5 text-center font-extrabold tabular-nums">{avg}</td>
              <td className="hidden px-2 py-1.5 text-[10px] font-semibold sm:table-cell">Average of {JOSIAH_RUBRIC.length} tasks</td>
            </tr>
          </tbody>
        </table>
        <p className="m-0 mt-3 text-[13px] uppercase" style={CAPS}>
          Teacher Notes
        </p>
        <p className="m-0 text-[11px] font-semibold">{RUBRIC_TEACHER_NOTE}</p>
        <PageFooter schoolName={schoolName} />
      </div>
    );
  }
  return (
    <div className={PAPER}>
      <PageTitle>Semester I &amp; Semester II: Data Collections</PageTitle>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {(["fall", "spring"] as const).map((key) => {
          const w = DATA_WINDOWS[key];
          const has = key === "fall" || win === "spring";
          return (
            <div key={key} className="rounded-[10px] p-3" style={{ background: IMPACT_COLORS.harbor }}>
              <p className="m-0 text-[20px] uppercase" style={CAPS}>
                {w.label}
              </p>
              <p className="m-0 text-[15px] font-extrabold">{w.range}</p>
              <p className="m-0 mt-1 text-[11px] font-semibold">{w.note}</p>
              <p className="m-0 mt-2 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold">
                {key === "fall" ? "Collected" : has ? "Collected" : "Coming in April"}
              </p>
            </div>
          );
        })}
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div>
          <p className="m-0 text-[15px] uppercase" style={CAPS}>
            Questions? Contact us
          </p>
          <p className="m-0 text-[11.5px] font-bold tabular-nums">{SCHOOL_CONTACT.phone}</p>
          <p className="m-0 text-[11.5px] font-bold">{SCHOOL_CONTACT.email}</p>
        </div>
        <Sailboat className="h-12 w-12" />
      </div>
      <PageFooter schoolName={schoolName} />
    </div>
  );
}

function SubjectPage({ subject, win, schoolName }: { subject: SubjectId; win: Window; schoolName: string }) {
  const meta = SUBJECTS.find((s) => s.id === subject)!;
  const m = subjectMastery(MARKS, subject);
  const areas = areaBreakdown(MARKS, subject);
  const skills = SKILLS.filter((s) => s.subject === subject);
  return (
    <div className={PAPER} data-testid={`concept-summary-${subject}`}>
      <PageTitle sub="(percentages are based upon skills taught)">{meta.long}</PageTitle>
      <div className="flex flex-wrap items-center gap-4">
        <Donut
          size={124}
          stroke={20}
          label={`${meta.label}: ${m.pct}% of ${m.taught} skills taught are mastered`}
          slices={areas.map((a, i) => ({
            key: a.area,
            share: a.share,
            color: DONUT_COLORS[i % DONUT_COLORS.length],
          }))}
          center={
            <span>
              <span className="block text-[24px] font-extrabold leading-none tabular-nums">{m.pct}%</span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.1em]">mastered</span>
            </span>
          }
        />
        <ul className="m-0 flex min-w-[180px] flex-1 list-none flex-col gap-1 p-0">
          {areas.map((a, i) => (
            <li key={a.area} className="flex items-center gap-2 text-[11.5px]">
              <span aria-hidden className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className="flex-1 font-extrabold">{a.area}</span>
              <span className="tabular-nums">
                {a.mastered} of {a.taught} · {a.pct}%
              </span>
            </li>
          ))}
          <li className="mt-1 text-[10.5px] font-semibold text-[#1E3A55]/70">
            {m.taught} of {m.total} skills taught so far.
          </li>
        </ul>
      </div>
      <table className="mt-3 w-full border-collapse text-[10.5px]">
        <thead>
          <tr style={{ background: IMPACT_COLORS.harbor }}>
            <th className="px-1.5 py-1 text-left font-extrabold">Course</th>
            <th className="px-1.5 py-1 text-left font-extrabold">Skill</th>
            <th className="px-1.5 py-1 text-left font-extrabold">{win === "both" ? "Fall progress" : "Progress"}</th>
            {win === "both" ? <th className="px-1.5 py-1 text-left font-extrabold">Spring</th> : null}
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => {
            const mark = MARKS[s.id];
            return (
              <tr key={s.id} className="border-b border-[#1E3A55]/10">
                <td className="px-1.5 py-[3px] font-semibold">{s.course}</td>
                <td className="px-1.5 py-[3px]">{s.name}</td>
                <td className="px-1.5 py-[3px]">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-[1px] text-[9.5px] font-extrabold"
                    style={{
                      background: STATUS_STYLES[mark?.status ?? "not-introduced"].print,
                    }}
                  >
                    <StatusText status={mark?.status ?? "not-introduced"} />
                    {mark?.score != null ? ` ${mark.score}%` : ""}
                  </span>
                </td>
                {win === "both" ? <td className="px-1.5 py-[3px] text-[#1E3A55]/45">Apr 6 to 30</td> : null}
              </tr>
            );
          })}
        </tbody>
      </table>
      <PageFooter schoolName={schoolName} />
    </div>
  );
}

function StatusText({ status }: { status: Parameters<typeof StatusPill>[0]["status"] }) {
  const labels = {
    "not-introduced": "Not Introduced",
    introduced: "Introduced",
    progressing: "Progressing",
    mastered: "Mastered",
    reteach: "Re-teach",
    "reteach-2": "Re-teach x 2",
  } as const;
  return <>{labels[status]}</>;
}
