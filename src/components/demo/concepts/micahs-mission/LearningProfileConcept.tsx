"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  Ear,
  Eye,
  Hand,
  Lightbulb,
  Lock,
  MessageCircle,
  NotebookPen,
  Plus,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import ParentGardenFrame from "@/components/school-parent/garden/ParentGardenFrame";
import ParentGardenPageHeader from "@/components/school-parent/garden/ParentGardenPageHeader";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GChip,
  GKicker,
  GTabBar,
  G_FOCUS,
  G_INPUT,
  gBtnOutlineSm,
  gBtnPopSm,
} from "@/components/school-parent/garden/ui";
import { BusyLabel, GardenSwitch, ROW_INTERACTIVE } from "@/components/school-admin/garden/kit";
import { GardenFacts } from "@/components/school-admin/garden/blocks";
import { StudentFace } from "@/components/school-teacher/home/garden/parts";
import { DEMO_TEACHER_USER_PROFILE } from "@/data/school-demos/demo-portal-shared";
import { PORTAL_HOME_CONTAINER_CLASS } from "@/lib/portal-home/layout";
import { parentToast } from "@/lib/school-parent/parent-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptTeacherFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import {
  JOSIAH_NOTES,
  JOSIAH_PROFILE,
  LEARNING_STUDENTS,
  LEARNING_WAYS,
  SCRIPTED_NOTE,
  SUPPORT_OPTIONS,
  type LearningNote,
  type LearningStudent,
} from "./concept-fixtures";

type PanelTab = "overview" | "family" | "profile";
type ProfileTab = "learns" | "helps" | "notes";
type ScriptFocus = "row" | "note" | "share" | "save" | "draft" | null;

const WAY_ICONS = { seeing: Eye, hearing: Ear, doing: Hand } as const;

/** The profile, split into three small pages so it reads one idea at a time. */
const PROFILE_TABS: { key: ProfileTab; label: string; icon: typeof Eye; hint: string }[] = [
  { key: "learns", label: "How he learns", icon: Lightbulb, hint: "How Josiah takes in new things, and the supports staff use in class." },
  { key: "helps", label: "Helps & avoid", icon: ThumbsUp, hint: "What every adult should know before teaching Josiah." },
  { key: "notes", label: "Notes", icon: NotebookPen, hint: "Small wins from class. Share one with the family when it helps." },
];
const ME = DEMO_TEACHER_USER_PROFILE.displayName;

/**
 * Concept C, staff side: a Learning profile tab on each student in My Students. How the child
 * learns best, the supports staff use (never labels or diagnoses), what helps and what to
 * avoid, their word and verse, their program, and a "What worked today" history. A note can
 * be shared with the family as a drafted message.
 */
export default function LearningProfileConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptTeacherFrame demoSlug={demoSlug} page="my_students" testId="concept-learning-profile">
      {({ theme }) => <LearningProfileBody theme={theme} />}
    </ConceptTeacherFrame>
  );
}

