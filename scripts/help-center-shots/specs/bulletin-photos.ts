import type { HelpShotSpec } from "../types";

export const bulletinPhotosShotSpecs: HelpShotSpec[] = [
  {
    id: "web/publish-bulletin-post-1",
    platform: "web",
    path: "bulletin",
    setup: ["Click New post", "Type “Winter art showcase” in Title"],
    highlight: '[data-testid="bulletin-publish-summary"]',
    needs: "Bulletin turned on for Your School (the features seed does this) and both programs, so Program families can list them.",
    caption: "Bulletin · New post",
    alt: "The new bulletin post editor with Title, Message, Attach a flyer, Choose who sees it and Pick when.",
  },
  {
    id: "web/review-family-staff-posts-1",
    platform: "web",
    path: "bulletin?view=pending",
    setup: [],
    highlight: '[data-testid="bulletin-tab-pending"]',
    needs:
      "Families can send posts turned on, and one or two community posts waiting for review from a parent (e.g. Sarah Mitchell: “Lost mitten found by the gate”).",
    caption: "Bulletin · Pending",
    alt: "The Bulletin Pending tab with community posts waiting for review and a Review button for the one waiting longest.",
  },
  {
    id: "web/bulletin-settings-1",
    platform: "web",
    path: "bulletin?view=settings",
    setup: [],
    highlight: '[data-testid="bulletin-setting-families"]',
    needs: "Families can send posts on and Staff can send posts off, so both switch states show.",
    caption: "Bulletin · Settings",
    alt: "Bulletin settings with the Families can send posts and Staff can send posts switches and How community posts work.",
  },
  {
    id: "web/upload-manage-photos-1",
    platform: "web",
    path: "photos",
    setup: ["Click Upload photos"],
    highlight: '[data-testid="admin-gallery-dropzone"]',
    needs: "The 12 seeded gallery photos over 3 days, so the gallery behind the upload panel isn't empty.",
    caption: "Photos · Upload photos",
    alt: "The Upload photos panel with Pick the day, the Add photos drop zone and the Upload step.",
  },
];
