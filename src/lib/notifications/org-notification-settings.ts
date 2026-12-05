import type { SupabaseClient } from "@supabase/supabase-js";
import { listOrganizationMemberships } from "@/lib/admin/organization-memberships";
import { parseApplicationFormNotificationConfig } from "@/lib/admissions/application-form-schema";
import { mergeFeatures } from "@/lib/organization-settings/merge";

export const MAX_NOTIFY_EMAILS = 10;
/** @deprecated Use MAX_NOTIFY_EMAILS */
export const MAX_PAYMENT_NOTIFY_EMAILS = MAX_NOTIFY_EMAILS;

const NOTIFY_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type NotificationChannel =
  | "applications"
  | "payments"
  | "visits"
  | "committees"
  | "program_signups"
  | "staff_hours"
  | "bulletin_submissions";

export type NotificationChannelSettings = {
  enabled: boolean;
  include_org_admins: boolean;
  additional_emails: string[];
};

export type ScheduledVisitReminderState = {
  last_weekly_admin_digest_week_start?: string;
  last_day_before_admin_digest_for_date?: string;
  last_day_of_admin_digest_for_date?: string;
};

export type StaffHoursReminderState = {
  last_weekly_digest_week_end?: string;
};

export type ParentReminderSettings = {
  incomplete_admissions: {
    enabled: boolean;
  };
  committee_daily_digest: {
    enabled: boolean;
  };
  unread_messages_daily_digest: {
    enabled: boolean;
  };
  committee_unread_workspace_digest: {
    enabled: boolean;
  };
  scheduled_visit_day_before: {
    enabled: boolean;
  };
  scheduled_visit_day_of: {
    enabled: boolean;
  };
};

export type OrganizationNotificationSettings = {
  applications: NotificationChannelSettings;
  payments: NotificationChannelSettings;
  visits: NotificationChannelSettings;
  committees: NotificationChannelSettings;
  program_signups: NotificationChannelSettings;
  staff_hours: NotificationChannelSettings;
  /** Families or staff sent a bulletin post for review. */
  bulletin_submissions: NotificationChannelSettings;
  parent_reminders: ParentReminderSettings;
  scheduled_visit_reminders: ScheduledVisitReminderState;
  staff_hours_reminders: StaffHoursReminderState;
};

export type RecipientSummary = {
  orgAdminEmails: string[];
  additionalEmails: string[];
  allRecipients: string[];
  needsAction: boolean;
};

export type OrganizationNotificationRecipients = Record<
  NotificationChannel,
  RecipientSummary
>;

function parseChannelSettings(
  raw: Record<string, unknown> | undefined,
  defaults: NotificationChannelSettings,
): NotificationChannelSettings {
  return {
    enabled:
      typeof raw?.enabled === "boolean" ? raw.enabled : defaults.enabled,
    include_org_admins:
      typeof raw?.include_org_admins === "boolean"
        ? raw.include_org_admins
        : defaults.include_org_admins,
    additional_emails: normalizeNotificationEmails(raw?.additional_emails),
  };
}

export function getDefaultNotificationSettings(): OrganizationNotificationSettings {
  return {
    applications: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    payments: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    visits: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    committees: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    program_signups: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    staff_hours: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    bulletin_submissions: {
      enabled: true,
      include_org_admins: true,
      additional_emails: [],
    },
    parent_reminders: {
      incomplete_admissions: {
        enabled: false,
      },
      committee_daily_digest: {
        enabled: true,
      },
      unread_messages_daily_digest: {
        enabled: true,
      },
      committee_unread_workspace_digest: {
        enabled: true,
      },
      scheduled_visit_day_before: {
        enabled: true,
      },
      scheduled_visit_day_of: {
        enabled: true,
      },
    },
    scheduled_visit_reminders: {},
    staff_hours_reminders: {},
  };
}

function parseStaffHoursReminderState(
  raw: Record<string, unknown> | undefined,
): StaffHoursReminderState {
  const state =
    raw?.staff_hours_reminders &&
    typeof raw.staff_hours_reminders === "object" &&
    !Array.isArray(raw.staff_hours_reminders)
      ? (raw.staff_hours_reminders as Record<string, unknown>)
      : undefined;

  const lastWeekEnd =
    typeof state?.last_weekly_digest_week_end === "string"
      ? state.last_weekly_digest_week_end.trim()
      : undefined;

  return {
    ...(lastWeekEnd ? { last_weekly_digest_week_end: lastWeekEnd } : {}),
  };
}

