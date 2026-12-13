import { notFound } from "next/navigation";
import SchoolDemoShell from "@/components/demo/SchoolDemoShell";
import type { DemoSubmissionLead } from "@/components/demo/shared/demo-submissions-mapper";
import { schoolAdminDemoConfigs } from "@/data/school-demos/dashboard-registry";
import { DEMO_ADMIN_SUBMISSION_LEADS } from "@/data/school-demos/demo-admin-admissions-fixtures";
import { DEMO_ROUTES } from "@/data/school-demos/demo-routes";
import { loadDemoLetterGreeting } from "./letter-greeting";
import {
  DEMO_WALKTHROUGH_LEAD_ID,
  resolveDemoWalkthroughFamily,
  resolveDemoWalkthroughTuition,
  type DemoWalkthroughStory,
} from "@/data/school-demos/walkthrough-story";

// Only the slugs in DEMO_ROUTES exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(DEMO_ROUTES).map((slug) => ({ slug }));
}

/** One family and the school's tuition, so steps 3–8 tell the same story. */
function buildWalkthroughStory(slug: string): DemoWalkthroughStory {
  const demo = DEMO_ROUTES[slug];
  // A tour route reuses its school's demo, so look the portals up by the config's slug.
  const adminConfig = schoolAdminDemoConfigs[demo.config.slug];
  const leads = adminConfig
    ? ((adminConfig.contentOverrides?.demoLeads as DemoSubmissionLead[] | undefined) ??
      DEMO_ADMIN_SUBMISSION_LEADS)
    : null;
  const familyLead = leads?.find((lead) => lead.id === DEMO_WALKTHROUGH_LEAD_ID);
  const programHint =
    typeof familyLead?.responses.f31 === "string" ? familyLead.responses.f31 : null;

  return {
    family: leads ? resolveDemoWalkthroughFamily(leads) : null,
    tuition: resolveDemoWalkthroughTuition(demo.config, programHint),
  };
}

export default async function SchoolDemoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const demo = DEMO_ROUTES[slug];
  if (!demo) notFound();

  return (
    <SchoolDemoShell
      config={demo.config}
      schoolName={demo.schoolName}
      steps={demo.steps}
      story={buildWalkthroughStory(slug)}
      loadLetterGreeting={demo.mode === "tour" ? undefined : loadDemoLetterGreeting}
      mode={demo.mode}
    />
  );
}
