import { isAdminFeatureEnabled } from "@/lib/organization-settings/admin-routes";
import { mergeFeatures } from "@/lib/organization-settings/merge";
import {
  applyPlanToFeatures,
  parseOrganizationPlan,
  type OrganizationPlan,
} from "@/lib/organization-settings/plans";
import {
  ORGANIZATION_PLAN_NAMES,
  isPlanAdminPathOpen,
} from "@/lib/school-admin/free-plan-upgrade";
import { createAdminClient } from "@/utils/supabase/admin";

const OPEN_PREFIXES = [
  "/api/school-admin/dashboard-summary",
  "/api/school-admin/nav-counts",
  "/api/school-admin/activity-notifications",
  "/api/school-admin/portal-options",
  "/api/school-admin/profile-photo",
  "/api/school-admin/support-requests",
  "/api/school-admin/operational-errors",
  "/api/school-admin/revalidate-settings",
] as const;

/**
 * `subtab` names the My School page a route belongs to, so a plan that opens
 * only some of My School could gate it page by page.
 */
type FeatureRow = { feature: string; subtab?: string };

const FEATURE_PREFIXES: (FeatureRow & { prefix: string })[] = [
  { prefix: "/api/school-admin/application-forms", feature: "admissions" },
  { prefix: "/api/school-admin/admissions", feature: "admissions" },
  { prefix: "/api/school-admin/messages", feature: "messages" },
  { prefix: "/api/school-admin/friday-branch", feature: "my_school", subtab: "friday_branch" },
  { prefix: "/api/school-admin/attendance", feature: "my_school", subtab: "attendance" },
  { prefix: "/api/school-admin/students", feature: "my_school", subtab: "students" },
  { prefix: "/api/school-admin/tuition", feature: "my_school", subtab: "tuition" },
  { prefix: "/api/school-admin/staff-hours", feature: "my_school", subtab: "staff_hours" },
  { prefix: "/api/school-admin/school-profile-photos", feature: "my_school", subtab: "school_profile" },
  { prefix: "/api/school-admin/school-profile", feature: "my_school", subtab: "school_profile" },
  { prefix: "/api/school-admin/forms-documents", feature: "my_school", subtab: "forms_documents" },
  { prefix: "/api/school-admin/committees", feature: "committees" },
  { prefix: "/api/school-admin/schedule", feature: "schedule" },
  { prefix: "/api/school-admin/finances", feature: "finances" },
  { prefix: "/api/school-admin/photo-media-consents", feature: "photos" },
  { prefix: "/api/school-admin/notifications", feature: "notifications" },
];

const SCHOOL_SLUG_OPEN_SUFFIXES = ["/newsletters"] as const;

const SCHOOL_SLUG_FEATURE_SUFFIXES: (FeatureRow & { suffix: string })[] = [
  { suffix: "/staff", feature: "my_school", subtab: "staff" },
  { suffix: "/classrooms", feature: "my_school", subtab: "classrooms" },
  { suffix: "/students", feature: "my_school", subtab: "students" },
  { suffix: "/student-documents", feature: "my_school", subtab: "student_documents" },
  { suffix: "/gallery", feature: "photos" },
  { suffix: "/bulletin", feature: "bulletin" },
];

const SCHOOL_SLUG_API_PATH = /^\/api\/school\/[^/]+(\/.*)?$/;

export const FREE_PLAN_FEATURE_DENIED_MESSAGE =
  "This isn't included on the Starter plan.";

export function planFeatureDeniedMessage(plan: OrganizationPlan): string {
  if (plan === "free") return FREE_PLAN_FEATURE_DENIED_MESSAGE;
  return `This isn't included on the ${ORGANIZATION_PLAN_NAMES[plan]} plan.`;
}

/**
 * Exact paths whose GET reads a list another open page needs: the My Students
 * classroom picker reads the classroom list, so a plan with Students but not
 * Classrooms may still list them (never edit them).
 */
const LIST_READS_AS: { path: RegExp; subtab: string }[] = [
  { path: /^\/api\/school\/[^/]+\/classrooms$/, subtab: "students" },
];

