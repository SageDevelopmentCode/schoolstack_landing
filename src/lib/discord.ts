import { getRuntimeSiteUrl, SITE_URL } from "@/lib/site";
import { DRAFT_REMINDER_DELAY_PRESETS } from "@/lib/admissions/application-form-schema";
import type { CommitteeDigestCommitteeGroup } from "@/lib/committees/daily-digest-utils";
import type { UnreadDigestDiscordDelivery } from "@/lib/messages/unread-message-digest-types";
import { formatCommitteeDigestGroupsForDiscord } from "@/lib/committees/daily-digest-utils";
import { demoRequestRoleLabel } from "@/lib/demo-request-roles";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import { STUDENT_COUNTS } from "@/lib/student-count-options";
import {
  formatAutopayLineItems,
  type AutopayLineItem,
} from "@/lib/tuition/autopay-cron-report";

const BRAND_COLOR = 0x2e4a3c;

const DISCORD_EMBED_COLORS = {
  brand: BRAND_COLOR,
  error: 0xed4245,
  success: 0x22c55e,
  payment: 0xf59e0b,
  warning: 0xf97316,
  admissions: 0x3b82f6,
  schedule: 0x8b5cf6,
  sales: 0x5865f2,
  feedback: 0xf97316,
  support: 0x06b6d4,
  ops: 0x64748b,
} as const;

const FIELD_LABELS: Record<string, string> = {
  School: "🏫 School",
  Contact: "👤 Contact",
  Email: "✉️ Email",
  Name: "👤 Name",
  Flow: "🔀 Flow",
  "Application ID": "🆔 Application ID",
  Form: "📄 Form",
  Submitted: "📅 Submitted",
  Type: "🏷️ Type",
  "School amount": "💵 School amount",
  "Charged total": "💵 Charged total",
  Method: "💳 Method",
  "Payment ID": "🆔 Payment ID",
  Paid: "📅 Paid",
  Step: "📌 Step",
  When: "📅 When",
  Student: "🎒 Student",
  Route: "🛣️ Route",
  "HTTP method": "🔧 Method",
  Status: "📊 Status",
  Error: "❌ Error",
  Code: "🔢 Code",
  Digest: "🔑 Digest",
  Stack: "📜 Stack",
  Browser: "🧭 Browser",
  "Sentry event": "🔎 Sentry event",
  Operation: "⚙️ Operation",
  Actor: "👤 Actor",
  Details: "📋 Details",
  Entity: "📎 Entity",
  Organizations: "🏫 Organizations",
  "Overdue marked": "⚠️ Overdue marked",
  "Reminders sent": "📨 Reminders sent",
  "Draft app reminders": "📨 Draft app reminders",
  Recipients: "📬 Recipients",
  "School contact": "✉️ School contact",
  Delay: "⏱️ Delay",
  "Reminder sent": "📨 Reminder sent",
  Family: "👨‍👩‍👧 Family",
  Reminder: "🔔 Reminder",
  About: "📌 About",
  "Rules evaluated": "📏 Rules evaluated",
  "Autopay charged": "✅ Autopay charged",
  "Autopay failed": "❌ Autopay failed",
  "Autopay due today": "📅 Autopay due today",
  "Autopay skipped": "⏭️ Autopay skipped",
  "Autopay charged detail": "✅ Charged",
  "Autopay failed detail": "❌ Failed",
  "Autopay skipped detail": "⏭️ Skipped",
  "Activity events purged": "🗑️ Activity purged",
  "Activity retention cutoff": "📅 Retention cutoff",
  "Activity purge truncated": "⏭️ Purge truncated",
  "Activity retention warning": "⚠️ Retention warning",
  "Prospect school": "🏫 Prospect school",
  "Concept demo": "🎯 Concept demo",
  Role: "👔 Role",
  Priorities: "🎯 Priorities",
  "Launch timeline": "🚀 Launch timeline",
  "Student count": "👥 Student count",
  "Current systems": "🖥️ Current systems",
  Website: "🌐 Website",
  "Current tools": "🧰 Current tools",
  "Prep notes": "📝 Prep notes",
  Source: "📍 Source",
  Message: "💬 Message",
  Feature: "✨ Feature",
  Page: "📄 Page",
  Submitter: "👤 Submitter",
  "Request ID": "🆔 Request ID",
  Topic: "🏷️ Topic",
  Description: "💬 Description",
  Attachments: "📎 Attachments",
  "Billing period": "📆 Billing period",
  Amount: "💵 Amount",
  "Marked paid by": "👤 Marked paid by",
  "Paid at": "📅 Paid at",
  "Invoice ID": "🆔 Invoice ID",
  "Stripe invoice": "🔗 Stripe invoice",
  Channel: "📣 Channel",
  Audience: "👥 Audience",
  Surface: "🖥️ Surface",
};

export type OutboundEmailAudience =
  | "parent"
  | "teacher"
  | "school_admin"
  | "prospect"
  | "staff"
  | "mudkitchen_internal";

export type OutboundEmailDiscordMeta = {
  channel: string;
  audience: OutboundEmailAudience;
  organizationId?: string;
  organizationName?: string;
  organizationSlug?: string;
  surface?: "web" | "mobile" | "cron" | "system";
  entityType?: string;
  entityId?: string;
};

const OUTBOUND_EMAIL_AUDIENCE_LABELS: Record<OutboundEmailAudience, string> = {
  parent: "Parent / family",
  teacher: "Teacher",
  school_admin: "School admin",
  prospect: "Prospect / public",
  staff: "Staff",
  mudkitchen_internal: "MudKitchen internal",
};

export function truncate(value: string, max = 1024) {
  return value.length > max ? `${value.slice(0, max - 3)}...` : value;
}

function fieldLabel(name: string): string {
  return FIELD_LABELS[name] ?? name;
}

function formatId(id: string): string {
  return `\`${id}\``;
}

function formatMoneyCents(cents: number): string {
  return `**$${(cents / 100).toFixed(2)}**`;
}

function formatMoney(amount: string): string {
  return `**${amount}**`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function embedField(
  name: string,
  value: string,
  inline?: boolean,
): DiscordEmbedField {
  return { name: fieldLabel(name), value, inline };
}

function schoolField(
  name: string,
  slug?: string,
  id?: string,
  inline = true,
): DiscordEmbedField {
  const parts = [name];
  if (slug) parts.push(`(${slug})`);
  if (id) parts.push(formatId(id));
  return embedField("School", truncate(parts.join("\n")), inline);
}

function contactField(
  email: string,
  name?: string | null,
  inline = true,
): DiscordEmbedField {
  const value =
    name?.trim()
      ? truncate(`${name.trim()}\n${email}`)
      : truncate(email);
  return embedField("Contact", value, inline);
}

interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title: string;
  description?: string;
  url?: string;
  color?: number;
  fields: DiscordEmbedField[];
  timestamp?: string;
}

export type ApplyAuthMode = "create" | "login";

async function sendDiscordEmbedToWebhook(
  webhookUrl: string,
  embed: DiscordEmbed,
  options?: { content?: string; strict?: boolean },
) {
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(options?.content ? { content: options.content } : {}),
      embeds: [
        {
          ...embed,
          color: embed.color ?? BRAND_COLOR,
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  });

  if (!response.ok) {
    const message = `Discord webhook failed: ${response.status} ${await response.text()}`;
    if (options?.strict) {
      throw new Error(message);
    }
    console.error(message);
  }
}

export async function sendDiscordEmbed(
  embed: DiscordEmbed,
  options?: { strict?: boolean },
) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn("DISCORD_WEBHOOK_URL is not set; skipping Discord notification.");
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, {
    strict: options?.strict,
  });
}

async function sendRootedMeadowsDiscordEmbed(embed: DiscordEmbed) {
  const webhookUrl = process.env.ROOTED_MEADOWS_VERIFICATION_CODE_DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn(
      "ROOTED_MEADOWS_VERIFICATION_CODE_DISCORD_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed);
}

async function sendWebsiteNotificationDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn(
      "ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

export function resolveAdmissionsDiscordWebhookUrl(): string | null {
  return (
    process.env.DISCORD_APPLICATION_NOTIFICATIONS_WEBHOOK_URL?.trim() ||
    process.env.DISCORD_E2E_ALERTS_WEBHOOK_URL?.trim() ||
    process.env.ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL?.trim() ||
    null
  );
}

async function sendAdmissionsDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = resolveAdmissionsDiscordWebhookUrl();
  if (!webhookUrl) {
    throw new Error(
      "No admissions Discord webhook configured (DISCORD_APPLICATION_NOTIFICATIONS_WEBHOOK_URL, DISCORD_E2E_ALERTS_WEBHOOK_URL, or ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL)",
    );
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, {
    ...options,
    strict: true,
  });
}

async function sendRootedMeadowsApplyDiscordEmbed(embed: DiscordEmbed) {
  const webhookUrl = process.env.ROOTED_MEADOWS_VERIFICATION_CODE_DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    throw new Error(
      "ROOTED_MEADOWS_VERIFICATION_CODE_DISCORD_WEBHOOK_URL is not set",
    );
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, { strict: true });
}

async function sendCustomerBillingDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.DISCORD_CUSTOMER_BILLING_WEBHOOKS_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_CUSTOMER_BILLING_WEBHOOKS_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

async function sendTuitionBillingDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.DISCORD_TUITION_BILLING_WEBHOOKS_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_TUITION_BILLING_WEBHOOKS_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

async function sendDigestNotificationsDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.DISCORD_DIGEST_NOTIFICATIONS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_DIGEST_NOTIFICATIONS_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

function splitDiscordFieldValue(text: string, max = 1024): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= max) return [trimmed];

  const chunks: string[] = [];
  let current = "";

  for (const line of trimmed.split("\n")) {
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > max) {
      if (current) {
        chunks.push(current);
        current = "";
      }

      if (line.length > max) {
        chunks.push(truncate(line, max));
        continue;
      }

      current = line;
      continue;
    }

    current = candidate;
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export async function sendPerformanceChecksDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.DISCORD_PERFORMANCE_CHECKS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_PERFORMANCE_CHECKS_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

