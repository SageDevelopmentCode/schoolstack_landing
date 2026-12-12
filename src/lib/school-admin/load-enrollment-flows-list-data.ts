import {
  listApplicationFormSummaries,
} from "@/lib/admissions/application-forms";
import { listEnrollmentChecklistTemplates } from "@/lib/admissions/enrollment-checklist-templates";
import type { EnrollmentChecklistTemplate } from "@/lib/admissions/enrollment-checklist-templates";
import type { ApplicationFormVersion } from "@/lib/admissions/application-form-schema";
import {
  listProgramsDetailed,
  type ProgramStatus,
  type ProgramType,
} from "@/lib/admissions/programs";
import {
  loadUpcomingObservationOpenings,
  toEnrollmentFlowProgramSummary,
} from "./enrollment-flows-list-shared";
import { orgPaymentsReadyForFees } from "@/lib/stripe/organization-payment-account";
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

export type EnrollmentFlowProgramSummary = {
  id: string;
  name: string;
  type: ProgramType;
  status: ProgramStatus;
  start_date: string | null;
  end_date: string | null;
  pinned_at?: string | null;
};

export type EnrollmentFlowsListData = {
  forms: ApplicationFormVersion[];
  checklists: EnrollmentChecklistTemplate[];
  programs: EnrollmentFlowProgramSummary[];
  stripePaymentsReady: boolean;
  /**
   * Observation / shadow-day openings families can still book (school-wide).
   * null when the count couldn't be loaded, so no warning is shown.
   */
  upcomingObservationOpenings: number | null;
};

export async function loadEnrollmentFlowsListData(
  organizationId: string,
): Promise<EnrollmentFlowsListData> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const [forms, checklists, programRows, stripePaymentsReady, upcomingObservationOpenings] =
    await Promise.all([
      listApplicationFormSummaries(supabase, organizationId),
      listEnrollmentChecklistTemplates(supabase, organizationId),
      listProgramsDetailed(supabase, organizationId),
      orgPaymentsReadyForFees(supabase, organizationId),
      loadUpcomingObservationOpenings(supabase, organizationId),
    ]);

  const programs = programRows.map(toEnrollmentFlowProgramSummary);

  return {
    forms,
    checklists,
    programs,
    stripePaymentsReady,
    upcomingObservationOpenings,
  };
}
