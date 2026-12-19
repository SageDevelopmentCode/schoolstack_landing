"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  FileText,
  Link2,
  Lock,
  PenLine,
  Plus,
  Send,
  Signature,
  Sparkles,
  Target,
} from "lucide-react";
import { Tick } from "@/components/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  BusyLabel,
  GardenNotice,
  GardenSwitch,
  gBtnOutlineXs,
} from "@/components/school-admin/garden/kit";
import { GardenFacts } from "@/components/school-admin/garden/blocks";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GChip,
  GKicker,
  G_FOCUS,
  G_INPUT,
  gBtnOutlineSm,
  gBtnPop,
  gBtnPopSm,
  type GChipTone,
} from "@/components/school-parent/garden/ui";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, revealInConcept, useConceptScript } from "../useConceptScript";
import { ConceptFootnote } from "./parts";
import {
  JOSIAH,
  JOSIAH_ACCOMMODATIONS,
  JOSIAH_MARKS,
  JOSIAH_MARKS_LATEST,
  JOSIAH_RUBRIC,
  SKILLS,
  STATUS_WEIGHT,
  rubricAverage,
  skillById,
  statusLabel,
  subjectMastery,
  type SkillMark,
} from "./skills-fixtures";
import { StatusPill } from "./skills-parts";

type Goal = { id: string; text: string; skills: string[] };
type SignStage = "send" | "signing" | "signed";
type Focus = "today" | "next" | "goal" | "send" | "dialog-send" | "sign" | "done" | "doc" | null;
type PlanStep = { title: string; short: string; description: string };

const GOALS: Goal[] = [
  {
    id: "g1",
    text: "Read one-syllable words with blends, digraphs and short vowels",
    skills: ["blends", "digraphs", "short-vowels"],
  },
  {
    id: "g2",
    text: "Begin sentences with a capital and end them with the right mark",
    skills: ["capitalization", "punctuation"],
  },
  {
    id: "g3",
    text: "Tell time to 5 minutes and measure with everyday units",
    skills: ["time", "customary"],
  },
  {
    id: "g4",
    text: "Add and subtract within 100 by counting on and skip counting",
    skills: ["add-sub", "mult-div"],
  },
];

const STAFF = [
  {
    id: "grace",
    name: "Grace Holloway",
    role: "Lead teacher, Harbor Room",
    on: true,
  },
  { id: "harper", name: "Ms. Harper", role: "Reading support", on: true },
  { id: "lewis", name: "Mr. Lewis", role: "Science", on: true },
  {
    id: "office",
    name: "Front office",
    role: "Enrollment and records",
    on: false,
  },
];

const REVIEW_DATE = "May 14, 2027";

function goalProgress(goal: Goal, marks: Record<string, SkillMark>): number {
  if (!goal.skills.length) return 0;
  const total = goal.skills.reduce((sum, id) => sum + STATUS_WEIGHT[marks[id]?.status ?? "not-introduced"], 0);
  return Math.round((total / goal.skills.length) * 100);
}

/** Top edge of the area the visitor can see around `el` (the concept frame scrolls on its own). */
function visibleTop(el: HTMLElement): number {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) {
      return Math.max(0, node.getBoundingClientRect().top);
    }
  }
  return 0;
}

/**
 * Education plan (admin concept). Building Josiah's plan one step at a time: where he is today
 * (from the skills tracker), goals linked to skills (progress fills itself from the latest marks),
 * supports and services, then sign and file: who can see it, the yearly review, and "Send for
 * signature" to Danielle, with the signed copy saved to Student documents.
 */
export default function EducationPlanConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="my_school" subtab="students" testId="concept-education-plan">
      {({ theme, schoolName }) => <PlanBody theme={theme} schoolName={schoolName} />}
    </ConceptAdminFrame>
  );
}

