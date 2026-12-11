import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GardenRoot from "@/components/garden/GardenRoot";
import { demoPreviewData } from "@/components/outreach-snapshot/DemoPreview";
import SnapshotPage from "@/components/outreach-snapshot/SnapshotPage";
import { getOutreachPlan, listOutreachPlans } from "@/data/outreach";
import { getSchoolDemoConfig, schoolDemoHref } from "@/data/school-demos";
import { comparePath } from "@/lib/marketing/compare";
import { RIVALS } from "@/lib/marketing/features/rivals";

type Params = { slug: string; token: string };

// Private, unlisted page: only someone with the emailed link can open it.
export const metadata: Metadata = {
  title: "Family experience snapshot",
  robots: { index: false, follow: false, nocache: true },
};

// Prerendered so the letter's QR scan opens it from the CDN instead of a cold
// server render. Only real slug/token pairs exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return listOutreachPlans().flatMap((plan) =>
    plan.snapshot && !plan.doNotEmail ? [{ slug: plan.slug, token: plan.snapshot.token }] : [],
  );
}

/** The platform the school runs on today: set on the plan, or a toolStack entry named like a /compare rival. */
function currentPlatform(snapshot: NonNullable<ReturnType<typeof getOutreachPlan>>["snapshot"]) {
  if (!snapshot) return undefined;
  const fromTools = snapshot.toolStack
    ?.map((tool) => RIVALS.find((r) => r.name.toLowerCase() === tool.name.trim().toLowerCase()))
    .find(Boolean);
  const name = snapshot.currentPlatform?.trim() || fromTools?.name;
  if (!name) return undefined;
  const rival = RIVALS.find((r) => r.name.toLowerCase() === name.toLowerCase());
  return { name, compareHref: rival ? comparePath(rival.id) : undefined };
}

function findSnapshot({ slug, token }: Params) {
  const plan = getOutreachPlan(slug);
  if (!plan?.snapshot || plan.doNotEmail || plan.snapshot.token !== token) return null;
  return { plan, snapshot: plan.snapshot };
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const found = findSnapshot(await params);
  if (!found) notFound();

  return (
    <GardenRoot className="min-h-dvh bg-[var(--sf-cream)]">
      {/* `/hi/<code>` (the letter's QR card) lands here with ?via=letter; SnapshotPage reads it. */}
      <SnapshotPage
        slug={found.plan.slug}
        token={found.snapshot.token}
        schoolName={found.plan.schoolName}
        demoHref={schoolDemoHref(found.plan.slug)}
        snapshot={found.snapshot}
        letter={
          found.plan.letter?.founder
            ? {
                founderName: found.plan.letter.founder.fullName,
                founderFirstName: found.plan.letter.founder.firstName,
                shortSchoolName: found.plan.letter.shortSchoolName,
              }
            : null
        }
        demoPreview={demoPreviewData(getSchoolDemoConfig(found.plan.slug))}
        platform={currentPlatform(found.snapshot)}
      />
    </GardenRoot>
  );
}
