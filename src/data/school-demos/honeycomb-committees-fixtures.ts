import type { CommitteeActivityItem } from "@/lib/committees/activity-feed";
import type {
  Committee,
  CommitteeJoinRequest,
  CommitteeListItem,
  CommitteeMember,
  CommitteeTemplateConfig,
} from "@/lib/committees/types";
import { DEMO_PORTAL_ORG_ID } from "./demo-portal-shared";

/*
 * Honeycomb Cottage School's parent-volunteer committees (the "hands" of their three-fold
 * model), for the tour's Committees step: the real Garden admin Committees page fed by
 * fixtures. Names, tasks and dates match the local app seed (scripts/seed-honeycomb-showcase-
 * local.ts), so the web step and the phone screenshots tell the same story. No volunteer-hour
 * totals: the product doesn't track them.
 */

export const HONEYCOMB_FESTIVAL_COMMITTEE_ID = "honeycomb-committee-festival";

const ORG = DEMO_PORTAL_ORG_ID;
const TERM = "2026–27";
const CONFIG: CommitteeTemplateConfig = {
  sections: ["home", "about", "resources", "calendar", "tasks", "messages", "members"],
  taskGroups: [{ id: "general", label: "Winter Faire" }],
};

function member(
  id: string,
  name: string,
  role: CommitteeMember["role"],
  extra: Partial<CommitteeMember> = {},
  committeeId = HONEYCOMB_FESTIVAL_COMMITTEE_ID,
): CommitteeMember {
  const first = name.split(" ")[0].toLowerCase();
  return {
    id,
    committeeId,
    organizationId: ORG,
    userId: null,
    guardianId: role === "faculty_liaison" ? null : `guardian-${first}`,
    staffMemberId: role === "faculty_liaison" ? `staff-${first}` : null,
    name,
    email: `${first}@honeycomb.family`,
    role,
    status: "active",
    ...extra,
  };
}

const FESTIVAL_MEMBERS: CommitteeMember[] = [
  member("m-sarah", "Sarah Mitchell", "lead", { grade: "Lupine" }),
  member("m-lily", "Lily Chen", "member", { grade: "Lupine" }),
  member("m-luis", "Luis Garcia", "member", { grade: "Sunflower" }),
  member("m-anna", "Anna Kimball", "member", { grade: "Snapdragon" }),
  member("m-claire", "Claire Beaumont", "member", { grade: "Snapdragon" }),
  member("m-hannah", "Hannah Ellsworth", "faculty_liaison", { email: "hannah@honeycombcottage.school" }),
];

