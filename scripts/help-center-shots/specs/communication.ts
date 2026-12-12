import type { HelpShotSpec } from "../types";

export const communicationShotSpecs: HelpShotSpec[] = [
  {
    id: "web/start-message-bulk-message-3",
    platform: "web",
    path: "messages",
    setup: ["Click Bulk message"],
    highlight: '[data-testid="admin-broadcast-dialog"]',
    needs:
      "Enrolled families with parent logins in both programs (Little Learners, Lower School) and the Explorers class, so Program, Class / group, Grade and Individual parents all list options.",
    caption: "Communication · Messages · Bulk message",
    alt: "The Bulk message dialog on the Choose recipients step, with Program, Class / group, Grade and Individual parents lists.",
  },
  {
    id: "web/write-publish-newsletter-4",
    platform: "web",
    path: "my_school/newsletters",
    setup: ["Click Continue editing", "Click Review & publish"],
    highlight: '[data-testid="newsletter-publish-confirm"]',
    needs:
      "The draft newsletter “Gratitude week” with a title, week, welcome note, a date and photos, so the checklist is all done and Publish newsletter is enabled.",
    caption: "Communication · Newsletters · Review & publish",
    alt: "The newsletter Review & publish step with a finished checklist, the Notify families switch and the Publish newsletter button.",
  },
  {
    id: "web/reuse-restore-newsletter-1",
    platform: "web",
    path: "my_school/newsletters",
    setup: ["Click New newsletter"],
    highlight: '[data-testid="newsletter-new-edition-dialog"]',
    needs:
      "At least one existing newsletter (the published “A week of small discoveries”), so the dialog shows the Keep reminders and Keep dates options.",
    caption: "Communication · Newsletters · New newsletter",
    alt: "The New newsletter dialog with Week beginning and the Keep reminders marked “Reuse next week” and Keep dates options ticked.",
  },
  {
    id: "web/create-committee-workspace-2",
    platform: "web",
    path: "committees",
    setup: ["Click New committee"],
    highlight: '[data-testid="committee-create-dialog"]',
    needs: "At least one committee already (Garden Crew), so the header shows the New committee button.",
    caption: "Communication · Committees · New committee",
    alt: "The New committee dialog on its first step, listing committee templates to choose from.",
  },
  {
    id: "web/committee-join-requests-1",
    platform: "web",
    path: "committees",
    setup: [],
    highlight: '[data-testid="committee-join-requests"]',
    needs:
      "A pending join request (the Park family asking to join Family Events Committee) and at least one duty role on that committee, so Access level and Duty role both show.",
    caption: "Communication · Committees · Join requests",
    alt: "The committees overview with a pending join request showing Access level, Duty role, Approve and Decline.",
  },
  {
    id: "web/committee-tasks-events-resources-2",
    platform: "web",
    path: "committees",
    setup: ["Click Garden Crew", "Click Tasks"],
    highlight: '[data-testid="committee-tasks-garden"]',
    needs: "Garden Crew tasks in every lane (Open, Claimed, In Progress, Done) with assignees and due dates.",
    caption: "Communication · Committees · Tasks",
    alt: "A committee's Tasks board with tasks in Open, Claimed, In Progress and Done lanes and an Add task button.",
  },
];
