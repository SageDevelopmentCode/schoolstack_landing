import type { HelpGuideRequirements, MobileHelpGuideTemplate } from "../types";

/**
 * How-to guides for the school-admin screens of the MudKitchen mobile app (apps/mobile). Labels
 * are copied from the app's code. Requirements mirror the matching web admin feature so a guide
 * hides when the school has that feature off.
 */

const ADMISSIONS: HelpGuideRequirements = {
  admin: { admissions: true },
  adminPath: { feature: "admissions", subtab: "submissions" },
};
const STUDENTS: HelpGuideRequirements = {
  admin: { my_school: true },
  adminPath: { feature: "my_school", subtab: "students" },
};
const MESSAGES: HelpGuideRequirements = {
  admin: { messages: true },
  adminPath: { feature: "messages" },
};
const STAFF: HelpGuideRequirements = {
  admin: { my_school: true },
  adminPath: { feature: "my_school", subtab: "staff" },
};

export const mobileGuides: MobileHelpGuideTemplate[] = [
  // ---------------------------------------------------------------- Get the app
  {
    id: "mobile-get-app",
    platform: "mobile",
    topic: "Get the app",
    title: "Get the MudKitchen app",
    summary: "Install MudKitchen on your iPhone, or ask for the Android link.",
    keywords: ["app", "download", "iphone", "android", "app store", "install", "mobile"],
    steps: [
      {
        title: "Download it on iPhone",
        description: "Get MudKitchen from the App Store. It's the same app families and staff use.",
        action: {
          label: "Open the App Store",
          href: "https://apps.apple.com/us/app/mudkitchen/id6815495426",
        },
      },
      {
        title: "On Android, ask for the link",
        description:
          "Google Play isn't live yet. Leave your name and email on the download page and we'll email you the link.",
        action: { label: "Get the Android link", href: "/download" },
      },
      {
        title: "Open the app and sign in",
        description: "Tap Log in to continue and use the email you use for the admin portal.",
      },
    ],
  },
  {
    id: "mobile-sign-in",
    platform: "mobile",
    topic: "Get the app",
    title: "Sign in with an email code",
    summary: "Sign in to your school's admin portal on your phone with a one-time code.",
    keywords: ["sign in", "log in", "code", "password", "app", "phone", "mobile"],
    steps: [
      {
        title: "Tap Log in to continue",
        description: "It's on the first screen when you open the app.",
      },
      {
        title: "Enter your email",
        description:
          "Type the email you use with your school, then tap Send verification code. Don't tap Admin login: that's for MudKitchen staff.",
        shot: "mobile/mobile-sign-in-2",
      },
      {
        title: "Type the 6-digit code",
        description:
          "Copy the code from your email and tap Continue. No email after a minute? Check spam or tap Resend code.",
      },
      {
        title: "Choose your school",
        description:
          "If you work with more than one school, search with Search schools… and tap yours.",
      },
      {
        title: "Prefer a password?",
        description: "Tap Use password on the email screen to sign in with your email and password instead.",
      },
    ],
  },
  {
    id: "mobile-switch-school-portal",
    platform: "mobile",
    topic: "Get the app",
    title: "Switch school, portal or sign out",
    summary: "Move between schools or portals, or sign out, from the More menu.",
    keywords: ["switch school", "portal", "sign out", "account", "staff portal", "app", "mobile"],
    steps: [
      {
        title: "Open More",
        description: "Tap More in the tab bar. Your name and email are at the bottom.",
      },
      {
        title: "Switch to another school",
        description: "Tap Switch school, then pick the school to open. It only shows when you have more than one.",
      },
      {
        title: "Switch to your other portal",
        description:
          "If you're also staff or a parent here, tap the Account tab and pick that portal. You can also tap your photo on the Dashboard.",
      },
      {
        title: "Sign out",
        description: "Tap Sign out at the bottom of the More menu.",
      },
    ],
  },

  // ---------------------------------------------------------------- Dashboard
  {
    id: "mobile-dashboard",
    platform: "mobile",
    topic: "Dashboard",
    title: "Find your way around the Dashboard",
    summary: "See what needs you today, take quick actions and check recent activity.",
    keywords: ["dashboard", "home", "today", "work queue", "activity", "app", "mobile"],
    steps: [
      {
        title: "Start at the top card",
        description:
          "It lists the things that need your attention, most urgent first. Tap a row to open it.",
        shot: "mobile/mobile-dashboard-1",
      },
      {
        title: "Switch to Attendance",
        description: "Tap Attendance at the top to take today's roll call without leaving the Dashboard.",
      },
      {
        title: "Use Keep moving",
        description:
          "Tap Review submissions or Send school update, or tap Copy on Copy application link to share it with families.",
      },
      {
        title: "Check recent school activity",
        description:
          "Recent school activity shows the latest changes. Tap View all, or the bell at the top, to see everything.",
      },
    ],
  },
  {
    id: "mobile-get-help",
    platform: "mobile",
    topic: "Dashboard",
    title: "Ask MudKitchen for help",
    summary: "Send the MudKitchen team a question or a problem from the app.",
    keywords: ["help", "support", "question", "bug", "contact", "app", "mobile"],
    steps: [
      {
        title: "Scroll to Need help?",
        description: "It's the last card on the Dashboard. Tap Get help.",
      },
      {
        title: "Describe what's going on",
        description:
          "Pick a topic and say what you were trying to do. Tap to upload files to add screenshots.",
        shot: "mobile/mobile-get-help-2",
      },
      {
        title: "Tap Submit request",
        description: "We'll follow up at your email address.",
      },
    ],
  },
  {
    id: "mobile-web-only",
    platform: "mobile",
    topic: "Dashboard",
    title: "When a task opens on the web",
    summary: "Some admin tasks are only on the web portal, and the app tells you when you reach one.",
    keywords: ["web portal", "open on web", "setup", "programs", "enrollment", "app", "mobile"],
    steps: [
      {
        title: "See the notice",
        description:
          "When you tap something the app can't do yet, you'll see This opens on the web portal. Tap Open on web to finish it in your browser.",
      },
      {
        title: "Finish setup on the web",
        description:
          "Go-live setup steps under Setup progress, like programs, payments and your application form, are done on the web.",
      },
      {
        title: "Start enrollment on the web",
        description:
          "If a program has an enrollment checklist, tap Start enrollment on the web to choose checklist variants.",
      },
      {
        title: "Know what else stays on the web",
        description:
          "Programs, Edit application form and Choose who gets emailed for the bulletin open on the web. The app updates once you save there.",
      },
    ],
  },

  // ---------------------------------------------------------------- Admissions
  {
    id: "mobile-review-application",
    platform: "mobile",
    topic: "Admissions",
    title: "Review an application",
    summary: "Open an application, read it, and accept, decline or move it along.",
    keywords: ["application", "review", "accept", "decline", "admissions", "app", "phone"],
    requiredFeatures: ADMISSIONS,
    steps: [
      {
        title: "Open Admissions",
        description:
          "Tap Admissions in the tab bar. Tap a tile like Ready to review, or a chip like Applying, to filter the list.",
        shot: "mobile/mobile-review-application-1",
      },
      {
        title: "Open the application",
        description:
          "Tap a family. Use Overview, Application form, History and Payments to see everything they sent.",
      },
      {
        title: "Make a decision",
        description:
          "Under Decision, tap Mark under review, Accept or Decline. Decline and Withdraw ask you to confirm first.",
        shot: "mobile/mobile-review-application-3",
      },
    ],
  },
  {
    id: "mobile-mark-enrolled",
    platform: "mobile",
    topic: "Admissions",
    title: "Mark a student enrolled",
    summary: "Finish enrollment for an accepted family from the app.",
    keywords: ["enroll", "enrolled", "enrollment", "accepted", "checklist", "app", "phone"],
    requiredFeatures: ADMISSIONS,
    steps: [
      {
        title: "Open the application",
        description: "In Admissions, tap the Enrolling chip and tap the family.",
      },
      {
        title: "Tap Mark enrolled",
        description:
          "It's on the Enrollment card once the checklist is done. The student moves to your Students list.",
        shot: "mobile/mobile-mark-enrolled-2",
      },
      {
        title: "No button? Start on the web",
        description:
          "Accepted families with an enrollment checklist show Start enrollment on the web instead.",
      },
    ],
  },

  // ---------------------------------------------------------------- Students
  {
    id: "mobile-student-classrooms",
    platform: "mobile",
    topic: "Students",
    title: "Put a student in a classroom",
    summary: "Assign or change a student's classroom from your phone.",
    keywords: ["students", "classroom", "assign", "unassigned", "roster", "app", "mobile"],
    requiredFeatures: STUDENTS,
    steps: [
      {
        title: "Find the student",
        description:
          "Tap Students in the tab bar. Tap Show unassigned to see who still needs a classroom.",
      },
      {
        title: "Tap their classroom",
        description:
          "Tap the classroom chip on their row, or open them and tap Assign or Change on the Classrooms card.",
        shot: "mobile/mobile-student-classrooms-2",
      },
      {
        title: "Pick and save",
        description: "Tick one or more classrooms in Assign classrooms and tap Save.",
      },
    ],
  },
  {
    id: "mobile-student-health",
    platform: "mobile",
    topic: "Students",
    title: "Add a student's health info",
    summary: "Record allergies, medications and health updates for a student.",
    keywords: ["health", "allergy", "medication", "students", "medical", "app", "mobile"],
    requiredFeatures: STUDENTS,
    steps: [
      {
        title: "Open the Health tab",
        description: "Tap Students, tap the student, then tap Health.",
        shot: "mobile/mobile-student-health-1",
      },
      {
        title: "Add an item",
        description: "Tap Add allergy, Add medication or Add health update, fill it in and tap Save.",
      },
      {
        title: "Edit or remove it later",
        description: "Tap Edit or Delete on any item. Delete asks you to confirm first.",
      },
    ],
  },

  // ---------------------------------------------------------------- Messages
  {
    id: "mobile-new-conversation",
    platform: "mobile",
    topic: "Messages",
    title: "Start a conversation",
    summary: "Message one parent or staff member, or start a group.",
    keywords: ["message", "chat", "group", "parents", "staff", "app", "phone"],
    requiredFeatures: MESSAGES,
    steps: [
      {
        title: "Tap New",
        description: "Open Messages in the tab bar and tap New, then New conversation.",
      },
      {
        title: "Pick who to message",
        description:
          "Search or filter by Parents or Staff, then tap a person to open a private chat.",
        shot: "mobile/mobile-new-conversation-2",
      },
      {
        title: "Or start a group",
        description:
          "Tick the boxes next to several people, add a group name if you like, and tap Start group.",
      },
    ],
  },
  {
    id: "mobile-bulk-message",
    platform: "mobile",
    topic: "Messages",
    title: "Send a bulk message to parents",
    summary: "Send one message to many parents, delivered to each family privately.",
    keywords: ["bulk message", "broadcast", "parents", "announcement", "program", "app", "mobile"],
    requiredFeatures: MESSAGES,
    steps: [
      {
        title: "Open Bulk message",
        description: "In Messages, tap New, then Bulk message.",
      },
      {
        title: "Choose recipients",
        description:
          "Pick a program, class, grade or individual parents, then tap Continue. You can reach up to 200 parents at once.",
        shot: "mobile/mobile-bulk-message-2",
      },
      {
        title: "Write and send",
        description:
          "Write your message and tap Send to. For more than 10 parents, tap Send messages to confirm.",
      },
      {
        title: "Replies come to you",
        description: "Each parent gets it in their own thread with the school office, so replies stay private.",
      },
    ],
  },
  {
    id: "mobile-attach-edit-delete",
    platform: "mobile",
    topic: "Messages",
    title: "Attach files, edit or delete",
    summary: "Send photos and files, or fix and remove messages you sent.",
    keywords: ["attach", "photo", "file", "edit message", "delete message", "app", "phone"],
    requiredFeatures: MESSAGES,
    steps: [
      {
        title: "Attach a photo or file",
        description:
          "In a conversation, tap the paperclip, then Photo Library or Choose File. You can add up to 5.",
      },
      {
        title: "Hold a message to change it",
        description: "Press and hold a text message you sent, then tap Edit or Delete.",
      },
      {
        title: "Edit it",
        description: "The text goes back in the box. Fix it and send. It shows (Edited).",
      },
      {
        title: "Or delete it",
        description:
          "Tap Delete message to confirm. Everyone sees Message deleted, and it can't be undone.",
      },
    ],
  },

  // ---------------------------------------------------------------- Attendance & staff
  {
    id: "mobile-attendance-pickup",
    platform: "mobile",
    topic: "Attendance & staff",
    title: "Take attendance and log pickups",
    summary: "Mark students present or absent and record who picked them up.",
    keywords: ["attendance", "roll call", "present", "absent", "pickup", "app", "phone"],
    requiredFeatures: {
      admin: { my_school: true },
      adminPath: { feature: "my_school", subtab: "attendance" },
    },
    steps: [
      {
        title: "Open Attendance",
        description:
          "Tap More, then Attendance. Use the Not marked chip to see who's left.",
        shot: "mobile/mobile-attendance-pickup-1",
      },
      {
        title: "Mark students present",
        description:
          "Tap Mark Present on a row. To mark someone absent, tap their name, then Absent.",
      },
      {
        title: "Record a pickup",
        description:
          "Tap Pickup on a present student, choose who picked them up, and tap Confirm pickup.",
        shot: "mobile/mobile-attendance-pickup-3",
      },
      {
        title: "Check another day",
        description: "Use the arrows to move between days. Tap Jump to today to come back.",
      },
    ],
  },
  {
    id: "mobile-staff-hours",
    platform: "mobile",
    topic: "Attendance & staff",
    title: "Check staff hours",
    summary: "See who's clocked in, total hours and review hour adjustments.",
    keywords: ["staff hours", "timesheet", "clock in", "hours", "adjustment", "app", "mobile"],
    requiredFeatures: {
      admin: { my_school: true },
      adminPath: { feature: "my_school", subtab: "staff_hours" },
    },
    steps: [
      {
        title: "See who's in now",
        description: "Tap More, then Staff hours. Live shows who's clocked in and today's sessions.",
        shot: "mobile/mobile-staff-hours-1",
      },
      {
        title: "Total hours for a range",
        description: "Tap Summary, pick From and To dates and a staff member, then tap Apply.",
      },
      {
        title: "Review adjustments",
        description: "Tap Requests and tap Approve or Deny on each pending change.",
        shot: "mobile/mobile-staff-hours-3",
      },
      {
        title: "Choose if changes need approval",
        description: "In Settings, turn Require approval for hour adjustments on or off.",
      },
    ],
  },
  {
    id: "mobile-add-staff",
    platform: "mobile",
    topic: "Attendance & staff",
    title: "Add a staff member",
    summary: "Add a teacher or staff member so they can sign in to the staff portal.",
    keywords: ["staff", "teacher", "add staff", "invite", "team", "app", "mobile"],
    requiredFeatures: STAFF,
    steps: [
      {
        title: "Open Staff",
        description: "Tap More, then Staff, then Add.",
      },
      {
        title: "Fill in their details",
        description:
          "Enter their name, email and job title, and pick Teacher or Staff as their portal role.",
      },
      {
        title: "Tap Add staff",
        description:
          "They can sign in with a one-time code sent to their email. Assign learners and classrooms next.",
      },
    ],
  },
  {
    id: "mobile-staff-access-learners",
    platform: "mobile",
    topic: "Attendance & staff",
    title: "Manage staff access and learners",
    summary: "Share a sign-in link, turn portal access off or on, and assign students.",
    keywords: ["staff", "portal access", "sign-in link", "deactivate", "assign student", "app", "mobile"],
    requiredFeatures: STAFF,
    steps: [
      {
        title: "Open the staff member",
        description: "Tap More, then Staff, then tap the person.",
      },
      {
        title: "Share their sign-in link",
        description: "Tap the Portal access tab, then Copy next to the sign-in link and send it to them.",
        shot: "mobile/mobile-staff-access-learners-2",
      },
      {
        title: "Turn access off or on",
        description:
          "Tap Deactivate portal access to stop them signing in. Tap Reactivate portal access to restore it.",
      },
      {
        title: "Assign students",
        description: "On Learners & groups, tap Assign student, tick the students and tap Assign.",
      },
    ],
  },
  {
    id: "mobile-classrooms",
    platform: "mobile",
    topic: "Attendance & staff",
    title: "Set up a classroom",
    summary: "Add a classroom, then give it staff and students.",
    keywords: ["classrooms", "lead teacher", "roster", "add classroom", "app", "mobile"],
    requiredFeatures: {
      admin: { my_school: true },
      adminPath: { feature: "my_school", subtab: "classrooms" },
    },
    steps: [
      {
        title: "Add a classroom",
        description: "Tap More, then Classrooms, then Add. Name it, pick a program and tap Add classroom.",
      },
      {
        title: "Assign staff",
        description: "Open the classroom, tap Assign staff, choose Lead teacher or Assistant and tap Assign.",
      },
      {
        title: "Add students",
        description: "Tap Add students, tick who belongs here and tap Add.",
      },
      {
        title: "Change it later",
        description: "Tap Edit classroom to rename it or mark it Full or Inactive.",
      },
    ],
  },

  // ---------------------------------------------------------------- More
  {
    id: "mobile-schedule-events-slots",
    platform: "mobile",
    topic: "More",
    title: "Add events and open visit times",
    summary: "Add school events and open tour and shadow day times for families.",
    keywords: ["schedule", "events", "tours", "shadow day", "calendar", "app", "mobile"],
    requiredFeatures: {
      admin: { schedule: true },
      adminPath: { feature: "schedule", tab: "events" },
    },
    steps: [
      {
        title: "Open Schedule",
        description: "Tap More, then Schedule. Use Overview, Events, Tours, Shadow and Visits at the top.",
      },
      {
        title: "Add an event",
        description: "On Events, tap a day, then Add. Fill in the details and tap Save.",
      },
      {
        title: "Open tour times",
        description:
          "On Tours, tap a day, then tap a 30-minute time to open or close it. Booked times can't change.",
        shot: "mobile/mobile-schedule-events-slots-3",
      },
      {
        title: "Open shadow days",
        description:
          "On Shadow, tap a day, then tap Closed — tap to open. If your school uses grade slots, use Add slot and Remove instead.",
      },
      {
        title: "See who's booked",
        description: "Tap Visits to see every tour, interview and shadow visit.",
      },
    ],
  },
  {
    id: "mobile-bulletin-post-review",
    platform: "mobile",
    topic: "More",
    title: "Post and review bulletin posts",
    summary: "Publish a bulletin post and approve or decline posts from families and staff.",
    keywords: ["bulletin", "announcement", "flyer", "post", "review", "approve", "app", "mobile"],
    requiredFeatures: {
      admin: { bulletin: true },
      adminPath: { feature: "bulletin" },
    },
    steps: [
      {
        title: "Write a post",
        description: "Tap More, then Bulletin, then New. Add a title, message and files.",
      },
      {
        title: "Choose who sees it and publish",
        description: "Pick who sees it, then tap Publish, or Save draft to finish later.",
      },
      {
        title: "Open a post to review",
        description: "Tap Pending, then Review on the post that's waited longest.",
      },
      {
        title: "Approve or decline",
        description:
          "Tap Approve & publish. Or tap Decline, add a note for the author and tap Decline post.",
        shot: "mobile/mobile-bulletin-post-review-4",
      },
    ],
  },
  {
    id: "mobile-photos",
    platform: "mobile",
    topic: "More",
    title: "Upload and manage photos",
    summary: "Share photos with families and check who allows photos.",
    keywords: ["photos", "gallery", "upload", "pictures", "photo permissions", "app", "phone"],
    requiredFeatures: {
      admin: { photos: true },
      adminPath: { feature: "photos" },
    },
    steps: [
      {
        title: "Upload photos",
        description: "Tap More, then Photos, then Upload. Pick the photo date and tap Choose photos.",
        shot: "mobile/mobile-photos-1",
      },
      {
        title: "Check photo permissions",
        description: "Tap Photo permissions to see which students have No photos or Limited consent.",
      },
      {
        title: "Change or delete a photo",
        description: "Tap a photo, then Edit date or Delete. To delete several, tap Select, then Delete selected.",
      },
    ],
  },
  {
    id: "mobile-committees",
    platform: "mobile",
    topic: "More",
    title: "Manage committees and join requests",
    summary: "Create committees, approve join requests and invite members.",
    keywords: ["committees", "volunteers", "join request", "members", "app", "mobile"],
    requiredFeatures: {
      admin: { committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open Committees",
        description: "Tap More, then Committees.",
      },
      {
        title: "Create a committee",
        description: "Tap Create, choose a template, name it and tap Create committee.",
      },
      {
        title: "Review join requests",
        description:
          "Tap Join requests. Pick an access level and duty role, then tap Approve, or tap Decline.",
        shot: "mobile/mobile-committees-3",
      },
      {
        title: "Invite members",
        description: "Open a committee, go to Members and tap Invite member, then Send invite.",
      },
    ],
  },
  {
    id: "mobile-transactions",
    platform: "mobile",
    topic: "More",
    title: "Check payments",
    summary: "See what families have paid and spot failed or pending payments.",
    keywords: ["transactions", "payments", "tuition", "failed payment", "refund", "app", "mobile"],
    requiredFeatures: {
      admin: { finances: true },
      adminPath: { feature: "finances", subtab: "transactions" },
    },
    steps: [
      {
        title: "Open Transactions",
        description: "Tap More, then Transactions to see your payment history.",
      },
      {
        title: "Filter the list",
        description:
          "Tap a tile like Collected this month, Pending or Failed, or use the status and type chips.",
      },
      {
        title: "Open a payment",
        description: "Tap a payment to open the family's application.",
      },
    ],
  },
  {
    id: "mobile-friday-branch",
    platform: "mobile",
    topic: "More",
    title: "Run the Friday Branch schedule",
    summary: "Build Friday Branch blocks, time slots and classes, and send rosters.",
    keywords: ["friday branch", "electives", "classes", "roster", "signup", "app", "mobile"],
    requiredFeatures: {
      admin: { my_school: true },
      adminPath: { feature: "my_school", subtab: "friday_branch" },
    },
    steps: [
      {
        title: "Open Friday Branch",
        description: "Tap More, then Friday Branch. Pick a block at the top, or tap Add block.",
      },
      {
        title: "Add times and classes",
        description: "Tap Add time slot, then Add class under a time. Fill it in and tap Save class.",
      },
      {
        title: "Save your changes",
        description: "Tap Save schedule when you see Unsaved changes.",
      },
      {
        title: "Share a roster",
        description: "Tap a class, then View roster or Send roster to email it to the class leader.",
      },
      {
        title: "Pause sign-ups",
        description: "Tap Pause parent signup to hide sign-up from families. Tap Resume parent signup to reopen.",
      },
    ],
  },
  {
    id: "mobile-notifications",
    platform: "mobile",
    topic: "More",
    title: "Get notifications on your phone",
    summary: "Know which updates reach your phone and which come by email.",
    keywords: ["notifications", "push", "alerts", "email", "app", "phone", "mobile"],
    steps: [
      {
        title: "Allow notifications",
        description: "When your iPhone asks after you sign in, tap Allow. Missed it? Turn them on for MudKitchen in iPhone Settings.",
      },
      {
        title: "Know what you'll get",
        description:
          "New messages, committee join requests and committee updates, and bulletin posts to review. Tap one to open it.",
      },
      {
        title: "Applications and payments come by email",
        description: "Choose who gets those emails in Alerts on the web portal.",
      },
      {
        title: "Catch up in the app",
        description: "Tap the bell on the Dashboard to see recent school activity.",
      },
    ],
  },
];
