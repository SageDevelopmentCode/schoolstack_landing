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
 * Parent-volunteer committees for any school demo's Committees step (the real Garden admin
 * Committees page fed by fixtures). Modelled on honeycomb-committees-fixtures.ts, but neutral:
 * an events committee (featured, with a task board), garden and grounds, and fundraising, run
 * by fictional parents in the school's own classrooms. Dates follow today, so the board never
 * looks stale. No volunteer-hour totals and no dollar goals: the product tracks neither.
 */

/** The school-specific bits, from its demo configs. */
export type GenericCommitteeSchool = {
  schoolName: string;
  /** "Coastal Sage": only used to make up the staff email domain. */
  shortName: string;
  /** Classroom or program names, used as each parent's class. Any count; the first three are used. */
  classrooms: readonly string[];
  /** Staff email domain. Defaults to a reserved example.org subdomain from the short name. */
  emailDomain?: string;
};

/** Everything the demo Committees page needs. */
export type DemoCommitteeFixtures = {
  committees: CommitteeListItem[];
  /** Full committees, by id (any of them can be opened). */
  details: Record<string, Committee>;
  /** The committee the step opens on. */
  featuredId: string;
  joinRequests: CommitteeJoinRequest[];
  activityByCommitteeId: Record<string, CommitteeActivityItem[]>;
  orgActivity: CommitteeActivityItem[];
};

export const GENERIC_EVENTS_COMMITTEE_ID = "demo-committee-events";
const GARDEN_ID = "demo-committee-garden";
const FUNDRAISING_ID = "demo-committee-fundraising";

const ORG = DEMO_PORTAL_ORG_ID;
const SECTIONS: CommitteeTemplateConfig["sections"] = [
  "home",
  "about",
  "resources",
  "calendar",
  "tasks",
  "messages",
  "members",
];
const FALLBACK_CLASSROOMS = ["Oak Room", "Maple Room", "Cedar Room"];

/** The teacher in the demo's teacher portal, so the liaison is someone the visitor meets later. */
const LIAISON_NAME = "Jordan Taylor";

function compact(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** "2026–27" for the school year `now` falls in (it turns over in August). */
function schoolYear(now: Date): { label: string; start: string; end: string } {
  const startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    label: `${startYear}–${String(startYear + 1).slice(-2)}`,
    start: `${startYear}-08-15`,
    end: `${startYear + 1}-06-05`,
  };
}

function isoDay(now: Date, offsetDays: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function hoursAgo(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 3_600_000).toISOString();
}

type MemberSketch = [name: string, role: CommitteeMember["role"], classroom?: number];
type TaskSketch = [
  title: string,
  status: Committee["tasks"][number]["status"],
  assignee?: string,
  dueInDays?: number,
];
type CommitteeSketch = {
  id: string;
  name: string;
  type: CommitteeListItem["type"];
  description: string;
  about: string;
  group: string;
  members: MemberSketch[];
  dutyRoles: [title: string, description: string, assignee: string][];
  tasks: TaskSketch[];
  events: [title: string, inDays: number, time: string, type: Committee["events"][number]["type"], location: string][];
  resources: [title: string, type: Committee["resources"][number]["type"], description?: string][];
  messages: [sender: string, text: string, hoursAgo: number][];
};

