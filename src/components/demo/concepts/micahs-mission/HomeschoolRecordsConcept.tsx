"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  NotebookPen,
  Plus,
  Send,
  Share2,
  Upload,
} from "lucide-react";
import { Tick } from "@/components/garden/ui";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  BusyLabel,
  GardenFilterChips,
  GardenNotice,
  GardenStatTiles,
  gBtnOutlineXs,
} from "@/components/school-admin/garden/kit";
import { GardenAvatar, GardenFacts, G_TABLE, G_TD, G_TH, gRowClass } from "@/components/school-admin/garden/blocks";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import { GCard, GChip, GKicker, GTabBar, G_FOCUS, gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { ConceptTapHint } from "../ConceptTapHint";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import {
  AMAYA_PORTFOLIO,
  DAYS_GOAL,
  PORTFOLIO_STAGES,
  RECORDS_STUDENTS,
  TRANSCRIPTS,
  TRANSCRIPT_STAGES,
  daysAttended,
  isHighSchool,
  transcriptTotals,
  type PortfolioItem,
  type RecordsStudent,
  type TranscriptTerm,
} from "./concept-fixtures";

type PanelTab = "days" | "portfolio" | "transcript" | "certificate";
type Filter = "all" | "certificate" | "test";
type ScriptFocus = "row" | "portfolio" | "generate" | null;

const KIND_ICONS = { "Work sample": FileText, "Project photo": Camera, "Reading log": NotebookPen } as const;
const TODAY = "Dec 16";
const SCHOOL_DAYS_SO_FAR = RECORDS_STUDENTS[0].days.reduce((sum, m) => sum + m.schoolDays, 0);

/** The high schooler the transcript hints lead to. */
const TRANSCRIPT_STUDENT_ID = "nevaeh";

function portfolioFor(student: RecordsStudent): PortfolioItem[] {
  return AMAYA_PORTFOLIO.slice(0, Math.min(AMAYA_PORTFOLIO.length, student.portfolio));
}

function transcriptFor(student: RecordsStudent): TranscriptTerm[] {
  return TRANSCRIPTS[student.id] ?? [];
}

function formatCredits(n: number): string {
  return Number.isInteger(n) ? `${n}.0` : `${n}`;
}

/**
 * Concept D: Mississippi homeschool records for Hybrid and Online families. One row per
 * student: Certificate of Enrollment, days attended (fed by roll call), portfolio items and
 * the achievement test on file. A student opens into the days log, the portfolio by subject,
 * and "Generate portfolio", which compiles a print-ready packet. High schoolers also get a
 * Transcript tab (courses, credits and GPA by year) and "Generate transcript", so a college
 * transcript never means pulling a paper file.
 */
export default function HomeschoolRecordsConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="my_school" subtab="students" testId="concept-homeschool-records">
      {({ theme, schoolName }) => <RecordsBody theme={theme} schoolName={schoolName} />}
    </ConceptAdminFrame>
  );
}

