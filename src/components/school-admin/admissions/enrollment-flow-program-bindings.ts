import type { ApplicationFormVersion } from "@/lib/admissions/application-form-schema";
import { isApplyFormVersion } from "@/lib/admissions/application-forms";
import type { EnrollmentChecklistTemplate } from "@/lib/admissions/enrollment-checklist-templates";
import type { EnrollmentFlowProgramSummary } from "@/lib/school-admin/load-enrollment-flows-list-data";

export type ProgramFlowBinding = {
  program: EnrollmentFlowProgramSummary;
  applyForm?: ApplicationFormVersion;
  checklist?: EnrollmentChecklistTemplate;
  /**
   * The published application asks families to book an observation / shadow
   * day, but the school has no open dates ahead, so families can't book.
   */
  observationUnavailable: boolean;
};

export type BuildProgramFlowBindingsOptions = {
  /** School-wide openings from countUpcomingOpenObservationSlots; null = unknown. */
  upcomingObservationOpenings?: number | null;
};

export function formAsksForObservationDay(form: ApplicationFormVersion | undefined): boolean {
  return Boolean(
    form?.post_submit_config.actions.some(
      (action) => action.enabled && action.type === "schedule_observation_day",
    ),
  );
}

/** Pinned programs first (oldest pin first), then the rest by name. */
export function compareProgramsForFlows(
  a: EnrollmentFlowProgramSummary,
  b: EnrollmentFlowProgramSummary,
): number {
  if (a.pinned_at && b.pinned_at) {
    if (a.pinned_at !== b.pinned_at) return a.pinned_at < b.pinned_at ? -1 : 1;
  } else if (a.pinned_at) {
    return -1;
  } else if (b.pinned_at) {
    return 1;
  }
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

export function buildProgramFlowBindings(
  programs: EnrollmentFlowProgramSummary[],
  forms: ApplicationFormVersion[],
  checklists: EnrollmentChecklistTemplate[],
  options: BuildProgramFlowBindingsOptions = {},
): ProgramFlowBinding[] {
  const activeChecklists = checklists.filter((row) => row.status !== "archived");
  const noOpenings = options.upcomingObservationOpenings === 0;

  return [...programs].sort(compareProgramsForFlows).map((program) => {
    const applyForm = forms.find(
      (form) =>
        isApplyFormVersion(form) &&
        form.program_id === program.id &&
        form.status !== "archived",
    );
    return {
      program,
      applyForm,
      checklist: activeChecklists.find((row) => row.programId === program.id),
      observationUnavailable:
        noOpenings &&
        applyForm?.status === "published" &&
        formAsksForObservationDay(applyForm),
    };
  });
}

export function countProgramsWithCompleteFlow(bindings: ProgramFlowBinding[]): {
  complete: number;
  incomplete: number;
} {
  let complete = 0;
  let incomplete = 0;
  for (const binding of bindings) {
    if (binding.applyForm) {
      complete += 1;
    } else {
      incomplete += 1;
    }
  }
  return { complete, incomplete };
}