export function buildHoneycombFestivalCommittee(): Committee {
  return {
    id: HONEYCOMB_FESTIVAL_COMMITTEE_ID,
    organizationId: ORG,
    templateId: "template-event",
    name: "Festival Committee",
    type: "event",
    description:
      "Prepares our seasonal festivals: Michaelmas, Martinmas, the Winter Faire, Candlemas, the Spring Festival and May Day.",
    status: "active",
    termLabel: TERM,
    termStart: "2026-09-01",
    termEnd: "2027-05-31",
    aboutHtml:
      "<p>Our festivals mark the turning of the year. The committee gathers materials, sets up, cooks the community meal and tidies after, so teachers can stay with the children.</p>",
    config: CONFIG,
    dutyRoles: [
      { id: "role-lead", title: "Festival lead", description: "Keeps the plan and the list of helpers.", assigneeId: "m-sarah" },
      { id: "role-meal", title: "Community meal", description: "Plans the soup, bread and serving.", assigneeId: "m-luis" },
      { id: "role-angel", title: "Angel Room", description: "Prepares the handmade gifts.", assigneeId: "m-lily" },
    ],
    members: FESTIVAL_MEMBERS,
    resources: [
      { id: "r-plan", title: "Winter Faire plan", type: "doc", description: "Times, rooms and who's doing what." },
      { id: "r-checklist", title: "Advent Spiral set-up checklist", type: "checklist" },
      { id: "r-songs", title: "Festival songs and verses", type: "pdf" },
    ],
    events: [
      { id: "e-setup", title: "Winter Faire set-up", date: "2026-12-16", time: "2:00 PM", type: "service", location: "The cottage" },
      { id: "e-faire", title: "Winter Faire", date: "2026-12-17", time: "9:00 AM", type: "event", location: "The cottage" },
      { id: "e-checkin", title: "Festival Committee check-in", date: "2027-01-12", time: "7:00 PM", type: "meeting", location: "Video call" },
    ],
    tasks: [
      { id: "t-boughs", title: "Gather evergreen boughs for the Advent Spiral", group: "general", status: "done", assigneeId: "m-luis", assigneeName: "Luis Garcia", dueDate: "2026-12-11" },
      { id: "t-angel", title: "Stock the Angel Room with handmade gifts", group: "general", status: "in_progress", assigneeId: "m-lily", assigneeName: "Lily Chen", dueDate: "2026-12-16" },
      { id: "t-meal", title: "Plan the Winter Faire community meal", group: "general", status: "claimed", assigneeId: "m-sarah", assigneeName: "Sarah Mitchell", dueDate: "2026-12-15" },
      { id: "t-candles", title: "Beeswax for Candlemas candle dipping", group: "general", status: "open", dueDate: "2027-02-01" },
      { id: "t-lanterns", title: "Lantern paper for Martinmas next year", group: "general", status: "open" },
    ],
    messages: [
      { id: "msg-1", senderId: "m-lily", senderName: "Lily Chen", senderRole: "member", text: "Twelve felted gnomes and a basket of beeswax candles are ready for the Angel Room!", time: "10:12 AM", createdAt: "2026-12-11T17:12:00.000Z" },
      { id: "msg-2", senderId: "m-hannah", senderName: "Hannah Ellsworth", senderRole: "faculty_liaison", text: "The children would love to help lay the spiral on Wednesday afternoon.", time: "1:40 PM", createdAt: "2026-12-11T20:40:00.000Z" },
      { id: "msg-3", senderId: "m-sarah", senderName: "Sarah Mitchell", senderRole: "lead", text: "I'll bring soup and bread for the community meal. Who can make a second pot?", time: "7:05 PM", createdAt: "2026-12-13T02:05:00.000Z" },
    ],
  };
}

export function buildHoneycombCommitteeList(): CommitteeListItem[] {
  const row = (
    id: string,
    name: string,
    description: string,
    memberCount: number,
    type: CommitteeListItem["type"] = "annual_volunteer",
  ): CommitteeListItem => ({ id, name, description, status: "active", termLabel: TERM, type, memberCount, templateId: null });
  return [
    row(HONEYCOMB_FESTIVAL_COMMITTEE_ID, "Festival Committee", buildHoneycombFestivalCommittee().description, FESTIVAL_MEMBERS.length, "event"),
    row("honeycomb-committee-garden", "Play Yard & Garden", "Cares for the play yard, the garden beds and the animals through the year.", 4),
    row("honeycomb-committee-meals", "Nourishing Meals", "Plans the whole-foods snacks and helps the children cook on cottage days.", 5),
    row("honeycomb-committee-yearbook", "Yearbook Committee", "Gathers photos from every class and puts together the May yearbook.", 3),
    row("honeycomb-committee-treasuring", "Treasuring Childhood Evenings", "Hosts the parent evenings: the room, the tea and the reading.", 3, "long_term_role"),
  ];
}

export function buildHoneycombCommitteeJoinRequests(): CommitteeJoinRequest[] {
  return [
    {
      id: "join-walsh",
      organizationId: ORG,
      committeeId: HONEYCOMB_FESTIVAL_COMMITTEE_ID,
      userId: "user-megan-walsh",
      guardianId: "guardian-megan",
      staffMemberId: null,
      preferredDutyRoleId: "role-angel",
      grade: "Lupine",
      note: "Happy to help in the Angel Room at the Winter Faire!",
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      createdAt: "2026-12-12T16:20:00.000Z",
      updatedAt: "2026-12-12T16:20:00.000Z",
      committeeName: "Festival Committee",
      guardianName: "Megan Walsh",
      guardianEmail: "megan@walsh.family",
      requesterType: "parent",
      preferredDutyRoleTitle: "Angel Room",
    },
  ];
}