function LearningProfileBody({ theme }: { theme: ParentThemeTokens }) {
  const reduce = useReducedMotion() === true;
  const [openId, setOpenId] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>("profile");
  const [profileTab, setProfileTab] = useState<ProfileTab>("learns");
  const [ways, setWays] = useState<string[]>([...JOSIAH_PROFILE.ways]);
  const [supports, setSupports] = useState<string[]>([...JOSIAH_PROFILE.supports]);
  const [addingSupport, setAddingSupport] = useState(false);
  const [notes, setNotes] = useState<LearningNote[]>(JOSIAH_NOTES);
  const [draft, setDraft] = useState("");
  const [share, setShare] = useState(false);
  const [saving, setSaving] = useState(false);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [familyDraft, setFamilyDraft] = useState<string | null>(null);
  const [sendingFamily, setSendingFamily] = useState(false);
  const [focus, setFocus] = useState<ScriptFocus>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const student = LEARNING_STUDENTS.find((s) => s.id === openId) ?? null;
  const withProfile = LEARNING_STUDENTS.filter((s) => s.profile).length;
  const rooms = Array.from(new Set(LEARNING_STUDENTS.map((s) => s.classroom)));

  const open = useCallback((id: string) => {
    setOpenId(id);
    setPanelTab("profile");
    setProfileTab("learns");
  }, []);

  const toggleWay = (id: string) => {
    const on = ways.includes(id);
    setWays((list) => (on ? list.filter((w) => w !== id) : [...list, id]));
    const label = LEARNING_WAYS.find((w) => w.id === id)?.label ?? id;
    parentToast.success(on ? `“${label}” removed.` : `“${label}” added.`, {
      id: "concept-profile-way",
      description: "Saved to Josiah's profile. Staff see it right away.",
    });
  };

  const toggleSupport = (label: string) => {
    const on = supports.includes(label);
    setSupports((list) => (on ? list.filter((s) => s !== label) : [...list, label]));
    parentToast.success(on ? `${label} removed.` : `${label} added.`, {
      id: "concept-profile-support",
      description: `${on ? supports.length - 1 : supports.length + 1} supports on Josiah's profile.`,
    });
  };

  const save = useCallback(() => {
    const text = draft.trim();
    if (!text) return;
    setSaving(true);
    const shared = share;
    later(650, () => {
      const note: LearningNote = { id: `note-${Date.now()}`, date: "Today", author: ME, text, shared };
      setNotes((list) => [note, ...list]);
      setDraft("");
      setSaving(false);
      setFlashId(note.id);
      later(1800, () => setFlashId(null));
      if (shared) {
        setFamilyDraft(`Hi Carter family! A good moment from today: ${text.charAt(0).toLowerCase()}${text.slice(1)}\n\n${ME}`);
      }
      parentToast.success("Note saved to Josiah's profile.", {
        id: "concept-profile-note",
        description: shared ? "A message to the family is drafted below for you to check." : "Only staff can see it.",
      });
    });
  }, [draft, later, share]);

  const sendFamily = useCallback(() => {
    setSendingFamily(true);
    later(650, () => {
      setSendingFamily(false);
      setFamilyDraft(null);
      parentToast.success("Message sent to the Carter family.", {
        id: "concept-profile-family",
        description: "It's in your Messages, and the note shows “Shared with family”.",
      });
    });
  }, [later]);

  const { interruptProps } = useConceptScript(
    "micahs-mission:learning-profile",
    useMemo(
      () => [
        { wait: 1100, run: () => setFocus("row") },
        { wait: 900, run: () => { setFocus(null); open("josiah"); } },
        // Walk the three sub-tabs, one at a time, so nothing has to be scrolled to.
        { wait: 2600, run: () => setProfileTab("helps") },
        { wait: 2600, run: () => setProfileTab("notes") },
        { wait: 1000, run: () => setFocus("note") },
        { wait: 300, run: () => setDraft(SCRIPTED_NOTE.slice(0, 18)) },
        { wait: 220, run: () => setDraft(SCRIPTED_NOTE.slice(0, 36)) },
        { wait: 220, run: () => setDraft(SCRIPTED_NOTE.slice(0, 54)) },
        { wait: 220, run: () => setDraft(SCRIPTED_NOTE) },
        { wait: 700, run: () => setFocus("share") },
        { wait: 400, run: () => setShare(true) },
        { wait: 800, run: () => setFocus("save") },
        { wait: 600, run: () => { setFocus(null); document.querySelector<HTMLButtonElement>("[data-concept-save-note]")?.click(); } },
        { wait: 1500, run: () => setFocus("draft") },
        { wait: 2600, run: () => setFocus(null) },
      ],
      [open],
    ),
  );
  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");

  return (
    <div className="flex min-h-0 flex-1 flex-col" {...interruptProps}>
      <ParentGardenFrame theme={theme} className="bg-[var(--sf-cream)]">
        <div className={PORTAL_HOME_CONTAINER_CLASS}>
          <ParentGardenPageHeader
            title="My Students"
            subtitle={
              <span className="tabular-nums">
                {LEARNING_STUDENTS.length} students in your care · {withProfile} with a learning profile
              </span>
            }
          />
          <div className="grid gap-5 lg:grid-cols-2">
            {rooms.map((room, roomIndex) => {
              const list = LEARNING_STUDENTS.filter((s) => s.classroom === room);
              return (
                <GCard
                  key={room}
                  index={roomIndex + 1}
                  kicker={list[0]?.program}
                  title={room}
                  action={<GChip tone="neutral">{list.length} students</GChip>}
                >
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {list.map((s) => (
                      <li key={s.id}>
                        <StudentRow student={s} index={LEARNING_STUDENTS.indexOf(s)} onOpen={() => open(s.id)} highlight={s.id === "josiah" ? ring("row") : ""} />
                      </li>
                    ))}
                  </ul>
                </GCard>
              );
            })}
          </div>
          <p className="m-0 flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Learning profiles are for staff. Families see only the notes you choose to share.
          </p>
        </div>
      </ParentGardenFrame>

      <GSidePanel
        theme={theme}
        open={Boolean(student)}
        onClose={() => setOpenId(null)}
        size="xl"
        testId="concept-learning-panel"
        panelId="concept-learning-panel"
        kicker={student ? `${student.classroom} · ${student.grade}` : undefined}
        title={student ? `${student.firstName} ${student.lastName}` : "Student"}
        subtitle={student ? `${student.program} · ${student.family}` : undefined}
        headerAside={
          <GChip tone="neutral">
            <Lock className="h-3 w-3" aria-hidden /> Staff only
          </GChip>
        }
        headerBelow={
          <div className="border-b-[1.5px] border-[var(--sf-ink)]/10 bg-white px-5 pb-3 sm:px-6">
            <GTabBar
              ariaLabel="Student"
              activeKey={panelTab}
              onChange={(key) => setPanelTab(key as PanelTab)}
              items={[
                { key: "overview", label: "Overview" },
                { key: "family", label: "Family" },
                { key: "profile", label: "Learning profile", icon: <Sparkles className="h-3.5 w-3.5" aria-hidden /> },
              ]}
            />
          </div>
        }
      >
        {student && student.id !== "josiah" && panelTab === "profile" ? (
          <div className="flex flex-col items-start gap-3 rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/18 bg-[var(--sf-paper)] p-5">
            <p className="m-0 text-[16px] font-extrabold text-[var(--sf-ink)]">
              {student.profile ? `${student.firstName} has a learning profile` : "No learning profile yet"}
            </p>
            <p className="m-0 text-[13.5px] font-semibold text-[var(--sf-soft)]">
              {student.profile
                ? `This concept fills in Josiah's profile in full. ${student.firstName}'s works the same way.`
                : `Start one with what you've seen work for ${student.firstName}. It helps every adult who teaches them.`}
            </p>
            <button type="button" className={gBtnOutlineSm} onClick={() => open("josiah")}>
              Open Josiah’s profile
            </button>
          </div>
        ) : student && panelTab === "overview" ? (
          <div className="flex flex-col gap-4">
            {student.id === "josiah" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <section className="relative rounded-[18px] bg-[var(--sf-butter)] p-4" aria-labelledby="lp-word">
                  <GKicker>My word</GKicker>
                  <p id="lp-word" className="sf-display m-0 mt-1 text-[2rem] leading-none text-[var(--sf-ink)]">
                    {JOSIAH_PROFILE.word}
                  </p>
                  <p className="m-0 mt-2 text-[13.5px] font-semibold italic text-[var(--sf-ink)]/80">{JOSIAH_PROFILE.scripture}</p>
                  <p className="m-0 mt-0.5 text-[12px] font-extrabold text-[var(--sf-ink)]/60">{JOSIAH_PROFILE.reference} · chosen in September</p>
                </section>
                <section className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-4" aria-labelledby="lp-program">
                  <GKicker>Program</GKicker>
                  <p id="lp-program" className="m-0 mt-1 flex items-center gap-1.5 text-[15px] font-extrabold text-[var(--sf-ink)]">
                    <BookOpen className="h-4 w-4 text-[var(--sf-clay-deep)]" aria-hidden />
                    {JOSIAH_PROFILE.program.name}
                  </p>
                  <p className="m-0 mt-1 text-[13px] font-semibold text-[var(--sf-soft)]">{JOSIAH_PROFILE.program.schedule}</p>
                  <p className="m-0 mt-2">
                    <GChip tone="info">{JOSIAH_PROFILE.program.progress}</GChip>
                  </p>
                </section>
              </div>
            ) : null}
            <GardenFacts
              items={[
                { label: "Grade", value: student.grade },
                { label: "Program", value: student.program },
                { label: "Classroom", value: student.classroom },
                { label: "Status", value: "Enrolled" },
              ]}
            />
          </div>
        ) : student && panelTab === "family" ? (
          <GardenFacts
            items={[
              { label: "Family", value: student.family },
              { label: "Pickup", value: "Guardians on file" },
              { label: "Messages", value: "Message the family from Messages" },
            ]}
          />
        ) : student ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={student.id}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: PORTAL_EASE }}
              className="flex flex-col gap-5"
              data-testid="concept-learning-profile-tab"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                  <span>Last updated {JOSIAH_PROFILE.updated}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" aria-hidden /> Staff only · not shown to families
                  </span>
                </div>
                <ProfileSubTabs active={profileTab} onChange={setProfileTab} noteCount={notes.length} />
                <p className="m-0 text-[13px] font-semibold text-[var(--sf-soft)]">{PROFILE_TABS.find((t) => t.key === profileTab)?.hint}</p>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={profileTab}
                  id={`lp-panel-${profileTab}`}
                  role="tabpanel"
                  aria-labelledby={`lp-tab-${profileTab}`}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: PORTAL_EASE }}
                  className="flex flex-col gap-5"
                  data-testid={`concept-learning-subtab-${profileTab}`}
                >
                  {profileTab === "learns" ? (
                  <>
                  <section aria-labelledby="lp-ways">
                    <GKicker>
                      <span id="lp-ways">How I learn best</span>
                    </GKicker>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {LEARNING_WAYS.map((way) => {
                        const on = ways.includes(way.id);
                        const Icon = WAY_ICONS[way.id as keyof typeof WAY_ICONS];
                        return (
                          <button
                            key={way.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleWay(way.id)}
                            className={`flex flex-col items-start gap-2 rounded-[16px] border-[1.5px] px-3.5 py-3 text-left transition-all ${
                              on ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)] shadow-[0_2px_0_0_var(--sf-ink)]" : "border-[var(--sf-ink)]/12 bg-white text-[var(--sf-ink)]/60 hover:border-[var(--sf-ink)]/35"
                            } ${G_FOCUS}`}
                          >
                            <span aria-hidden className={`flex h-9 w-9 items-center justify-center rounded-full ${on ? "bg-[var(--sf-clay)] text-white" : "bg-[var(--sf-ink)]/[0.06]"}`}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <span>
                              <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">{way.label}</span>
                              <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">{way.hint}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section aria-labelledby="lp-supports">
                    <div className="flex items-center justify-between gap-2">
                      <GKicker>
                        <span id="lp-supports">Supports in class</span>
                      </GKicker>
                      <button type="button" className="inline-flex items-center gap-1 text-[12.5px] font-extrabold text-[var(--sf-clay-deep)]" onClick={() => setAddingSupport((v) => !v)} aria-expanded={addingSupport}>
                        <Plus className="h-3.5 w-3.5" aria-hidden /> {addingSupport ? "Done" : "Add a support"}
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(addingSupport ? [...SUPPORT_OPTIONS] : supports).map((label) => {
                        const on = supports.includes(label);
                        return (
                          <button
                            key={label}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleSupport(label)}
                            className={`inline-flex items-center gap-1 rounded-full border-[1.5px] px-3 py-1.5 text-[13px] font-extrabold transition-all ${
                              on ? "border-[var(--sf-forest)]/30 bg-[var(--sf-mint)] text-[var(--sf-forest)]" : "border-dashed border-[var(--sf-ink)]/20 bg-white text-[var(--sf-ink)]/60"
                            } ${G_FOCUS}`}
                          >
                            {on ? null : <Plus className="h-3 w-3" aria-hidden />}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  </>
                  ) : profileTab === "helps" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <section className="rounded-[18px] bg-[var(--sf-mint)]/70 p-4" aria-labelledby="lp-helps">
                      <p id="lp-helps" className="m-0 flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--sf-forest)]">
                        <ThumbsUp className="h-4 w-4" aria-hidden /> What helps
                      </p>
                      <ul className="m-0 mt-2 flex list-disc flex-col gap-1 pl-5 text-[13.5px] font-semibold text-[var(--sf-ink)]/85">
                        {JOSIAH_PROFILE.helps.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </section>
                    <section className="rounded-[18px] bg-[var(--sf-peach)]/70 p-4" aria-labelledby="lp-avoid">
                      <p id="lp-avoid" className="m-0 flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--sf-clay-deep)]">
                        <ThumbsDown className="h-4 w-4" aria-hidden /> What to avoid
                      </p>
                      <ul className="m-0 mt-2 flex list-disc flex-col gap-1 pl-5 text-[13.5px] font-semibold text-[var(--sf-ink)]/85">
                        {JOSIAH_PROFILE.avoid.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </section>
                  </div>
                  ) : (
                  <>
                  <section className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-4" aria-labelledby="lp-today">
                    <label id="lp-today" htmlFor="lp-today-note" className="block text-[14px] font-extrabold text-[var(--sf-ink)]">
                      What worked today?
                    </label>
                    <textarea
                      id="lp-today-note"
                      rows={2}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder="One thing that helped Josiah today…"
                      className={`${G_INPUT} mt-2 resize-none ${ring("note")}`}
                      data-testid="concept-learning-note"
                    />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className={`min-w-[240px] flex-1 rounded-[12px] ${ring("share")}`}>
                        <GardenSwitch checked={share} onChange={setShare} label="Share with family" description="Drafts a message to the Carter family for you to check." />
                      </div>
                      <button
                        type="button"
                        className={`${gBtnPopSm} ${ring("save")}`}
                        onClick={save}
                        disabled={saving || draft.trim().length === 0}
                        aria-busy={saving || undefined}
                        data-concept-save-note
                        data-testid="concept-learning-save"
                      >
                        <BusyLabel busy={saving} busyLabel="Saving…">
                          Save note
                        </BusyLabel>
                      </button>
                    </div>
                  </section>

                  <AnimatePresence initial={false}>
                    {familyDraft !== null ? (
                      <motion.section
                        key="draft"
                        initial={reduce ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: PORTAL_EASE }}
                        className="overflow-hidden"
                        aria-label="Message to the family"
                      >
                        <div className={`rounded-[18px] border-[1.5px] border-[#5b8fc7]/30 bg-[var(--sf-sky)]/60 p-4 ${ring("draft")}`} data-testid="concept-learning-family-draft">
                          <p className="m-0 flex items-center gap-1.5 text-[13px] font-extrabold text-[#24507a]">
                            <MessageCircle className="h-4 w-4" aria-hidden /> Draft to the Carter family
                          </p>
                          <textarea
                            rows={3}
                            value={familyDraft}
                            onChange={(event) => setFamilyDraft(event.target.value)}
                            aria-label="Message to the Carter family"
                            className={`${G_INPUT} mt-2 resize-none bg-white`}
                          />
                          <div className="mt-2.5 flex justify-end gap-2">
                            <button type="button" className={gBtnOutlineSm} onClick={() => setFamilyDraft(null)} disabled={sendingFamily}>
                              Discard
                            </button>
                            <button type="button" className={gBtnOutlineSm} onClick={sendFamily} disabled={sendingFamily} aria-busy={sendingFamily || undefined}>
                              <BusyLabel busy={sendingFamily} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                                Send to family
                              </BusyLabel>
                            </button>
                          </div>
                        </div>
                      </motion.section>
                    ) : null}
                  </AnimatePresence>

                  <section aria-labelledby="lp-history">
                    <GKicker>
                      <span id="lp-history">History</span>
                    </GKicker>
                    <ol className="m-0 mt-3 flex list-none flex-col p-0" data-testid="concept-learning-history">
                      {notes.map((note, i) => (
                        <motion.li
                          key={note.id}
                          layout={!reduce}
                          initial={reduce ? false : { opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="relative flex gap-3 pb-4"
                        >
                          {i < notes.length - 1 ? <span aria-hidden className="absolute bottom-0 left-[11px] top-6 w-[2px] bg-[var(--sf-ink)]/10" /> : null}
                          <span
                            aria-hidden
                            className={`relative mt-1 h-6 w-6 shrink-0 rounded-full border-2 border-[var(--sf-ink)] ${note.date === "Today" ? "bg-[var(--sf-clay)]" : "bg-white"}`}
                          />
                          <div className={`min-w-0 flex-1 rounded-[14px] px-3 py-2 transition-colors duration-700 ${flashId === note.id ? "bg-[var(--sf-mint)]" : "bg-[var(--sf-paper)]"}`}>
                            <p className="m-0 flex flex-wrap items-center gap-x-2 text-[12px] font-extrabold text-[var(--sf-soft)]">
                              {note.date} · {note.author}
                              {note.shared ? <GChip tone="info">Shared with family</GChip> : null}
                            </p>
                            <p className="m-0 mt-0.5 text-[14px] font-semibold text-[var(--sf-ink)]/85">{note.text}</p>
                          </div>
                        </motion.li>
                      ))}
                    </ol>
                  </section>
                  </>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        ) : null}
      </GSidePanel>
    </div>
  );
}

function StudentRow({
  student,
  index,
  onOpen,
  highlight,
}: {
  student: LearningStudent;
  index: number;
  onOpen: () => void;
  highlight: string;
}) {
  return (
    <button type="button" onClick={onOpen} className={`${ROW_INTERACTIVE} ${highlight}`} data-testid={`concept-learning-row-${student.id}`}>
      <StudentFace student={{ firstName: student.firstName, lastName: student.lastName, profilePhotoUrl: null }} index={index} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold text-[var(--sf-ink)]">
          {student.firstName} {student.lastName}
        </span>
        <span className="block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">
          {student.grade} · {student.family}
        </span>
      </span>
      {student.profile ? (
        <GChip tone="success">
          <Sparkles className="h-3 w-3" aria-hidden /> Learning profile
        </GChip>
      ) : (
        <GChip tone="neutral">No profile yet</GChip>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--sf-ink)]/40 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  );
}

/**
 * The profile's three small pages. A quieter control than the panel's clay tab bar above it
 * (white tile on a soft track), so the two levels never read as one row of tabs.
 */
function ProfileSubTabs({
  active,
  onChange,
  noteCount,
}: {
  active: ProfileTab;
  onChange: (key: ProfileTab) => void;
  noteCount: number;
}) {
  const reduce = useReducedMotion() === true;
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const i = PROFILE_TABS.findIndex((t) => t.key === active);
    const next = PROFILE_TABS[(i + (event.key === "ArrowRight" ? 1 : PROFILE_TABS.length - 1)) % PROFILE_TABS.length];
    onChange(next.key);
    document.getElementById(`lp-tab-${next.key}`)?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label="Learning profile"
      onKeyDown={move}
      className="grid grid-cols-3 gap-1 rounded-[16px] bg-[var(--sf-ink)]/[0.06] p-1"
      data-testid="concept-learning-subtabs"
    >
      {PROFILE_TABS.map((tab) => {
        const on = tab.key === active;
        const Icon = tab.icon;
        return (
          <button
            key={tab.key}
            id={`lp-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={on ? `lp-panel-${tab.key}` : undefined}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(tab.key)}
            className={`relative flex min-h-[44px] items-center justify-center rounded-[12px] px-1.5 font-extrabold transition-colors ${
              on ? "text-[var(--sf-ink)]" : "text-[var(--sf-ink)]/55 hover:text-[var(--sf-ink)]"
            } ${G_FOCUS}`}
            data-testid={`concept-learning-subtab-btn-${tab.key}`}
          >
            {on ? (
              <motion.span
                layoutId="lp-subtab-tile"
                aria-hidden
                className="absolute inset-0 rounded-[12px] border-[1.5px] border-[var(--sf-ink)] bg-white shadow-[0_2px_0_0_var(--sf-ink)]"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
              />
            ) : null}
            {/* Icon above the label on phones, beside it from sm up, so no label is ever cut off. */}
            <span className="relative flex flex-col items-center gap-0.5 py-1 sm:flex-row sm:gap-1.5 sm:py-0">
              <Icon className={`h-4 w-4 shrink-0 ${on ? "text-[var(--sf-clay-deep)]" : ""}`} aria-hidden />
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] sm:text-[13px]">
                {tab.label}
                {tab.key === "notes" ? (
                  <span className="rounded-full bg-[var(--sf-ink)]/[0.08] px-1.5 text-[11px] tabular-nums">{noteCount}</span>
                ) : null}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
