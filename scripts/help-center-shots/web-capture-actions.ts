import type { HelpShotCapture } from "./types";

/**
 * Scripted clicks for web shots whose spec `setup` needs interaction (Playwright selectors).
 * Kept apart from the specs so the plain-English setup stays readable.
 */
export const WEB_CAPTURE_ACTIONS: Record<string, HelpShotCapture> = {
  "web/get-help-1": { actions: [{ click: 'role=button[name=/Need help/]' }, { waitFor: '[role=dialog]' }] },
  "web/program-family-portal-2": {
    actions: [{ click: 'text=Little Learners' }, { click: '[data-testid=program-editor-tab-portal]' }],
  },
  "web/build-publish-apply-form-2": {
    actions: [{ click: '[data-testid=flow-program-card]:has-text("Little Learners") >> text=Apply to Your School' }, { wait: 2500 }],
  },
  "web/reorder-reuse-steps-1": {
    actions: [
      { click: '[data-testid=flow-program-card]:has-text("Little Learners") >> text=Apply to Your School' },
      { wait: 2500 },
      { click: 'role=button[name=/Questions/]' },
      { wait: 1200 },
    ],
  },
  "web/configure-application-fee-2": {
    actions: [
      { click: '[data-testid=flow-program-card]:has-text("Little Learners") >> text=Apply to Your School' },
      { wait: 2500 },
      { click: 'role=button[name=/Fees & agreements/]' },
      { wait: 1200 },
    ],
  },
  "web/add-post-submit-steps-3": {
    actions: [{ click: '[data-testid=flow-program-card]:has-text("Lower School") >> text=/Post-submit steps/i' }, { wait: 2500 }],
  },
  "web/checklist-from-template-2": {
    actions: [
      { click: '[data-testid=flow-program-card]:has-text("Little Learners") >> text=/Little Learners enrollment/i' },
      { wait: 2500 },
      { click: 'role=button[name=/Add item/]' },
      { wait: 800 },
    ],
  },
  "web/see-started-applications-1": { actions: [{ click: 'role=button[name=/In progress/]' }, { wait: 1200 }] },
  "web/accept-decline-application-2": { actions: [{ click: 'text=Theo Nguyen' }, { wait: 2000 }] },
  "web/start-enrollment-3": {
    actions: [{ click: 'text=Ada Okafor' }, { wait: 2000 }, { click: 'role=button[name=/Start enrollment/]' }, { wait: 1500 }],
  },
  "web/mark-enrolled-3": {
    actions: [{ click: 'text=Owen Park' }, { wait: 2000 }, { click: 'role=button[name=/Mark as enrolled/]' }, { wait: 1200 }],
  },
  "web/add-second-parent-2": {
    actions: [{ click: 'text=Theo Nguyen' }, { wait: 2000 }, { click: 'role=tab[name=/Family portal access/]' }, { wait: 1500 }],
  },
  "web/student-profile-classrooms-2": { actions: [{ click: 'text=Emma Mitchell' }, { wait: 1500 }] },
  "web/upload-student-document-2": { actions: [{ click: 'role=button[name=/Upload document/]' }, { wait: 1200 }] },
  "web/take-attendance-pickup-4": {
    actions: [{ click: '[data-testid=attendance-board] >> role=button[name=/Record Pickup/i]' }, { wait: 1500 }],
  },
  "web/add-staff-portal-access-2": {
    actions: [{ click: 'text=Maya Rivera' }, { wait: 1200 }, { click: 'role=tab[name=/Portal access/]' }, { wait: 1000 }],
  },
  "web/create-classroom-roster-2": { actions: [{ click: 'text=Little Learners' }, { wait: 1200 }] },
  "web/create-send-family-form-2": { actions: [{ click: 'role=button[name=/Create form/]' }, { wait: 1200 }] },
  "web/setup-tuition-rate-plan-2": { actions: [{ click: 'role=button[name=/New rate plan|Add tuition rate/]' }, { wait: 1500 }] },
  "web/manage-tuition-assignments-2": { actions: [{ click: 'text=Mitchell Family' }, { wait: 1800 }] },
  "web/apply-family-tuition-discount-3": {
    actions: [{ click: 'text=Mitchell Family' }, { wait: 1800 }, { click: 'role=button[name=/Adjust tuition/]' }, { wait: 1200 }],
  },
  "web/send-tuition-invoice-2": {
    actions: [{ click: 'text=Mitchell Family' }, { wait: 1800 }, { click: 'role=tab[name=/Schedule/]' }, { wait: 1200 }],
  },
  "web/rate-catalog-fees-3": {
    actions: [{ click: 'text=/Little Learners 20/' }, { wait: 1500 }, { click: 'role=tab[name=/Payment options/]' }, { wait: 1000 }],
  },
  "web/start-message-bulk-message-3": { actions: [{ click: 'role=button[name=/Bulk message/]' }, { wait: 1200 }] },
  "web/write-publish-newsletter-4": {
    actions: [{ click: 'role=button[name=/Continue editing/]' }, { wait: 2500 }, { click: 'role=button[name=/Review & publish/]' }, { wait: 1500 }],
  },
  "web/reuse-restore-newsletter-1": { actions: [{ click: 'role=button[name=/New newsletter/]' }, { wait: 1200 }] },
  "web/create-committee-workspace-2": { actions: [{ click: 'role=button[name=/New committee/]' }, { wait: 1200 }] },
  "web/committee-tasks-events-resources-2": {
    actions: [{ click: 'text=Garden Crew' }, { wait: 2500 }, { click: 'role=tab[name=/Tasks/]' }, { wait: 1500 }],
  },
  "web/set-tour-interview-availability-2": { actions: [{ wait: 1500 }] },
  "web/set-shadow-day-availability-2": {
    // The seed opens Tuesdays and Thursdays next month; step there and pick the first open one.
    actions: [{ wait: 1500 }, { click: 'role=button[name="Next month"]' }, { wait: 800 }, { click: '[data-testid=schedule-calendar] >> role=button[name="5" s]' }, { wait: 1000 }],
  },
  "web/book-visit-for-family-1": { actions: [{ click: 'role=button[name=/Book for a family/]' }, { wait: 1500 }] },
  "web/publish-bulletin-post-1": {
    actions: [{ click: 'role=button[name=/New post/]' }, { wait: 1200 }, { fill: 'input[name=title], [aria-label=Title], #bulletin-title', value: "Winter art showcase" }],
  },
  "web/upload-manage-photos-1": { actions: [{ click: 'role=button[name=/Upload photos/]' }, { wait: 1200 }] },
};