/** The plan's steps: a sticky rail on wide screens, a row of numbered pills on phones. */
function PlanStepRail({
  steps,
  current,
  allDone,
  onSelect,
}: {
  steps: PlanStep[];
  current: number;
  allDone: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <nav aria-label="Plan steps" className="min-w-0">
      <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0 @2xl:flex-col">
        {steps.map((step, i) => {
          const isCurrent = i === current;
          const isDone = allDone || i < current;
          return (
            <li key={step.title}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${step.title}${isDone ? ", done" : ""}`}
                data-testid={`concept-plan-rail-${i + 1}`}
                className={`flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] p-1 text-left transition-colors @2xl:w-full @2xl:items-start @2xl:gap-3 @2xl:rounded-[14px] @2xl:border-0 @2xl:px-3 @2xl:py-2.5 ${
                  isCurrent
                    ? "border-[var(--sf-clay)]/35 bg-[var(--sf-accent-wash)] pr-3 @2xl:ring-[1.5px] @2xl:ring-[var(--sf-clay)]/30"
                    : "border-[var(--sf-ink)]/12 bg-white hover:bg-[var(--sf-ink)]/[0.03] @md:pr-3 @2xl:bg-transparent"
                } ${G_FOCUS} @2xl:focus-visible:ring-inset`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[12px] font-extrabold tabular-nums @2xl:mt-0.5 ${
                    isDone
                      ? "border-[var(--sf-forest)] bg-[var(--sf-forest)] text-white"
                      : isCurrent
                        ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white"
                        : "border-[var(--sf-ink)]/25 bg-white text-[var(--sf-ink)]/60"
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span
                  aria-hidden="true"
                  className={`text-[12.5px] font-extrabold text-[var(--sf-ink)] @2xl:hidden ${isCurrent ? "" : "hidden @md:inline"}`}
                >
                  {step.short}
                </span>
                <span aria-hidden="true" className="hidden min-w-0 flex-1 @2xl:block">
                  <span
                    className={`block text-[14px] font-extrabold leading-snug ${
                      isDone && !isCurrent ? "text-[var(--sf-ink)]/60" : "text-[var(--sf-ink)]"
                    }`}
                  >
                    {step.title}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
                    {step.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function PlanBody({ theme, schoolName }: { theme: ParentThemeTokens; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const marks = JOSIAH_MARKS_LATEST;
  const [goals, setGoals] = useState<Goal[]>(GOALS);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newSkill, setNewSkill] = useState("homophones");
  const [staff, setStaff] = useState(STAFF);
  const [reminder, setReminder] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [stage, setStage] = useState<SignStage>("send");
  const [sending, setSending] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signedSaved, setSignedSaved] = useState(false);
  const [message, setMessage] = useState(
    `Hi Danielle, Josiah's education plan for 2026-27 is ready. Please read it and sign when you can. Grace and I are happy to talk it through.`,
  );
  const [focus, setFocus] = useState<Focus>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const steps: PlanStep[] = [
    { title: "Where Josiah is today", short: "Today", description: "Filled in from the skills tracker" },
    { title: "Goals", short: "Goals", description: `${goals.length} goals, linked to skills` },
    { title: "Supports & services", short: "Supports", description: "Saved once, used everywhere" },
    { title: "Sign & file", short: "Sign", description: "Danielle signs online" },
  ];
  const lastStep = steps.length - 1;

  /* ---------------- Step navigation (buttons, rail and script all use setStep) ---------------- */
  const [step, setStepState] = useState(0);
  const [dir, setDir] = useState(1);
  const stepRef = useRef(0);
  const builderRef = useRef<HTMLDivElement>(null);
  /** Set when the step changes, read once the new step's card mounts. */
  const pendingMove = useRef<{ focus: boolean } | null>(null);

  const setStep = useCallback((next: number, options?: { focus?: boolean }) => {
    const current = stepRef.current;
    if (next === current) return;
    stepRef.current = next;
    pendingMove.current = { focus: options?.focus === true };
    setDir(next > current ? 1 : -1);
    setStepState(next);
  }, []);

  /** On a new step: bring the builder back into view if its top scrolled away, and move focus for keyboard users. */
  const onStepMount = useCallback(
    (el: HTMLDivElement | null) => {
      const move = pendingMove.current;
      if (!el || !move) return;
      pendingMove.current = null;
      const builder = builderRef.current;
      if (builder && builder.getBoundingClientRect().top < visibleTop(builder)) {
        builder.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
      if (move.focus) el.focus({ preventScroll: true });
    },
    [reduce],
  );

  const ela = subjectMastery(marks, "ela");
  const math = subjectMastery(marks, "math");
  const strengths = SKILLS.filter((s) => marks[s.id]?.status === "mastered").map((s) => s.name);
  const needs = SKILLS.filter((s) => marks[s.id]?.status === "reteach" || marks[s.id]?.status === "reteach-2");
  const visibleTo = staff.filter((s) => s.on);

  const send = useCallback(() => {
    setSending(true);
    later(700, () => {
      setSending(false);
      setStage("signing");
    });
  }, [later]);

  const sign = useCallback(() => {
    setSigning(true);
    later(reduce ? 200 : 1500, () => {
      setSigning(false);
      setStage("signed");
    });
  }, [later, reduce]);

  const finish = useCallback(() => {
    setDialog(false);
    setSignedSaved(true);
    adminToast.success("Danielle signed Josiah's education plan.", {
      id: "concept-plan-signed",
      description: "Signed copy saved to Josiah's Student documents as an Education plan.",
    });
  }, []);

  const addGoal = () => {
    const text = newText.trim();
    if (!text) return;
    setGoals((list) => [...list, { id: `g${Date.now()}`, text, skills: [newSkill] }]);
    setNewText("");
    setAdding(false);
    adminToast.success("Goal added.", {
      id: "concept-plan-goal",
      description: `Linked to ${skillById(newSkill).name}. Its progress fills in from the tracker.`,
    });
  };

  const { interruptProps } = useConceptScript(
    "micahs-mission:education-plan",
    useMemo(
      () => [
        { wait: 900, run: () => setFocus("today") },
        { wait: 1800, run: () => setFocus("next") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            setStep(1);
          },
        },
        {
          wait: 500,
          run: () => {
            revealInConcept("[data-testid=concept-plan-goals]", "start");
            setFocus("goal");
          },
        },
        { wait: 2400, run: () => setFocus("next") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            setStep(2);
          },
        },
        { wait: 2200, run: () => setFocus("next") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            setStep(3);
          },
        },
        {
          wait: 1300,
          run: () => {
            revealInConcept("[data-testid=concept-plan-open-send]");
            setFocus("send");
          },
        },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            setStage("send");
            setDialog(true);
          },
        },
        { wait: 1300, run: () => setFocus("dialog-send") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-plan-send]")?.click();
          },
        },
        { wait: 1500, run: () => setFocus("sign") },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-plan-sign]")?.click();
          },
        },
        { wait: 2300, run: () => setFocus("done") },
        {
          wait: 800,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-plan-finish]")?.click();
          },
        },
        {
          wait: 900,
          run: () => {
            revealInConcept("[data-testid=concept-plan-doc]");
            setFocus("doc");
          },
        },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [setStep],
    ),
  );
  const ring = (key: Focus) => (focus === key ? SCRIPT_RING : "");

  const status: { tone: GChipTone; label: string } = signedSaved
    ? { tone: "success", label: "Signed and filed" }
    : stage === "signed"
      ? { tone: "success", label: "Signed" }
      : stage === "signing"
        ? { tone: "warning", label: "Waiting on Danielle" }
        : { tone: "neutral", label: "Draft" };

  const stepNav = (
    <div className="mt-5 flex items-center justify-between gap-2 border-t-[1.5px] border-[var(--sf-ink)]/[0.08] pt-4">
      {step > 0 ? (
        <button type="button" className={gBtnOutlineSm} onClick={() => setStep(step - 1, { focus: true })} data-testid="concept-plan-back">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back
        </button>
      ) : (
        <span />
      )}
      {step < lastStep ? (
        <button
          type="button"
          className={`${gBtnPopSm} ${ring("next")}`}
          onClick={() => setStep(step + 1, { focus: true })}
          data-testid="concept-plan-next"
        >
          <span>
            Next<span className="hidden @md:inline">: {steps[step + 1].title}</span>
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );

  const kicker = `Step ${step + 1} of ${steps.length}`;

  const stepCard = () => {
    if (step === 0) {
      return (
        <GCard
          kicker={kicker}
          title="Where Josiah is today"
          action={
            <GChip tone="info">
              <Sparkles className="h-3 w-3" aria-hidden /> From the skills tracker
            </GChip>
          }
          data-testid="concept-plan-today"
        >
          <div className="@container">
            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-4">
              {[
                { label: "Functional level", value: JOSIAH.functionalLevel },
                { label: "Grade level", value: JOSIAH.gradeLevel },
                { label: "ELA mastered", value: `${ela.pct}%`, hint: `${ela.mastered} of ${ela.taught} taught` },
                { label: "Math mastered", value: `${math.pct}%`, hint: `${math.mastered} of ${math.taught} taught` },
              ].map((t) => (
                <div key={t.label} className="rounded-[14px] bg-[var(--sf-paper)] px-3 py-2.5">
                  <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">{t.label}</p>
                  <p className="m-0 mt-0.5 text-[18px] font-extrabold tabular-nums text-[var(--sf-ink)]">{t.value}</p>
                  {t.hint ? <p className="m-0 text-[11.5px] font-semibold tabular-nums text-[var(--sf-soft)]">{t.hint}</p> : null}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[14px] bg-[var(--sf-mint)]/60 px-3 py-2.5">
              <p className="m-0 text-[12.5px] font-extrabold text-[var(--sf-forest)]">Strengths (Mastered)</p>
              <p className="m-0 mt-1 text-[13px] font-semibold text-[var(--sf-ink)]/85">{strengths.join(", ")}.</p>
            </div>
            <div className="rounded-[14px] bg-[var(--sf-peach)]/60 px-3 py-2.5">
              <p className="m-0 text-[12.5px] font-extrabold text-[var(--sf-clay-deep)]">Being re-taught</p>
              <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0">
                {needs.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-[var(--sf-ink)]/85">
                    {s.name} <StatusPill status={marks[s.id].status} size="sm" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="m-0 mt-2.5 text-[12px] font-semibold text-[var(--sf-soft)]">
            Daily Living rubric {rubricAverage(JOSIAH_RUBRIC)} of 10 · from {Object.keys(marks).length} skill marks · edit any line
          </p>
          {stepNav}
        </GCard>
      );
    }

    if (step === 1) {
      return (
        <GCard
          kicker={kicker}
          title="Goals, linked to skills"
          action={
            <button type="button" className={gBtnOutlineXs} onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> {adding ? "Cancel" : "Add a goal"}
            </button>
          }
          data-testid="concept-plan-goals"
        >
          <AnimatePresence initial={false}>
            {adding ? (
              <motion.div
                key="add"
                initial={reduce ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mb-3 flex flex-col gap-2 rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-paper)] p-3">
                  <label htmlFor="plan-goal-text" className="text-[12.5px] font-extrabold text-[var(--sf-ink)]">
                    Goal
                  </label>
                  <input
                    id="plan-goal-text"
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addGoal();
                    }}
                    placeholder="e.g. Use to, too and two correctly in writing"
                    className={G_INPUT}
                  />
                  <label htmlFor="plan-goal-skill" className="text-[12.5px] font-extrabold text-[var(--sf-ink)]">
                    Link a skill
                  </label>
                  <select id="plan-goal-skill" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} className={G_INPUT}>
                    {SKILLS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject === "ela" ? "ELA" : "Math"} · {s.course} · {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex justify-end">
                    <button type="button" className={gBtnOutlineSm} onClick={addGoal} disabled={!newText.trim()}>
                      Add goal
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {goals.map((goal, i) => {
              const now = goalProgress(goal, marks);
              const before = goalProgress(goal, JOSIAH_MARKS);
              const moved = i === 0 && now !== before;
              return (
                <li
                  key={goal.id}
                  className={`rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-3.5 ${i === 0 ? ring("goal") : ""}`}
                  data-testid={`concept-plan-goal-${goal.id}`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      aria-hidden
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sf-accent-wash)]"
                    >
                      <Target className="h-3.5 w-3.5 text-[var(--sf-clay-deep)]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 text-[14.5px] font-extrabold leading-snug text-[var(--sf-ink)]">{goal.text}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className="h-2.5 flex-1 overflow-hidden rounded-full border-[1.5px] border-[var(--sf-ink)] bg-white"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={now}
                          aria-label={`${goal.text}: ${now}%`}
                        >
                          <motion.span
                            className={`block h-full ${now >= 100 ? "bg-[var(--sf-forest)]" : "bg-[var(--sf-clay)]"}`}
                            initial={reduce ? false : { width: `${before}%` }}
                            animate={{ width: `${now}%` }}
                            transition={{ duration: 1.1, delay: reduce ? 0 : 0.6, ease: PORTAL_EASE }}
                          />
                        </span>
                        <span className="w-12 text-right text-[13px] font-extrabold tabular-nums text-[var(--sf-ink)]">{now}%</span>
                      </div>
                      <ul className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0" aria-label="Linked skills">
                        {goal.skills.map((id) => {
                          const skill = skillById(id);
                          const mark = marks[id];
                          return (
                            <li
                              key={id}
                              className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] py-0.5 pl-2 pr-1 text-[12px] font-extrabold text-[var(--sf-ink)]/85"
                            >
                              <Link2 className="h-3 w-3 text-[var(--sf-soft)]" aria-hidden />
                              {skill.name}
                              <StatusPill status={mark?.status ?? "not-introduced"} score={mark?.score} size="sm" />
                            </li>
                          );
                        })}
                      </ul>
                      {moved ? (
                        <p className="m-0 mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--sf-mint)] px-2.5 py-0.5 text-[12px] font-extrabold text-[var(--sf-forest)]">
                          <Sparkles className="h-3 w-3" aria-hidden /> {before}% → {now}%: Blends marked{" "}
                          {statusLabel(marks.blends.status)} today
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <details className="group mt-3 rounded-[14px] bg-[var(--sf-paper)] px-3 py-2">
            <summary
              className={`flex cursor-pointer list-none items-center gap-1.5 rounded-md text-[12.5px] font-extrabold text-[var(--sf-ink)]/80 [&::-webkit-details-marker]:hidden ${G_FOCUS}`}
            >
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" aria-hidden /> How is progress figured?
            </summary>
            <p className="m-0 mt-1.5 text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
              Each linked skill counts by its latest mark. Mastered counts in full, Progressing 60%, Introduced 25%, Re-teach 20%.
            </p>
          </details>
          {stepNav}
        </GCard>
      );
    }

    if (step === 2) {
      return (
        <GCard kicker={kicker} title="Supports & services" data-testid="concept-plan-supports">
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {JOSIAH_ACCOMMODATIONS.map((a) => (
              <li
                key={a.id}
                className="rounded-full border-[1.5px] border-[var(--sf-forest)]/30 bg-[var(--sf-mint)] px-3 py-1.5 text-[13px] font-extrabold text-[var(--sf-forest)]"
              >
                {a.plain}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
            <Link2 className="h-3.5 w-3.5" aria-hidden /> Same list as his learning profile
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white px-3.5 py-3">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sf-accent-wash)]">
              <BookOpen className="h-4 w-4 text-[var(--sf-clay-deep)]" />
            </span>
            <span className="min-w-[11rem] flex-1">
              <span className="block text-[14.5px] font-extrabold text-[var(--sf-ink)]">Dyslexia support program</span>
              <span className="block text-[12.5px] font-semibold text-[var(--sf-soft)]">
                Structured reading (phonics) · Mon, Wed, Fri, 9:00 to 10:00 · Ms. Harper
              </span>
            </span>
            <GChip tone="info">3 days a week</GChip>
          </div>
          {stepNav}
        </GCard>
      );
    }

    return (
      <GCard kicker={kicker} title="Sign & file" data-testid="concept-plan-sign-step">
        <div className="rounded-[16px] bg-[var(--sf-paper)] p-3">
          <p className="m-0 flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--sf-ink)]">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Who can see this plan
          </p>
          <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0" data-testid="concept-plan-visibility">
            {staff.map((person) => (
              <li key={person.id}>
                <GardenSwitch
                  checked={person.on}
                  onChange={(next) => {
                    setStaff((list) => list.map((s) => (s.id === person.id ? { ...s, on: next } : s)));
                    adminToast.success(next ? `${person.name} can see the plan.` : `${person.name} can't see the plan.`, {
                      id: "concept-plan-visibility",
                      description: `${staff.filter((s) => (s.id === person.id ? next : s.on)).length} staff can see it. The family sees the signed copy.`,
                    });
                  }}
                  label={person.name}
                  description={person.role}
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 rounded-[16px] bg-[var(--sf-paper)] p-3">
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-[13px] font-extrabold text-[var(--sf-ink)]">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Yearly review: <span className="tabular-nums">{REVIEW_DATE}</span>
          </p>
          <div className="mt-2">
            <GardenSwitch
              checked={reminder}
              onChange={(next) => {
                setReminder(next);
                adminToast.success(next ? "Reminder on." : "Reminder off.", {
                  id: "concept-plan-reminder",
                  description: next ? "You and Grace get a reminder on Apr 30, 2 weeks before." : "No reminder before the review.",
                });
              }}
              label={
                <span className="inline-flex items-center gap-1.5">
                  <BellRing className="h-3.5 w-3.5" aria-hidden /> Remind me and Grace 2 weeks before
                </span>
              }
            />
          </div>
        </div>

        <div className="mt-5">
          <AnimatePresence initial={false} mode="wait">
            {signedSaved ? (
              <motion.div
                key="doc"
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: PORTAL_EASE }}
                className={`rounded-[24px] ${ring("doc")}`}
                data-testid="concept-plan-doc"
              >
                <GardenNotice tone="success" title="Signed copy saved to Josiah’s Student documents as an Education plan">
                  <span className="mt-2 flex items-center gap-2.5 rounded-[12px] bg-white px-3 py-2">
                    <FileText className="h-5 w-5 shrink-0 text-[var(--sf-clay-deep)]" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-extrabold text-[var(--sf-ink)]">
                        josiah-carter-education-plan-2026-27-signed.pdf
                      </span>
                      <span className="block text-[11.5px] font-semibold text-[var(--sf-soft)]">
                        Education plan · Visible to {visibleTo.map((s) => s.name).join(", ")}
                      </span>
                    </span>
                  </span>
                </GardenNotice>
              </motion.div>
            ) : (
              <motion.div
                key="send"
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-start gap-2"
              >
                <button
                  type="button"
                  className={`${gBtnPop} w-full @md:w-auto ${ring("send")}`}
                  onClick={() => {
                    setStage("send");
                    setDialog(true);
                  }}
                  data-testid="concept-plan-open-send"
                >
                  <Send className="h-4 w-4" aria-hidden /> Send for signature
                </button>
                <p className="m-0 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                  Danielle signs on her phone. The signed copy files itself.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {stepNav}

        <div className="mt-4">
          <ConceptFootnote>
            What exists today: signed plans already live in Student documents (an Education plan category, with per-staff access), and
            signatures already work in Forms. What we’re building for you: this template, the goals and their links to skills.
          </ConceptFootnote>
        </div>
      </GCard>
    );
  };

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-plan-page">
        <AdminGardenPageHeader
          kicker={`My School · Students · ${JOSIAH.firstName} ${JOSIAH.lastName}`}
          title={
            <>
              Education <span className="text-[var(--sf-clay)]">plan</span>
            </>
          }
          subtitle={
            <span className="tabular-nums">
              2026-27 · {goals.length} goals linked to skills · {signedSaved ? "Signed Dec 16" : "Draft from your template"} · Review{" "}
              {REVIEW_DATE}
            </span>
          }
        />

        <div ref={builderRef} className="@container scroll-mt-4">
          <div className="grid items-start gap-4 @2xl:grid-cols-[240px_minmax(0,1fr)] @2xl:gap-6">
            <aside
              className="min-w-0 @2xl:sticky @2xl:top-4 @2xl:rounded-[24px] @2xl:border-[1.5px] @2xl:border-[var(--sf-ink)]/10 @2xl:bg-white @2xl:p-2.5 @2xl:shadow-[0_3px_0_0_rgba(43,36,29,0.08)]"
              data-testid="concept-plan-rail"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 @2xl:block">
                <PlanStepRail steps={steps} current={step} allDone={signedSaved} onSelect={(i) => setStep(i, { focus: true })} />
                <div
                  className="flex items-center gap-2 @2xl:mx-1 @2xl:mt-2.5 @2xl:border-t-[1.5px] @2xl:border-[var(--sf-ink)]/[0.08] @2xl:px-2 @2xl:pb-1 @2xl:pt-3"
                  data-testid="concept-plan-status"
                >
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">Plan</span>
                  <GChip tone={status.tone}>
                    {signedSaved ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : null}
                    {status.label}
                  </GChip>
                </div>
              </div>
            </aside>

            <div className="min-w-0">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={step}
                  ref={onStepMount}
                  custom={dir}
                  variants={{
                    enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 28 }),
                    center: { opacity: 1, x: 0 },
                    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -28 }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: reduce ? 0 : 0.26, ease: PORTAL_EASE }}
                  tabIndex={-1}
                  role="group"
                  aria-label={`Step ${step + 1} of ${steps.length}: ${steps[step].title}`}
                  className={`rounded-[24px] outline-none ${ring("today")}`}
                >
                  {stepCard()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </AdminGardenPage>

      <GDialog
        theme={theme}
        open={dialog}
        onClose={() => setDialog(false)}
        size="lg"
        title={stage === "send" ? "Send for signature" : stage === "signing" ? "What Danielle sees" : "Signed"}
        description={
          stage === "send"
            ? "Danielle gets a link to read the plan and sign on her phone."
            : stage === "signing"
              ? "Her family portal, on her phone. This is a preview."
              : "Saved as an Education plan in Josiah's Student documents."
        }
        data-testid="concept-plan-dialog"
        footer={
          stage === "send" ? (
            <div className="flex justify-end gap-2">
              <button type="button" className={gBtnOutlineSm} onClick={() => setDialog(false)} disabled={sending}>
                Cancel
              </button>
              <button
                type="button"
                className={`${gBtnPopSm} ${ring("dialog-send")}`}
                onClick={send}
                disabled={sending}
                aria-busy={sending || undefined}
                data-concept-plan-send
              >
                <BusyLabel busy={sending} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                  Send to Danielle
                </BusyLabel>
              </button>
            </div>
          ) : stage === "signed" ? (
            <div className="flex justify-end">
              <button type="button" className={`${gBtnPopSm} ${ring("done")}`} onClick={finish} data-concept-plan-finish>
                Done
              </button>
            </div>
          ) : null
        }
      >
        {stage === "send" ? (
          <div className="flex flex-col gap-3">
            <GardenFacts
              items={[
                {
                  label: "To",
                  value: `${JOSIAH.guardian} (${JOSIAH.guardianEmail})`,
                },
                {
                  label: "Document",
                  value: `${JOSIAH.firstName}'s education plan, 2026-27`,
                },
                { label: "Signature", value: "Guardian signature and date" },
              ]}
            />
            <label htmlFor="plan-message" className="text-[12.5px] font-extrabold text-[var(--sf-ink)]">
              Message
            </label>
            <textarea
              id="plan-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={`${G_INPUT} resize-none`}
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <div
              className="w-full max-w-[320px] rounded-[34px] bg-[#17191c] p-[7px] shadow-[0_0_0_2px_var(--sf-ink)]"
              data-testid="concept-plan-signing"
            >
              <div className="flex flex-col gap-2.5 rounded-[28px] bg-[var(--sf-cream)] px-4 pb-4 pt-5">
                <GKicker>{schoolName}</GKicker>
                <p className="sf-display m-0 text-[1.3rem] leading-tight text-[var(--sf-ink)]">Josiah’s education plan</p>
                <ul className="m-0 flex list-none flex-col gap-1 rounded-[14px] bg-white p-0 text-[12.5px] font-semibold text-[var(--sf-ink)]/85">
                  <li className="px-2.5 pt-2">{goals.length} goals, linked to his skills</li>
                  <li className="px-2.5">Supports: {JOSIAH_ACCOMMODATIONS.map((a) => a.plain).join(", ")}</li>
                  <li className="px-2.5 pb-2">Dyslexia support program, 3 days a week</li>
                </ul>
                <p className="m-0 text-[12px] font-extrabold text-[var(--sf-ink)]">Sign here</p>
                <div className="relative h-[86px] rounded-[14px] border-[1.5px] border-dashed border-[var(--sf-ink)]/25 bg-white">
                  {stage === "signed" || signing ? (
                    <svg viewBox="0 0 260 80" className="absolute inset-0 h-full w-full" aria-label="Danielle Carter's signature">
                      <motion.path
                        d="M14 52 C 22 22, 34 22, 30 52 S 48 30, 56 46 S 70 56, 78 40 C 84 30, 92 34, 90 48 C 88 58, 100 54, 108 44 S 124 30, 130 48 C 134 58, 146 50, 152 40 M 160 30 C 156 46, 158 56, 170 52 S 186 36, 192 46 S 206 56, 214 44 S 232 34, 246 40"
                        fill="none"
                        stroke="#1E3A55"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        initial={reduce ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.3, ease: "easeInOut" }}
                      />
                    </svg>
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-[12px] font-semibold text-[var(--sf-soft)]">
                      <span className="inline-flex items-center gap-1">
                        <PenLine className="h-3.5 w-3.5" aria-hidden /> Draw your signature
                      </span>
                    </span>
                  )}
                </div>
                {stage === "signed" ? (
                  <p className="m-0 flex items-center gap-1.5 text-[12.5px] font-extrabold text-[var(--sf-forest)]">
                    <Tick className="h-5 w-5" /> Signed by Danielle Carter · Dec 16, 2026, 11:05 AM
                  </p>
                ) : (
                  <button
                    type="button"
                    className={`${gBtnPopSm} ${ring("sign")}`}
                    onClick={sign}
                    disabled={signing}
                    aria-busy={signing || undefined}
                    data-concept-plan-sign
                    data-testid="concept-plan-sign"
                  >
                    <BusyLabel busy={signing} busyLabel="Signing…" icon={<Signature className="h-4 w-4" aria-hidden />}>
                      Sign as Danielle
                    </BusyLabel>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </GDialog>
    </div>
  );
}
