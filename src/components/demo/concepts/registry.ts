import type { ComponentType } from "react";
import type { DemoConceptId } from "@/data/school-demos/walkthroughs/shared";

/** Every concept gets its school's demo slug (for the portal chrome's branding and fixtures). */
export type DemoConceptProps = { demoSlug: string };

type ConceptModule = { default: ComponentType<DemoConceptProps> };
type ConceptLoader = () => Promise<ConceptModule>;

/** Registry key: one concept, built for one school. */
export function conceptKey(slug: string, concept: DemoConceptId): string {
  return `${slug}:${concept}`;
}

/**
 * New-feature concept mockups, by `${config.slug}:${conceptId}`. Each loads only when its
 * step opens, so a school's demo never ships another school's concepts.
 */
export const CONCEPT_REGISTRY: Record<string, ConceptLoader> = {
  "micahs-mission-school:sponsor-tuition-admin": () =>
    import("@/components/demo/concepts/micahs-mission/SponsorTuitionAdminConcept"),
  "micahs-mission-school:sponsor-tuition-parent": () =>
    import("@/components/demo/concepts/micahs-mission/SponsorTuitionParentConcept"),
  "micahs-mission-school:fundraiser-events": () =>
    import("@/components/demo/concepts/micahs-mission/FundraiserEventsConcept"),
  "micahs-mission-school:learning-profile": () =>
    import("@/components/demo/concepts/micahs-mission/LearningProfileConcept"),
  "micahs-mission-school:homeschool-records": () =>
    import("@/components/demo/concepts/micahs-mission/HomeschoolRecordsConcept"),
  "micahs-mission-school:skills-tracker": () =>
    import("@/components/demo/concepts/micahs-mission/SkillsTrackerConcept"),
  "micahs-mission-school:student-summary": () =>
    import("@/components/demo/concepts/micahs-mission/StudentSummaryConcept"),
  "micahs-mission-school:education-plan": () =>
    import("@/components/demo/concepts/micahs-mission/EducationPlanConcept"),
  "micahs-mission-school:impact-dashboard": () =>
    import("@/components/demo/concepts/micahs-mission/ImpactDashboardConcept"),
  "micahs-mission-school:mass-text": () =>
    import("@/components/demo/concepts/micahs-mission/MassTextConcept"),
};

/** The loader for a school's concept, or null when that school has no such concept. */
export function getConceptLoader(slug: string, concept: DemoConceptId | undefined): ConceptLoader | null {
  if (!concept) return null;
  const key = conceptKey(slug, concept);
  return Object.prototype.hasOwnProperty.call(CONCEPT_REGISTRY, key) ? CONCEPT_REGISTRY[key] : null;
}
