import type { AdminFeatures } from "@/lib/organization-settings/types";

/** Help center: the How-to guides page has a Web portal tab and a Mobile app tab. */
export type HelpPlatform = "web" | "mobile";

/** Web topics, in sidebar order. */
export const WEB_HELP_TOPICS = [
  "Getting started",
  "Admissions",
  "My School",
  "Communication",
  "Schedule",
  "Bulletin & photos",
  "Finances",
  "Alerts",
] as const;

/** Mobile app topics, in tab-bar / More order. */
export const MOBILE_HELP_TOPICS = [
  "Get the app",
  "Dashboard",
  "Admissions",
  "Students",
  "Messages",
  "Attendance & staff",
  "More",
] as const;

export type WebHelpTopic = (typeof WEB_HELP_TOPICS)[number];
export type MobileHelpTopic = (typeof MOBILE_HELP_TOPICS)[number];
export type HelpTopic = WebHelpTopic | MobileHelpTopic;

/** An admin route a step links to, resolved with schoolAdminPath. */
export type HelpAdminPath = { feature: string; subtab?: string; query?: string };

export type HelpGuideStepTemplate = {
  title: string;
  description: string;
  /**
   * Link shown under the step. Web steps use `path` (an admin route); a few
   * steps link out with `href` (App Store, /download).
   */
  action?: { label: string; path?: HelpAdminPath; href?: string };
  /** Screenshot id in public/images/help/manifest.json (e.g. "web/pin-program-flows-1"). */
  shot?: string;
};

export type HelpGuideRequirements = {
  /** Every listed admin feature flag must be on. */
  admin?: Partial<AdminFeatures>;
  /**
   * The admin screen the guide is about. Must be enabled in the nav, and open
   * on the free plan when the school is on it. `tab` is a Schedule tab id.
   */
  adminPath?: { feature: string; subtab?: string; tab?: string };
  /** Hidden on the free plan, for screens free schools never see (e.g. Setup progress). */
  paidOnly?: boolean;
};

export type HelpGuideTemplate<T extends HelpTopic = HelpTopic> = {
  id: string;
  platform: HelpPlatform;
  topic: T;
  title: string;
  summary: string;
  keywords: string[];
  steps: HelpGuideStepTemplate[];
  requiredFeatures?: HelpGuideRequirements;
};

export type WebHelpGuideTemplate = HelpGuideTemplate<WebHelpTopic> & { platform: "web" };
export type MobileHelpGuideTemplate = HelpGuideTemplate<MobileHelpTopic> & { platform: "mobile" };