function parseScheduledVisitReminderState(
  raw: Record<string, unknown> | undefined,
): ScheduledVisitReminderState {
  const state =
    raw?.scheduled_visit_reminders &&
    typeof raw.scheduled_visit_reminders === "object" &&
    !Array.isArray(raw.scheduled_visit_reminders)
      ? (raw.scheduled_visit_reminders as Record<string, unknown>)
      : undefined;

  const lastWeekly =
    typeof state?.last_weekly_admin_digest_week_start === "string"
      ? state.last_weekly_admin_digest_week_start.trim()
      : undefined;
  const lastDayBefore =
    typeof state?.last_day_before_admin_digest_for_date === "string"
      ? state.last_day_before_admin_digest_for_date.trim()
      : undefined;
  const lastDayOf =
    typeof state?.last_day_of_admin_digest_for_date === "string"
      ? state.last_day_of_admin_digest_for_date.trim()
      : undefined;

  return {
    ...(lastWeekly ? { last_weekly_admin_digest_week_start: lastWeekly } : {}),
    ...(lastDayBefore
      ? { last_day_before_admin_digest_for_date: lastDayBefore }
      : {}),
    ...(lastDayOf ? { last_day_of_admin_digest_for_date: lastDayOf } : {}),
  };
}

function parseParentReminderSettings(
  raw: Record<string, unknown> | undefined,
  defaults: ParentReminderSettings,
): ParentReminderSettings {
  const incompleteRaw =
    raw?.incomplete_admissions &&
    typeof raw.incomplete_admissions === "object" &&
    !Array.isArray(raw.incomplete_admissions)
      ? (raw.incomplete_admissions as Record<string, unknown>)
      : undefined;

  const committeeDigestRaw =
    raw?.committee_daily_digest &&
    typeof raw.committee_daily_digest === "object" &&
    !Array.isArray(raw.committee_daily_digest)
      ? (raw.committee_daily_digest as Record<string, unknown>)
      : undefined;

  const unreadMessagesDigestRaw =
    raw?.unread_messages_daily_digest &&
    typeof raw.unread_messages_daily_digest === "object" &&
    !Array.isArray(raw.unread_messages_daily_digest)
      ? (raw.unread_messages_daily_digest as Record<string, unknown>)
      : undefined;

  const committeeUnreadWorkspaceDigestRaw =
    raw?.committee_unread_workspace_digest &&
    typeof raw.committee_unread_workspace_digest === "object" &&
    !Array.isArray(raw.committee_unread_workspace_digest)
      ? (raw.committee_unread_workspace_digest as Record<string, unknown>)
      : undefined;

  const scheduledVisitDayBeforeRaw =
    raw?.scheduled_visit_day_before &&
    typeof raw.scheduled_visit_day_before === "object" &&
    !Array.isArray(raw.scheduled_visit_day_before)
      ? (raw.scheduled_visit_day_before as Record<string, unknown>)
      : undefined;

  const scheduledVisitDayOfRaw =
    raw?.scheduled_visit_day_of &&
    typeof raw.scheduled_visit_day_of === "object" &&
    !Array.isArray(raw.scheduled_visit_day_of)
      ? (raw.scheduled_visit_day_of as Record<string, unknown>)
      : undefined;

  return {
    incomplete_admissions: {
      enabled:
        typeof incompleteRaw?.enabled === "boolean"
          ? incompleteRaw.enabled
          : defaults.incomplete_admissions.enabled,
    },
    committee_daily_digest: {
      enabled:
        typeof committeeDigestRaw?.enabled === "boolean"
          ? committeeDigestRaw.enabled
          : defaults.committee_daily_digest.enabled,
    },
    unread_messages_daily_digest: {
      enabled:
        typeof unreadMessagesDigestRaw?.enabled === "boolean"
          ? unreadMessagesDigestRaw.enabled
          : defaults.unread_messages_daily_digest.enabled,
    },
    committee_unread_workspace_digest: {
      enabled:
        typeof committeeUnreadWorkspaceDigestRaw?.enabled === "boolean"
          ? committeeUnreadWorkspaceDigestRaw.enabled
          : defaults.committee_unread_workspace_digest.enabled,
    },
    scheduled_visit_day_before: {
      enabled:
        typeof scheduledVisitDayBeforeRaw?.enabled === "boolean"
          ? scheduledVisitDayBeforeRaw.enabled
          : defaults.scheduled_visit_day_before.enabled,
    },
    scheduled_visit_day_of: {
      enabled:
        typeof scheduledVisitDayOfRaw?.enabled === "boolean"
          ? scheduledVisitDayOfRaw.enabled
          : defaults.scheduled_visit_day_of.enabled,
    },
  };
}

