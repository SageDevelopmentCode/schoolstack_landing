import {
  isAdminFeatureEnabled,
  isAdminNavPathEnabled,
  schoolAdminPath,
} from "@/lib/organization-settings/admin-routes";
import {
  applyPlanToFeatures,
  type OrganizationPlan,
} from "@/lib/organization-settings/plans";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { FREE_PLAN_LOCKED_SCHEDULE_TABS } from "@/components/school-admin/schedule/schedule-tabs";
import { isFreePlanAdminPathOpen } from "@/lib/school-admin/free-plan-upgrade";
import { admissionsGuides } from "./help-center/guides/admissions";
import { bulletinPhotosGuides } from "./help-center/guides/bulletin-photos";
import { communicationGuides } from "./help-center/guides/communication";
import { financesAlertsGuides } from "./help-center/guides/finances-alerts";
import { gettingStartedGuides } from "./help-center/guides/getting-started";
import { mobileGuides } from "./help-center/guides/mobile";
import { mySchoolGuides } from "./help-center/guides/my-school";
import { scheduleGuides } from "./help-center/guides/schedule";
import { getHelpShot, type HelpShot } from "./help-center/shots";
import {
  MOBILE_HELP_TOPICS,
  WEB_HELP_TOPICS,
  type HelpAdminPath,
  type HelpGuideRequirements,
  type HelpGuideTemplate,
  type HelpPlatform,
  type HelpTopic,
} from "./help-center/types";

export type { HelpPlatform, HelpTopic } from "./help-center/types";

export type AdminDocGuideStep = {
  title: string;
  description: string;
  action?: {
    label: string;
    href: string;
    /** Links that leave the admin portal (App Store, /download). */
    external: boolean;
  };
  shot?: HelpShot;
};

export type AdminDocGuide = {
  id: string;
  platform: HelpPlatform;
  title: string;
  /** The guide's topic (kept as `category` for existing callers). */
  category: HelpTopic;
  summary: string;
  keywords: string[];
  steps: AdminDocGuideStep[];
  requiredFeatures?: HelpGuideRequirements;
  /** True when at least one step has a screenshot. */
  hasShots: boolean;
};

/** Every guide template, web first (in topic order), then mobile. */
export function allHelpGuideTemplates(): HelpGuideTemplate[] {
  return [
    ...gettingStartedGuides,
    ...admissionsGuides,
    ...mySchoolGuides,
    ...communicationGuides,
    ...scheduleGuides,
    ...bulletinPhotosGuides,
    ...financesAlertsGuides,
    ...mobileGuides,
  ];
}

export function resolveHelpActionHref(slug: string, path: HelpAdminPath): string {
  const base = schoolAdminPath(slug, path.feature, path.subtab);
  return path.query ? `${base}?${path.query}` : base;
}

function isGuideEnabled(
  features: OrganizationFeatures,
  guide: HelpGuideTemplate,
  plan: OrganizationPlan,
): boolean {
  const required = guide.requiredFeatures;
  if (!required) return true;
  if (required.paidOnly && plan === "free") return false;

  if (required.admin) {
    for (const [key, enabled] of Object.entries(required.admin)) {
      if (!enabled) continue;
      if (!isAdminFeatureEnabled(features, key)) return false;
    }
  }

  if (required.adminPath) {
    const { feature, subtab, tab } = required.adminPath;
    if (!isAdminNavPathEnabled(features, feature, subtab)) return false;
    if (plan === "free") {
      // Free schools only see guides for screens they can open.
      if (!isFreePlanAdminPathOpen(feature, subtab)) return false;
      if (
        feature === "schedule" &&
        tab &&
        (FREE_PLAN_LOCKED_SCHEDULE_TABS as readonly string[]).includes(tab)
      ) {
        return false;
      }
    }
  }

  return true;
}

export function buildAdminDocumentationGuides(
  slug: string,
  features: OrganizationFeatures,
  plan: OrganizationPlan = "custom",
  platform?: HelpPlatform,
): AdminDocGuide[] {
  const usableFeatures = applyPlanToFeatures(features, plan);

  return allHelpGuideTemplates()
    .filter((guide) => (platform ? guide.platform === platform : true))
    .filter((guide) => isGuideEnabled(usableFeatures, guide, plan))
    .map((guide) => {
      const steps: AdminDocGuideStep[] = guide.steps.map((step) => ({
        title: step.title,
        description: step.description,
        action: step.action
          ? step.action.href
            ? { label: step.action.label, href: step.action.href, external: true }
            : step.action.path
              ? {
                  label: step.action.label,
                  href: resolveHelpActionHref(slug, step.action.path),
                  external: false,
                }
              : undefined
          : undefined,
        shot: getHelpShot(step.shot),
      }));
      return {
        id: guide.id,
        platform: guide.platform,
        title: guide.title,
        category: guide.topic,
        summary: guide.summary,
        keywords: guide.keywords,
        requiredFeatures: guide.requiredFeatures,
        steps,
        hasShots: steps.some((step) => Boolean(step.shot)),
      };
    });
}

/** Groups guides by topic, in the platform's topic order. */
export function groupAdminDocumentationByCategory(
  guides: AdminDocGuide[],
): Array<{ category: HelpTopic; guides: AdminDocGuide[] }> {
  // Mobile lists use the app's topic order ("Get the app" first); "Admissions" is in both lists.
  const order: readonly HelpTopic[] =
    guides.length > 0 && guides.every((guide) => guide.platform === "mobile")
      ? MOBILE_HELP_TOPICS
      : [...WEB_HELP_TOPICS, ...MOBILE_HELP_TOPICS];
  const map = new Map<HelpTopic, AdminDocGuide[]>();
  for (const guide of guides) {
    const list = map.get(guide.category) ?? [];
    list.push(guide);
    map.set(guide.category, list);
  }
  const seen = new Set<HelpTopic>();
  const result: Array<{ category: HelpTopic; guides: AdminDocGuide[] }> = [];
  for (const topic of order) {
    if (seen.has(topic)) continue;
    seen.add(topic);
    const list = map.get(topic);
    if (list?.length) result.push({ category: topic, guides: list });
  }
  return result;
}