export async function notifyTuitionBillingCronSummary(payload: {
  organizations: number;
  organizationFailures?: number;
  failedOrganizationIds?: string[];
  overdueCount: number;
  remindersSent: number;
  autopayRemindersSent?: number;
  incompleteAdmissionsRemindersSent?: number;
  incompleteAdmissionsReminderFailures?: number;
  postSubmitRequiredRemindersSent?: number;
  postSubmitRequiredReminderFailures?: number;
  rulesEvaluated: number;
  lateFeesApplied: number;
  lateFeesNotified: number;
  autopayProcessed: number;
  autopayFailed: number;
  autopaySkipped: number;
  autopayDueCandidates: number;
  autopayLines: AutopayLineItem[];
  autopayLinesTruncated?: boolean;
  committeeDigestsSent?: number;
  committeeDigestFailures?: number;
  unreadMessageDigestsSent?: number;
  unreadMessageDigestFailures?: number;
  committeeUnreadWorkspaceDigestsSent?: number;
  committeeUnreadWorkspaceDigestFailures?: number;
  scheduledVisitParentRemindersSent?: number;
  scheduledVisitParentDayOfRemindersSent?: number;
  scheduledVisitAdminWeeklyDigestsSent?: number;
  scheduledVisitAdminDayBeforeDigestsSent?: number;
  scheduledVisitAdminDayOfDigestsSent?: number;
  scheduledVisitReminderFailures?: number;
  bulletinEmailsSent?: number;
  bulletinEmailFailures?: number;
  staffHoursWeeklyDigestsSent?: number;
  staffHoursWeeklyDigestFailures?: number;
  activityEventsRetentionMonths?: number;
  activityEventsRetentionWarnDays?: number;
  activityEventsRetentionCutoff?: string | null;
  activityEventsApproachingCount?: number;
  activityEventsOldestApproachingAt?: string | null;
  activityEventsPurged?: number;
  activityEventsPurgeTruncated?: boolean;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Organizations", String(payload.organizations), true),
    embedField("Overdue marked", String(payload.overdueCount), true),
    embedField("Reminders sent", String(payload.remindersSent), true),
    embedField(
      "Autopay reminders sent",
      String(payload.autopayRemindersSent ?? 0),
      true,
    ),
    embedField(
      "Committee digests sent",
      String(payload.committeeDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Committee digest failures",
      String(payload.committeeDigestFailures ?? 0),
      true,
    ),
    embedField(
      "Unread message digests sent",
      String(payload.unreadMessageDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Unread message digest failures",
      String(payload.unreadMessageDigestFailures ?? 0),
      true,
    ),
    embedField(
      "Committee unread digests sent",
      String(payload.committeeUnreadWorkspaceDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Committee unread digest failures",
      String(payload.committeeUnreadWorkspaceDigestFailures ?? 0),
      true,
    ),
    embedField(
      "Incomplete admissions reminders",
      String(payload.incompleteAdmissionsRemindersSent ?? 0),
      true,
    ),
    embedField(
      "Incomplete admissions reminder failures",
      String(payload.incompleteAdmissionsReminderFailures ?? 0),
      true,
    ),
    embedField(
      "Post-submit required reminders",
      String(payload.postSubmitRequiredRemindersSent ?? 0),
      true,
    ),
    embedField(
      "Post-submit required reminder failures",
      String(payload.postSubmitRequiredReminderFailures ?? 0),
      true,
    ),
    embedField(
      "Visit parent reminders (day before)",
      String(payload.scheduledVisitParentRemindersSent ?? 0),
      true,
    ),
    embedField(
      "Visit parent reminders (day of)",
      String(payload.scheduledVisitParentDayOfRemindersSent ?? 0),
      true,
    ),
    embedField(
      "Visit admin weekly digests",
      String(payload.scheduledVisitAdminWeeklyDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Visit admin day-before digests",
      String(payload.scheduledVisitAdminDayBeforeDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Visit admin day-of digests",
      String(payload.scheduledVisitAdminDayOfDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Visit reminder failures",
      String(payload.scheduledVisitReminderFailures ?? 0),
      true,
    ),
    embedField(
      "Bulletin emails sent",
      String(payload.bulletinEmailsSent ?? 0),
      true,
    ),
    embedField(
      "Bulletin email failures",
      String(payload.bulletinEmailFailures ?? 0),
      true,
    ),
    embedField(
      "Staff hours weekly digests",
      String(payload.staffHoursWeeklyDigestsSent ?? 0),
      true,
    ),
    embedField(
      "Staff hours digest failures",
      String(payload.staffHoursWeeklyDigestFailures ?? 0),
      true,
    ),
    embedField("Rules evaluated", String(payload.rulesEvaluated), true),
    embedField("Late fees applied", String(payload.lateFeesApplied), true),
    embedField("Late fee notices", String(payload.lateFeesNotified), true),
    embedField("Autopay due today", String(payload.autopayDueCandidates), true),
    embedField("Autopay charged", String(payload.autopayProcessed), true),
    embedField("Autopay failed", String(payload.autopayFailed), true),
    embedField("Autopay skipped", String(payload.autopaySkipped), true),
  ];

  if ((payload.organizationFailures ?? 0) > 0) {
    const failedIds = payload.failedOrganizationIds ?? [];
    const failedDetail =
      failedIds.length > 0 ? failedIds.join(", ") : "See activity_events";
    fields.push(
      embedField("Organization failures", String(payload.organizationFailures), true),
      embedField("Failed organization IDs", truncate(failedDetail)),
    );
  }

  const chargedDetail = formatAutopayLineItems(payload.autopayLines, "charged");
  if (chargedDetail) {
    fields.push(embedField("Autopay charged detail", truncate(chargedDetail)));
  }

  const failedDetail = formatAutopayLineItems(payload.autopayLines, "failed");
  if (failedDetail) {
    fields.push(embedField("Autopay failed detail", truncate(failedDetail)));
  }

  const skippedDetail = formatAutopayLineItems(payload.autopayLines, "skipped");
  if (skippedDetail) {
    fields.push(embedField("Autopay skipped detail", truncate(skippedDetail)));
  }

  if (payload.autopayLinesTruncated) {
    fields.push(
      embedField(
        "Details",
        "Autopay line items were truncated to fit Discord limits.",
      ),
    );
  }

  if (payload.activityEventsPurged != null) {
    fields.push(
      embedField(
        "Activity events purged",
        String(payload.activityEventsPurged),
        true,
      ),
    );
  }

  if (payload.activityEventsRetentionCutoff) {
    const cutoffLabel = new Date(
      payload.activityEventsRetentionCutoff,
    ).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    fields.push(
      embedField("Activity retention cutoff", cutoffLabel, true),
    );
  }

  if (payload.activityEventsPurgeTruncated) {
    fields.push(
      embedField(
        "Activity purge truncated",
        "More rows will be purged on the next cron run.",
        true,
      ),
    );
  }

  const approachingCount = payload.activityEventsApproachingCount ?? 0;
  if (approachingCount > 0) {
    const months = payload.activityEventsRetentionMonths ?? 12;
    const warnDays = payload.activityEventsRetentionWarnDays ?? 30;
    const oldest = payload.activityEventsOldestApproachingAt
      ? new Date(payload.activityEventsOldestApproachingAt).toLocaleDateString(
          "en-US",
          { month: "short", day: "numeric", year: "numeric" },
        )
      : "unknown";
    fields.push(
      embedField(
        "Activity retention warning",
        `${approachingCount} event${approachingCount === 1 ? "" : "s"} will be deleted within ${warnDays} days (${months}-month retention). Oldest in window: ${oldest}.`,
      ),
    );
  }

  const retentionWarning = approachingCount > 0;

  await sendTuitionBillingDiscordEmbed(
    {
      title: "📊 Tuition billing cron · daily summary",
      color:
        payload.autopayFailed > 0
          ? DISCORD_EMBED_COLORS.error
          : retentionWarning
            ? DISCORD_EMBED_COLORS.warning
            : DISCORD_EMBED_COLORS.ops,
      fields,
    },
    payload.autopayFailed > 0 ? { content: "@everyone" } : undefined,
  );
}

export async function notifyWebsiteApiError(payload: {
  route: string;
  method: string;
  status: number;
  error: string;
  code?: string;
  stack?: string;
  digest?: string;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Route", truncate(`\`${payload.route}\``), true),
    embedField("HTTP method", payload.method, true),
    embedField("Status", String(payload.status), true),
    embedField("Error", truncate(payload.error)),
  ];

  if (payload.code) {
    fields.push(embedField("Code", truncate(payload.code), true));
  }

  if (payload.digest) {
    fields.push(embedField("Digest", truncate(formatId(payload.digest)), true));
  }

  if (payload.stack) {
    const stackText =
      typeof payload.stack === "string"
        ? payload.stack
        : JSON.stringify(payload.stack, null, 2);
    fields.push(embedField("Stack", truncate(stackText, 900)));
  }

  await sendWebsiteNotificationDiscordEmbed(
    {
      title: `🚨 API error · ${payload.status}`,
      description: `**${payload.method}** \`${payload.route}\` — ${truncate(payload.error, 200)}`,
      color: DISCORD_EMBED_COLORS.error,
      fields,
    },
    { content: "@everyone" },
  );
}

/** Browser error on a public marketing page (no signed-in user). Posts quietly: no @everyone. */
export async function notifyPublicSiteClientError(payload: {
  path: string;
  message: string;
  source: string;
  browser: string;
  stack?: string;
  sentryEventId?: string;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Page", truncate(`\`${payload.path}\``), true),
    embedField("Source", payload.source.replace(/_/g, " "), true),
    embedField("Browser", truncate(payload.browser), true),
    embedField("Error", truncate(payload.message)),
  ];

  if (payload.sentryEventId) {
    fields.push(embedField("Sentry event", formatId(payload.sentryEventId), true));
  }

  if (payload.stack) {
    fields.push(embedField("Stack", truncate(`\`\`\`\n${truncate(payload.stack, 880)}\n\`\`\``, 1024)));
  }

  await sendWebsiteNotificationDiscordEmbed({
    title: truncate(`🌐 Public page error · ${payload.path}`, 256),
    description: truncate(payload.message, 200),
    color: DISCORD_EMBED_COLORS.error,
    fields,
  });
}

export async function notifyStripeWebhookCriticalError(payload: {
  status: number;
  error: string;
  code?: string;
  eventType?: string;
  checkoutSessionId?: string;
  paymentIntentId?: string;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Route", truncate("`POST /api/stripe/webhook`"), true),
    embedField("Status", String(payload.status), true),
    embedField("Error", truncate(payload.error)),
  ];

  if (payload.code) {
    fields.push(embedField("Code", truncate(payload.code), true));
  }

  if (payload.eventType) {
    fields.push(embedField("Stripe event", truncate(payload.eventType), true));
  }

  if (payload.checkoutSessionId) {
    fields.push(
      embedField(
        "Checkout session",
        truncate(formatId(payload.checkoutSessionId)),
        true,
      ),
    );
  }

  if (payload.paymentIntentId) {
    fields.push(
      embedField(
        "PaymentIntent",
        truncate(formatId(payload.paymentIntentId)),
        true,
      ),
    );
  }

  fields.push(
    embedField(
      "Next step",
      truncate(
        "Stripe Workbench → Webhooks → check delivery log. Resend failed events after fixing. Redirects (308) never hit MudKitchen — fix endpoint URL in Stripe.",
      ),
    ),
  );

  await sendCustomerBillingDiscordEmbed(
    {
      title: "Stripe webhook failure — payments may not sync",
      description: truncate(payload.error, 200),
      color: DISCORD_EMBED_COLORS.error,
      fields,
    },
    { content: "@everyone" },
  );
}

function portalOperationErrorTitle(surface: string | undefined, operation: string): string {
  switch (surface) {
    case "parent_portal":
      return `👪 Parent portal error · ${operation}`;
    case "teacher_portal":
      return `🍎 Teacher portal error · ${operation}`;
    case "public_apply":
      return `📝 Apply flow error · ${operation}`;
    case "system":
      return `⚙️ System error · ${operation}`;
    case "school_admin":
    default:
      return `🔧 School admin error · ${operation}`;
  }
}

export async function notifySchoolAdminOperationError(payload: {
  operation: string;
  error: string;
  surface?: string;
  organizationId?: string;
  organizationName?: string;
  organizationSlug?: string;
  actorEmail?: string;
  code?: string;
  details?: string;
  entityType?: string;
  entityId?: string;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Operation", truncate(payload.operation), true),
    embedField("Error", truncate(payload.error)),
  ];

  if (payload.organizationId) {
    fields.push(
      schoolField(
        payload.organizationName ?? "Unknown",
        payload.organizationSlug,
        payload.organizationId,
      ),
    );
  }

  if (payload.actorEmail) {
    fields.push(embedField("Actor", truncate(payload.actorEmail), true));
  }

  if (payload.code) {
    fields.push(embedField("Code", truncate(payload.code), true));
  }

  if (payload.details) {
    fields.push(embedField("Details", truncate(payload.details)));
  }

  if (payload.entityType || payload.entityId) {
    const entityParts = [payload.entityType, payload.entityId].filter(Boolean);
    fields.push(
      embedField("Entity", truncate(entityParts.join(" · ")), true),
    );
  }

  await sendWebsiteNotificationDiscordEmbed(
    {
      title: portalOperationErrorTitle(payload.surface, payload.operation),
      description: truncate(payload.error, 200),
      color: DISCORD_EMBED_COLORS.error,
      fields,
    },
    { content: "@everyone" },
  );
}

async function sendMobileActivityDiscordEmbed(
  embed: DiscordEmbed,
  options?: { content?: string },
) {
  const webhookUrl = process.env.DISCORD_MOBILE_ACTIVITY_ERRORS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_MOBILE_ACTIVITY_ERRORS_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  await sendDiscordEmbedToWebhook(webhookUrl, embed, options);
}

export async function notifyMobileOperationalError(payload: {
  operation: string;
  error: string;
  surface?: string;
  organizationId?: string;
  organizationName?: string;
  organizationSlug?: string;
  actorEmail?: string;
  code?: string;
  details?: string;
  entityType?: string;
  entityId?: string;
  platform?: string;
  appVersion?: string;
  /** Compact `key=value` diagnostics from the client (stage, viewer, elapsedMs, ...). */
  context?: string;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Operation", truncate(payload.operation), true),
    embedField("Error", truncate(payload.error)),
    embedField("Client", "Mobile", true),
  ];

  if (payload.platform) {
    fields.push(embedField("Platform", truncate(payload.platform), true));
  }

  if (payload.appVersion) {
    fields.push(embedField("App version", truncate(payload.appVersion), true));
  }

  if (payload.context) {
    fields.push(embedField("Context", truncate(payload.context)));
  }

  if (payload.organizationId) {
    fields.push(
      schoolField(
        payload.organizationName ?? "Unknown",
        payload.organizationSlug,
        payload.organizationId,
      ),
    );
  }

  if (payload.actorEmail) {
    fields.push(embedField("Actor", truncate(payload.actorEmail), true));
  }

  if (payload.code) {
    fields.push(embedField("Code", truncate(payload.code), true));
  }

  if (payload.details) {
    fields.push(embedField("Details", truncate(payload.details)));
  }

  if (payload.entityType || payload.entityId) {
    const entityParts = [payload.entityType, payload.entityId].filter(Boolean);
    fields.push(
      embedField("Entity", truncate(entityParts.join(" · ")), true),
    );
  }

  await sendMobileActivityDiscordEmbed(
    {
      title: `📱 Mobile error · ${payload.operation}`,
      description: truncate(payload.error, 200),
      color: DISCORD_EMBED_COLORS.error,
      fields,
    },
    { content: "@everyone" },
  );
}

/** A prospect school opened its free outreach snapshot: the best moment to follow up. */
export async function notifyOutreachSnapshotViewed(payload: {
  schoolName: string;
  slug: string;
  adminUrl: string;
  /** True when they came from the QR card in the handwritten letter (`/hi/<code>`). */
  viaLetter?: boolean;
}) {
  await sendDiscordEmbed(
    {
      title: payload.viaLetter ? "📮 Letter QR scanned" : "👀 Snapshot opened",
      description: payload.viaLetter
        ? `${payload.schoolName} scanned the QR card from your handwritten letter and opened their snapshot.`
        : `${payload.schoolName} opened their family experience snapshot.`,
      color: DISCORD_EMBED_COLORS.sales,
      fields: [
        embedField("School", truncate(payload.schoolName), true),
        embedField("Demo", truncate(payload.slug), true),
        embedField("Outreach", payload.adminUrl),
      ],
    },
    { strict: true },
  );
}

const DEMO_OPENED_FROM = {
  snapshot: "Their snapshot",
  letter: "Letter QR → snapshot",
  direct: "A direct link",
} as const;

/** A prospect school opened its walkthrough demo (`/demo/<slug>`). */
export async function notifyDemoOpened(payload: {
  schoolName: string;
  slug: string;
  /** Where they opened it from: their snapshot, the letter's QR card (via the snapshot), or elsewhere. */
  via: keyof typeof DEMO_OPENED_FROM;
  /** Outreach workspace link, when the school has an outreach plan. */
  adminUrl?: string;
}) {
  await sendDiscordEmbed(
    {
      title: "🧭 Demo opened",
      description: `${payload.schoolName} opened their demo.`,
      color: DISCORD_EMBED_COLORS.sales,
      fields: [
        embedField("School", truncate(payload.schoolName), true),
        embedField("Demo", truncate(payload.slug), true),
        embedField("Came from", DEMO_OPENED_FROM[payload.via], true),
        ...(payload.adminUrl ? [embedField("Outreach", payload.adminUrl)] : []),
      ],
    },
    { strict: true },
  );
}

export async function notifyMobileAppDownloadLead(payload: {
  leadId: string;
  name: string;
  email: string;
  sourcePagePath?: string | null;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("Name", truncate(payload.name), true),
    embedField("Email", truncate(payload.email), true),
    embedField("Lead ID", formatId(payload.leadId), true),
    embedField("Platform", "Android (Google Play)", true),
  ];

  if (payload.sourcePagePath?.trim()) {
    fields.push(embedField("Page", truncate(payload.sourcePagePath.trim())));
  }

  await sendMobileActivityDiscordEmbed({
    title: "📱 Android app download lead",
    description: "Someone requested the Google Play link from /download.",
    color: DISCORD_EMBED_COLORS.success,
    fields,
  });
}

const MOBILE_PUSH_PORTAL_LABELS: Record<"parent" | "teacher" | "admin", string> = {
  parent: "Parent",
  teacher: "Teacher",
  admin: "Admin",
};

function mobilePushNotificationTitle(
  status: "sent" | "failed" | "skipped_no_token",
): string {
  switch (status) {
    case "sent":
      return "📱 Mobile push sent";
    case "failed":
      return "📱 Mobile push failed";
    case "skipped_no_token":
      return "📱 Mobile push skipped · no device";
    default:
      return "📱 Mobile push delivery";
  }
}

function mobilePushNotificationColor(
  status: "sent" | "failed" | "skipped_no_token",
): number {
  switch (status) {
    case "sent":
      return DISCORD_EMBED_COLORS.success;
    case "failed":
      return DISCORD_EMBED_COLORS.error;
    case "skipped_no_token":
      return DISCORD_EMBED_COLORS.warning;
    default:
      return DISCORD_EMBED_COLORS.ops;
  }
}

export async function notifyMobilePushNotificationDelivered(payload: {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  recipientUserId: string;
  recipientPortal: "parent" | "teacher" | "admin";
  recipientEmail?: string | null;
  title: string;
  body: string;
  threadId?: string | null;
  status: "sent" | "failed" | "skipped_no_token";
  expoTicketId?: string | null;
  errorMessage?: string | null;
}) {
  const portalLabel = MOBILE_PUSH_PORTAL_LABELS[payload.recipientPortal];
  const recipientEmail = payload.recipientEmail?.trim() || null;
  const recipientValue = recipientEmail
    ? truncate(`${recipientEmail}\n${portalLabel}`)
    : truncate(`${payload.recipientUserId.slice(0, 8)}…\n${portalLabel}`);

  const fields: DiscordEmbedField[] = [
    schoolField(
      payload.organizationName,
      payload.organizationSlug,
      payload.organizationId,
    ),
    embedField("Recipient", recipientValue, true),
    embedField("Title", truncate(payload.title)),
    embedField("Message", truncate(payload.body)),
  ];

  if (payload.threadId) {
    const threadUrl = `${SITE_URL}/school/${payload.organizationSlug}/${payload.recipientPortal}/messages?thread=${encodeURIComponent(payload.threadId)}`;
    fields.push(embedField("Thread", truncate(threadUrl)));
  }

  if (payload.expoTicketId) {
    fields.push(
      embedField("Expo ticket", truncate(formatId(payload.expoTicketId)), true),
    );
  }

  if (payload.errorMessage) {
    fields.push(embedField("Error", truncate(payload.errorMessage)));
  }

  await sendMobileActivityDiscordEmbed(
    {
      title: mobilePushNotificationTitle(payload.status),
      description: truncate(`${payload.organizationName} · ${payload.title}`, 200),
      color: mobilePushNotificationColor(payload.status),
      fields,
    },
    payload.status === "failed" ? { content: "@everyone" } : undefined,
  );
}

export async function notifyRootedMeadowsVerificationCodeSent(payload: {
  schoolName: string;
  email: string;
  mode: ApplyAuthMode;
  firstName?: string;
  lastName?: string;
  resent?: boolean;
}) {
  const flowLabel = payload.mode === "create" ? "Create account" : "Log in";
  const title = payload.resent
    ? "🔐 Verification code sent · resent"
    : "🔐 Verification code sent";

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    embedField("Email", truncate(payload.email), true),
    embedField("Flow", flowLabel, true),
  ];

  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  if (firstName || lastName) {
    fields.push(
      embedField(
        "Name",
        truncate([firstName, lastName].filter(Boolean).join(" ")),
        true,
      ),
    );
  }

  await sendRootedMeadowsDiscordEmbed({
    title,
    color: DISCORD_EMBED_COLORS.admissions,
    fields,
  });
}

export type PortalSignInDiscordSurface =
  | "parent_portal"
  | "school_admin"
  | "teacher_portal"
  | "platform_admin"
  | "public_apply";

export type PortalSignInDiscordActorType =
  | "parent"
  | "school_admin"
  | "platform_admin"
  | "teacher";

/** @deprecated Use PortalSignInDiscordSurface */
export type MobileSignInDiscordSurface = Exclude<
  PortalSignInDiscordSurface,
  "public_apply"
>;

/** @deprecated Use PortalSignInDiscordActorType */
export type MobileSignInDiscordActorType = PortalSignInDiscordActorType;

export function formatPortalSignInDiscordRoleLabel(
  surface: PortalSignInDiscordSurface,
  actorType: PortalSignInDiscordActorType,
): string {
  if (surface === "platform_admin" || actorType === "platform_admin") {
    return "Platform admin";
  }
  if (surface === "teacher_portal" || actorType === "teacher") {
    return "Teacher";
  }
  if (surface === "school_admin" || actorType === "school_admin") {
    return "School admin";
  }
  return "Parent";
}

/** @deprecated Use formatPortalSignInDiscordRoleLabel */
export const formatMobileSignInDiscordRoleLabel = formatPortalSignInDiscordRoleLabel;

export type PortalSignInDiscordPage =
  | "/login"
  | "/parent"
  | "/apply"
  | "/forms/apply";

export type PortalSignInDiscordPayload = {
  email: string;
  client: "web" | "mobile";
  surface: PortalSignInDiscordSurface;
  actorType: PortalSignInDiscordActorType;
  schoolName?: string;
  method?: "otp" | "password";
  page?: PortalSignInDiscordPage;
  platform?: "ios" | "android";
  appVersion?: string;
};

function formatPortalSignInDiscordPageLabel(
  page: PortalSignInDiscordPage | undefined,
): string | null {
  if (!page) return null;
  switch (page) {
    case "/login":
      return "Login";
    case "/parent":
      return "Parent portal";
    case "/apply":
      return "Apply";
    case "/forms/apply":
      return "Application form";
    default:
      return page;
  }
}

export async function notifyRootedMeadowsPortalSignedIn(
  payload: PortalSignInDiscordPayload,
) {
  const fields: DiscordEmbedField[] = [
    embedField(
      "Role",
      truncate(
        formatPortalSignInDiscordRoleLabel(payload.surface, payload.actorType),
      ),
      true,
    ),
    embedField("Email", truncate(payload.email), true),
  ];

  const schoolName = payload.schoolName?.trim();
  if (schoolName) {
    fields.push(embedField("School", truncate(schoolName), true));
  }

  if (payload.method === "otp" || payload.method === "password") {
    fields.push(
      embedField(
        "Method",
        payload.method === "otp" ? "Verification code" : "Password",
        true,
      ),
    );
  }

  const pageLabel = formatPortalSignInDiscordPageLabel(payload.page);
  if (pageLabel) {
    fields.push(embedField("Page", pageLabel, true));
  }

  const platform = payload.platform;
  if (platform === "ios" || platform === "android") {
    fields.push(embedField("Platform", platform === "ios" ? "iOS" : "Android", true));
  }

  const appVersion = payload.appVersion?.trim();
  if (appVersion) {
    fields.push(embedField("App version", truncate(appVersion), true));
  }

  const title =
    payload.client === "mobile" ? "📱 Mobile sign-in" : "🌐 Web sign-in";

  await sendRootedMeadowsDiscordEmbed({
    title,
    color: DISCORD_EMBED_COLORS.admissions,
    fields,
  });
}

export async function notifyRootedMeadowsMobileSignedIn(payload: {
  email: string;
  surface: MobileSignInDiscordSurface;
  actorType: MobileSignInDiscordActorType;
  schoolName?: string;
  method?: "otp" | "password";
  platform?: "ios" | "android";
  appVersion?: string;
}) {
  await notifyRootedMeadowsPortalSignedIn({
    ...payload,
    client: "mobile",
  });
}

export async function notifyRootedMeadowsParentApplicationStarted(payload: {
  schoolName: string;
  email: string;
  mode: ApplyAuthMode;
  applicationId: string;
  formTitle?: string;
  firstName?: string;
  lastName?: string;
}) {
  const title =
    payload.mode === "create"
      ? "👤 Parent account created"
      : "👤 Parent signed in";

  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  const nameLine =
    firstName || lastName ? [firstName, lastName].filter(Boolean).join(" ") : null;

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    contactField(payload.email, nameLine),
    embedField("Application ID", formatId(payload.applicationId), true),
  ];

  if (payload.formTitle?.trim()) {
    fields.push(embedField("Form", truncate(payload.formTitle.trim())));
  }

  await sendRootedMeadowsDiscordEmbed({
    title,
    color: DISCORD_EMBED_COLORS.admissions,
    fields,
  });
}

export async function notifyApplicationSubmitted(payload: {
  schoolName: string;
  schoolSlug?: string;
  email: string;
  applicationId: string;
  formTitle?: string;
  firstName?: string;
  lastName?: string;
  submittedAt?: string;
}) {
  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  const nameLine =
    firstName || lastName ? [firstName, lastName].filter(Boolean).join(" ") : null;

  const contactLabel = nameLine ?? payload.email;

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    contactField(payload.email, nameLine),
    embedField("Application ID", formatId(payload.applicationId), true),
  ];

  if (payload.formTitle?.trim()) {
    fields.push(embedField("Form", truncate(payload.formTitle.trim())));
  }

  if (payload.submittedAt) {
    fields.push(
      embedField("Submitted", formatDateTime(payload.submittedAt), true),
    );
  }

  const embed: DiscordEmbed = {
    title: "✅ Application submitted",
    description: `**${payload.schoolName}** · ${contactLabel}`,
    color: DISCORD_EMBED_COLORS.success,
    fields,
  };

  await sendAdmissionsDiscordEmbed(embed);

  if (payload.schoolSlug === "rooted-meadows") {
    await sendRootedMeadowsApplyDiscordEmbed(embed);
  }
}

function formatDraftReminderDelayLabel(delayHours: number): string {
  const preset = DRAFT_REMINDER_DELAY_PRESETS.find(
    (entry) => entry.hours === delayHours,
  );
  if (preset) {
    return `After ${preset.label} of inactivity`;
  }
  return `After ${delayHours} hours of inactivity`;
}

export async function notifyDraftApplicationReminderSent(payload: {
  schoolName: string;
  schoolSlug?: string;
  applicationId: string;
  formTitle: string;
  contactName?: string;
  contactEmail: string;
  recipientEmails: string[];
  schoolContactEmail: string;
  delayHours: number;
  sentAt: string;
}) {
  const contactLabel = payload.contactName?.trim() || payload.contactEmail;
  const schoolLabel = payload.schoolSlug
    ? `${payload.schoolName} (${payload.schoolSlug})`
    : payload.schoolName;

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(schoolLabel), true),
    contactField(payload.contactEmail, payload.contactName),
    embedField(
      "Recipients",
      truncate(payload.recipientEmails.join(", ")),
      true,
    ),
    embedField("Application ID", formatId(payload.applicationId), true),
    embedField("Form", truncate(payload.formTitle)),
    embedField("School contact", truncate(payload.schoolContactEmail), true),
    embedField("Delay", formatDraftReminderDelayLabel(payload.delayHours), true),
    embedField("Reminder sent", formatDateTime(payload.sentAt), true),
  ];

  await sendAdmissionsDiscordEmbed({
    title: "📨 Draft application reminder sent",
    description: `**${payload.schoolName}** · ${contactLabel}`,
    color: DISCORD_EMBED_COLORS.admissions,
    fields,
    timestamp: payload.sentAt,
  });
}

export function formatIncompleteAdmissionsReminderLabel(
  reminderNumber: number,
): string {
  if (reminderNumber === 1) return "1st reminder";
  if (reminderNumber === 2) return "2nd reminder";
  return `${reminderNumber}th reminder`;
}

export function formatIncompleteAdmissionsReminderAboutType(
  draftApplicationCount: number,
  incompleteEnrollmentCount: number,
): string {
  const hasDrafts = draftApplicationCount > 0;
  const hasEnrollments = incompleteEnrollmentCount > 0;
  if (hasDrafts && hasEnrollments) return "Application + Enrollment";
  if (hasEnrollments) return "Enrollment";
  return "Application";
}

export function formatIncompleteAdmissionsReminderDetails(
  draftApplicationTitles: string[],
  incompleteEnrollmentItems: string[],
): string {
  const lines = [
    ...draftApplicationTitles.map((title) => `• ${title}`),
    ...incompleteEnrollmentItems.map((item) => `• ${item}`),
  ];
  return lines.length > 0 ? truncate(lines.join("\n")) : "—";
}

export async function notifyPostSubmitRequiredReminderSent(payload: {
  schoolName: string;
  schoolSlug?: string;
  familyId: string;
  reminderNumber: number;
  contactName?: string;
  recipientEmails: string[];
  applicationSummaries: string[];
  sentAt: string;
}) {
  const contactLabel = payload.contactName?.trim() || "Family";
  const schoolLabel = payload.schoolSlug
    ? `${payload.schoolName} (${payload.schoolSlug})`
    : payload.schoolName;
  const primaryEmail = payload.recipientEmails[0] ?? "";
  const familyValue = payload.contactName?.trim()
    ? truncate(`${payload.contactName.trim()} · ${primaryEmail}`)
    : truncate(primaryEmail || "—");

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(schoolLabel), true),
    embedField("Family", familyValue, true),
    embedField(
      "Reminder",
      formatIncompleteAdmissionsReminderLabel(payload.reminderNumber),
      true,
    ),
    embedField(
      "Details",
      payload.applicationSummaries.length > 0
        ? truncate(payload.applicationSummaries.map((line) => `• ${line}`).join("\n"))
        : "—",
    ),
    embedField(
      "Recipients",
      truncate(payload.recipientEmails.join(", ")),
      true,
    ),
    embedField("Family ID", formatId(payload.familyId), true),
    embedField("Reminder sent", formatDateTime(payload.sentAt), true),
  ];

  await sendAdmissionsDiscordEmbed({
    title: "📨 Post-submit required step reminder sent",
    description: `**${contactLabel}** · ${schoolLabel}`,
    fields,
    timestamp: payload.sentAt,
  });
}