export function normalizeNotificationEmails(
  emails: unknown,
  max = MAX_NOTIFY_EMAILS,
): string[] {
  if (!Array.isArray(emails)) return [];

  const normalized: string[] = [];
  for (const value of emails) {
    if (typeof value !== "string") continue;
    const email = value.trim().toLowerCase();
    if (!email || !NOTIFY_EMAIL_PATTERN.test(email)) continue;
    if (!normalized.includes(email)) {
      normalized.push(email);
    }
    if (normalized.length >= max) break;
  }

  return normalized;
}

export function parseOrganizationNotificationSettings(
  stored: Record<string, unknown> | null | undefined,
): OrganizationNotificationSettings {
  const defaults = getDefaultNotificationSettings();
  if (!stored || typeof stored !== "object") {
    return defaults;
  }

  const applicationsRaw =
    stored.applications && typeof stored.applications === "object"
      ? (stored.applications as Record<string, unknown>)
      : undefined;
  const paymentsRaw =
    stored.payments && typeof stored.payments === "object"
      ? (stored.payments as Record<string, unknown>)
      : undefined;
  const visitsRaw =
    stored.visits && typeof stored.visits === "object"
      ? (stored.visits as Record<string, unknown>)
      : undefined;
  const committeesRaw =
    stored.committees && typeof stored.committees === "object"
      ? (stored.committees as Record<string, unknown>)
      : undefined;
  const programSignupsRaw =
    stored.program_signups && typeof stored.program_signups === "object"
      ? (stored.program_signups as Record<string, unknown>)
      : undefined;
  const staffHoursRaw =
    stored.staff_hours && typeof stored.staff_hours === "object"
      ? (stored.staff_hours as Record<string, unknown>)
      : undefined;
  const bulletinSubmissionsRaw =
    stored.bulletin_submissions && typeof stored.bulletin_submissions === "object"
      ? (stored.bulletin_submissions as Record<string, unknown>)
      : undefined;
  const parentRemindersRaw =
    stored.parent_reminders && typeof stored.parent_reminders === "object"
      ? (stored.parent_reminders as Record<string, unknown>)
      : undefined;

  return {
    applications: parseChannelSettings(applicationsRaw, defaults.applications),
    payments: parseChannelSettings(paymentsRaw, defaults.payments),
    visits: parseChannelSettings(visitsRaw, defaults.visits),
    committees: parseChannelSettings(committeesRaw, defaults.committees),
    program_signups: parseChannelSettings(programSignupsRaw, defaults.program_signups),
    staff_hours: parseChannelSettings(staffHoursRaw, defaults.staff_hours),
    bulletin_submissions: parseChannelSettings(
      bulletinSubmissionsRaw,
      defaults.bulletin_submissions,
    ),
    parent_reminders: parseParentReminderSettings(
      parentRemindersRaw,
      defaults.parent_reminders,
    ),
    scheduled_visit_reminders: parseScheduledVisitReminderState(stored),
    staff_hours_reminders: parseStaffHoursReminderState(stored),
  };
}

export async function persistStaffHoursReminderState(
  admin: SupabaseClient,
  organizationId: string,
  patch: Partial<StaffHoursReminderState>,
): Promise<void> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  const nextSettings: OrganizationNotificationSettings = {
    ...settings,
    staff_hours_reminders: {
      ...settings.staff_hours_reminders,
      ...patch,
    },
  };

  const { error } = await admin
    .from("organization_settings")
    .update({ notifications: nextSettings })
    .eq("organization_id", organizationId);

  if (error) throw error;
}

export async function persistScheduledVisitReminderState(
  admin: SupabaseClient,
  organizationId: string,
  patch: Partial<ScheduledVisitReminderState>,
): Promise<void> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  const nextSettings: OrganizationNotificationSettings = {
    ...settings,
    scheduled_visit_reminders: {
      ...settings.scheduled_visit_reminders,
      ...patch,
    },
  };

  const { error } = await admin
    .from("organization_settings")
    .update({ notifications: nextSettings })
    .eq("organization_id", organizationId);

  if (error) throw error;
}

