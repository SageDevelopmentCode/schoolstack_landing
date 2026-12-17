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
 * Micah's Mission's committees, for the tour's committee step: the real Garden admin
 * Committees page fed by fixtures. The Fundraising Committee runs their real fundraisers
 * (the golf tournament at Clear Creek, the horse show at the Copiah County Fairgrounds and
 * October's Sponsor-a-Student Month); Mr. Dee, whom their site names as Fundraiser Coordinator,
 * is its staff liaison. Parents are fictional and match the tuition fixtures. 2027 dates are
 * placeholders: their site gives the months, not this year's days.
 */

export const MICAHS_FUNDRAISING_COMMITTEE_ID = "micahs-committee-fundraising";

const ORG = DEMO_PORTAL_ORG_ID;
const TERM = "2026–27";
const CONFIG: CommitteeTemplateConfig = {
  sections: ["home", "about", "resources", "calendar", "tasks", "messages", "members"],
  taskGroups: [
    { id: "general", label: "Golf Tournament" },
    { id: "horse", label: "Horse Show" },
  ],
};

function member(
  id: string,
  name: string,
  role: CommitteeMember["role"],
  extra: Partial<CommitteeMember> = {},
  committeeId = MICAHS_FUNDRAISING_COMMITTEE_ID,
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
    email: role === "faculty_liaison" ? `${first}@micahsmissionschool.org` : `${first}@${name.split(" ")[1]?.toLowerCase() ?? "family"}.family`,
    role,
    status: "active",
    ...extra,
  };
}

const FUNDRAISING_MEMBERS: CommitteeMember[] = [
  member("m-dana", "Dana Hollis", "lead", { grade: "Private Microschool" }),
  member("m-tasha", "Tasha Bradley", "member", { grade: "Private Microschool" }),
  member("m-renee", "Renee Porter", "member", { grade: "Hybrid Homeschool" }),
  member("m-marcus", "Marcus Whitfield", "member", { grade: "Private Microschool" }),
  member("m-dee", "Dee Harber", "faculty_liaison"),
];

export function buildMicahsFundraisingCommittee(): Committee {
  return {
    id: MICAHS_FUNDRAISING_COMMITTEE_ID,
    organizationId: ORG,
    templateId: "template-event",
    name: "Fundraising Committee",
    type: "event",
    description:
      "Runs our fundraisers with Mr. Dee: the golf tournament, the horse show and Sponsor-a-Student Month, so every student who needs Micah's is fully funded.",
    status: "active",
    termLabel: TERM,
    termStart: "2026-08-01",
    termEnd: "2027-07-31",
    aboutHtml:
      "<p>Every sponsor helps a student. The committee finds sponsors, sets up on the day, and thanks every giver, so teachers can stay with the students.</p>",
    config: CONFIG,
    dutyRoles: [
      { id: "role-lead", title: "Committee lead", description: "Keeps the plan and the list of helpers.", assigneeId: "m-dana" },
      { id: "role-sponsors", title: "Sponsor outreach", description: "Calls local businesses about sponsorship levels.", assigneeId: "m-tasha" },
      { id: "role-signs", title: "Signs & banners", description: "Gets sponsor signs printed and placed.", assigneeId: "m-marcus" },
    ],
    members: FUNDRAISING_MEMBERS,
    resources: [
      { id: "r-tiers", title: "Sponsorship levels and benefits", type: "doc", description: "Diamond to Bronze, for golf and the horse show." },
      { id: "r-list", title: "Local business sponsor list", type: "checklist" },
      { id: "r-thanks", title: "Thank-you letter template", type: "doc" },
    ],
    events: [
      { id: "e-planning", title: "Golf Tournament planning", date: "2027-01-14", time: "5:30 PM", type: "meeting", location: "Micah's, 900 Crawford St" },
      { id: "e-golf", title: "Golf Tournament: 4-man scramble", date: "2027-07-10", time: "8:00 AM", type: "event", location: "Clear Creek Golf Course" },
      { id: "e-horse", title: "Horse Show", date: "2027-09-18", time: "9:00 AM", type: "event", location: "Copiah County Fairgrounds" },
    ],
    tasks: [
      { id: "t-paint", title: "Students paint sailboat canvases for the winning teams", group: "general", status: "in_progress", assigneeId: "m-dee", assigneeName: "Dee Harber", dueDate: "2027-06-15" },
      { id: "t-course", title: "Confirm the date with Clear Creek", group: "general", status: "done", assigneeId: "m-dana", assigneeName: "Dana Hollis", dueDate: "2026-12-10" },
      { id: "t-diamond", title: "Ask last year's Diamond sponsors back", group: "general", status: "claimed", assigneeId: "m-tasha", assigneeName: "Tasha Bradley", dueDate: "2027-02-01" },
      { id: "t-holes", title: "Sell 18 hole sponsorships", group: "general", status: "open", dueDate: "2027-05-01" },
      { id: "t-arena", title: "Book the arena and the PA system", group: "horse", status: "open", dueDate: "2027-06-01" },
      { id: "t-vip", title: "VIP tickets for Diamond and Platinum sponsors", group: "horse", status: "open", dueDate: "2027-08-15" },
    ],
    messages: [
      { id: "msg-1", senderId: "m-dana", senderName: "Dana Hollis", senderRole: "lead", text: "Clear Creek is booked for July! Let's start on sponsors in January.", time: "4:10 PM", createdAt: "2026-12-10T22:10:00.000Z" },
      { id: "msg-2", senderId: "m-dee", senderName: "Dee Harber", senderRole: "faculty_liaison", text: "The students want to paint the sailboat canvases again. They're starting after Christmas.", time: "11:25 AM", createdAt: "2026-12-14T17:25:00.000Z" },
      { id: "msg-3", senderId: "m-tasha", senderName: "Tasha Bradley", senderRole: "member", text: "I'll call the three Diamond sponsors from last year this week.", time: "8:02 PM", createdAt: "2026-12-15T02:02:00.000Z" },
    ],
  };
}