export type SchoolAdminApiPlanGate = "open" | FeatureRow;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function featureGate(row: FeatureRow): FeatureRow {
  return row.subtab
    ? { feature: row.feature, subtab: row.subtab }
    : { feature: row.feature };
}

function classifySchoolSlugApiSuffix(
  suffix: string,
): SchoolAdminApiPlanGate | null {
  for (const open of SCHOOL_SLUG_OPEN_SUFFIXES) {
    if (matchesPrefix(suffix, open)) return "open";
  }

  for (const row of SCHOOL_SLUG_FEATURE_SUFFIXES) {
    if (matchesPrefix(suffix, row.suffix)) return featureGate(row);
  }

  return null;
}

/**
 * `null` means the path is not a gated school-admin API route, or it is one this
 * map does not classify. Covers `/api/school-admin/*` and `/api/school/{slug}/*`.
 * `"open"` is intentionally available on the free plan.
 */
export function classifySchoolAdminApiPath(
  pathname: string,
): SchoolAdminApiPlanGate | null {
  if (pathname.startsWith("/api/school-admin/")) {
    for (const prefix of OPEN_PREFIXES) {
      if (matchesPrefix(pathname, prefix)) return "open";
    }

    for (const row of FEATURE_PREFIXES) {
      if (matchesPrefix(pathname, row.prefix)) return featureGate(row);
    }

    return null;
  }

  const slugMatch = pathname.match(SCHOOL_SLUG_API_PATH);
  if (!slugMatch) return null;

  const suffix = slugMatch[1] ?? "";
  if (!suffix) return null;

  return classifySchoolSlugApiSuffix(suffix);
}

/**
 * Plus is unchanged. A capped school (Starter, the `free` plan) may
 * only call a classified route when that admin feature is still on after the
 * plan cap and, for My School, when the plan opens that page.
 * Returns the denial message, or null when the call may continue.
 */
export async function freePlanSchoolAdminApiDenial(opts: {
  organizationId: string;
  pathname: string;
  method?: string;
}): Promise<string | null> {
  const gate = classifySchoolAdminApiPath(opts.pathname);
  if (!gate || gate === "open") return null;

  const admin = createAdminClient();
  const { data: organization, error } = await admin
    .from("organizations")
    .select("plan")
    .eq("id", opts.organizationId)
    .maybeSingle();

  if (error || !organization) return null;

  const plan = parseOrganizationPlan(organization.plan);
  if (plan === "custom") return null;

  if (!isPlanApiPathOpen(plan, gate, opts.pathname, opts.method)) {
    return planFeatureDeniedMessage(plan);
  }

  const { data: settings } = await admin
    .from("organization_settings")
    .select("features")
    .eq("organization_id", opts.organizationId)
    .maybeSingle();

  const storedFeatures =
    settings?.features && typeof settings.features === "object"
      ? (settings.features as Record<string, unknown>)
      : null;
  const features = applyPlanToFeatures(mergeFeatures(storedFeatures), plan);

  if (isAdminFeatureEnabled(features, gate.feature)) return null;

  return planFeatureDeniedMessage(plan);
}

/**
 * The plan-level part of the gate, before the school's own feature toggles.
 * Starter (`free`) opens no My School route (newsletters use their own open
 * routes). Any future capped plan opens the My School pages it allows.
 */
export function isPlanApiPathOpen(
  plan: OrganizationPlan,
  gate: FeatureRow,
  pathname: string,
  method = "GET",
): boolean {
  if (plan === "custom") return true;
  if (gate.feature !== "my_school") return true;
  if (plan === "free") return false;
  if (!gate.subtab) return false;
  if (isPlanAdminPathOpen(plan, gate.feature, gate.subtab)) return true;
  if (method.toUpperCase() !== "GET") return false;
  const listRead = LIST_READS_AS.find((row) => row.path.test(pathname));
  return Boolean(listRead && isPlanAdminPathOpen(plan, gate.feature, listRead.subtab));
}
