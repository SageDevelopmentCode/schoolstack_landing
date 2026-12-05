export type Portal = "admin" | "teacher" | "parent";
export type FeaturePortal = Portal | "additional";

export type BrandingColors = {
  accent: string;
  accentBright: string;
  accentMid: string;
  accentDark: string;
  accentLight: string;
  accentGlow: string;
  bg: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  clay: string;
  clayBg: string;
  clayBorder: string;
  secondaryBtnBorder: string;
};

export type BrandingLogo = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type BrandingTypography = {
  headingFont: string;
  bodyFont: string;
};

export type OrganizationBranding = {
  colors: BrandingColors;
  logo: BrandingLogo;
  typography: BrandingTypography;
};

export type AdminFeatures = {
  dashboard: boolean;
  admissions: boolean;
  my_school: boolean;
  communication: boolean;
  committees: boolean;
  schedule: boolean;
  messages: boolean;
  bulletin: boolean;
  photos: boolean;
  finances: boolean;
  marketing: boolean;
  notifications: boolean;
};

export type TeacherFeatures = {
  dashboard: boolean;
  my_students: boolean;
  classroom_signups: boolean;
  my_hours: boolean;
  messages: boolean;
  calendar: boolean;
  attendance: boolean;
  feed: boolean;
  payroll: boolean;
  forms_documents: boolean;
  committees: boolean;
  newsletters: boolean;
};

export type ParentFeatures = {
  portal: boolean;
  billing: boolean;
  messages: boolean;
  calendar: boolean;
  attendance: boolean;
  feed: boolean;
  children: boolean;
  committees: boolean;
  classroom_signups: boolean;
  forms_documents: boolean;
  newsletters: boolean;
  curriculum: boolean;
  supply_list: boolean;
  teaching_schedule: boolean;
  friday_branch: boolean;
};

export type AdditionalFeatures = {
  observation_booking: boolean;
  homeschool_drop_in: boolean;
  staff_hours_adjustments_require_approval: boolean;
  /** Families (parents with an enrolled child) can submit bulletin posts for admin approval. */
  bulletin_family_submissions: boolean;
  /** Teachers and staff can submit bulletin posts for admin approval. */
  bulletin_staff_submissions: boolean;
};

export type ParentHomeFeatures = {
  friday_branch: boolean;
};

export type OrganizationFeatures = {
  admin: AdminFeatures;
  teacher: TeacherFeatures;
  parent: ParentFeatures;
  parent_home?: ParentHomeFeatures;
  feature_nav?: FeatureNavConfig;
  parent_onboarding?: ParentOnboardingConfig;
  apply_auth_entry?: ApplyAuthEntryConfig;
} & Partial<AdditionalFeatures> &
  Record<
    string,
    | boolean
    | AdminFeatures
    | TeacherFeatures
    | ParentFeatures
    | ParentHomeFeatures
    | FeatureNavConfig
    | ParentOnboardingConfig
    | ApplyAuthEntryConfig
  >;

export type FeatureNavChildConfig = {
  key: string;
  label?: string;
  icon?: string;
  enabled?: boolean;
  /** Link to a top-level admin feature route instead of parent/subtab. */
  routeFeature?: string;
  /** Subtab when `routeFeature` is set (e.g. newsletters under my_school). */
  routeSubtab?: string;
  children?: FeatureNavChildConfig[];
};

export type FeatureNavItemConfig = {
  group: string;
  label?: string;
  icon?: string;
  hiddenFromRootNav?: boolean;
  children?: FeatureNavChildConfig[];
};

export type PortalFeatureNav = {
  groups: string[];
  items: Record<string, FeatureNavItemConfig>;
  order?: string[];
};

export type FeatureNavConfig = {
  admin?: PortalFeatureNav;
  teacher?: PortalFeatureNav;
  parent?: PortalFeatureNav;
};

export type ParentOnboardingAutoCompletionType =
  "billing" | "messages" | "committees" | "children" | "health" | "pickup";

export type ParentOnboardingItem = {
  id: string;
  label: string;
  icon?: string;
  target: string;
};

export type ParentOnboardingConfig = {
  items: ParentOnboardingItem[];
};

export type ApplyAuthEntryType = "apply" | "schedule_campus_tour";

export type ApplyAuthEntryOption = {
  id: string;
  type: ApplyAuthEntryType;
  enabled: boolean;
  label?: string;
  description?: string;
};

export type ApplyAuthEntryConfig = {
  options: ApplyAuthEntryOption[];
};

export type OrganizationSettingsRow = {
  organization_id: string;
  branding: OrganizationBranding;
  features: OrganizationFeatures;
  admissions?:
    | import("@/lib/admissions/admissions-org-settings").AdmissionsOrgSettings
    | Record<string, unknown>
    | null;
  notifications?:
    | import("@/lib/notifications/org-notification-settings").OrganizationNotificationSettings
    | Record<string, unknown>
    | null;
  schedule?:
    | import("@/lib/school-events/schedule-settings").OrganizationScheduleSettings
    | Record<string, unknown>
    | null;
  friday_branch?:
    | import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings
    | Record<string, unknown>
    | null;
  created_at?: string;
  updated_at?: string;
};

export type BrandingFieldType = "color" | "text" | "number";

export type BrandingFieldDef = {
  path: string;
  label: string;
  type: BrandingFieldType;
  group: string;
};

export type FeatureDef = {
  portal: Portal | "additional";
  key: string;
  label: string;
  description?: string;
};
