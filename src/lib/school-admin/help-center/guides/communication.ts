import type { WebHelpGuideTemplate } from "../types";

/** Messages, Newsletters and Committees (all under Communication in the admin sidebar). */
export const communicationGuides: WebHelpGuideTemplate[] = [
  /* ---------------------------------------------------------------- */
  /* Messages                                                          */
  /* ---------------------------------------------------------------- */
  {
    id: "start-message-bulk-message",
    platform: "web",
    topic: "Communication",
    title: "Message one family or many",
    summary:
      "Start a conversation with one parent or staff member, or send one bulk message that reaches each parent privately.",
    keywords: ["message", "new conversation", "bulk message", "broadcast", "parents", "attach files", "inbox"],
    requiredFeatures: {
      admin: { communication: true, messages: true },
      adminPath: { feature: "messages" },
    },
    steps: [
      {
        title: "Open Messages",
        description: "Open Communication → Messages to see your inbox.",
        action: { label: "Open Messages", path: { feature: "messages" } },
      },
      {
        title: "Start a conversation",
        description:
          "Click + New, pick All, Parents or Staff, then choose a person. Write your message and use Attach files for PDFs or images.",
      },
      {
        title: "Send a bulk message",
        description:
          "Click Bulk message and choose recipients by Program, Class / group, Grade or Individual parents. Then click Next: write.",
        shot: "web/start-message-bulk-message-3",
      },
      {
        title: "Write and review",
        description:
          "Write the message and add files with Attach files if you need them. Click Next: review to check who gets it.",
      },
      {
        title: "Send it",
        description:
          "Click Send to … parents, then Send messages. Each parent gets it privately in their school office conversation, and replies come to your inbox.",
      },
    ],
  },
  {
    id: "edit-delete-message",
    platform: "web",
    topic: "Communication",
    title: "Edit or delete a message",
    summary: "Fix a typo in a message you sent, or remove it from the conversation for everyone.",
    keywords: ["edit message", "delete message", "typo", "remove", "unsend", "messages"],
    requiredFeatures: {
      admin: { communication: true, messages: true },
      adminPath: { feature: "messages" },
    },
    steps: [
      {
        title: "Open the conversation",
        description: "Open Messages and pick the conversation.",
        action: { label: "Open Messages", path: { feature: "messages" } },
      },
      {
        title: "Hover your message",
        description:
          "Edit and Delete show next to messages you sent. Messages with attached files can't be edited or deleted.",
      },
      {
        title: "Edit it",
        description: "Click Edit message, change the text, then click Save.",
      },
      {
        title: "Or delete it",
        description:
          "Click Delete message, then Delete. It's removed for everyone in the conversation and can't be undone.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Newsletters                                                       */
  /* ---------------------------------------------------------------- */
  {
    id: "write-publish-newsletter",
    platform: "web",
    topic: "Communication",
    title: "Write and publish a newsletter",
    summary: "Write a weekly newsletter for families and publish it to the parent portal.",
    keywords: ["newsletter", "weekly update", "publish", "draft", "families", "cover photo", "story"],
    requiredFeatures: {
      admin: { my_school: true, communication: true },
      adminPath: { feature: "my_school", subtab: "newsletters" },
    },
    steps: [
      {
        title: "Start a newsletter",
        description: "Open Newsletters and click New newsletter. Pick the Week beginning date and click Create draft.",
        action: { label: "Open Newsletters", path: { feature: "my_school", subtab: "newsletters" } },
      },
      {
        title: "Fill in Cover & welcome",
        description:
          "Add a Newsletter title and click Upload cover for a photo. Write your welcome note under it.",
      },
      {
        title: "Add stories and dates",
        description:
          "Click each part in the outline to write it. Use Add date and Add reminder for the family calendar, and Add section for your own story.",
      },
      {
        title: "Review & publish",
        description:
          "Click Review & publish and fix anything on the checklist. Turn on Notify families by email and mobile push, then click Publish newsletter.",
        shot: "web/write-publish-newsletter-4",
      },
    ],
  },
  {
    id: "reuse-restore-newsletter",
    platform: "web",
    topic: "Communication",
    title: "Reuse, restore or export a newsletter",
    summary:
      "Carry reminders into next week, bring back an earlier save, reopen a published edition, or download it.",
    keywords: ["newsletter", "reuse", "version history", "restore", "return to draft", "download html", "copy text"],
    requiredFeatures: {
      admin: { my_school: true, communication: true },
      adminPath: { feature: "my_school", subtab: "newsletters" },
    },
    steps: [
      {
        title: "Mark reminders to reuse",
        description:
          "In a reminder, tick Reuse next week. When you click New newsletter, keep Keep reminders marked “Reuse next week” ticked to copy them over.",
        action: { label: "Open Newsletters", path: { feature: "my_school", subtab: "newsletters" } },
        shot: "web/reuse-restore-newsletter-1",
      },
      {
        title: "Restore an earlier save",
        description:
          "In the editor, open More newsletter actions → Version history. Pick a save, click Restore this version, then Restore.",
      },
      {
        title: "Change a published edition",
        description:
          "Click Return to draft to edit it again. It comes down from the parent portal until you publish again.",
      },
      {
        title: "Download or copy it",
        description:
          "Open More newsletter actions → Download or copy, then click Download HTML or Copy text. Nothing is sent.",
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Committees                                                        */
  /* ---------------------------------------------------------------- */
  {
    id: "create-committee-workspace",
    platform: "web",
    topic: "Communication",
    title: "Create a committee workspace",
    summary: "Give volunteers a shared workspace for tasks, events, resources and messages.",
    keywords: ["committee", "workspace", "volunteer", "create", "new committee", "pta", "template"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open Committees",
        description: "Open Communication → Committees and click New committee.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Choose a template",
        description:
          "Pick a template like Annual Volunteer Committee or Event Committee, or Custom committee to start from scratch.",
        shot: "web/create-committee-workspace-2",
      },
      {
        title: "Name it and set the term",
        description: "Add the Committee name and a Short description. The Term is optional.",
      },
      {
        title: "Create the workspace",
        description: "Check the review and click Create workspace. It opens on Members so you can invite volunteers.",
      },
    ],
  },
  {
    id: "invite-committee-members",
    platform: "web",
    topic: "Communication",
    title: "Invite committee members",
    summary: "Add parents, staff or volunteers to a committee and choose whether they're a member or a lead.",
    keywords: ["committee", "invite", "member", "volunteer", "add member", "lead"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open the committee",
        description: "Open Committees and click the committee in Your committees.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Go to Members",
        description: "Click Members, then Invite member.",
      },
      {
        title: "Send the invite",
        description:
          "Enter their full name and email (optional), pick Member or Lead, then click Send invite.",
      },
      {
        title: "Remove someone",
        description: "Click Remove on their card, then Remove. You can invite them again later.",
      },
    ],
  },
  {
    id: "committee-join-requests",
    platform: "web",
    topic: "Communication",
    title: "Approve committee join requests",
    summary: "Approve or decline parents and staff who asked to join a committee.",
    keywords: ["committee", "join request", "approve", "decline", "volunteer", "waiting to join"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Find waiting requests",
        description:
          "Open Committees. People who want to join show under Join requests, and on each committee's Members tab.",
        action: { label: "Open Committees", path: { feature: "committees" } },
        shot: "web/committee-join-requests-1",
      },
      {
        title: "Choose their access",
        description: "Pick an Access level (Member or Lead) and, if you like, a Duty role.",
      },
      {
        title: "Approve or decline",
        description: "Click Approve to add them, or Decline to turn the request down.",
      },
    ],
  },
  {
    id: "committee-tasks-events-resources",
    platform: "web",
    topic: "Communication",
    title: "Add committee tasks, events and resources",
    summary: "Give a committee its to-do list, its calendar dates and the files and links it shares.",
    keywords: ["committee", "task", "event", "resource", "calendar", "volunteer", "to-do"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open the committee",
        description: "Open Committees and click the committee.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Add a task",
        description:
          "On Tasks, click Add task. Fill in the title, Category, Status, Assignee and Due date, then click Add task.",
        shot: "web/committee-tasks-events-resources-2",
      },
      {
        title: "Add an event",
        description:
          "On Calendar, click Add event or a day. Add the title, date, time and Type, then click Add event.",
      },
      {
        title: "Add a resource",
        description:
          "On Resources, click Add resource. Pick a Type (Link, PDF, Document or Checklist), add the link or file, then click Add resource.",
      },
    ],
  },
  {
    id: "committee-projects-supplies",
    platform: "web",
    topic: "Communication",
    title: "Plan a project and supply list",
    summary: "Create a committee project with a supply list so members know what to bring.",
    keywords: ["committee", "project", "supply list", "supplies", "materials", "volunteer"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open Projects",
        description: "Open the committee and click Projects.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Create the project",
        description:
          "Click New project, add the Project name and a description, then click Create project.",
      },
      {
        title: "Add supply items",
        description:
          "On the Supply list, click Add supply item. Fill in the item, quantity and who's bringing it, then click Add supply item.",
      },
    ],
  },
  {
    id: "committee-duty-roles",
    platform: "web",
    topic: "Communication",
    title: "Set up committee duty roles",
    summary: "List the jobs on a committee and who does each one.",
    keywords: ["committee", "duty role", "role", "responsibilities", "assign", "volunteer job"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open Role & Duties",
        description: "Open the committee and click Role & Duties.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Add a role",
        description:
          "Under Duty roles, click Add role. Enter the Role title, a Description and who to Assign to, then click Add role.",
      },
      {
        title: "Change or remove a role",
        description: "Click a role to edit it and click Save changes, or delete it with Delete role.",
      },
    ],
  },
  {
    id: "archive-committee",
    platform: "web",
    topic: "Communication",
    title: "Archive a committee",
    summary: "Close a committee at the end of the year while keeping its history.",
    keywords: ["committee", "archive", "close", "end of year", "settings", "rename"],
    requiredFeatures: {
      admin: { communication: true, committees: true },
      adminPath: { feature: "committees" },
    },
    steps: [
      {
        title: "Open Settings",
        description: "Open the committee and click Settings.",
        action: { label: "Open Committees", path: { feature: "committees" } },
      },
      {
        title: "Archive the workspace",
        description: "Under Archive committee, click Archive workspace, then Archive committee.",
      },
      {
        title: "Find it later",
        description:
          "Members can no longer make changes, but its history is kept. It shows under Archived on the committees list.",
      },
    ],
  },
];
