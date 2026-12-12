import type { SupabaseClient } from "@supabase/supabase-js";
import { countUpcomingOpenObservationSlots } from "@/lib/admissions/admissions-observation-availability";
import type { Program } from "@/lib/admissions/programs";
import type { EnrollmentFlowProgramSummary } from "./load-enrollment-flows-list-data";

/** Client-safe helpers shared by the server loader and ApplicationFormsPage.loadForms. */

export function toEnrollmentFlowProgramSummary(
  program: Pick<
    Program,
    "id" | "name" | "type" | "status" | "start_date" | "end_date" | "pinned_at"
  >,
): EnrollmentFlowProgramSummary {
  return {
    id: program.id,
    name: program.name,
    type: program.type,
    status: program.status,
    start_date: program.start_date,
    end_date: program.end_date,
    pinned_at: program.pinned_at ?? null,
  };
}

/** Never throws: the availability warning is advisory. */
export async function loadUpcomingObservationOpenings(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<number | null> {
  try {
    return await countUpcomingOpenObservationSlots(supabase, organizationId);
  } catch {
    return null;
  }
}
