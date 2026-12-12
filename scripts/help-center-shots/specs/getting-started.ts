import type { HelpShotSpec } from "../types";

export const gettingStartedShotSpecs: HelpShotSpec[] = [
  {
    id: "web/create-programs-1",
    platform: "web",
    path: "admissions/programs",
    setup: [],
    highlight: "[data-testid=programs-new]",
    needs: "The seeded programs (Little Learners, Lower School)",
    caption: "Admissions · Programs",
    alt: "The Programs page with the list of programs and the New program button at the top right.",
  },
  {
    id: "web/tour-dashboard-1",
    platform: "web",
    path: "dashboard",
    setup: [],
    highlight: "[data-testid=dashboard-tab-nav]",
    needs: "A few submitted applications and today's attendance so Today's focus and the key numbers are filled in",
    caption: "Dashboard · Today",
    alt: "The admin Dashboard with the Today, Journey, Activity and Guides tabs and the refresh button in the header.",
  },
  {
    id: "web/get-help-1",
    platform: "web",
    path: "dashboard",
    setup: ["Click Need help? at the bottom of the sidebar"],
    highlight: "[data-testid=admin-support-dialog]",
    caption: "Sidebar · Need help?",
    alt: "The Get help dialog with the View how-to guides link, the topic choices, a description box and a screenshot drop area.",
  },
];
