import type { LucideIcon } from "lucide-react";
import { getFeatureIcon } from "@/lib/organization-settings/icon-registry";
import { getParentFeatureIconStyle } from "@/lib/organization-settings/parent-feature-icon-styles";

/** Icon per help-center topic (web and mobile), keyed by lowercased topic name. */
export const CATEGORY_ICON_SLUGS: Record<string, string> = {
  // Web portal
  "getting started": "home",
  admissions: "clipboard-list",
  "my school": "school",
  communication: "message-square",
  schedule: "calendar-days",
  "bulletin & photos": "megaphone",
  finances: "dollar-sign",
  alerts: "bell",
  // Mobile app
  "get the app": "graduation-cap",
  dashboard: "layout-dashboard",
  students: "users",
  messages: "mail",
  "attendance & staff": "user-check",
  more: "folder",
};

export type AdminDocumentationCategoryVisual = {
  Icon: LucideIcon;
  iconBg: string;
  iconColor: string;
};

export function getAdminDocumentationCategoryVisual(
  category: string,
): AdminDocumentationCategoryVisual {
  const iconSlug =
    CATEGORY_ICON_SLUGS[category.trim().toLowerCase()] ?? "puzzle";
  const { iconBg, iconColor } = getParentFeatureIconStyle(iconSlug);

  return {
    Icon: getFeatureIcon(iconSlug),
    iconBg,
    iconColor,
  };
}