function sketches(school: GenericCommitteeSchool): CommitteeSketch[] {
  const { schoolName } = school;
  return [
    {
      id: GENERIC_EVENTS_COMMITTEE_ID,
      name: "Family Events Committee",
      type: "event",
      description: `Plans family gatherings at ${schoolName}: the fall picnic, the winter celebration and the spring open house.`,
      about:
        "<p>Our family events bring the whole school community together. The committee plans each one, finds helpers, sets up and tidies after, so teachers can stay with the children.</p>",
      group: "Spring Open House",
      members: [
        ["Sarah Mitchell", "lead", 0],
        ["Daniel Okafor", "member", 1],
        ["Priya Raman", "member", 0],
        ["Grace Whitfield", "member", 2],
        ["Marcus Bell", "member", 1],
        [LIAISON_NAME, "faculty_liaison"],
      ],
      dutyRoles: [
        ["Event lead", "Keeps the plan and the list of helpers.", "Sarah Mitchell"],
        ["Welcome table", "Greets new families and hands out name tags.", "Priya Raman"],
        ["Food and drinks", "Plans the snacks and who brings what.", "Daniel Okafor"],
      ],
      tasks: [
        ["Book the date on the school calendar", "done", "Sarah Mitchell", -6],
        ["Design the open house flyer", "in_progress", "Grace Whitfield", 4],
        ["Plan snacks and drinks", "claimed", "Daniel Okafor", 9],
        ["Set up a student work display in each classroom", "open", undefined, 16],
        ["Make welcome-table name tags", "open", undefined, 17],
      ],
      events: [
        ["Open house planning meeting", 3, "7:00 PM", "meeting", "Video call"],
        ["Open house set-up", 17, "3:30 PM", "service", "Main building"],
        ["Spring Open House", 18, "10:00 AM", "event", "Main building"],
      ],
      resources: [
        ["Open house plan", "doc", "Times, rooms and who's doing what."],
        ["Set-up checklist", "checklist"],
        ["Flyer draft", "pdf"],
      ],
      messages: [
        ["Grace Whitfield", "First flyer draft is in Files. Happy to change the colors!", 30],
        [LIAISON_NAME, "The children would love to show their projects. I'll pick a few from each class.", 20],
        ["Sarah Mitchell", "Thanks, all! Could someone take the welcome table from 10 to 11?", 4],
      ],
    },
    {
      id: GARDEN_ID,
      name: "Garden & Grounds",
      type: "annual_volunteer",
      description: "Cares for the garden beds, the play yard and the grounds through the year.",
      about: "<p>Workdays keep the garden growing and the play yard safe. Come for an hour or the whole morning.</p>",
      group: "Workdays",
      members: [
        ["Elena Vasquez", "lead", 2],
        ["Tom Harrington", "member", 0],
        ["Aisha Coleman", "member", 1],
        [LIAISON_NAME, "faculty_liaison"],
      ],
      dutyRoles: [["Committee lead", "Plans the workdays and welcomes new helpers.", "Elena Vasquez"]],
      tasks: [
        ["Mulch the garden beds", "done", "Tom Harrington", -9],
        ["Fix the latch on the play yard gate", "claimed", "Aisha Coleman", 5],
        ["Order seeds to plant with the children", "open", undefined, 21],
      ],
      events: [["Garden workday", 12, "9:00 AM", "service", "The garden"]],
      resources: [
        ["Garden jobs by season", "doc"],
        ["Workday checklist", "checklist"],
      ],
      messages: [["Elena Vasquez", "The tomato starts are up! Bring gloves to the next workday.", 50]],
    },
    {
      id: FUNDRAISING_ID,
      name: "Fundraising",
      type: "annual_volunteer",
      description: "Runs the book fair, the spring raffle and thank-you notes to our sponsors.",
      about: "<p>Every fundraiser goes back into our classrooms: books, art supplies and field trips.</p>",
      group: "Spring raffle",
      members: [
        ["Rachel Kim", "lead", 1],
        ["Ben Alvarez", "member", 2],
        ["Hannah Price", "member", 0],
      ],
      dutyRoles: [["Committee lead", "Keeps the calendar of fundraisers.", "Rachel Kim"]],
      tasks: [
        ["Ask local businesses for raffle prizes", "in_progress", "Ben Alvarez", 10],
        ["Write sponsor thank-you notes", "claimed", "Hannah Price", 6],
        ["Pick a date for the book fair", "open", undefined, 25],
      ],
      events: [["Fundraising check-in", 8, "7:30 PM", "meeting", "Video call"]],
      resources: [["Sponsor list", "doc"]],
      messages: [["Rachel Kim", "Two local shops have offered raffle prizes already!", 70]],
    },
  ];
}

function emailDomain(school: GenericCommitteeSchool): string {
  return school.emailDomain ?? `${compact(school.shortName) || "school"}.example.org`;
}