function validateChannelEmails(
  emails: string[],
  channelLabel: string,
): string | null {
  if (emails.length > MAX_NOTIFY_EMAILS) {
    return `Add at most ${MAX_NOTIFY_EMAILS} ${channelLabel} notification emails.`;
  }

  for (const email of emails) {
    if (!NOTIFY_EMAIL_PATTERN.test(email)) {
      return `Invalid email address: ${email}`;
    }
  }

  return null;
}

export function validateOrganizationNotificationSettings(
  settings: OrganizationNotificationSettings,
): string | null {
  return (
    validateChannelEmails(
      settings.applications.additional_emails,
      "application",
    ) ??
    validateChannelEmails(settings.payments.additional_emails, "payment") ??
    validateChannelEmails(settings.visits.additional_emails, "visit") ??
    validateChannelEmails(settings.committees.additional_emails, "committee") ??
    validateChannelEmails(settings.program_signups.additional_emails, "program sign-up") ??
    validateChannelEmails(settings.staff_hours.additional_emails, "staff hours") ??
    validateChannelEmails(
      settings.bulletin_submissions.additional_emails,
      "bulletin submission",
    )
  );
}

/** @deprecated Use validateOrganizationNotificationSettings */
export function validatePaymentNotificationSettings(
  settings: OrganizationNotificationSettings,
): string | null {
  return validateOrganizationNotificationSettings(settings);
}

export function computeNotificationRecipients(
  channel: NotificationChannelSettings,
  orgAdminEmails: string[],
): RecipientSummary {
  const uniqueOrgAdminEmails = [...new Set(orgAdminEmails)];
  const additionalEmails = channel.additional_emails;
  const activeOrgAdminEmails = channel.include_org_admins
    ? uniqueOrgAdminEmails
    : [];
  const allRecipients = [
    ...new Set([...activeOrgAdminEmails, ...additionalEmails]),
  ];

  return {
    orgAdminEmails: uniqueOrgAdminEmails,
    additionalEmails,
    allRecipients,
    needsAction: channel.enabled && allRecipients.length === 0,
  };
}

export function buildOrganizationNotificationRecipients(
  settings: OrganizationNotificationSettings,
  orgAdminEmails: string[],
): OrganizationNotificationRecipients {
  return {
    applications: computeNotificationRecipients(
      settings.applications,
      orgAdminEmails,
    ),
    payments: computeNotificationRecipients(settings.payments, orgAdminEmails),
    visits: computeNotificationRecipients(settings.visits, orgAdminEmails),
    committees: computeNotificationRecipients(settings.committees, orgAdminEmails),
    program_signups: computeNotificationRecipients(
      settings.program_signups,
      orgAdminEmails,
    ),
    staff_hours: computeNotificationRecipients(settings.staff_hours, orgAdminEmails),
    bulletin_submissions: computeNotificationRecipients(
      settings.bulletin_submissions,
      orgAdminEmails,
    ),
  };
}

export async function resolveOrganizationAdminEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  const memberships = await listOrganizationMemberships(admin, organizationId);
  return [
    ...new Set(
      memberships
        .filter((membership) => membership.status === "active" && membership.email)
        .map((membership) => membership.email!.trim().toLowerCase()),
    ),
  ];
}

export async function collectPublishedFormSubmissionNotifyEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  const { data, error } = await admin
    .from("application_form_versions")
    .select("notification_config")
    .eq("organization_id", organizationId)
    .eq("status", "published");

  if (error) throw error;

  const emails = new Set<string>();
  for (const row of data ?? []) {
    const config = parseApplicationFormNotificationConfig(row.notification_config);
    for (const email of config.submission_notify_emails) {
      emails.add(email);
    }
  }

  return [...emails];
}

export async function hasLegacyDraftRemindersEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("application_form_versions")
    .select("notification_config")
    .eq("organization_id", organizationId)
    .eq("status", "published");

  if (error) throw error;

  for (const row of data ?? []) {
    const config = parseApplicationFormNotificationConfig(row.notification_config);
    if (config.draft_reminders.enabled) {
      return true;
    }
  }

  return false;
}