export async function notifyIncompleteAdmissionsReminderSent(payload: {
  schoolName: string;
  schoolSlug?: string;
  familyId: string;
  reminderNumber: number;
  contactName?: string;
  recipientEmails: string[];
  schoolContactEmail: string;
  draftApplicationTitles: string[];
  incompleteEnrollmentItems: string[];
  sentAt: string;
}) {
  const contactLabel = payload.contactName?.trim() || "Family";
  const schoolLabel = payload.schoolSlug
    ? `${payload.schoolName} (${payload.schoolSlug})`
    : payload.schoolName;
  const primaryEmail = payload.recipientEmails[0] ?? "";
  const familyValue = payload.contactName?.trim()
    ? truncate(`${payload.contactName.trim()} · ${primaryEmail}`)
    : truncate(primaryEmail || "—");

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(schoolLabel), true),
    embedField("Family", familyValue, true),
    embedField(
      "Reminder",
      formatIncompleteAdmissionsReminderLabel(payload.reminderNumber),
      true,
    ),
    embedField(
      "About",
      formatIncompleteAdmissionsReminderAboutType(
        payload.draftApplicationTitles.length,
        payload.incompleteEnrollmentItems.length,
      ),
      true,
    ),
    embedField(
      "Details",
      formatIncompleteAdmissionsReminderDetails(
        payload.draftApplicationTitles,
        payload.incompleteEnrollmentItems,
      ),
    ),
    embedField(
      "Recipients",
      truncate(payload.recipientEmails.join(", ")),
      true,
    ),
    embedField("Family ID", formatId(payload.familyId), true),
    embedField("School contact", truncate(payload.schoolContactEmail), true),
    embedField("Reminder sent", formatDateTime(payload.sentAt), true),
  ];

  await sendAdmissionsDiscordEmbed({
    title: "📨 Incomplete admissions reminder sent",
    description: `**${payload.schoolName}** · ${contactLabel}`,
    color: DISCORD_EMBED_COLORS.admissions,
    fields,
    timestamp: payload.sentAt,
  });
}

