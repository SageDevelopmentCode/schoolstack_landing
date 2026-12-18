"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BatteryFull,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Home,
  Menu,
  MessageCircle,
  MousePointerClick,
  Signal,
  Users,
  Wifi,
} from "lucide-react";
import ParentGardenFrame from "@/components/school-parent/garden/ParentGardenFrame";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { GChip, GKicker, G_FOCUS, G_INPUT, gBtnPopSm } from "@/components/school-parent/garden/ui";
import { BusyLabel } from "@/components/school-admin/garden/kit";
import { StudentFace } from "@/components/school-teacher/home/garden/parts";
import { parentToast } from "@/lib/school-parent/parent-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptPhoneStage } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, revealInConcept, useConceptScript } from "../useConceptScript";
import { GoalRing } from "./parts";
import {
  BLENDS_SCRIPTED,
  CLASSMATES,
  DATA_WINDOWS,
  JOSIAH,
  JOSIAH_MARKS,
  SKILLS,
  SUBJECTS,
  TAP_STATUSES,
  coursesFor,
  skillById,
  statusLabel,
  subjectMastery,
  type SkillMark,
  type SkillStatus,
  type SubjectId,
} from "./skills-fixtures";
import { HowItWorks, STATUS_STYLES, StatusPill } from "./skills-parts";

type Screen = "students" | "student" | "subject" | "skill";
type Focus = "josiah" | "ela" | "blends" | "mastered" | "note" | "save" | "receipt" | null;

type Draft = { status: SkillStatus | null; note: string };
type Receipt = {
  id: number;
  title: string;
  status: SkillStatus;
  note?: string;
  savedAt: string;
  subject: SubjectId;
  before: { mastered: number; taught: number };
};

/** The four statuses a teacher taps ("Not introduced" is simply where every skill starts). */
const PICK_STATUSES = TAP_STATUSES.filter((s) => s !== "not-introduced");
const ME = JOSIAH.teacher;
const PHONE_TIME = "10:42";

/**
 * Skills tracker (teacher app concept), kept to one story: Josiah → ELA → Blends, tap a
 * status, Save. On the right, what MudKitchen saved on its own (who and when) and where
 * the mark shows up. Rubric and Full Circle live on the Student Summary step.
 */
export default function SkillsTrackerConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptPhoneStage demoSlug={demoSlug} testId="concept-skills-tracker">
      {({ theme }) => <TrackerBody theme={theme} />}
    </ConceptPhoneStage>
  );
}

