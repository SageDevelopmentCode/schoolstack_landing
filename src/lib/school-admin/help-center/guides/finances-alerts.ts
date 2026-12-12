import type { WebHelpGuideTemplate } from "../types";

/** Finances (Revenue, Transactions) and Alerts (admin feature "notifications"). */
export const financesAlertsGuides: WebHelpGuideTemplate[] = [
  /* ---------------------------------------------------------------- */
  /* Finances                                                          */
  /* ---------------------------------------------------------------- */
  {
    id: "finances-revenue",
    platform: "web",
    topic: "Finances",
    title: "See what you've collected",
    summary: "Check how much families have paid this month and this year, and where it comes from.",
    keywords: ["revenue", "finances", "collected", "payments", "tuition", "application fees", "income"],
    requiredFeatures: {
      admin: { finances: true },
      adminPath: { feature: "finances", subtab: "revenue" },
    },
    steps: [
      {
        title: "Open Revenue",
        description: "Open Finances → Revenue to see Collected this month, Collected YTD and your fee totals.",
        action: { label: "Open Revenue", path: { feature: "finances", subtab: "revenue" } },
        shot: "web/finances-revenue-1",
      },
      {
        title: "See where it comes from",
        description:
          "Under Where it comes from, click Application fees, Enrollment fees or Tuition to show those payments in the ledger.",
      },
      {
        title: "Check what's not collected",
        description:
          "Not collected yet counts Pending, Failed and Refunded payments. Click Follow up to work through them on Transactions.",
      },
      {
        title: "Open a payment",
        description: "Click any payment in the Payment ledger to see who paid, how, and its status.",
      },
    ],
  },
  {
    id: "transactions-follow-up",
    platform: "web",
    topic: "Finances",
    title: "Follow up on failed payments",
    summary: "Find payments that failed or are still pending, see what happened, and open the family's application.",
    keywords: ["transactions", "failed payment", "pending", "follow up", "refund", "payments", "stripe"],
    requiredFeatures: {
      admin: { finances: true },
      adminPath: { feature: "finances", subtab: "transactions" },
    },
    steps: [
      {
        title: "Open Transactions",
        description: "Open Finances → Transactions. A note at the top tells you when payments failed.",
        action: { label: "Open Transactions", path: { feature: "finances", subtab: "transactions" } },
        shot: "web/transactions-follow-up-1",
      },
      {
        title: "Show failed payments",
        description:
          "Click View failed, or filter by Failed, Pending or Refunded and by Application fee, Enrollment or Tuition.",
      },
      {
        title: "See what happened",
        description:
          "Click a payment to open its details. Click Open application to reach that family's application.",
      },
      {
        title: "Dismiss the note",
        description:
          "Click Dismiss to hide the failed-payments note on this device until those payments clear.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Alerts                                                            */
  /* ---------------------------------------------------------------- */
  {
    id: "alert-channels-recipients",
    platform: "web",
    topic: "Alerts",
    title: "Choose who gets email alerts",
    summary: "Turn on emails for applications, payments, visits and more, and choose who gets each one.",
    keywords: ["alerts", "notifications", "email", "recipients", "applications", "payments", "visits"],
    requiredFeatures: {
      admin: { notifications: true },
      adminPath: { feature: "notifications" },
    },
    steps: [
      {
        title: "Open Alerts",
        description:
          "Open Alerts. What we email about lists Applications, Payments received, Visits & scheduling and more.",
        action: { label: "Open Alerts", path: { feature: "notifications" } },
      },
      {
        title: "Pick a channel",
        description: "Click a channel. Action needed means it's on but no one gets the emails yet.",
      },
      {
        title: "Turn it on",
        description:
          "Under Turn it on, switch the channel on. Keep Include org admins on to email every org admin.",
        shot: "web/alert-channels-recipients-3",
      },
      {
        title: "Add someone",
        description:
          "Under Add someone, type an email and click Add email. You can add up to 10 extra addresses.",
      },
    ],
  },
  {
    id: "parent-reminders",
    platform: "web",
    topic: "Alerts",
    title: "Remind families to finish applications",
    summary: "Email families who started an application or enrollment but haven't finished it.",
    keywords: ["parent reminders", "unfinished application", "enrollment", "reminder email", "follow up", "families"],
    requiredFeatures: {
      admin: { notifications: true },
      adminPath: { feature: "notifications" },
    },
    steps: [
      {
        title: "Open Alerts",
        description: "Open Alerts and find Parent reminders.",
        action: { label: "Open Alerts", path: { feature: "notifications" } },
      },
      {
        title: "Turn on reminders",
        description: "Turn on Email families with unfinished applications or enrollment.",
      },
      {
        title: "Know when they're sent",
        description:
          "Families get up to two reminders: after 72 hours of no activity, then 7 days later. The school contact in them comes from your Applications alert.",
      },
    ],
  },
];