export async function notifyPaymentCompleted(payload: {
  schoolName: string;
  email: string;
  paymentId: string;
  paymentType: "application_fee" | "enrollment_checklist";
  label: string;
  amountCents: number;
  chargedAmountCents: number;
  processingFeeCents?: number | null;
  paymentMethodType?: "card" | "us_bank_account" | null;
  firstName?: string;
  lastName?: string;
  paidAt?: string;
}) {
  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  const nameLine =
    firstName || lastName ? [firstName, lastName].filter(Boolean).join(" ") : null;

  const typeLabel =
    payload.paymentType === "enrollment_checklist"
      ? "Enrollment"
      : "Application fee";

  const methodLabel =
    payload.paymentMethodType === "card"
      ? "Card"
      : payload.paymentMethodType === "us_bank_account"
        ? "ACH"
        : "—";

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    contactField(payload.email, nameLine),
    embedField("Type", typeLabel, true),
    embedField("School amount", formatMoneyCents(payload.amountCents), true),
    embedField(
      "Charged total",
      formatMoneyCents(payload.chargedAmountCents),
      true,
    ),
    embedField("Method", methodLabel, true),
    embedField("Payment ID", formatId(payload.paymentId), true),
  ];

  if (payload.paidAt) {
    fields.push(embedField("Paid", formatDateTime(payload.paidAt), true));
  }

  await sendAdmissionsDiscordEmbed({
    title: `💳 Payment received · ${payload.label}`,
    description: `**${payload.schoolName}** · ${typeLabel} · ${formatMoneyCents(payload.amountCents)}`,
    color: DISCORD_EMBED_COLORS.payment,
    fields,
  });
}