export async function maybeMigrateIncompleteAdmissionsReminders(
  admin: SupabaseClient,
  organizationId: string,
  settings: OrganizationNotificationSettings,
  storedNotifications: Record<string, unknown> | null | undefined,
): Promise<OrganizationNotificationSettings> {
  if (
    storedNotifications &&
    typeof storedNotifications === "object" &&
    "parent_reminders" in storedNotifications
  ) {
    return settings;
  }

  const legacyEnabled = await hasLegacyDraftRemindersEnabled(admin, organizationId);
  if (!legacyEnabled) {
    return settings;
  }

  const nextSettings: OrganizationNotificationSettings = {
    ...settings,
    parent_reminders: {
      ...getDefaultNotificationSettings().parent_reminders,
      incomplete_admissions: {
        enabled: true,
      },
    },
  };

  const { error } = await admin
    .from("organization_settings")
    .update({ notifications: nextSettings })
    .eq("organization_id", organizationId);

  if (error) throw error;

  return nextSettings;
}

export async function maybeMigrateApplicationNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
  settings: OrganizationNotificationSettings,
): Promise<OrganizationNotificationSettings> {
  if (settings.applications.additional_emails.length > 0) {
    return settings;
  }

  const legacyEmails = await collectPublishedFormSubmissionNotifyEmails(
    admin,
    organizationId,
  );
  if (legacyEmails.length === 0) {
    return settings;
  }

  const nextSettings: OrganizationNotificationSettings = {
    ...settings,
    applications: {
      ...settings.applications,
      additional_emails: normalizeNotificationEmails(legacyEmails),
    },
  };

  const { error } = await admin
    .from("organization_settings")
    .update({ notifications: nextSettings })
    .eq("organization_id", organizationId);

  if (error) throw error;

  return nextSettings;
}

async function resolveChannelNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
  channel: NotificationChannel,
): Promise<string[]> {
  const { data, error } = await admin
    .from("organization_settings")
    .select("features, notifications")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;

  const features = mergeFeatures(
    data?.features as Record<string, unknown> | null | undefined,
  );

  if (!features.admin.notifications) {
    return [];
  }

  const settings = parseOrganizationNotificationSettings(
    data?.notifications as Record<string, unknown> | null | undefined,
  );

  const channelSettings = settings[channel];
  if (!channelSettings.enabled) {
    return [];
  }

  const emails = new Set<string>();

  if (channelSettings.include_org_admins) {
    const orgAdminEmails = await resolveOrganizationAdminEmails(
      admin,
      organizationId,
    );

    for (const email of orgAdminEmails) {
      emails.add(email);
    }
  }

  for (const email of channelSettings.additional_emails) {
    emails.add(email);
  }

  return [...emails];
}

export async function loadOrganizationNotificationSettings(
  admin: SupabaseClient,
  organizationId: string,
): Promise<OrganizationNotificationSettings> {
  const { data, error } = await admin
    .from("organization_settings")
    .select("notifications")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;

  const rawNotifications = data?.notifications as
    | Record<string, unknown>
    | null
    | undefined;

  let settings = parseOrganizationNotificationSettings(rawNotifications);
  settings = await maybeMigrateIncompleteAdmissionsReminders(
    admin,
    organizationId,
    settings,
    rawNotifications,
  );

  return settings;
}

export async function isIncompleteAdmissionsRemindersEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.incomplete_admissions.enabled;
}

export async function isCommitteeDailyDigestEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.committee_daily_digest.enabled;
}

export async function isUnreadMessagesDailyDigestEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.unread_messages_daily_digest.enabled;
}

export async function isCommitteeUnreadWorkspaceDigestEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.committee_unread_workspace_digest.enabled;
}

export async function isScheduledVisitDayBeforeReminderEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.scheduled_visit_day_before.enabled;
}

export async function isScheduledVisitDayOfReminderEnabled(
  admin: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  const settings = await loadOrganizationNotificationSettings(admin, organizationId);
  return settings.parent_reminders.scheduled_visit_day_of.enabled;
}

export async function resolveApplicationNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "applications");
}

export async function resolvePaymentNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "payments");
}

export async function resolveVisitNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "visits");
}

export async function resolveCommitteeNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "committees");
}

export async function resolveProgramSignupNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "program_signups");
}

export async function resolveStaffHoursNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "staff_hours");
}

export async function resolveBulletinSubmissionNotificationEmails(
  admin: SupabaseClient,
  organizationId: string,
): Promise<string[]> {
  return resolveChannelNotificationEmails(admin, organizationId, "bulletin_submissions");
}