function activity(
  id: string,
  actorName: string,
  actionLabel: string,
  summary: string,
  category: CommitteeActivityItem["category"],
  createdAt: string,
  committee: { id: string; name: string } = { id: HONEYCOMB_FESTIVAL_COMMITTEE_ID, name: "Festival Committee" },
): CommitteeActivityItem {
  return { id, actorName, actionLabel, summary, category, committeeId: committee.id, committeeName: committee.name, createdAt };
}

export function buildHoneycombCommitteeActivity(): CommitteeActivityItem[] {
  return [
    activity("a-1", "Sarah Mitchell", "posted a message", "I'll bring soup and bread for the community meal.", "Messages", "2026-12-13T02:05:00.000Z"),
    activity("a-2", "Megan Walsh", "asked to join", "Festival Committee · Angel Room", "Members", "2026-12-12T16:20:00.000Z"),
    activity("a-3", "Luis Garcia", "finished a task", "Gather evergreen boughs for the Advent Spiral", "Tasks", "2026-12-11T22:30:00.000Z"),
    activity("a-4", "Lily Chen", "started a task", "Stock the Angel Room with handmade gifts", "Tasks", "2026-12-11T17:15:00.000Z"),
    activity(
      "a-5",
      "Claire Beaumont",
      "added a date",
      "Winter garden clean-up, Saturday January 9",
      "Calendar",
      "2026-12-10T19:00:00.000Z",
      { id: "honeycomb-committee-garden", name: "Play Yard & Garden" },
    ),
  ];
}

type CommitteeSketch = {
  members: [name: string, role: CommitteeMember["role"], grade?: string][];
  group: string;
  tasks: [title: string, status: Committee["tasks"][number]["status"], assignee?: string, dueDate?: string][];
  events: [title: string, date: string, time: string, type: Committee["events"][number]["type"], location: string][];
  resources: [title: string, type: Committee["resources"][number]["type"]][];
  message: [sender: string, text: string, createdAt: string];
};