/** A family paid a custom invoice (incidental or tuition prepayment). */
export async function notifyInvoicePaymentReceived(payload: {
  schoolName: string;
  schoolSlug?: string;
  payerLabel: string;
  studentName?: string | null;
  invoiceLabel: string;
  /** "Invoice" or "Tuition prepayment". */
  kindLabel: string;
  amountCents: number;
  chargedAmountCents: number;
  paymentMethodType?: "card" | "us_bank_account" | null;
  paymentId: string;
  chargeId: string;
  paidAt?: string | null;
}) {
  const methodLabel =
    payload.paymentMethodType === "card"
      ? "Card"
      : payload.paymentMethodType === "us_bank_account"
        ? "ACH"
        : "Manual";

  const fields: DiscordEmbedField[] = [
    schoolField(payload.schoolName, payload.schoolSlug),
    embedField("Family", truncate(payload.payerLabel), true),
    embedField("Type", payload.kindLabel, true),
    embedField("Invoice", truncate(payload.invoiceLabel), false),
    embedField("School amount", formatMoneyCents(payload.amountCents), true),
    embedField("Charged total", formatMoneyCents(payload.chargedAmountCents), true),
    embedField("Method", methodLabel, true),
  ];
  if (payload.studentName) {
    fields.splice(2, 0, embedField("Student", truncate(payload.studentName), true));
  }
  fields.push(
    embedField("Payment ID", formatId(payload.paymentId), true),
    embedField("Charge ID", formatId(payload.chargeId), true),
  );
  if (payload.paidAt) {
    fields.push(embedField("Paid", formatDateTime(payload.paidAt), true));
  }

  await sendAdmissionsDiscordEmbed({
    title: `💳 ${payload.kindLabel} paid · ${truncate(payload.invoiceLabel, 200)}`,
    description: `**${payload.schoolName}** · ${payload.kindLabel} · ${formatMoneyCents(payload.amountCents)}`,
    color: DISCORD_EMBED_COLORS.payment,
    fields,
  });
}

export async function notifyAchBankVerificationRequired(payload: {
  schoolName: string;
  payerLabel: string;
  payerEmail?: string | null;
  paymentTypeLabel: string;
  paymentIds: string[];
  lineItemSummary: string;
  financesUrl: string;
  familyEmailSent: boolean;
}) {
  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    embedField("Family / payer", truncate(payload.payerLabel), true),
    embedField("Type", payload.paymentTypeLabel, true),
    embedField("Payments", payload.lineItemSummary, false),
    embedField(
      "Family email",
      payload.familyEmailSent ? "Verification link sent" : "Could not confirm — follow up",
      true,
    ),
    embedField("Finances", payload.financesUrl, false),
  ];

  if (payload.payerEmail) {
    fields.splice(2, 0, contactField(payload.payerEmail, null));
  }

  if (payload.paymentIds.length === 1) {
    fields.push(embedField("Payment ID", formatId(payload.paymentIds[0]!), true));
  } else {
    fields.push(
      embedField(
        "Payment IDs",
        payload.paymentIds.map((id) => formatId(id)).join(", "),
        false,
      ),
    );
  }

  await sendAdmissionsDiscordEmbed({
    title: `⚠️ Bank verification needed · ${truncate(payload.schoolName)}`,
    description: `**${payload.payerLabel}** must verify their bank before this ACH payment can settle.`,
    color: DISCORD_EMBED_COLORS.warning,
    fields,
  });
}

export async function notifyTuitionPaymentFailed(payload: {
  schoolName: string;
  payerLabel: string;
  payerEmail?: string | null;
  studentName?: string | null;
  chargeLabel: string;
  amountCents: number;
  paymentId: string;
  settlementFailure: boolean;
  chargeReopened?: boolean;
  financesUrl: string;
  parentEmailSent: boolean;
}) {
  const failureKind = payload.settlementFailure
    ? payload.chargeReopened
      ? "ACH returned — billing reopened"
      : "ACH returned after optimistic record"
    : "ACH checkout did not complete";

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    embedField("Family / payer", truncate(payload.payerLabel), true),
    embedField("Charge", truncate(payload.chargeLabel), true),
    embedField("Amount", formatMoneyCents(payload.amountCents), true),
    embedField("Outcome", failureKind, false),
    embedField(
      "Parent email",
      payload.parentEmailSent
        ? "MudKitchen failure notice sent"
        : "Deferred or not sent — follow up",
      true,
    ),
    embedField("Payment ID", formatId(payload.paymentId), true),
    embedField("Finances", payload.financesUrl, false),
  ];

  if (payload.payerEmail) {
    fields.splice(2, 0, contactField(payload.payerEmail, null));
  }
  if (payload.studentName) {
    fields.splice(3, 0, embedField("Student", truncate(payload.studentName), true));
  }

  await sendAdmissionsDiscordEmbed({
    title: `❌ Tuition bank payment failed · ${truncate(payload.chargeLabel)}`,
    description: `**${payload.payerLabel}** · ${formatMoneyCents(payload.amountCents)} at **${truncate(payload.schoolName)}**`,
    color: DISCORD_EMBED_COLORS.error,
    fields,
  });
}

const POST_SUBMIT_VISIT_DISCORD_TITLES: Record<string, string> = {
  schedule_campus_tour: "Campus tour scheduled",
  schedule_family_interview: "Family interview scheduled",
  schedule_observation_day: "Observation day scheduled",
};

export type CampusTourBookingSource = "public" | "pre_application" | "post_submit";

export function formatCampusTourBookingSourceLabel(
  source: CampusTourBookingSource,
): string {
  switch (source) {
    case "public":
      return "Public";
    case "pre_application":
      return "Pre-application";
    case "post_submit":
      return "Post-submit";
  }
}