function TrackerBody({ theme }: { theme: ParentThemeTokens }) {
  const reduce = useReducedMotion() === true;
  const [screen, setScreen] = useState<Screen>("students");
  const [subject, setSubject] = useState<SubjectId>("ela");
  const [skillId, setSkillId] = useState("blends");
  const [marks, setMarks] = useState<Record<string, SkillMark>>(JOSIAH_MARKS);
  const [draft, setDraft] = useState<Draft>({ status: null, note: "" });
  const [saving, setSaving] = useState(false);
  const [flashSkill, setFlashSkill] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [focus, setFocus] = useState<Focus>(null);
  const saves = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const openStudent = useCallback(() => setScreen("student"), []);
  const openSubject = useCallback((id: SubjectId) => {
    setSubject(id);
    setScreen("subject");
  }, []);
  const openSkill = useCallback(
    (id: string) => {
      const current = marks[id]?.status;
      setSkillId(id);
      setDraft({ status: current === "reteach-2" ? "reteach" : current && current !== "not-introduced" ? current : null, note: "" });
      setScreen("skill");
    },
    [marks],
  );

  const saveSkill = useCallback(() => {
    if (!draft.status) return;
    const skill = skillById(skillId);
    const prev = marks[skillId]?.status;
    // A second Re-teach in a row is recorded as "Re-teach x 2", like the paper summary.
    const status: SkillStatus = draft.status === "reteach" && (prev === "reteach" || prev === "reteach-2") ? "reteach-2" : draft.status;
    const before = subjectMastery(marks, skill.subject);
    setSaving(true);
    later(650, () => {
      const minute = Math.min(42 + saves.current, 59);
      saves.current += 1;
      const savedAt = `Wed Dec 16, 10:${String(minute).padStart(2, "0")} AM`;
      const note = draft.note.trim() || undefined;
      setMarks((m) => ({ ...m, [skillId]: { status, note, by: ME, when: "Dec 16" } }));
      setSaving(false);
      setScreen("subject");
      setFlashSkill(skillId);
      later(1900, () => setFlashSkill(null));
      setReceipt({
        id: Date.now(),
        title: `${skill.name}: ${statusLabel(status)}`,
        status,
        note,
        savedAt,
        subject: skill.subject,
        before: { mastered: before.mastered, taught: before.taught },
      });
      parentToast.success(`${skill.name} marked ${statusLabel(status)}.`, {
        id: "concept-tracker-save",
        description: "Saved with your name and the time.",
      });
    });
  }, [draft, later, marks, skillId]);

  const { interruptProps } = useConceptScript(
    "micahs-mission:skills-tracker",
    useMemo(
      () => [
        {
          wait: 1000,
          run: () => {
            revealInConcept("[data-testid=concept-tracker-phone]", "start");
            setFocus("josiah");
          },
        },
        {
          wait: 800,
          run: () => {
            setFocus(null);
            openStudent();
          },
        },
        { wait: 1100, run: () => setFocus("ela") },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            openSubject("ela");
          },
        },
        { wait: 1100, run: () => setFocus("blends") },
        {
          wait: 700,
          run: () => {
            setFocus(null);
            openSkill("blends");
          },
        },
        { wait: 1100, run: () => setFocus("mastered") },
        { wait: 500, run: () => setDraft((d) => ({ ...d, status: BLENDS_SCRIPTED.status })) },
        { wait: 800, run: () => setFocus("note") },
        { wait: 400, run: () => setDraft((d) => ({ ...d, note: BLENDS_SCRIPTED.note })) },
        { wait: 900, run: () => setFocus("save") },
        {
          wait: 600,
          run: () => {
            setFocus(null);
            document.querySelector<HTMLButtonElement>("[data-concept-tracker-save]")?.click();
          },
        },
        {
          wait: 1300,
          run: () => {
            revealInConcept("[data-testid=concept-tracker-receipt]", "start");
            setFocus("receipt");
          },
        },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [openSkill, openStudent, openSubject],
    ),
  );
  const ring = (key: Focus) => (focus === key ? SCRIPT_RING : "");

  const ela = subjectMastery(marks, "ela");

  return (
    <div className="flex min-h-0 flex-1 flex-col" {...interruptProps}>
      <ParentGardenFrame theme={theme} className="sf-grid bg-[var(--sf-cream)]">
        <div className="mx-auto grid w-full max-w-[1180px] items-start gap-x-10 gap-y-5 px-4 py-5 sm:px-8 sm:py-8 lg:grid-cols-[372px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
          {/* Title + how it works (right column on wide screens, first on phones) */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1">
            <div>
              <GKicker>Teacher app · My Students</GKicker>
              <h1 className="sf-display m-0 mt-1 text-[1.75rem] leading-[1.05] text-[var(--sf-ink)] sm:text-[2.1rem]">
                Skills <span className="text-[var(--sf-clay)]">tracker</span>
              </h1>
              <p className="m-0 mt-1.5 text-[15px] font-semibold text-[var(--sf-soft)]">Tap a status. MudKitchen saves who and when.</p>
            </div>
            <HowItWorks
              beats={[
                { icon: Users, title: "Open a student", text: "Josiah, ELA, Blends" },
                { icon: MousePointerClick, title: "Tap a status", text: "Add a note if you like" },
                { icon: FileText, title: "Saved for reports", text: "Name and time, on its own" },
              ]}
            />
          </div>

          {/* The phone */}
          <div className="flex justify-center lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <Phone>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen}
                  initial={reduce ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: -10 }}
                  transition={{ duration: 0.22, ease: PORTAL_EASE }}
                  className="flex min-h-0 flex-1 flex-col"
                >
                  {screen === "students" ? (
                    <StudentsScreen onOpen={openStudent} ring={ring("josiah")} />
                  ) : screen === "student" ? (
                    <StudentScreen onBack={() => setScreen("students")} marks={marks} onSubject={openSubject} ringEla={ring("ela")} />
                  ) : screen === "subject" ? (
                    <SubjectScreen
                      subject={subject}
                      marks={marks}
                      mastery={subjectMastery(marks, subject)}
                      onBack={() => setScreen("student")}
                      onSkill={openSkill}
                      flashSkill={flashSkill}
                      ringBlends={ring("blends")}
                    />
                  ) : (
                    <SkillScreen
                      skillId={skillId}
                      mark={marks[skillId]}
                      draft={draft}
                      setDraft={setDraft}
                      saving={saving}
                      onSave={saveSkill}
                      onBack={() => setScreen("subject")}
                      ring={ring}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </Phone>
          </div>

          {/* What MudKitchen saved */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-2">
            <section aria-labelledby="tracker-saved" className={`rounded-[24px] ${ring("receipt")}`} data-testid="concept-tracker-receipt">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="tracker-saved" className="sf-display m-0 text-[1.4rem] leading-none text-[var(--sf-ink)]">
                  What MudKitchen saved
                </h2>
                {receipt ? (
                  <GChip tone="success">
                    <Check className="h-3 w-3" aria-hidden /> Saved just now
                  </GChip>
                ) : null}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                {receipt ? (
                  <motion.div
                    key={receipt.id}
                    initial={reduce ? false : { opacity: 0, y: -18, scaleY: 0.92 }}
                    animate={{ opacity: 1, y: 0, scaleY: 1 }}
                    transition={{ duration: 0.45, ease: PORTAL_EASE }}
                    style={{ transformOrigin: "top" }}
                    className="relative overflow-hidden rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white shadow-[0_3px_0_0_rgba(43,36,29,0.08)]"
                  >
                    <div
                      aria-hidden
                      className="h-2 w-full bg-[radial-gradient(circle_at_6px_0,transparent_5px,var(--sf-paper)_5.5px)] bg-[length:12px_8px]"
                    />
                    <div className="px-5 pb-5 pt-2">
                      <p className="m-0 text-[19px] font-extrabold text-[var(--sf-ink)]">{receipt.title}</p>
                      <dl className="m-0 mt-3 grid grid-cols-[96px_1fr] gap-x-4 gap-y-2 text-[14px]">
                        <dt className="font-extrabold text-[var(--sf-soft)]">Student</dt>
                        <dd className="m-0 font-semibold text-[var(--sf-ink)]">
                          {JOSIAH.firstName} {JOSIAH.lastName}
                        </dd>
                        <dt className="font-extrabold text-[var(--sf-soft)]">Status</dt>
                        <dd className="m-0">
                          <StatusPill status={receipt.status} />
                        </dd>
                        <dt className="font-extrabold text-[var(--sf-soft)]">Note</dt>
                        <dd className="m-0 min-w-0 font-semibold text-[var(--sf-ink)]">{receipt.note ?? "No note"}</dd>
                      </dl>
                      <motion.div
                        initial={reduce ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: reduce ? 0 : 0.35, duration: 0.35, ease: PORTAL_EASE }}
                        className="mt-4 flex items-center gap-3 rounded-[14px] bg-[var(--sf-mint)] px-3.5 py-2.5"
                        data-testid="concept-tracker-auto"
                      >
                        <span
                          aria-hidden
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-white"
                        >
                          <Check className="h-4 w-4 text-[var(--sf-forest)]" strokeWidth={3} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-forest)]">
                            Saved automatically
                          </span>
                          <span className="block text-[14.5px] font-extrabold text-[var(--sf-ink)]">
                            {ME} · {receipt.savedAt}
                          </span>
                        </span>
                      </motion.div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.p
                    key="empty"
                    className="m-0 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/20 bg-white/70 px-5 py-5 text-[14px] font-semibold text-[var(--sf-soft)]"
                  >
                    Mark a skill on the phone.
                  </motion.p>
                )}
              </AnimatePresence>
            </section>

            <section
              aria-label="Where this mark shows up"
              className="flex flex-wrap items-center gap-4 rounded-[20px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white/80 px-4 py-3.5"
              data-testid="concept-tracker-ela"
            >
              <GoalRing value={ela.mastered} goal={ela.taught} size={72} label="Josiah's ELA skills mastered of skills taught" />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[15px] font-extrabold tabular-nums text-[var(--sf-ink)]">
                  Josiah&rsquo;s ELA: {ela.mastered} of {ela.taught} mastered
                </p>
                {receipt && receipt.subject === "ela" && receipt.before.mastered !== ela.mastered ? (
                  <p className="m-0 text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
                    Was {receipt.before.mastered} of {receipt.before.taught} before this mark.
                  </p>
                ) : null}
                <p className="m-0 mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12.5px] font-extrabold text-[var(--sf-soft)]">Shows up in</span>
                  <GChip tone="info">Student Summary</GChip>
                  <GChip tone="info">Education plan</GChip>
                  <GChip tone="info">Impact</GChip>
                </p>
              </div>
            </section>

            <p className="m-0 px-1 text-[12.5px] font-semibold text-[var(--sf-soft)]">
              Skills come from your own library, set up once by subject and level.
            </p>
          </div>
        </div>
      </ParentGardenFrame>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Phone shell                                                         */
/* ------------------------------------------------------------------ */

function Phone({ children }: { children: ReactNode }) {
  return (
    <div
      className="w-full max-w-[360px] rounded-[46px] bg-[#17191c] p-[9px] shadow-[0_0_0_2px_var(--sf-ink),0_30px_60px_-28px_rgba(43,36,29,0.6)]"
      data-testid="concept-tracker-phone"
    >
      <div className="relative flex h-[700px] flex-col overflow-hidden rounded-[38px] bg-[var(--sf-cream)]">
        <div
          className="relative flex h-11 shrink-0 items-center justify-between px-7 text-[13px] font-extrabold text-[var(--sf-ink)]"
          aria-hidden
        >
          <span className="tabular-nums">{PHONE_TIME}</span>
          <span className="absolute left-1/2 top-2 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-[#17191c]" />
          <span className="flex items-center gap-1">
            <Signal className="h-3.5 w-3.5" />
            <Wifi className="h-3.5 w-3.5" />
            <BatteryFull className="h-4 w-4" />
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <nav
          className="pointer-events-none flex h-[64px] shrink-0 items-start justify-around border-t-[1.5px] border-[var(--sf-ink)]/10 bg-white px-2 pt-2"
          aria-hidden
        >
          {[
            { icon: Home, label: "Home" },
            { icon: Users, label: "Students", active: true },
            { icon: CalendarDays, label: "Calendar" },
            { icon: MessageCircle, label: "Messages" },
            { icon: Menu, label: "More" },
          ].map((item) => (
            <span
              key={item.label}
              className={`flex flex-col items-center gap-0.5 text-[10.5px] font-extrabold ${item.active ? "text-[var(--sf-clay-deep)]" : "text-[var(--sf-ink)]/45"}`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}

function ScreenHeader({
  back,
  onBack,
  kicker,
  title,
  sub,
}: {
  back?: string;
  onBack?: () => void;
  kicker?: string;
  title: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="shrink-0 px-4 pb-2 pt-1">
      {back && onBack ? (
        <button
          type="button"
          onClick={onBack}
          className={`-ml-1 mb-1 inline-flex min-h-[32px] items-center gap-0.5 rounded-full pr-2 text-[13px] font-extrabold text-[var(--sf-clay-deep)] ${G_FOCUS}`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden /> {back}
        </button>
      ) : null}
      {kicker ? <p className="m-0 text-[12px] font-extrabold text-[var(--sf-soft)]">{kicker}</p> : null}
      <h2 className="sf-display m-0 text-[1.55rem] leading-[1.05] text-[var(--sf-ink)]">{title}</h2>
      {sub ? <p className="m-0 mt-0.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">{sub}</p> : null}
    </div>
  );
}

function WindowChip() {
  return (
    <p
      className="m-0 inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--sf-ink)]/10 bg-white px-3 py-1 text-[12px] font-extrabold text-[var(--sf-ink)]/75"
      data-testid="concept-tracker-window"
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--sf-forest)]" />
      Fall window · closed {DATA_WINDOWS.fall.closed}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Screens                                                             */
/* ------------------------------------------------------------------ */

const FACE_TINTS = ["bg-[var(--sf-mint)]", "bg-[var(--sf-sky)]", "bg-[var(--sf-butter)]", "bg-[var(--sf-peach)]"];

function StudentsScreen({ onOpen, ring }: { onOpen: () => void; ring: string }) {
  const harbor = CLASSMATES.slice(0, 9);
  return (
    <>
      <ScreenHeader
        kicker="Wednesday, Dec 16"
        title="My Students"
        sub={<span className="tabular-nums">{harbor.length} students · Harbor Room</span>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <WindowChip />
        <ul className="m-0 mt-3 grid list-none grid-cols-3 gap-2 p-0">
          {harbor.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() =>
                  s.id === "josiah"
                    ? onOpen()
                    : parentToast.info(`${s.firstName}'s skills work the same way.`, {
                        id: "concept-tracker-other",
                        description: "This concept fills in Josiah's. Tap him to try it.",
                      })
                }
                className={`flex w-full flex-col items-center gap-1 rounded-[16px] px-1 py-2.5 ${FACE_TINTS[i % FACE_TINTS.length]} ${G_FOCUS} ${s.id === "josiah" ? ring : ""}`}
                data-testid={`concept-tracker-student-${s.id}`}
              >
                <StudentFace student={{ firstName: s.firstName, lastName: s.lastName, profilePhotoUrl: null }} index={i} size="sm" />
                <span className="text-[12.5px] font-extrabold text-[var(--sf-ink)]">{s.firstName}</span>
                <span className="text-[10.5px] font-bold text-[var(--sf-ink)]/60">
                  {s.grade === "K" ? "Kindergarten" : `${s.grade} grade`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function StudentScreen({
  onBack,
  marks,
  onSubject,
  ringEla,
}: {
  onBack: () => void;
  marks: Record<string, SkillMark>;
  onSubject: (id: SubjectId) => void;
  ringEla: string;
}) {
  return (
    <>
      <div className="shrink-0 px-4 pb-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className={`-ml-1 mb-1 inline-flex min-h-[32px] items-center gap-0.5 rounded-full pr-2 text-[13px] font-extrabold text-[var(--sf-clay-deep)] ${G_FOCUS}`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden /> My Students
        </button>
        <div className="flex items-center gap-3">
          <StudentFace student={{ firstName: JOSIAH.firstName, lastName: JOSIAH.lastName, profilePhotoUrl: null }} index={0} size="md" />
          <div className="min-w-0">
            <h2 className="sf-display m-0 text-[1.45rem] leading-[1.05] text-[var(--sf-ink)]">
              {JOSIAH.firstName} {JOSIAH.lastName}
            </h2>
            <p className="m-0 text-[12px] font-semibold text-[var(--sf-soft)]">{JOSIAH.gradeLevel}</p>
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <p className="m-0 mb-2 px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">Skills</p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {SUBJECTS.map((s) => {
            const m = subjectMastery(marks, s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSubject(s.id)}
                  className={`flex w-full items-center gap-3 rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white px-3 py-3 text-left ${G_FOCUS} ${s.id === "ela" ? ringEla : ""}`}
                  data-testid={`concept-tracker-subject-${s.id}`}
                >
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sf-accent-wash)]">
                    <BookOpen className="h-4 w-4 text-[var(--sf-clay-deep)]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-extrabold text-[var(--sf-ink)]">{s.label}</span>
                    <span className="block text-[12px] font-semibold tabular-nums text-[var(--sf-soft)]">
                      {m.mastered} of {m.taught} mastered
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--sf-ink)]/10">
                      <motion.span
                        className="block h-full rounded-full bg-[var(--sf-forest)]"
                        initial={false}
                        animate={{ width: `${m.pct}%` }}
                        transition={{ duration: 0.8, ease: PORTAL_EASE }}
                      />
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--sf-ink)]/40" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function SubjectScreen({
  subject,
  marks,
  mastery,
  onBack,
  onSkill,
  flashSkill,
  ringBlends,
}: {
  subject: SubjectId;
  marks: Record<string, SkillMark>;
  mastery: ReturnType<typeof subjectMastery>;
  onBack: () => void;
  onSkill: (id: string) => void;
  flashSkill: string | null;
  ringBlends: string;
}) {
  const meta = SUBJECTS.find((s) => s.id === subject)!;
  return (
    <>
      <ScreenHeader
        back="Josiah"
        onBack={onBack}
        kicker="Skills"
        title={meta.label}
        sub={
          <span className="tabular-nums">
            {mastery.mastered} of {mastery.taught} taught skills mastered
          </span>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {coursesFor(subject).map((course) => (
          <section key={course} className="mb-2.5" aria-label={course}>
            <p className="m-0 mb-1 px-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-soft)]">{course}</p>
            <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-0">
              {SKILLS.filter((s) => s.subject === subject && s.course === course).map((skill) => {
                const mark = marks[skill.id];
                return (
                  <li key={skill.id} className="border-b-[1.5px] border-[var(--sf-ink)]/[0.06] last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onSkill(skill.id)}
                      className={`flex min-h-[46px] w-full items-center gap-2 px-3 py-2 text-left transition-colors duration-700 ${G_FOCUS} ${
                        flashSkill === skill.id ? "bg-[var(--sf-mint)]" : "hover:bg-[var(--sf-accent-wash)]"
                      } ${skill.id === "blends" ? ringBlends : ""}`}
                      data-testid={`concept-tracker-skill-${skill.id}`}
                    >
                      <span className="min-w-0 flex-1 text-[13.5px] font-extrabold leading-tight text-[var(--sf-ink)]">{skill.name}</span>
                      <StatusPill status={mark?.status ?? "not-introduced"} size="sm" />
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--sf-ink)]/35" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function SkillScreen({
  skillId,
  mark,
  draft,
  setDraft,
  saving,
  onSave,
  onBack,
  ring,
}: {
  skillId: string;
  mark: SkillMark | undefined;
  draft: Draft;
  setDraft: (fn: (d: Draft) => Draft) => void;
  saving: boolean;
  onSave: () => void;
  onBack: () => void;
  ring: (key: Focus) => string;
}) {
  const skill = skillById(skillId);
  const subjectLabel = SUBJECTS.find((s) => s.id === skill.subject)?.label ?? "";
  return (
    <>
      <ScreenHeader
        back={subjectLabel}
        onBack={onBack}
        kicker={skill.course}
        title={skill.name}
        sub={
          mark && mark.status !== "not-introduced" ? (
            <span>
              Last: {statusLabel(mark.status)} · {mark.when} by {mark.by}
            </span>
          ) : (
            "Not marked yet"
          )
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
        <p className="m-0 mb-2 text-[13px] font-extrabold text-[var(--sf-ink)]" id="tracker-status-label">
          How is Josiah doing?
        </p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="tracker-status-label">
          {PICK_STATUSES.map((status) => {
            const on = draft.status === status;
            const s = STATUS_STYLES[status];
            return (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setDraft((d) => ({ ...d, status }))}
                className={`flex min-h-[64px] flex-col items-start justify-center gap-1 rounded-[16px] border-[1.5px] px-3 text-left text-[14px] font-extrabold transition-all ${G_FOCUS} ${
                  on ? `border-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)] ${s.pill}` : "border-[var(--sf-ink)]/12 bg-white text-[var(--sf-ink)]/75"
                } ${status === "mastered" ? ring("mastered") : ""}`}
                data-testid={`concept-tracker-status-${status}`}
              >
                <span className="flex w-full items-center gap-1.5">
                  <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.dot}`} />
                  {statusLabel(status)}
                  {on ? <Check className="ml-auto h-4 w-4" aria-hidden /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <label htmlFor="tracker-note" className="mt-4 block text-[13px] font-extrabold text-[var(--sf-ink)]">
          Quick note <span className="font-semibold text-[var(--sf-soft)]">(optional)</span>
        </label>
        <textarea
          id="tracker-note"
          rows={3}
          value={draft.note}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
          placeholder="What you saw today…"
          className={`${G_INPUT} mt-1 resize-none text-[13px] ${ring("note")}`}
          data-testid="concept-tracker-note"
        />
        <p className="m-0 mt-2 text-[12px] font-semibold text-[var(--sf-soft)]">Your name and the time are added for you.</p>
      </div>
      <div className="shrink-0 border-t-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-cream)] px-4 py-2.5">
        <button
          type="button"
          className={`${gBtnPopSm} w-full ${ring("save")}`}
          onClick={onSave}
          disabled={saving || !draft.status}
          aria-busy={saving || undefined}
          data-concept-tracker-save
          data-testid="concept-tracker-save"
        >
          <BusyLabel busy={saving} busyLabel="Saving…" icon={<ClipboardCheck className="h-4 w-4" aria-hidden />}>
            Save
          </BusyLabel>
        </button>
      </div>
    </>
  );
}