/** The other committees, smaller than the Festival Committee, so any of them opens in the tour. */
const SKETCHES: Record<string, CommitteeSketch> = {
  "honeycomb-committee-garden": {
    members: [["Claire Beaumont", "lead", "Snapdragon"], ["Rachel Foster", "member", "Sunflower"], ["Luis Garcia", "member", "Sunflower"], ["Rose Hadley", "faculty_liaison"]],
    group: "Play yard",
    tasks: [
      ["Mulch the garden beds for winter", "done", "Rachel Foster", "2026-12-05"],
      ["Fix the gate on the chicken run", "claimed", "Luis Garcia", "2026-12-18"],
      ["Order spring seeds with the children", "open", undefined, "2027-02-15"],
    ],
    events: [["Winter garden clean-up", "2027-01-09", "10:00 AM", "service", "The play yard"]],
    resources: [["Garden jobs by season", "doc"], ["Animal care rota", "checklist"]],
    message: ["Claire Beaumont", "The hens are laying again! Eggs are in the cottage fridge.", "2026-12-10T19:30:00.000Z"],
  },
  "honeycomb-committee-meals": {
    members: [["Lily Chen", "lead", "Lupine"], ["Anna Kimball", "member", "Snapdragon"], ["Megan Walsh", "member", "Lupine"], ["Sarah Mitchell", "member", "Lupine"], ["Naomi Carlisle", "faculty_liaison"]],
    group: "Snack days",
    tasks: [
      ["Bake bread with the Snapdragon class", "in_progress", "Anna Kimball", "2026-12-15"],
      ["Winter soup rota for January", "open", undefined, "2027-01-05"],
      ["Restock oats, honey and apples", "claimed", "Lily Chen", "2026-12-16"],
    ],
    events: [["Soup day", "2026-12-15", "11:30 AM", "service", "The cottage kitchen"]],
    resources: [["Whole-foods snack list", "doc"], ["Allergy notes", "checklist"]],
    message: ["Lily Chen", "Tuesday is bread day: the children knead, we bake.", "2026-12-09T18:00:00.000Z"],
  },
  "honeycomb-committee-yearbook": {
    members: [["Anna Kimball", "lead", "Snapdragon"], ["Rachel Foster", "member", "Sunflower"], ["Hannah Ellsworth", "faculty_liaison"]],
    group: "Yearbook",
    tasks: [
      ["Collect Michaelmas and Martinmas photos", "done", "Rachel Foster", "2026-11-30"],
      ["Photograph the Winter Faire", "claimed", "Anna Kimball", "2026-12-17"],
      ["Ask each class for a drawing", "open", undefined, "2027-03-01"],
    ],
    events: [["Yearbook layout evening", "2027-03-18", "7:00 PM", "meeting", "The cottage"]],
    resources: [["Photo checklist by festival", "checklist"]],
    message: ["Anna Kimball", "I'll take photos at the Winter Faire. Faces only with photo permission!", "2026-12-12T03:10:00.000Z"],
  },
  "honeycomb-committee-treasuring": {
    members: [["Sarah Mitchell", "lead", "Lupine"], ["Claire Beaumont", "member", "Snapdragon"], ["Megan Walsh", "member", "Lupine"]],
    group: "Evenings",
    tasks: [
      ["Choose the reading for March", "open", undefined, "2027-02-20"],
      ["Bring tea and honey cakes", "claimed", "Claire Beaumont", "2027-03-13"],
      ["Set out the chairs in a circle", "open", undefined, "2027-03-13"],
    ],
    events: [["Treasuring Childhood evening", "2027-03-13", "10:00 AM", "event", "The cottage"]],
    resources: [["Reading list for parents", "doc"]],
    message: ["Sarah Mitchell", "Ideas for the March reading? I'm thinking of a chapter from You Are Your Child's First Teacher.", "2026-12-08T04:00:00.000Z"],
  },
};

/** A full committee for any Honeycomb committee in the list (the Festival Committee is the richest). */
export function buildHoneycombCommitteeDetail(item: CommitteeListItem): Committee | null {
  if (item.id === HONEYCOMB_FESTIVAL_COMMITTEE_ID) return buildHoneycombFestivalCommittee();
  const sketch = SKETCHES[item.id];
  if (!sketch) return null;
  const members = sketch.members.map(([name, role, grade], index) =>
    member(`${item.id}-m${index}`, name, role, grade ? { grade } : {}, item.id),
  );
  const idFor = (name?: string) => members.find((m) => m.name === name)?.id;
  const [sender, text, createdAt] = sketch.message;
  return {
    id: item.id,
    organizationId: ORG,
    templateId: null,
    name: item.name,
    type: item.type,
    description: item.description,
    status: "active",
    termLabel: TERM,
    termStart: "2026-09-01",
    termEnd: "2027-05-31",
    aboutHtml: `<p>${item.description}</p>`,
    config: { ...CONFIG, taskGroups: [{ id: "general", label: sketch.group }] },
    dutyRoles: [{ id: `${item.id}-role-lead`, title: "Committee lead", description: "Keeps the plan and welcomes new helpers.", assigneeId: members[0]?.id }],
    members,
    resources: sketch.resources.map(([title, type], index) => ({ id: `${item.id}-r${index}`, title, type })),
    events: sketch.events.map(([title, date, time, type, location], index) => ({ id: `${item.id}-e${index}`, title, date, time, type, location })),
    tasks: sketch.tasks.map(([title, status, assignee, dueDate], index) => ({
      id: `${item.id}-t${index}`,
      title,
      group: "general",
      status,
      assigneeId: idFor(assignee),
      assigneeName: assignee,
      dueDate,
    })),
    messages: [
      {
        id: `${item.id}-msg`,
        senderId: idFor(sender) ?? members[0].id,
        senderName: sender,
        senderRole: members.find((m) => m.name === sender)?.role,
        text,
        time: "",
        createdAt,
      },
    ],
  };
}