export async function notifyCampusTourBooked(payload: {
  schoolName: string;
  bookingSource: CampusTourBookingSource;
  contactEmail: string;
  contactName?: string;
  familyName?: string;
  whenLabel: string;
  timezoneLabel: string;
  durationLabel?: string;
  tourFormatLabel?: string | null;
  childrenSummary?: string;
  studentName?: string;
  visitId?: string;
  applicationId?: string;
  stepTitle?: string;
}): Promise<void> {
  const when = `${payload.whenLabel} (${payload.timezoneLabel})`;
  const fields: DiscordEmbedField[] = [
    embedField("Source", formatCampusTourBookingSourceLabel(payload.bookingSource), true),
    contactField(payload.contactEmail, payload.contactName),
  ];

  if (payload.familyName?.trim()) {
    fields.push(embedField("Family", truncate(payload.familyName.trim()), true));
  }
  if (payload.tourFormatLabel?.trim()) {
    fields.push(embedField("Tour format", truncate(payload.tourFormatLabel.trim()), true));
  }
  if (payload.durationLabel?.trim()) {
    fields.push(embedField("Duration", truncate(payload.durationLabel.trim()), true));
  }
  if (payload.childrenSummary?.trim()) {
    fields.push(embedField("Children", truncate(payload.childrenSummary.trim())));
  }
  if (payload.studentName?.trim()) {
    fields.push(embedField("Student", truncate(payload.studentName.trim()), true));
  }
  if (payload.stepTitle?.trim()) {
    fields.push(embedField("Step", truncate(payload.stepTitle.trim())));
  }
  if (payload.visitId?.trim()) {
    fields.push(embedField("Visit ID", formatId(payload.visitId.trim()), true));
  }
  if (payload.applicationId?.trim()) {
    fields.push(
      embedField("Application ID", formatId(payload.applicationId.trim()), true),
    );
  }
  fields.push(embedField("When", when));

  const webhookUrl = resolveAdmissionsDiscordWebhookUrl();
  if (!webhookUrl) {
    throw new Error(
      "Admissions Discord webhook is not configured (DISCORD_E2E_ALERTS_WEBHOOK_URL or ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL)",
    );
  }

  await sendDiscordEmbedToWebhook(
    webhookUrl,
    {
      title: "📅 Campus tour booked",
      description: `**${payload.schoolName}** · ${when}`,
      color: DISCORD_EMBED_COLORS.schedule,
      fields,
    },
    { strict: true },
  );
}

export async function notifyPostSubmitVisitScheduled(payload: {
  schoolName: string;
  email: string;
  applicationId: string;
  actionType: string;
  stepTitle: string;
  scheduledDate: string;
  endDate?: string;
  startTimeSlot: string;
  schedulingMode?: "time_slot" | "whole_day";
  visitDayCount?: number;
  visitDates?: string[];
  timezoneLabel: string;
  firstName?: string;
  lastName?: string;
  studentName?: string;
}) {
  const visitTitle =
    POST_SUBMIT_VISIT_DISCORD_TITLES[payload.actionType] ??
    "Post-submit visit scheduled";

  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  const nameLine =
    firstName || lastName ? [firstName, lastName].filter(Boolean).join(" ") : null;

  const when =
    payload.schedulingMode === "whole_day"
      ? formatObservationVisitWhen(
          payload.visitDates,
          payload.scheduledDate,
          payload.endDate,
          payload.visitDayCount,
          payload.timezoneLabel,
        )
      : `${formatSelectedDate(payload.scheduledDate)} at ${payload.startTimeSlot} (${payload.timezoneLabel})`;

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    contactField(payload.email, nameLine),
    embedField("Application ID", formatId(payload.applicationId), true),
    embedField("Step", truncate(payload.stepTitle)),
    embedField("When", when),
  ];

  if (payload.studentName?.trim()) {
    fields.push(
      embedField("Student", truncate(payload.studentName.trim()), true),
    );
  }

  const webhookUrl = resolveAdmissionsDiscordWebhookUrl();
  if (!webhookUrl) {
    throw new Error(
      "Admissions Discord webhook is not configured (DISCORD_E2E_ALERTS_WEBHOOK_URL or ROOTED_MEADOWS_WEBSITE_NOTIFICATION_DISCORD_WEBHOOK_URL)",
    );
  }

  await sendDiscordEmbedToWebhook(
    webhookUrl,
    {
      title: `📅 ${visitTitle}`,
      description: `**${payload.schoolName}** · ${when}`,
      color: DISCORD_EMBED_COLORS.schedule,
      fields,
    },
    { strict: true },
  );
}

const PRIORITIES: Record<string, string> = {
  enrollment: "Enrollment & inquiries",
  communication: "Family communication",
  billing: "Tuition & billing",
  admissions: "Admissions / onboarding",
  operations: "Daily operations",
  full: "I want the full system",
};

const LAUNCH_TIMELINES: Record<string, string> = {
  "within-3": "Within 3 months",
  "3-6": "3–6 months from now",
  "6-12": "6–12 months from now",
  exploring: "Just exploring for now",
};

function formatSelectedDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
  });
}

function formatObservationVisitWhen(
  visitDates: string[] | undefined,
  scheduledDate: string,
  endDate: string | undefined,
  visitDayCount: number | undefined,
  timezoneLabel: string,
): string {
  const dates =
    visitDates && visitDates.length > 0
      ? visitDates
      : endDate && endDate !== scheduledDate
        ? [scheduledDate, endDate]
        : [scheduledDate];

  const dayCount = visitDayCount ?? dates.length;

  if (dates.length === 1) {
    return `${formatSelectedDate(dates[0]!)} (${timezoneLabel})`;
  }

  const labels = dates.map((date) => formatSelectedDate(date)).join("; ");
  return `${labels} (${dayCount} school days, ${timezoneLabel})`;
}

export async function notifyFreeSchoolSignup(payload: {
  firstName: string;
  email: string;
  schoolName: string;
  slug: string;
  organizationId: string;
  role: string | null;
  studentCount: string | null;
  timezone: string;
}) {
  const adminUrl = `${SITE_URL}/school/${payload.slug}/admin`;

  await sendDiscordEmbed(
    {
      title: "🌱 New free school signup",
      description: `**${payload.firstName}** · ${payload.schoolName}`,
      url: adminUrl,
      color: DISCORD_EMBED_COLORS.sales,
      fields: [
        contactField(payload.email, payload.firstName),
        schoolField(payload.schoolName, payload.slug, payload.organizationId),
        ...(payload.role
          ? [embedField("Where today", demoRequestRoleLabel(payload.role), true)]
          : []),
        ...(payload.studentCount
          ? [
              embedField(
                "Student count",
                STUDENT_COUNTS[payload.studentCount] ?? payload.studentCount,
                true,
              ),
            ]
          : []),
        embedField("Timezone", payload.timezone, true),
        embedField("Admin", adminUrl),
      ],
    },
    { strict: true },
  );
}

export async function notifyDemoBooking(payload: {
  name: string;
  email: string;
  schoolName: string;
  role: string;
  launchTimeline: string | null;
  studentCount: string | null;
  currentSystems: string;
  priorities: string[];
  websiteUrl: string;
  currentTools: string;
  prepNotes: string;
  conceptDemoSlug?: string | null;
  scheduledDate: string;
  scheduledTime: string;
  visitorTimezone?: string;
}) {
  const roleLabel = demoRequestRoleLabel(payload.role);
  const priorityLabels = payload.priorities
    .map((id) => PRIORITIES[id] ?? id)
    .join(", ");
  const isWalkthrough = !!payload.conceptDemoSlug;

  const branchFields: DiscordEmbedField[] = [];
  if (payload.launchTimeline) {
    branchFields.push(
      embedField(
        "Launch timeline",
        LAUNCH_TIMELINES[payload.launchTimeline] ?? payload.launchTimeline,
        true,
      ),
    );
  }
  if (payload.studentCount) {
    branchFields.push(
      embedField(
        "Student count",
        STUDENT_COUNTS[payload.studentCount] ?? payload.studentCount,
        true,
      ),
    );
  }
  if (payload.currentSystems.trim()) {
    branchFields.push(
      embedField("Current systems", truncate(payload.currentSystems.trim())),
    );
  }

  const optionalFields: DiscordEmbedField[] = [];
  if (payload.websiteUrl.trim()) {
    optionalFields.push(
      embedField("Website", truncate(payload.websiteUrl.trim())),
    );
  }
  if (payload.currentTools.trim()) {
    optionalFields.push(
      embedField("Current tools", truncate(payload.currentTools.trim())),
    );
  }
  if (payload.prepNotes.trim()) {
    optionalFields.push(
      embedField("Prep notes", truncate(payload.prepNotes.trim())),
    );
  }

  const when = `${formatSelectedDate(payload.scheduledDate)} at ${payload.scheduledTime} CT`;
  const visitorTz = payload.visitorTimezone?.trim();
  const visitorTzField: DiscordEmbedField[] =
    visitorTz && visitorTz !== "America/Chicago"
      ? [embedField("Visitor timezone", visitorTz, true)]
      : [];

  const conceptDemoField: DiscordEmbedField[] = isWalkthrough
    ? [
        embedField(
          "Concept demo",
          truncate(
            `${payload.schoolName}\n(${payload.conceptDemoSlug})\n${SITE_URL}/demo/${payload.conceptDemoSlug}`,
          ),
          true,
        ),
      ]
    : [];

  const title = isWalkthrough
    ? "🗓️ New demo booking · walkthrough"
    : "🗓️ New demo booking";

  await sendDiscordEmbed({
    title,
    description: `**${payload.name}** · ${when}`,
    color: DISCORD_EMBED_COLORS.sales,
    fields: [
      contactField(payload.email, payload.name),
      embedField(
        "Prospect school",
        truncate(isWalkthrough ? "—" : payload.schoolName),
        true,
      ),
      ...conceptDemoField,
      embedField("When (Central)", when, true),
      ...visitorTzField,
      embedField("Where today", roleLabel, true),
      ...(priorityLabels
        ? [embedField("Priorities", truncate(priorityLabels))]
        : []),
      ...branchFields,
      ...optionalFields,
    ],
  });
}

export async function notifyDemoFeedback(payload: {
  schoolSlug: string;
  schoolName: string;
  name: string | null;
  email: string | null;
  message: string;
  source?: string;
}) {
  const contactValue =
    payload.name && payload.email
      ? truncate(`${payload.name}\n${payload.email}`)
      : "Anonymous";

  await sendDiscordEmbed({
    title: "💬 New demo feedback",
    description: `**${payload.schoolName}**`,
    color: DISCORD_EMBED_COLORS.feedback,
    fields: [
      embedField(
        "School",
        truncate(`${payload.schoolName}\n(${payload.schoolSlug})`),
        true,
      ),
      embedField("Contact", contactValue, true),
      ...(payload.source
        ? [embedField("Source", payload.source, true)]
        : []),
      embedField("Message", truncate(payload.message.trim())),
    ],
  });
}