function buildCommittee(sketch: CommitteeSketch, school: GenericCommitteeSchool, now: Date): Committee {
  const year = schoolYear(now);
  const classrooms = school.classrooms.length > 0 ? school.classrooms.slice(0, 3) : FALLBACK_CLASSROOMS;
  const domain = emailDomain(school);
  const members: CommitteeMember[] = sketch.members.map(([name, role, classroom], index) => {
    const [first, last = ""] = name.toLowerCase().split(" ");
    const staff = role === "faculty_liaison";
    return {
      id: `${sketch.id}-m${index}`,
      committeeId: sketch.id,
      organizationId: ORG,
      userId: null,
      guardianId: staff ? null : `guardian-${first}-${last}`,
      staffMemberId: staff ? `staff-${first}-${last}` : null,
      name,
      email: staff ? `${first}@${domain}` : `${first}.${last}@example.com`,
      role,
      status: "active",
      ...(classroom != null ? { grade: classrooms[classroom % classrooms.length] } : {}),
    };
  });
  const idFor = (name?: string) => members.find((member) => member.name === name)?.id;

  return {
    id: sketch.id,
    organizationId: ORG,
    templateId: null,
    name: sketch.name,
    type: sketch.type,
    description: sketch.description,
    status: "active",
    termLabel: year.label,
    termStart: year.start,
    termEnd: year.end,
    aboutHtml: sketch.about,
    config: { sections: SECTIONS, taskGroups: [{ id: "general", label: sketch.group }] },
    dutyRoles: sketch.dutyRoles.map(([title, description, assignee], index) => ({
      id: `${sketch.id}-role${index}`,
      title,
      description,
      assigneeId: idFor(assignee),
    })),
    members,
    resources: sketch.resources.map(([title, type, description], index) => ({
      id: `${sketch.id}-r${index}`,
      title,
      type,
      ...(description ? { description } : {}),
    })),
    events: sketch.events.map(([title, inDays, time, type, location], index) => ({
      id: `${sketch.id}-e${index}`,
      title,
      date: isoDay(now, inDays),
      time,
      type,
      location,
    })),
    tasks: sketch.tasks.map(([title, status, assignee, dueInDays], index) => ({
      id: `${sketch.id}-t${index}`,
      title,
      group: "general",
      status,
      assigneeId: idFor(assignee),
      assigneeName: assignee,
      dueDate: dueInDays == null ? undefined : isoDay(now, dueInDays),
    })),
    messages: sketch.messages.map(([sender, text, ago], index) => ({
      id: `${sketch.id}-msg${index}`,
      senderId: idFor(sender) ?? members[0].id,
      senderName: sender,
      senderRole: members.find((member) => member.name === sender)?.role,
      text,
      time: "",
      createdAt: hoursAgo(now, ago),
    })),
  };
}

/** The three committees, a pending join request and recent activity, for one school. */
export function buildGenericCommitteeFixtures(
  school: GenericCommitteeSchool,
  now: Date = new Date(),
): DemoCommitteeFixtures {
  const all = sketches(school).map((sketch) => buildCommittee(sketch, school, now));
  const details = Object.fromEntries(all.map((committee) => [committee.id, committee]));
  const committees: CommitteeListItem[] = all.map((committee) => ({
    id: committee.id,
    name: committee.name,
    description: committee.description,
    status: committee.status,
    termLabel: committee.termLabel,
    type: committee.type,
    memberCount: committee.members.length,
    templateId: null,
  }));
  const events = details[GENERIC_EVENTS_COMMITTEE_ID];
  const garden = details[GARDEN_ID];
  const classrooms = school.classrooms.length > 0 ? school.classrooms : FALLBACK_CLASSROOMS;
  const welcomeRole = events.dutyRoles[1];

  const joinRequests: CommitteeJoinRequest[] = [
    {
      id: "join-nguyen",
      organizationId: ORG,
      committeeId: events.id,
      userId: "user-linh-nguyen",
      guardianId: "guardian-linh-nguyen",
      staffMemberId: null,
      preferredDutyRoleId: welcomeRole.id,
      grade: classrooms[0],
      note: "We're new this year and would love to help welcome other families!",
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      createdAt: hoursAgo(now, 26),
      updatedAt: hoursAgo(now, 26),
      committeeName: events.name,
      guardianName: "Linh Nguyen",
      guardianEmail: "linh.nguyen@example.com",
      requesterType: "parent",
      preferredDutyRoleTitle: welcomeRole.title,
    },
  ];

  const activity = (
    id: string,
    committee: Committee,
    actorName: string,
    actionLabel: string,
    summary: string,
    category: CommitteeActivityItem["category"],
    ago: number,
  ): CommitteeActivityItem => ({
    id,
    actorName,
    actionLabel,
    summary,
    category,
    committeeId: committee.id,
    committeeName: committee.name,
    createdAt: hoursAgo(now, ago),
  });
  const orgActivity: CommitteeActivityItem[] = [
    activity("a-1", events, "Sarah Mitchell", "posted a message", "Could someone take the welcome table from 10 to 11?", "Messages", 4),
    activity("a-2", events, "Grace Whitfield", "started a task", "Design the open house flyer", "Tasks", 22),
    activity("a-3", events, "Linh Nguyen", "asked to join", `${events.name} · ${welcomeRole.title}`, "Members", 26),
    activity("a-4", garden, "Tom Harrington", "finished a task", "Mulch the garden beds", "Tasks", 40),
    activity("a-5", garden, "Elena Vasquez", "added a date", "Garden workday", "Calendar", 52),
  ];
  const activityByCommitteeId = Object.fromEntries(
    all.map((committee) => [committee.id, orgActivity.filter((item) => item.committeeId === committee.id)]),
  );

  return {
    committees,
    details,
    featuredId: GENERIC_EVENTS_COMMITTEE_ID,
    joinRequests,
    activityByCommitteeId,
    orgActivity,
  };
}
