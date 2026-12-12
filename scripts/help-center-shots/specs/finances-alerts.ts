import type { HelpShotSpec } from "../types";

export const financesAlertsShotSpecs: HelpShotSpec[] = [
  {
    id: "web/finances-revenue-1",
    platform: "web",
    path: "finances/revenue",
    setup: [],
    highlight: '[data-testid="revenue-mix"]',
    needs:
      "Succeeded payments of all three types this month and earlier (Mitchell tuition, three application fees) plus the failed Enrollment deposit, so totals, the mix and Not collected yet all fill in.",
    caption: "Finances · Revenue",
    alt: "The Revenue page with Collected this month and YTD totals, the Where it comes from mix and Not collected yet.",
  },
  {
    id: "web/transactions-follow-up-1",
    platform: "web",
    path: "finances/transactions",
    setup: [],
    highlight: '[data-testid="finances-attention-strip"]',
    needs:
      "The failed $500 Enrollment deposit (bank payment, yesterday) and a few succeeded payments, so the failed-payment note and the ledger both show.",
    caption: "Finances · Transactions",
    alt: "The Transactions page with a note that a payment failed, a View failed button, and the payment ledger below.",
  },
  {
    id: "web/alert-channels-recipients-3",
    platform: "web",
    path: "notifications?channel=applications",
    setup: [],
    highlight: '[data-testid="notification-channel-card"]',
    needs:
      "The Applications channel on with Include org admins on and one additional email, and one other channel (e.g. Program sign-ups) on with no recipients so Action needed shows in the list.",
    caption: "Alerts · Applications",
    alt: "The Alerts page with the channel list and the Applications channel open at Turn it on, Who gets these emails and Add someone.",
  },
];