export async function notifyHomepageQuestion(payload: {
  name: string;
  email: string;
  message: string;
}) {
  await sendDiscordEmbed({
    title: "❓ New homepage question",
    description: `**${payload.name}** · ${payload.email}`,
    color: DISCORD_EMBED_COLORS.feedback,
    fields: [
      contactField(payload.email, payload.name),
      embedField("Message", truncate(payload.message.trim())),
    ],
  });
}

const MARKETING_LEAD_TITLES: Record<string, string> = {
  custom_demo: "🎨 Custom demo requested",
  partial_booking: "👋 Started booking a demo",
  tool_plan: "🧮 Free tool plan emailed",
  template: "📄 Template downloaded",
  popup: "🪟 Popup lead",
};

export async function notifyMarketingLead(payload: {
  leadId: string;
  magnet: string;
  magnetDetail?: string | null;
  name?: string | null;
  email: string;
  schoolName?: string | null;
  websiteUrl?: string | null;
  roleLabel?: string | null;
  message?: string | null;
  sourcePath?: string | null;
  attributionSummary?: string | null;
}) {
  const fields: DiscordEmbedField[] = [
    contactField(payload.email, payload.name ?? ""),
    embedField("Lead ID", formatId(payload.leadId), true),
  ];
  if (payload.schoolName?.trim()) {
    fields.push(embedField("School", truncate(payload.schoolName.trim()), true));
  }
  if (payload.roleLabel?.trim()) {
    fields.push(embedField("Where today", truncate(payload.roleLabel.trim()), true));
  }
  if (payload.websiteUrl?.trim()) {
    fields.push(embedField("Website", truncate(payload.websiteUrl.trim())));
  }
  if (payload.magnetDetail?.trim()) {
    fields.push(embedField("Detail", truncate(payload.magnetDetail.trim()), true));
  }
  if (payload.message?.trim()) {
    fields.push(
      embedField(payload.magnet === "partial_booking" ? "Notes" : "Biggest headache", truncate(payload.message.trim())),
    );
  }
  if (payload.sourcePath?.trim()) {
    fields.push(embedField("Page", truncate(payload.sourcePath.trim()), true));
  }
  if (payload.attributionSummary?.trim()) {
    fields.push(embedField("First touch", truncate(payload.attributionSummary.trim())));
  }

  await sendDiscordEmbed({
    title: MARKETING_LEAD_TITLES[payload.magnet] ?? "📥 New marketing lead",
    description:
      payload.magnet === "custom_demo"
        ? `**${payload.name || payload.email}** wants a preview built for their school. Promised within 2 business days.`
        : payload.magnet === "partial_booking"
          ? `**${payload.name || payload.email}** filled in the booking form but hasn't picked a time yet. If no booking alert follows, follow up.`
          : `**${payload.name || payload.email}**`,
    color: DISCORD_EMBED_COLORS.sales,
    fields,
  });
}

const PARENT_PORTAL_FEEDBACK_TYPE_LABELS: Record<string, string> = {
  feature_request: "Feature request",
  feedback: "General feedback",
  bug: "Something isn't working",
};

const PARENT_PORTAL_FEEDBACK_TITLE_EMOJI: Record<string, string> = {
  feature_request: "💡",
  bug: "🐛",
  feedback: "📝",
};

export async function notifyParentPortalFeedback(payload: {
  schoolSlug: string;
  schoolName: string;
  organizationId: string;
  submitterName: string | null;
  submitterEmail: string | null;
  featureKey: string;
  featureLabel: string;
  feedbackType: string;
  message: string;
  pagePath?: string | null;
}) {
  const contactValue =
    payload.submitterName && payload.submitterEmail
      ? truncate(`${payload.submitterName}\n${payload.submitterEmail}`)
      : payload.submitterEmail
        ? truncate(payload.submitterEmail)
        : "Unknown";

  const typeLabel =
    PARENT_PORTAL_FEEDBACK_TYPE_LABELS[payload.feedbackType] ??
    payload.feedbackType;

  const titleEmoji =
    PARENT_PORTAL_FEEDBACK_TITLE_EMOJI[payload.feedbackType] ?? "📝";

  const fields: DiscordEmbedField[] = [
    schoolField(payload.schoolName, payload.schoolSlug, payload.organizationId),
    embedField(
      "Feature",
      truncate(`${payload.featureLabel}\n(${payload.featureKey})`),
      true,
    ),
    embedField("Type", truncate(typeLabel), true),
    embedField("Contact", contactValue, true),
  ];

  if (payload.pagePath?.trim()) {
    fields.push(embedField("Page", truncate(payload.pagePath.trim())));
  }

  fields.push(embedField("Message", truncate(payload.message.trim())));

  await sendWebsiteNotificationDiscordEmbed({
    title: `${titleEmoji} Parent portal feedback`,
    description: `**${payload.schoolName}** · ${typeLabel}`,
    color: DISCORD_EMBED_COLORS.feedback,
    fields,
  });
}

const SUPPORT_REQUEST_TOPIC_LABELS: Record<string, string> = {
  general: "General question",
  bug: "Something isn't working",
  "application-forms": "Application forms",
  enrollment: "Enrollment",
  billing: "Billing",
  feature: "Feature request",
  "account-deletion": "Delete my account",
  other: "Other",
};

export async function notifyPlatformSupportParentMessage(payload: {
  organizationName: string;
  threadId: string;
  parentName: string;
  preview: string;
  senderLabel?: "Parent" | "Staff";
}) {
  const webhookUrl = process.env.DISCORD_SUPPORT_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn(
      "DISCORD_SUPPORT_WEBHOOK_URL is not set; skipping Discord notification.",
    );
    return;
  }

  const inboxUrl = `${getRuntimeSiteUrl()}/admin/support?thread=${encodeURIComponent(payload.threadId)}`;

  await sendDiscordEmbedToWebhook(webhookUrl, {
    title: "MudKitchen Support — new message",
    url: inboxUrl,
    color: DISCORD_EMBED_COLORS.support,
    fields: [
      embedField("School", truncate(payload.organizationName), true),
      embedField(
        payload.senderLabel ?? "Parent",
        truncate(payload.parentName),
        true,
      ),
      embedField("Preview", truncate(payload.preview)),
      embedField("Inbox", truncate(inboxUrl)),
    ],
  });
}

export async function notifyPublicSupportRequest(payload: {
  requestId: string;
  submitterName: string;
  submitterEmail: string;
  topic: string;
  description: string;
  sourcePagePath?: string | null;
}) {
  const topicLabel =
    SUPPORT_REQUEST_TOPIC_LABELS[payload.topic] ?? payload.topic;

  const fields: DiscordEmbedField[] = [
    embedField("Name", truncate(payload.submitterName), true),
    embedField("Email", truncate(payload.submitterEmail), true),
    embedField("Request ID", formatId(payload.requestId), true),
    embedField("Topic", truncate(topicLabel), true),
  ];

  if (payload.sourcePagePath?.trim()) {
    fields.push(embedField("Page", truncate(payload.sourcePagePath.trim())));
  }

  fields.push(embedField("Description", truncate(payload.description.trim())));

  await sendWebsiteNotificationDiscordEmbed({
    title: "📬 Public support request",
    description: topicLabel,
    color: DISCORD_EMBED_COLORS.support,
    fields,
  });
}

export async function notifyAdminSupportRequest(payload: {
  requestId: string;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  submitterEmail: string;
  topic: string;
  description: string;
  sourcePagePath?: string | null;
  attachments?: Array<{ fileName: string }>;
}) {
  const topicLabel =
    SUPPORT_REQUEST_TOPIC_LABELS[payload.topic] ?? payload.topic;

  const fields: DiscordEmbedField[] = [
    schoolField(
      payload.organizationName,
      payload.organizationSlug,
      payload.organizationId,
    ),
    embedField("Submitter", truncate(payload.submitterEmail), true),
    embedField("Request ID", formatId(payload.requestId), true),
    embedField("Topic", truncate(topicLabel), true),
  ];

  if (payload.sourcePagePath?.trim()) {
    fields.push(embedField("Page", truncate(payload.sourcePagePath.trim())));
  }

  fields.push(embedField("Description", truncate(payload.description.trim())));

  const attachmentCount = payload.attachments?.length ?? 0;
  if (attachmentCount > 0) {
    const fileNames = payload.attachments!
      .map((file) => file.fileName)
      .join(", ");
    fields.push(
      embedField(
        "Attachments",
        truncate(
          `${attachmentCount} file${attachmentCount === 1 ? "" : "s"}: ${fileNames}`,
        ),
      ),
    );
  }

  await sendWebsiteNotificationDiscordEmbed({
    title: "🆘 Admin support request",
    description: `**${payload.organizationName}** · ${topicLabel}`,
    color: DISCORD_EMBED_COLORS.support,
    fields,
  });
}

export async function notifyCommitteeJoinRequested(payload: {
  schoolName: string;
  schoolSlug: string;
  committeeName: string;
  guardianName: string;
  guardianEmail: string;
  grade?: string | null;
  note?: string | null;
  requestId: string;
}) {
  const adminUrl = `${SITE_URL}${schoolAdminPath(payload.schoolSlug, "committees")}`;

  const fields: DiscordEmbedField[] = [
    embedField("School", truncate(payload.schoolName), true),
    embedField("Committee", truncate(payload.committeeName), true),
    contactField(payload.guardianEmail, payload.guardianName),
    embedField("Request ID", formatId(payload.requestId), true),
  ];

  if (payload.grade?.trim()) {
    fields.push(embedField("Grade", truncate(payload.grade.trim()), true));
  }

  if (payload.note?.trim()) {
    fields.push(embedField("Note", truncate(payload.note.trim(), 500)));
  }

  fields.push(embedField("Review", adminUrl));

  await sendWebsiteNotificationDiscordEmbed({
    title: "❤️ Committee join request",
    description: `**${payload.guardianName}** wants to join **${payload.committeeName}**`,
    color: DISCORD_EMBED_COLORS.feedback,
    fields,
  });
}

/**
 * A family or staff member sent a bulletin post for admin review. Title, author
 * name and role only: the message body and attachments stay out of Discord.
 */
