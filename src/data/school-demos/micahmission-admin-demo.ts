/** Shared Micah's Mission School logo — use everywhere branding appears in the demo. */
export const MICAH_MISSION_ADMIN_LOGO = {
  src: "/images/demo/micahsmissionschool/Black-logo---no-background.webp",
  alt: "Micah's Mission School, Inc.",
  width: 220,
  height: 58,
  logoOnDarkClassName: "brightness-0 invert",
} as const;

export const MICAH_MISSION_ADMIN_COMPACT_ROWS = 5;

export const MICAH_MISSION_ADMIN_COLORS = {
  bg: "#FFFFFF",
  border: "#EEE8F7",
  borderStrong: "#E2D9F2",
  accent: "#5B2C8C",
  accentBright: "#6E3BA3",
  accentLight: "rgba(91, 44, 140, 0.10)",
  secondaryBtnBorder: "rgba(91, 44, 140, 0.22)",
  accentGlow: "rgba(91, 44, 140, 0.12)",
  accentMid: "#6E3BA3",
  accentDark: "#47206F",
  clay: "#B79CF0",
  clayBg: "rgba(183, 156, 240, 0.18)",
  clayBorder: "rgba(183, 156, 240, 0.45)",
  textPrimary: "#241C30",
  textSecondary: "#4F4660",
} as const;

import { adminContentOverrides as micahsMissionSchoolAdminContentOverrides } from "./admin-content/micahs-mission-school";

import type { SchoolAdminDemoConfig } from "./demo-dashboard-types";

export const micahsMissionSchoolAdminDemoConfig: SchoolAdminDemoConfig = {
  slug: "micahs-mission-school",
  logo: MICAH_MISSION_ADMIN_LOGO,
  colors: MICAH_MISSION_ADMIN_COLORS,
  compactRows: MICAH_MISSION_ADMIN_COMPACT_ROWS,
  copy: {
    schoolName: "Micah's Mission School, Inc.",
    schoolShortName: "Micah's Mission",
    officeName: "Micah's Mission School, Inc. Office",
    locationSubtitle: "Vicksburg, Mississippi · Hybrid Learning and Resource Center",
  },
  contentOverrides: micahsMissionSchoolAdminContentOverrides,
};