export function buildMicahsCommitteeList(): CommitteeListItem[] {
  const row = (
    id: string,
    name: string,
    description: string,
    memberCount: number,
    type: CommitteeListItem["type"] = "annual_volunteer",
  ): CommitteeListItem => ({ id, name, description, status: "active", termLabel: TERM, type, memberCount, templateId: null });
  return [
    row(MICAHS_FUNDRAISING_COMMITTEE_ID, "Fundraising Committee", buildMicahsFundraisingCommittee().description, FUNDRAISING_MEMBERS.length, "event"),
    row("micahs-committee-chapel", "Chapel & Camp", "Helps with weekly chapel and gets students ready for summer camp at Camp Wesley Pines.", 4),
    row("micahs-committee-mentors", "Mentors & Volunteers", "Volunteers for peer socialization sessions, with Grace Christian Counseling.", 3, "long_term_role"),
    row("micahs-committee-kitchen", "Daily Living Kitchen", "Helps in the Daily Living & Culinary class: groceries, recipes and kitchen safety.", 3),
  ];
}

export function buildMicahsCommitteeJoinRequests(): CommitteeJoinRequest[] {
  return [
    {
      id: "join-lewis",
      organizationId: ORG,
      committeeId: MICAHS_FUNDRAISING_COMMITTEE_ID,
      userId: "user-keisha-lewis",
      guardianId: "guardian-keisha",
      staffMemberId: null,
      preferredDutyRoleId: "role-sponsors",
      grade: "Hybrid Homeschool",
      note: "Someone sponsored Jordan this year. I'd love to help find sponsors for other families.",
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      createdAt: "2026-12-14T15:20:00.000Z",
      updatedAt: "2026-12-14T15:20:00.000Z",
      committeeName: "Fundraising Committee",
      guardianName: "Keisha Lewis",
      guardianEmail: "keisha@lewis.family",
      requesterType: "parent",
      preferredDutyRoleTitle: "Sponsor outreach",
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
  committee: { id: string; name: string } = { id: MICAHS_FUNDRAISING_COMMITTEE_ID, name: "Fundraising Committee" },
): CommitteeActivityItem {
  return { id, actorName, actionLabel, summary, category, committeeId: committee.id, committeeName: committee.name, createdAt };
}

export function buildMicahsCommitteeActivity(): CommitteeActivityItem[] {
  return [
    activity("a-1", "Tasha Bradley", "posted a message", "I'll call the three Diamond sponsors from last year this week.", "Messages", "2026-12-15T02:02:00.000Z"),
    activity("a-2", "Keisha Lewis", "asked to join", "Fundraising Committee · Sponsor outreach", "Members", "2026-12-14T15:20:00.000Z"),
    activity("a-3", "Dee Harber", "started a task", "Students paint sailboat canvases for the winning teams", "Tasks", "2026-12-14T17:30:00.000Z"),
    activity("a-4", "Dana Hollis", "finished a task", "Confirm the date with Clear Creek", "Tasks", "2026-12-10T22:00:00.000Z"),
    activity(
      "a-5",
      "Renee Porter",
      "added a date",
      "Camp Wesley Pines sign-up night, Thursday, March 4",
      "Calendar",
      "2026-12-09T19:00:00.000Z",
      { id: "micahs-committee-chapel", name: "Chapel & Camp" },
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

/** The other committees, smaller than the Fundraising Committee, so any of them opens in the tour. */
const SKETCHES: Record<string, CommitteeSketch> = {
  "micahs-committee-chapel": {
    members: [["Renee Porter", "lead", "Hybrid Homeschool"], ["Keisha Lewis", "member", "Hybrid Homeschool"], ["Dana Hollis", "member", "Private Microschool"], ["Grace Holloway", "faculty_liaison"]],
    group: "Chapel",
    tasks: [
      ["Print the Christmas program", "done", "Renee Porter", "2026-12-16"],
      ["Camp Wesley Pines packing list", "open", undefined, "2027-04-01"],
      ["Rides to camp for the Wesley Water Walkers", "open", undefined, "2027-05-15"],
    ],
    events: [["Christmas program", "2026-12-18", "10:00 AM", "event", "The chapel"]],
    resources: [["Weekly chapel songs", "pdf"], ["Camp forms checklist", "checklist"]],
    message: ["Renee Porter", "Programs for Friday are printed. Thirty copies on the table by the door.", "2026-12-16T15:00:00.000Z"],
  },
  "micahs-committee-mentors": {
    members: [["Marcus Whitfield", "lead", "Private Microschool"], ["Tasha Bradley", "member", "Private Microschool"], ["Grace Holloway", "faculty_liaison"]],
    group: "Sessions",
    tasks: [
      ["Plan January's peer socialization games", "claimed", "Marcus Whitfield", "2027-01-08"],
      ["Background checks for two new volunteers", "in_progress", "Grace Holloway", "2026-12-20"],
    ],
    events: [["Peer socialization session", "2027-01-13", "1:00 PM", "service", "Micah's, 900 Crawford St"]],
    resources: [["Volunteer guidelines", "doc"]],
    message: ["Marcus Whitfield", "Board games went over great last week. Let's do a cooking challenge next.", "2026-12-11T21:00:00.000Z"],
  },
  "micahs-committee-kitchen": {
    members: [["Tasha Bradley", "lead", "Private Microschool"], ["Dana Hollis", "member", "Private Microschool"], ["Grace Holloway", "faculty_liaison"]],
    group: "Culinary class",
    tasks: [
      ["Groceries for the cornbread lesson", "claimed", "Tasha Bradley", "2026-12-17"],
      ["New fire blanket for the kitchen", "open", undefined, "2027-01-10"],
    ],
    events: [["Cornbread and kitchen safety", "2026-12-17", "11:00 AM", "service", "The kitchen"]],
    resources: [["Class recipe book", "doc"], ["Kitchen safety checklist", "checklist"]],
    message: ["Tasha Bradley", "Cornbread Thursday! I'll bring the cast iron.", "2026-12-12T01:00:00.000Z"],
  },
};

/** A full committee for any Micah's committee in the list (the Fundraising Committee is the richest). */
export function buildMicahsCommitteeDetail(item: CommitteeListItem): Committee | null {
  if (item.id === MICAHS_FUNDRAISING_COMMITTEE_ID) return buildMicahsFundraisingCommittee();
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
    termStart: "2026-08-01",
    termEnd: "2027-07-31",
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