export async function notifyBulletinPostSubmitted(payload: {
  schoolName: string;
  schoolSlug: string;
  authorName: string;
  authorRole: string;
  authorKind: "family" | "staff";
  postTitle: string;
  attachmentCount: number;
  postId: string;
}) {
  const reviewUrl = `${SITE_URL}${schoolAdminPath(payload.schoolSlug, "bulletin")}?view=pending&post=${encodeURIComponent(payload.postId)}`;

  await sendWebsiteNotificationDiscordEmbed({
    title: "📣 Bulletin post sent for review",
    description: `**${truncate(payload.authorName, 120)}** (${truncate(payload.authorRole, 60)}) sent **${truncate(payload.postTitle, 200)}**`,
    color: DISCORD_EMBED_COLORS.feedback,
    fields: [
      embedField("School", truncate(payload.schoolName), true),
      embedField("From", payload.authorKind === "family" ? "Family" : "Staff", true),
      embedField("Attachments", String(payload.attachmentCount), true),
      embedField("Post ID", formatId(payload.postId), true),
      embedField("Review", reviewUrl),
    ],
  });
}

export async function notifyCustomerBillingInvoicePaid(payload: {
  invoiceId: string;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  billingPeriodLabel: string;
  amountCents: number;
  currency: string;
  stripeInvoiceUrl: string;
  paidByEmail: string;
  paidAt: string;
}) {
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: payload.currency.toUpperCase(),
  }).format(payload.amountCents / 100);

  const preview = `${payload.organizationName} paid ${amount} (${payload.billingPeriodLabel})`;

  await sendCustomerBillingDiscordEmbed(
    {
      title: "✅ Invoice marked paid",
      description: `**${payload.organizationName}** · ${formatMoney(amount)} · ${payload.billingPeriodLabel}`,
      color: DISCORD_EMBED_COLORS.success,
      fields: [
        schoolField(
          payload.organizationName,
          payload.organizationSlug,
          payload.organizationId,
        ),
        embedField("Billing period", truncate(payload.billingPeriodLabel), true),
        embedField("Amount", formatMoney(amount), true),
        embedField("Marked paid by", truncate(payload.paidByEmail), true),
        embedField("Paid at", formatDateTime(payload.paidAt), true),
        embedField("Invoice ID", formatId(payload.invoiceId), true),
        embedField("Stripe invoice", truncate(payload.stripeInvoiceUrl)),
      ],
    },
    { content: preview },
  );
}

export async function notifyCommitteeDailyDigestSent(payload: {
  organizationId: string;
  schoolName: string;
  schoolSlug: string;
  digestsSent: number;
  digestFailures: number;
  memberDigestsSent: number;
  adminDigestsSent: number;
  committees: CommitteeDigestCommitteeGroup[];
}) {
  const adminUrl = `${SITE_URL}${schoolAdminPath(payload.schoolSlug, "committees")}`;
  const fields: DiscordEmbedField[] = [
    embedField(
      "School",
      truncate(
        `${payload.schoolName}\n(${payload.schoolSlug})\n${adminUrl}`,
      ),
    ),
    embedField("Digests sent", String(payload.digestsSent), true),
    embedField("Failures", String(payload.digestFailures), true),
    embedField("Member emails", String(payload.memberDigestsSent), true),
    embedField("Admin emails", String(payload.adminDigestsSent), true),
  ];

  const activityChunks = splitDiscordFieldValue(
    formatCommitteeDigestGroupsForDiscord(payload.committees),
  );

  if (activityChunks.length === 0) {
    fields.push(embedField("Activity", "—"));
  } else {
    activityChunks.forEach((chunk, index) => {
      const name =
        activityChunks.length === 1
          ? "Activity"
          : `Activity (${index + 1}/${activityChunks.length})`;
      fields.push(embedField(name, truncate(chunk)));
    });
  }

  await sendDigestNotificationsDiscordEmbed({
    title: `Committee digest sent — ${payload.schoolName}`,
    color: DISCORD_EMBED_COLORS.ops,
    fields,
  });
}

export const UNREAD_DIGEST_DISCORD_MAX_THREADS_PER_DELIVERY = 5;

function formatUnreadDigestThreadLine(
  thread: UnreadDigestDiscordDelivery["threads"][number],
): string {
  const unreadLabel =
    thread.unreadCount === 1
      ? "1 unread"
      : `${thread.unreadCount} unread`;
  return `  • ${thread.senderName} · ${unreadLabel}`;
}

function formatUnreadDigestDeliveryBlock(
  delivery: UnreadDigestDiscordDelivery,
): string {
  const portalLabel =
    delivery.recipientPortal === "teacher" ? "Teacher" : "Parent";
  const header = `${portalLabel} · ${delivery.recipientLabel}`;

  const visibleThreads = delivery.threads.slice(
    0,
    UNREAD_DIGEST_DISCORD_MAX_THREADS_PER_DELIVERY,
  );
  const threadLines = visibleThreads.map(formatUnreadDigestThreadLine);
  const hiddenCount =
    delivery.threads.length - visibleThreads.length;
  if (hiddenCount > 0) {
    threadLines.push(
      `  • …and ${hiddenCount} more thread${hiddenCount === 1 ? "" : "s"}`,
    );
  }

  return [header, ...threadLines].join("\n");
}

export function formatUnreadMessageDigestDeliveriesForDiscord(
  deliveries: UnreadDigestDiscordDelivery[],
): string {
  if (deliveries.length === 0) return "—";
  return deliveries.map(formatUnreadDigestDeliveryBlock).join("\n\n");
}

export async function notifyUnreadMessageDigestSent(payload: {
  organizationId: string;
  schoolName: string;
  schoolSlug: string;
  digestsSent: number;
  digestFailures: number;
  parentDigestsSent: number;
  teacherDigestsSent: number;
  deliveries: UnreadDigestDiscordDelivery[];
}) {
  const adminUrl = `${SITE_URL}${schoolAdminPath(payload.schoolSlug, "messages")}`;
  const fields: DiscordEmbedField[] = [
    embedField(
      "School",
      truncate(
        `${payload.schoolName}\n(${payload.schoolSlug})\n${adminUrl}`,
      ),
    ),
    embedField("Digests sent", String(payload.digestsSent), true),
    embedField("Failures", String(payload.digestFailures), true),
    embedField("Parent emails", String(payload.parentDigestsSent), true),
    embedField("Teacher emails", String(payload.teacherDigestsSent), true),
  ];

  const deliveryChunks = splitDiscordFieldValue(
    formatUnreadMessageDigestDeliveriesForDiscord(payload.deliveries),
  );

  if (deliveryChunks.length === 0) {
    fields.push(embedField("Deliveries", "—"));
  } else {
    deliveryChunks.forEach((chunk, index) => {
      const name =
        deliveryChunks.length === 1
          ? "Deliveries"
          : `Deliveries (${index + 1}/${deliveryChunks.length})`;
      fields.push(embedField(name, truncate(chunk)));
    });
  }

  await sendDigestNotificationsDiscordEmbed({
    title: `Unread message digest sent — ${payload.schoolName}`,
    color: DISCORD_EMBED_COLORS.ops,
    fields,
  });
}

export async function notifyScheduledVisitRemindersSent(payload: {
  organizationId: string;
  schoolName: string;
  schoolSlug: string;
  parentRemindersSent: number;
  adminWeeklyDigestsSent: number;
  adminDayBeforeDigestsSent: number;
  adminDayOfDigestsSent?: number;
  failures: number;
  visits: Array<{
    whenLabel: string;
    stepTitle: string;
    contactLabel: string;
  }>;
}) {
  const adminUrl = `${SITE_URL}${schoolAdminPath(payload.schoolSlug, "schedule")}?tab=visits`;
  const fields: DiscordEmbedField[] = [
    embedField(
      "School",
      truncate(
        `${payload.schoolName}\n(${payload.schoolSlug})\n${adminUrl}`,
      ),
    ),
    embedField("Parent reminders", String(payload.parentRemindersSent), true),
    embedField("Admin weekly digests", String(payload.adminWeeklyDigestsSent), true),
    embedField(
      "Admin day-before digests",
      String(payload.adminDayBeforeDigestsSent),
      true,
    ),
    embedField(
      "Admin day-of digests",
      String(payload.adminDayOfDigestsSent ?? 0),
      true,
    ),
    embedField("Failures", String(payload.failures), true),
  ];

  const visitLines = payload.visits
    .slice(0, 8)
    .map(
      (visit) =>
        `${visit.whenLabel} — ${visit.stepTitle} (${visit.contactLabel})`,
    );
  if (visitLines.length > 0) {
    fields.push(embedField("Visits", truncate(visitLines.join("\n"))));
  }

  await sendDigestNotificationsDiscordEmbed({
    title: `Scheduled visit reminders — ${payload.schoolName}`,
    color: DISCORD_EMBED_COLORS.ops,
    fields,
  });
}

export async function notifyOutboundEmailSent(
  payload: OutboundEmailDiscordMeta & {
    toAddress: string;
    subject: string;
  },
): Promise<void> {
  const fields: DiscordEmbedField[] = [
    embedField("Channel", truncate(payload.channel), true),
    embedField(
      "Audience",
      OUTBOUND_EMAIL_AUDIENCE_LABELS[payload.audience],
      true,
    ),
    embedField("Email", truncate(payload.toAddress), true),
    embedField("Subject", truncate(payload.subject)),
  ];

  if (payload.organizationName) {
    fields.push(
      schoolField(
        payload.organizationName,
        payload.organizationSlug,
        payload.organizationId,
      ),
    );
  }

  if (payload.surface) {
    fields.push(embedField("Surface", payload.surface, true));
  }

  if (payload.entityType && payload.entityId) {
    fields.push(
      embedField(
        "Entity",
        truncate(`${payload.entityType}\n${formatId(payload.entityId)}`),
        true,
      ),
    );
  }

  const schoolSuffix = payload.organizationName
    ? ` · ${payload.organizationName}`
    : "";

  await sendDigestNotificationsDiscordEmbed({
    title: "📧 Email sent",
    description: truncate(`${payload.subject}${schoolSuffix}`, 200),
    color: DISCORD_EMBED_COLORS.ops,
    fields,
  });
}

export async function notifyOutboundEmailUnsubscribed(payload: {
  email: string;
  source: "link" | "admin";
}): Promise<void> {
  const fields: DiscordEmbedField[] = [
    embedField("Email", truncate(payload.email), true),
    embedField(
      "Source",
      payload.source === "link" ? "Unsubscribe link" : "Platform admin",
      true,
    ),
  ];

  await sendDigestNotificationsDiscordEmbed({
    title: "📭 Outbound email unsubscribe",
    description: truncate(payload.email, 200),
    color: DISCORD_EMBED_COLORS.ops,
    fields,
  });
}