function RecordsBody({ theme, schoolName }: { theme: ParentThemeTokens; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const [students, setStudents] = useState<RecordsStudent[]>(RECORDS_STUDENTS);
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<PanelTab>("days");
  const [subject, setSubject] = useState("all");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [stage, setStage] = useState(0);
  const [focus, setFocus] = useState<ScriptFocus>(null);
  /** Set once a portfolio has been generated (by the script or the visitor): the hints move on to the transcript. */
  const [portfolioSeen, setPortfolioSeen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [tStage, setTStage] = useState(0);
  /** Set once the visitor generates a transcript: the hints have done their job. */
  const [transcriptTried, setTranscriptTried] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const student = students.find((s) => s.id === openId) ?? null;
  const filed = students.filter((s) => s.certificateFiled).length;
  const tests = students.filter((s) => s.test).length;
  const avgDays = Math.round(students.reduce((sum, s) => sum + daysAttended(s), 0) / students.length);
  const portfolioTotal = students.reduce((sum, s) => sum + s.portfolio, 0);
  const missing = students.filter((s) => !s.certificateFiled);
  const visible =
    filter === "certificate" ? students.filter((s) => !s.certificateFiled) : filter === "test" ? students.filter((s) => !s.test) : students;

  const openStudent = useCallback((id: string) => {
    setOpenId(id);
    setTab("days");
    setSubject("all");
  }, []);

  const upload = useCallback(
    (target: RecordsStudent) => {
      setUploadingId(target.id);
      later(800, () => {
        setStudents((list) => list.map((s) => (s.id === target.id ? { ...s, certificateFiled: TODAY } : s)));
        setUploadingId(null);
        setFlashId(target.id);
        later(1800, () => setFlashId(null));
        adminToast.success(`${target.firstName}'s Certificate of Enrollment is on file.`, {
          id: "concept-records-certificate",
          description: `${filed + 1} of ${students.length} certificates filed for 2026–27.`,
        });
      });
    },
    [filed, later, students.length],
  );

  const generate = useCallback(() => {
    setGenOpen(true);
    setPortfolioSeen(true);
    if (reduce) {
      setStage(PORTFOLIO_STAGES.length);
      return;
    }
    setStage(0);
    PORTFOLIO_STAGES.forEach((_, i) => later(650 * (i + 1), () => setStage(i + 1)));
  }, [later, reduce]);

  const generateTranscript = useCallback(() => {
    setTranscriptOpen(true);
    setTranscriptTried(true);
    if (reduce) {
      setTStage(TRANSCRIPT_STAGES.length);
      return;
    }
    setTStage(0);
    TRANSCRIPT_STAGES.forEach((_, i) => later(600 * (i + 1), () => setTStage(i + 1)));
  }, [later, reduce]);

  const showTranscriptOf = useCallback((id: string) => {
    setOpenId(id);
    setTab("transcript");
  }, []);

  const { interruptProps, done } = useConceptScript(
    "micahs-mission:homeschool-records",
    useMemo(
      () => [
        { wait: 1100, run: () => setFocus("row") },
        { wait: 900, run: () => { setFocus(null); openStudent("amaya"); } },
        { wait: 1900, run: () => setFocus("portfolio") },
        { wait: 500, run: () => { setFocus(null); setTab("portfolio"); } },
        { wait: 1800, run: () => setFocus("generate") },
        { wait: 700, run: () => { setFocus(null); document.querySelector<HTMLButtonElement>("[data-concept-generate]")?.click(); } },
      ],
      [openStudent],
    ),
  );
  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");
  const highSchool = student ? isHighSchool(student.grade) : false;
  /**
   * The next thing to press, once the script is done: a student, their Portfolio tab, then
   * Generate; after a portfolio, a high schooler, their Transcript tab, then Generate transcript.
   */
  const hint =
    !done || genOpen || transcriptOpen || transcriptTried
      ? null
      : !portfolioSeen
        ? !openId
          ? "row"
          : tab !== "portfolio"
            ? "portfolio"
            : "generate"
        : !openId
          ? "hs-row"
          : tab !== "transcript"
            ? "transcript"
            : highSchool
              ? "generate-transcript"
              : "see-hs";

  const items = student ? portfolioFor(student) : [];
  const terms = student ? transcriptFor(student) : [];
  const transcribing = tStage < TRANSCRIPT_STAGES.length;
  const hsStudent = students.find((s) => s.id === TRANSCRIPT_STUDENT_ID) ?? null;
  const subjects = Array.from(new Set(items.map((i) => i.subject)));
  const shownItems = subject === "all" ? items : items.filter((i) => i.subject === subject);
  const generating = stage < PORTFOLIO_STAGES.length;

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-records-page">
        <AdminGardenPageHeader
          kicker="My School · Homeschool records"
          title={
            <>
              Mississippi <span className="text-[var(--sf-clay)]">homeschool</span> records
            </>
          }
          subtitle={
            <span className="tabular-nums">
              2026–27 · {filed} of {students.length} certificates filed · {SCHOOL_DAYS_SO_FAR} school days so far
            </span>
          }
        />

        <GardenStatTiles
          stats={[
            {
              id: "certs",
              label: "Certificates filed",
              value: `${filed}/${students.length}`,
              accent: filed === students.length ? "forest" : "gold",
              onClick: () => setFilter(filter === "certificate" ? "all" : "certificate"),
              active: filter === "certificate",
              hint: "Due Sept 15 each year",
            },
            { id: "days", label: "Average days attended", value: avgDays, accent: "sky", hint: `School goal: ${DAYS_GOAL}` },
            { id: "portfolio", label: "Portfolio items", value: portfolioTotal, accent: "berry", hint: "Work samples and photos" },
            {
              id: "tests",
              label: "Tests on file",
              value: tests,
              accent: "forest",
              onClick: () => setFilter(filter === "test" ? "all" : "test"),
              active: filter === "test",
              hint: "Optional record",
            },
          ]}
        />

        {missing.length > 0 ? (
          <GardenNotice
            tone="warning"
            title={`${missing.map((s) => s.firstName).join(" and ")}${missing.length === 1 ? "'s" : "'"} Certificate of Enrollment isn't on file`}
            action={
              <button
                type="button"
                className={gBtnOutlineSm}
                onClick={() => upload(missing[0])}
                disabled={uploadingId === missing[0].id}
                aria-busy={uploadingId === missing[0].id || undefined}
              >
                <BusyLabel busy={uploadingId === missing[0].id} busyLabel="Uploading…" icon={<Upload className="h-4 w-4" aria-hidden />}>
                  Upload certificate
                </BusyLabel>
              </button>
            }
          >
            Families file it with the school attendance officer by Sept 15. Upload the stamped copy to keep it with their records.
          </GardenNotice>
        ) : (
          <GardenNotice tone="success" title="Every Certificate of Enrollment is on file for 2026–27." />
        )}

        <GCard
          index={2}
          kicker="Hybrid Homeschool and Online Learning"
          title="Records by student"
          action={
            <GardenFilterChips
              ariaLabel="Filter records"
              value={filter}
              onChange={(key) => setFilter(key as Filter)}
              options={[
                { key: "all", label: "All", count: students.length },
                ...(missing.length ? [{ key: "certificate", label: "No certificate", count: missing.length }] : []),
                ...(students.length - tests ? [{ key: "test", label: "No test", count: students.length - tests }] : []),
              ]}
            />
          }
        >
          <div className="overflow-x-auto">
            <table className={G_TABLE} data-testid="concept-records-table">
              <thead>
                <tr>
                  <th className={G_TH}>Student</th>
                  <th className={`${G_TH} whitespace-nowrap`}>Certificate</th>
                  <th className={`${G_TH} whitespace-nowrap`}>Days attended</th>
                  <th className={`${G_TH} whitespace-nowrap`}>Portfolio</th>
                  <th className={G_TH}>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => {
                  const days = daysAttended(s);
                  return (
                    <tr
                      key={s.id}
                      className={`${gRowClass({ interactive: true, flashed: flashId === s.id, selected: openId === s.id })} ${s.id === "amaya" ? ring("row") : ""}`}
                      onClick={() => openStudent(s.id)}
                    >
                      <td className={G_TD}>
                        <span className="flex items-center gap-3">
                          <GardenAvatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <span className="min-w-0">
                            <button
                              type="button"
                              className={`relative block whitespace-nowrap rounded text-left text-[14.5px] font-extrabold text-[var(--sf-ink)] hover:underline ${G_FOCUS}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                openStudent(s.id);
                              }}
                              data-testid={`concept-records-row-${s.id}`}
                            >
                              {s.firstName} {s.lastName}
                              {s.id === "amaya" ? (
                                <ConceptTapHint show={hint === "row"} label="Open a student" labelSide="above" className="-right-4 top-1/2 -translate-y-1/2" />
                              ) : null}
                              {s.id === TRANSCRIPT_STUDENT_ID ? (
                                <ConceptTapHint show={hint === "hs-row"} label="Open a high schooler" labelSide="above" className="-right-4 top-1/2 -translate-y-1/2" />
                              ) : null}
                            </button>
                            <span className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold text-[var(--sf-soft)]">
                              {s.grade} · {s.program}
                              {isHighSchool(s.grade) ? (
                                <GChip tone="info">
                                  <GraduationCap className="h-3 w-3" aria-hidden /> Transcript
                                </GChip>
                              ) : null}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className={`${G_TD} whitespace-nowrap`}>
                        {s.certificateFiled ? (
                          <GChip tone="success">
                            <CheckCircle2 className="h-3 w-3" aria-hidden /> Filed {s.certificateFiled}
                          </GChip>
                        ) : (
                          <button
                            type="button"
                            className={gBtnOutlineXs}
                            onClick={(event) => {
                              event.stopPropagation();
                              upload(s);
                            }}
                            disabled={uploadingId === s.id}
                          >
                            {uploadingId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Upload className="h-3.5 w-3.5" aria-hidden />}
                            {uploadingId === s.id ? "Uploading…" : "Upload"}
                          </button>
                        )}
                      </td>
                      <td className={`${G_TD} min-w-[140px]`}>
                        <span className="flex items-baseline justify-between text-[12.5px] font-extrabold tabular-nums">
                          <span className="text-[var(--sf-ink)]">{days}</span>
                          <span className="text-[var(--sf-soft)]">of {DAYS_GOAL}</span>
                        </span>
                        <span className="mt-1 block h-2 overflow-hidden rounded-full border-[1.5px] border-[var(--sf-ink)]/70 bg-white">
                          <span className="block h-full bg-[var(--sf-clay)]" style={{ width: `${(days / DAYS_GOAL) * 100}%` }} />
                        </span>
                      </td>
                      <td className={`${G_TD} whitespace-nowrap`}>
                        <span className="block text-[13.5px] font-extrabold tabular-nums text-[var(--sf-ink)]">{s.portfolio} items</span>
                        <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">
                          {s.test ? s.test.split(" · ").pop() : "No test yet"}
                        </span>
                      </td>
                      <td className={`${G_TD} text-right`}>
                        <ChevronRight className="ml-auto h-4 w-4 text-[var(--sf-ink)]/40" aria-hidden />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="m-0 mt-4 text-[12px] font-semibold leading-snug text-[var(--sf-soft)]">
            Days come from roll call, so nobody keeps a second log. Families see their own child’s records in the parent portal.
            MudKitchen helps you keep these records; it isn’t legal advice, so check Mississippi’s current homeschool requirements.
          </p>
        </GCard>
      </AdminGardenPage>

      <GSidePanel
        theme={theme}
        open={Boolean(student)}
        onClose={() => {
          setOpenId(null);
          setGenOpen(false);
          setTranscriptOpen(false);
        }}
        size="xl"
        testId="concept-records-panel"
        panelId="concept-records-panel"
        kicker={student ? `2026–27 · ${student.program}` : undefined}
        title={student ? `${student.firstName} ${student.lastName}` : "Student"}
        subtitle={student ? `${student.grade} · ${student.family}` : undefined}
        headerAside={
          student ? (
            student.certificateFiled ? (
              <GChip tone="success">Certificate filed {student.certificateFiled}</GChip>
            ) : (
              <GChip tone="warning">No certificate yet</GChip>
            )
          ) : null
        }
        headerBelow={
          <div className="border-b-[1.5px] border-[var(--sf-ink)]/10 bg-white px-5 pb-3 sm:px-6">
            <GTabBar
              ariaLabel="Records"
              activeKey={tab}
              onChange={(key) => setTab(key as PanelTab)}
              items={[
                { key: "days", label: "Days" },
                { key: "portfolio", label: "Portfolio", suffix: (
                    <>
                      <span className="tabular-nums opacity-70">{items.length}</span>
                      <ConceptTapHint show={hint === "portfolio"} className="-right-2.5 -top-1" />
                    </>
                  ),
                  testId: "concept-records-tab-portfolio" },
                { key: "transcript", label: "Transcript", suffix: <ConceptTapHint show={hint === "transcript"} className="-right-2.5 -top-1" />,
                  testId: "concept-records-tab-transcript" },
                { key: "certificate", label: "Certificate & tests" },
              ]}
              className={ring("portfolio")}
            />
          </div>
        }
        footer={
          student && tab === "transcript" && highSchool ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12.5px] font-semibold text-[var(--sf-soft)]">Every year&rsquo;s courses, credits and GPA on one page.</span>
              <button
                type="button"
                className={`${gBtnPopSm} relative`}
                onClick={generateTranscript}
                data-testid="concept-records-generate-transcript"
              >
                <ConceptTapHint show={hint === "generate-transcript"} />
                <GraduationCap className="h-4 w-4" aria-hidden /> Generate transcript
              </button>
            </div>
          ) : student ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12.5px] font-semibold text-[var(--sf-soft)]">Cover, attendance, work samples and tests in one PDF.</span>
              <button
                type="button"
                className={`${gBtnPopSm} relative ${ring("generate")}`}
                onClick={generate}
                data-concept-generate
                data-testid="concept-records-generate"
              >
                <ConceptTapHint show={hint === "generate"} />
                <FileText className="h-4 w-4" aria-hidden /> Generate portfolio
              </button>
            </div>
          ) : null
        }
      >
        {student ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: PORTAL_EASE }}
              role="tabpanel"
            >
              {tab === "days" ? (
                <DaysLog student={student} />
              ) : tab === "transcript" ? (
                highSchool ? (
                  <TranscriptView terms={terms} />
                ) : (
                  <GardenNotice
                    tone="info"
                    title="Transcripts start in 9th grade"
                    action={
                      hsStudent ? (
                        <button type="button" className={`${gBtnOutlineSm} relative`} onClick={() => showTranscriptOf(hsStudent.id)}>
                          <ConceptTapHint show={hint === "see-hs"} />
                          See {hsStudent.firstName}&rsquo;s transcript
                        </button>
                      ) : null
                    }
                  >
                    When {student.firstName} reaches high school, every course and grade builds the transcript as the year goes.
                  </GardenNotice>
                )
              ) : tab === "portfolio" ? (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <GardenFilterChips
                      ariaLabel="Filter by subject"
                      value={subject}
                      onChange={setSubject}
                      options={[
                        { key: "all", label: "All", count: items.length },
                        ...subjects.map((sub) => ({ key: sub, label: sub, count: items.filter((i) => i.subject === sub).length })),
                      ]}
                    />
                    <button
                      type="button"
                      className={gBtnOutlineXs}
                      onClick={() =>
                        adminToast.info("Add a work sample or a photo.", {
                          description: "Teachers can add them from class too, tagged by subject.",
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden /> Add work
                    </button>
                  </div>
                  <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2" data-testid="concept-records-portfolio">
                    {shownItems.map((item) => {
                      const Icon = KIND_ICONS[item.kind];
                      return (
                        <li key={item.id} className="flex gap-3 rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-3">
                          <span aria-hidden className={`flex h-16 w-14 shrink-0 items-center justify-center rounded-[10px] ${item.tint}`}>
                            <Icon className="h-5 w-5 text-[var(--sf-ink)]/60" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13.5px] font-extrabold leading-snug text-[var(--sf-ink)]">{item.title}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[var(--sf-soft)]">
                              <GChip tone="neutral">{item.subject}</GChip>
                              {item.kind} · {item.date}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <GCard kicker="Certificate of Enrollment" title={student.certificateFiled ? "On file" : "Not on file yet"} headingLevel="h3">
                    {student.certificateFiled ? (
                      <div className="flex items-center gap-3 rounded-[14px] bg-[var(--sf-paper)] px-3 py-2.5">
                        <FileText className="h-5 w-5 text-[var(--sf-clay-deep)]" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-extrabold text-[var(--sf-ink)]">certificate-of-enrollment-2026-27.pdf</span>
                          <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">Filed {student.certificateFiled} · uploaded by the family</span>
                        </span>
                      </div>
                    ) : (
                      <button type="button" className={gBtnOutlineSm} onClick={() => upload(student)} disabled={uploadingId === student.id}>
                        <BusyLabel busy={uploadingId === student.id} busyLabel="Uploading…" icon={<Upload className="h-4 w-4" aria-hidden />}>
                          Upload certificate
                        </BusyLabel>
                      </button>
                    )}
                  </GCard>
                  <GCard kicker="Achievement test" title={student.test ?? "None on file"} headingLevel="h3">
                    <GardenFacts
                      items={[
                        { label: "This year", value: student.test ? "Scores on file" : "Optional" },
                        { label: "Families see it", value: "In their portal" },
                      ]}
                    />
                  </GCard>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : null}
      </GSidePanel>

      <GDialog
        theme={theme}
        open={genOpen && Boolean(student)}
        onClose={() => setGenOpen(false)}
        size="2xl"
        title={generating ? "Building the portfolio…" : `${student?.firstName ?? ""}'s portfolio is ready`}
        description={generating ? undefined : "Print it, save it, or share it to the family's portal."}
        data-testid="concept-records-portfolio-dialog"
        footer={
          generating ? null : (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={gBtnOutlineSm}
                onClick={() =>
                  adminToast.success(`Shared with the ${student?.family ?? "family"}.`, {
                    description: "It's in their portal under Records, ready to print.",
                  })
                }
              >
                <Share2 className="h-4 w-4" aria-hidden /> Share with family
              </button>
              <button
                type="button"
                className={gBtnPopSm}
                onClick={() =>
                  adminToast.success("Portfolio PDF saved.", {
                    description: `${student?.firstName ?? "The student"}'s 4-page packet is in your downloads.`,
                  })
                }
              >
                <Download className="h-4 w-4" aria-hidden /> Download PDF
              </button>
            </div>
          )
        }
      >
        {student ? (
          generating ? (
            <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-live="polite">
              {PORTFOLIO_STAGES.map((label, i) => {
                const done = i < stage;
                const current = i === stage;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-extrabold transition-colors ${
                      current ? "bg-[var(--sf-accent-wash)] text-[var(--sf-ink)]" : done ? "text-[var(--sf-ink)]/80" : "text-[var(--sf-soft)]"
                    }`}
                  >
                    {done ? (
                      <Tick className="h-6 w-6 shrink-0" />
                    ) : current ? (
                      <Loader2 className="h-6 w-6 shrink-0 animate-spin text-[var(--sf-clay)]" aria-hidden />
                    ) : (
                      <span aria-hidden className="h-6 w-6 shrink-0 rounded-full border-2 border-[var(--sf-ink)]/20" />
                    )}
                    {i === 0 ? `Adding ${daysAttended(student)} days of attendance` : i === 1 ? `Adding ${items.length} work samples by subject` : label}
                  </li>
                );
              })}
            </ol>
          ) : (
            <PortfolioPreview student={student} items={items} schoolName={schoolName} />
          )
        ) : null}
      </GDialog>

      <GDialog
        theme={theme}
        open={transcriptOpen && Boolean(student)}
        onClose={() => setTranscriptOpen(false)}
        size="2xl"
        title={transcribing ? "Building the transcript…" : `${student?.firstName ?? ""}'s transcript is ready`}
        description={transcribing ? undefined : "Send it to a college, save it, or share it to the family's portal."}
        data-testid="concept-records-transcript-dialog"
        footer={
          transcribing ? null : (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={gBtnOutlineSm}
                onClick={() =>
                  adminToast.success("Transcript sent.", {
                    description: "It went to the admissions office as a PDF, and a copy is saved to the student's records.",
                  })
                }
              >
                <Send className="h-4 w-4" aria-hidden /> Send to a college
              </button>
              <button
                type="button"
                className={gBtnPopSm}
                onClick={() =>
                  adminToast.success("Transcript PDF saved.", {
                    description: `${student?.firstName ?? "The student"}'s transcript is in your downloads.`,
                  })
                }
              >
                <Download className="h-4 w-4" aria-hidden /> Download PDF
              </button>
            </div>
          )
        }
      >
        {student ? (
          transcribing ? (
            <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-live="polite">
              {TRANSCRIPT_STAGES.map((label, i) => {
                const finished = i < tStage;
                const current = i === tStage;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14px] font-extrabold transition-colors ${
                      current ? "bg-[var(--sf-accent-wash)] text-[var(--sf-ink)]" : finished ? "text-[var(--sf-ink)]/80" : "text-[var(--sf-soft)]"
                    }`}
                  >
                    {finished ? (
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
            <TranscriptPreview student={student} terms={terms} schoolName={schoolName} />
          )
        ) : null}
      </GDialog>
    </div>
  );
}

const GRADE_TONE = { A: "success", B: "info", C: "neutral", D: "warning", IP: "neutral" } as const;

/** The Transcript tab: credits and GPA up top, then each term's courses. */
function TranscriptView({ terms }: { terms: TranscriptTerm[] }) {
  const totals = transcriptTotals(terms);
  return (
    <div className="flex flex-col gap-4" data-testid="concept-records-transcript">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <GKicker>Cumulative GPA</GKicker>
          <p className="sf-display m-0 mt-1 text-[2.4rem] leading-none tabular-nums text-[var(--sf-ink)]">
            {totals.gpa?.toFixed(2) ?? "—"}
            <span className="text-[1.1rem] text-[var(--sf-soft)]"> of 4.0</span>
          </p>
          <p className="m-0 mt-1 text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
            {formatCredits(totals.earned)} credits earned · {formatCredits(totals.inProgress)} in progress
          </p>
        </div>
        <GChip tone="info">From teachers&rsquo; grades</GChip>
      </div>
      {terms.map((term) => (
        <div key={term.id} className="overflow-hidden rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white">
          <p className="m-0 border-b-[1.5px] border-[var(--sf-ink)]/[0.08] bg-[var(--sf-paper)] px-4 py-2 text-[12.5px] font-extrabold text-[var(--sf-ink)]">
            {term.label}
          </p>
          <ul className="m-0 list-none p-0">
            {term.courses.map((course) => (
              <li key={course.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13.5px] font-bold odd:bg-[var(--sf-paper)]/50">
                <span className="text-[var(--sf-ink)]">{course.name}</span>
                <span className="flex items-center gap-3 tabular-nums">
                  <span className="text-[12px] text-[var(--sf-soft)]">{formatCredits(course.credits)} cr</span>
                  <GChip tone={GRADE_TONE[course.grade]}>{course.grade === "IP" ? "In progress" : course.grade}</GChip>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** One print-style transcript page: school, student, each term's courses, totals and a signature line. */
function TranscriptPreview({ student, terms, schoolName }: { student: RecordsStudent; terms: TranscriptTerm[]; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const totals = transcriptTotals(terms);
  return (
    <div className="rounded-[18px] bg-[var(--sf-ink)]/[0.06] p-4 sm:p-6" data-testid="concept-records-transcript-page">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 14, rotate: -1 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.4, ease: PORTAL_EASE }}
        className="mx-auto flex max-w-[520px] flex-col rounded-[6px] bg-white p-6 text-[10.5px] leading-snug text-[var(--sf-ink)] shadow-[0_10px_24px_-14px_rgba(43,36,29,0.5)] ring-1 ring-[var(--sf-ink)]/10"
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--sf-ink)]/80 pb-3">
          <div>
            <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">{schoolName}</p>
            <p className="sf-display m-0 mt-1 text-[17px] leading-tight">Official high school transcript</p>
          </div>
          <p className="m-0 text-right text-[9.5px] font-semibold text-[var(--sf-soft)]">
            Issued {TODAY}, 2026
            <br />
            Page 1 of 1
          </p>
        </div>
        <dl className="m-0 mt-3 grid grid-cols-[80px_1fr] gap-x-3 gap-y-0.5 text-[10px]">
          <dt className="font-extrabold text-[var(--sf-soft)]">Student</dt>
          <dd className="m-0 font-extrabold">
            {student.firstName} {student.lastName}
          </dd>
          <dt className="font-extrabold text-[var(--sf-soft)]">Grade</dt>
          <dd className="m-0">
            {student.grade} · {student.program}
          </dd>
        </dl>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {terms.map((term) => (
            <div key={term.id}>
              <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.1em] text-[var(--sf-clay-deep)]">{term.label}</p>
              <table className="mt-1 w-full border-collapse text-[9.5px]">
                <tbody>
                  {term.courses.map((course) => (
                    <tr key={course.id} className="border-b border-[var(--sf-ink)]/10">
                      <td className="py-0.5">{course.name}</td>
                      <td className="py-0.5 text-right tabular-nums text-[var(--sf-soft)]">{formatCredits(course.credits)}</td>
                      <td className="w-7 py-0.5 text-right font-extrabold">{course.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 rounded-[4px] bg-[var(--sf-paper)] px-3 py-2 text-[10px] font-extrabold tabular-nums">
          <span>Credits earned: {formatCredits(totals.earned)}</span>
          <span>In progress: {formatCredits(totals.inProgress)}</span>
          <span>Cumulative GPA: {totals.gpa?.toFixed(2) ?? "—"} / 4.0</span>
        </div>
        <div className="mt-6 flex items-end justify-between gap-4">
          <div className="w-1/2 border-t border-[var(--sf-ink)]/60 pt-1 text-[9px] text-[var(--sf-soft)]">School director signature</div>
          <p className="m-0 text-right text-[8.5px] text-[var(--sf-soft)]">IP = in progress. Grades on a 4.0 scale.</p>
        </div>
      </motion.div>
    </div>
  );
}

function DaysLog({ student }: { student: RecordsStudent }) {
  const reduce = useReducedMotion() === true;
  const total = daysAttended(student);
  const max = Math.max(...student.days.map((m) => m.schoolDays));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <GKicker>Days attended</GKicker>
          <p className="sf-display m-0 mt-1 text-[2.4rem] leading-none tabular-nums text-[var(--sf-ink)]">
            {total}
            <span className="text-[1.1rem] text-[var(--sf-soft)]"> of {DAYS_GOAL}</span>
          </p>
          <p className="m-0 mt-1 text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
            {SCHOOL_DAYS_SO_FAR} school days so far · {DAYS_GOAL - total} to go for the school’s goal
          </p>
        </div>
        <GChip tone="info">From roll call</GChip>
      </div>
      <div className="grid grid-cols-5 items-end gap-3 rounded-[18px] bg-[var(--sf-paper)] px-4 pb-3 pt-5" role="img" aria-label={student.days.map((m) => `${m.month}: ${m.days} of ${m.schoolDays}`).join(", ")}>
        {student.days.map((m, i) => (
          <div key={m.month} className="flex flex-col items-center gap-1.5">
            <span className="text-[12px] font-extrabold tabular-nums text-[var(--sf-ink)]">{m.days}</span>
            <div className="relative flex h-28 w-full max-w-[44px] items-end overflow-hidden rounded-[10px] bg-white">
              <span className="absolute inset-x-0 bottom-0 bg-[var(--sf-ink)]/[0.06]" style={{ height: `${(m.schoolDays / max) * 100}%` }} />
              <motion.span
                className="relative w-full rounded-t-[8px] bg-[var(--sf-clay)]"
                initial={reduce ? false : { height: 0 }}
                animate={{ height: `${(m.days / max) * 100}%` }}
                transition={{ duration: 0.6, delay: reduce ? 0 : 0.05 * i, ease: PORTAL_EASE }}
              />
            </div>
            <span className="text-[12px] font-bold text-[var(--sf-soft)]">{m.month}</span>
          </div>
        ))}
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {student.days.map((m) => (
          <li key={m.month} className="flex justify-between rounded-[10px] px-3 py-1.5 text-[13px] font-bold odd:bg-[var(--sf-paper)]">
            <span className="text-[var(--sf-ink)]/80">{m.month === "Dec" ? "December (so far)" : m.month}</span>
            <span className="tabular-nums text-[var(--sf-ink)]">
              {m.days} of {m.schoolDays} school days
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Print-style pages: cover, attendance summary, work samples by subject, tests. */
function PortfolioPreview({ student, items, schoolName }: { student: RecordsStudent; items: PortfolioItem[]; schoolName: string }) {
  const reduce = useReducedMotion() === true;
  const bySubject = items.reduce<Record<string, PortfolioItem[]>>((acc, item) => {
    (acc[item.subject] ??= []).push(item);
    return acc;
  }, {});
  const page = "flex aspect-[8.5/11] flex-col rounded-[6px] bg-white p-4 text-[10px] leading-snug text-[var(--sf-ink)] shadow-[0_10px_24px_-14px_rgba(43,36,29,0.5)] ring-1 ring-[var(--sf-ink)]/10";
  const pages = [
    <div key="cover" className={`${page} items-center justify-center text-center`}>
      <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">{schoolName}</p>
      <p className="sf-display m-0 mt-3 text-[18px] leading-tight">Homeschool portfolio</p>
      <p className="m-0 mt-1 text-[11px] font-bold">2026–27 school year</p>
      <div className="my-4 h-[2px] w-10 bg-[var(--sf-clay)]" />
      <p className="m-0 text-[13px] font-extrabold">
        {student.firstName} {student.lastName}
      </p>
      <p className="m-0 text-[10px] font-semibold text-[var(--sf-soft)]">
        {student.grade} · {student.program}
      </p>
      <p className="m-0 mt-auto text-[9px] font-semibold text-[var(--sf-soft)]">Prepared {TODAY}, 2026</p>
    </div>,
    <div key="attendance" className={page}>
      <p className="m-0 text-[11px] font-extrabold">Attendance summary</p>
      <table className="mt-2 w-full border-collapse text-[9.5px]">
        <tbody>
          {student.days.map((m) => (
            <tr key={m.month} className="border-b border-[var(--sf-ink)]/10">
              <td className="py-1">{m.month}</td>
              <td className="py-1 text-right tabular-nums">{m.days} days</td>
            </tr>
          ))}
          <tr>
            <td className="py-1 font-extrabold">Total</td>
            <td className="py-1 text-right font-extrabold tabular-nums">{daysAttended(student)} days</td>
          </tr>
        </tbody>
      </table>
      <p className="m-0 mt-auto text-[8.5px] text-[var(--sf-soft)]">Certificate of Enrollment: {student.certificateFiled ? `filed ${student.certificateFiled}` : "not on file"}</p>
    </div>,
    <div key="work" className={page}>
      <p className="m-0 text-[11px] font-extrabold">Work samples by subject</p>
      <div className="mt-2 flex flex-col gap-1.5">
        {Object.entries(bySubject).map(([sub, list]) => (
          <div key={sub}>
            <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.1em] text-[var(--sf-clay-deep)]">{sub}</p>
            {list.map((item) => (
              <p key={item.id} className="m-0 truncate text-[9.5px]">
                {item.date} · {item.title}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>,
    <div key="tests" className={page}>
      <p className="m-0 text-[11px] font-extrabold">Test results</p>
      <p className="m-0 mt-2 text-[10px]">{student.test ? `${student.test}: scores on file (attached).` : "No achievement test on file this year."}</p>
      <p className="m-0 mt-auto text-[8.5px] text-[var(--sf-soft)]">
        Kept with help from {schoolName}. Not legal advice: check Mississippi’s current homeschool requirements.
      </p>
    </div>,
  ];
  return (
    <div className="grid grid-cols-2 gap-4 rounded-[18px] bg-[var(--sf-ink)]/[0.06] p-4 sm:grid-cols-4" data-testid="concept-records-pages">
      {pages.map((p, i) => (
        <motion.div
          key={i}
          initial={reduce ? false : { opacity: 0, y: 14, rotate: i % 2 ? 1.5 : -1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ delay: reduce ? 0 : 0.08 * i, duration: 0.4, ease: PORTAL_EASE }}
        >
          {p}
          <p className="m-0 mt-1.5 text-center text-[11px] font-bold text-[var(--sf-soft)]">Page {i + 1}</p>
        </motion.div>
      ))}
    </div>
  );
}
