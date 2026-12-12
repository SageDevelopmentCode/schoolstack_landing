import type { WebHelpGuideTemplate } from "../types";

/** Bulletin (announcements, community posts) and Photos (school gallery). */
export const bulletinPhotosGuides: WebHelpGuideTemplate[] = [
  /* ---------------------------------------------------------------- */
  /* Bulletin                                                          */
  /* ---------------------------------------------------------------- */
  {
    id: "publish-bulletin-post",
    platform: "web",
    topic: "Bulletin & photos",
    title: "Publish a bulletin post",
    summary: "Post an announcement or flyer to parent and teacher home pages, now or later.",
    keywords: ["bulletin", "announcement", "post", "flyer", "publish", "schedule", "expiry", "notice board"],
    requiredFeatures: {
      admin: { bulletin: true },
      adminPath: { feature: "bulletin" },
    },
    steps: [
      {
        title: "Start a post",
        description: "Open Bulletin and click New post. Add a Title and a Message.",
        action: { label: "Open Bulletin", path: { feature: "bulletin" } },
        shot: "web/publish-bulletin-post-1",
      },
      {
        title: "Attach a flyer",
        description:
          "Under Attach a flyer, drop PDFs or images or click to upload. Attaching saves the post as a draft.",
      },
      {
        title: "Choose who sees it",
        description: "Pick School-wide, Parents, Teachers or Program families. You can pick more than one.",
      },
      {
        title: "Pick when",
        description:
          "Turn on Schedule publish to post it later, and Set expiry to hide it after a date. Otherwise it stays up until you archive it.",
      },
      {
        title: "Publish it",
        description:
          "Click Publish (or Schedule), or Save draft to finish later. Open a post again to Archive or Delete it.",
      },
    ],
  },
  {
    id: "review-family-staff-posts",
    platform: "web",
    topic: "Bulletin & photos",
    title: "Review posts from families and staff",
    summary: "Approve, edit or decline bulletin posts that families and staff send in.",
    keywords: ["bulletin", "review", "approve", "decline", "community post", "pending", "moderation"],
    requiredFeatures: {
      admin: { bulletin: true },
      adminPath: { feature: "bulletin" },
    },
    steps: [
      {
        title: "Open Pending",
        description: "Open Bulletin → Pending to see posts Waiting for review, then click one.",
        action: { label: "Open Pending", path: { feature: "bulletin", query: "view=pending" } },
        shot: "web/review-family-staff-posts-1",
      },
      {
        title: "Edit if needed",
        description:
          "Click Edit before publishing to fix the text, who sees it, or when it goes out and comes down.",
      },
      {
        title: "Approve it",
        description: "Click Approve & publish. It shows with the author's name, and they hear it was approved.",
      },
      {
        title: "Or decline it",
        description: "Click Decline, add a short note for the author, then click Decline post.",
      },
    ],
  },
  {
    id: "bulletin-settings",
    platform: "web",
    topic: "Bulletin & photos",
    title: "Let families and staff send posts",
    summary: "Choose who can send bulletin posts for you to approve, and who gets emailed about them.",
    keywords: ["bulletin", "settings", "community posts", "families", "staff", "submissions", "permissions"],
    requiredFeatures: {
      admin: { bulletin: true },
      adminPath: { feature: "bulletin" },
    },
    steps: [
      {
        title: "Open Bulletin settings",
        description: "Open Bulletin → Settings.",
        action: { label: "Open Bulletin settings", path: { feature: "bulletin", query: "view=settings" } },
        shot: "web/bulletin-settings-1",
      },
      {
        title: "Turn on community posts",
        description:
          "Turn on Families can send posts, Staff can send posts, or both. You approve each post before anyone sees it.",
      },
      {
        title: "Choose who's emailed",
        description:
          "Click Choose who gets emailed about new posts and add people to the Bulletin posts to review alert.",
        action: { label: "Open Alerts", path: { feature: "notifications", query: "channel=bulletin_submissions" } },
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Photos                                                            */
  /* ---------------------------------------------------------------- */
  {
    id: "upload-manage-photos",
    platform: "web",
    topic: "Bulletin & photos",
    title: "Upload and manage school photos",
    summary: "Share photos in the school gallery, grouped by date, and tidy them up later.",
    keywords: ["photos", "gallery", "upload", "pictures", "photo date", "delete photos", "images"],
    requiredFeatures: {
      admin: { photos: true },
      adminPath: { feature: "photos" },
    },
    steps: [
      {
        title: "Upload photos",
        description:
          "Open Photos and click Upload photos. Pick the day the photos were taken, then drop or choose your photos.",
        action: { label: "Open Photos", path: { feature: "photos" } },
        shot: "web/upload-manage-photos-1",
      },
      {
        title: "Send them up",
        description: "Click Upload … photos. Families and staff can see them in the gallery right away.",
      },
      {
        title: "Change a photo's date",
        description: "Open a photo's actions, click Change date, pick the Photo date, then click Move to.",
      },
      {
        title: "Delete photos",
        description: "Click Select, tap the photos (or Select day), then click Delete selected.",
      },
    ],
  },
  {
    id: "photo-permissions",
    platform: "web",
    topic: "Bulletin & photos",
    title: "Check photo permissions before sharing",
    summary: "See which students families have said can or can't appear in photos.",
    keywords: ["photo permissions", "consent", "media release", "privacy", "photos", "students"],
    requiredFeatures: {
      admin: { photos: true },
      adminPath: { feature: "photos" },
    },
    steps: [
      {
        title: "Open Photo permissions",
        description: "Open Photos and click Photo permissions.",
        action: { label: "Open Photos", path: { feature: "photos" } },
      },
      {
        title: "Filter the list",
        description:
          "Pick OK to share, Limited, No photos or Not answered, or search for a student or program.",
      },
      {
        title: "Know where it comes from",
        description: "Answers come from enrollment and from parents' updates. They can't be changed here.",
      },
    ],
  },
];
