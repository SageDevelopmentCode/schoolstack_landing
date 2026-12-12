import { PORTAL_MESSAGE_DELETED_PREVIEW } from "./constants";
import { colorForKey, formatMessageTime } from "./format";
import { isGroupThread } from "./group-threads";
import { MUDKITCHEN_LOGO_BRAND } from "@/lib/mudkitchen-portal/theme";
import {
  MUDKITCHEN_SUPPORT_COLOR,
  MUDKITCHEN_SUPPORT_LOGO_URL,
  MUDKITCHEN_SUPPORT_TEAM_NAME,
} from "./platform-support";
import {
  formatEnrolledStudentName,
  formatEnrolledStudentSubtitle,
  type AdminEnrolledStudentSummary,
} from "@/lib/school-admin/enrolled-students";
import type {
  MessageParticipantKind,
  MessageStudentRef,
  MessageStudentSummary,
  MessageThreadGroupMember,
  MessageThreadListAvatar,
  MessageThreadParticipant,
  MessageThreadSummary,
  PortalMessage,
  PortalMessageSenderKind,
} from "./types";

export type MessageThreadRow = {
  id: string;
  organization_id: string;
  program_id: string | null;
  subject: string | null;
  participant_signature: string;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MessageThreadParticipantRow = {
  id: string;
  thread_id: string;
  organization_id: string;
  participant_kind: MessageParticipantKind;
  family_id: string | null;
  guardian_id: string | null;
  staff_member_id: string | null;
};

export type PortalMessageRow = {
  id: string;
  thread_id: string;
  organization_id: string;
  body: string;
  sender_user_id: string;
  sender_kind: PortalMessageSenderKind;
  sender_guardian_id: string | null;
  sender_staff_member_id: string | null;
  created_at: string;
  edited_at?: string | null;
  deleted_at?: string | null;
};

export type ParticipantDisplayContext = {
  families: Map<string, { name: string }>;
  staffMembers: Map<
    string,
    {
      firstName: string;
      lastName: string;
      roleTitle?: string | null;
      profilePhotoUrl?: string | null;
    }
  >;
  guardians: Map<
    string,
    {
      firstName: string;
      lastName: string;
      familyId?: string | null;
      profilePhotoUrl?: string | null;
    }
  >;
  familyPrimaryGuardianIds: Map<string, string>;
  familyFirstGuardianIds: Map<string, string>;
  familyEnrolledStudents: Map<string, AdminEnrolledStudentSummary[]>;
  schoolOfficeLabel: string;
  currentUserId: string;
  viewerGuardianId?: string | null;
};

export function toMessageStudentRefs(
  summaries: AdminEnrolledStudentSummary[],
): MessageStudentRef[] {
  return summaries.map((summary) => ({
    id: summary.id,
    name: formatEnrolledStudentName(summary),
  }));
}

export function toMessageStudentSummaries(
  summaries: AdminEnrolledStudentSummary[],
): MessageStudentSummary[] {
  return summaries.map((summary) => ({
    id: summary.id,
    firstName: summary.firstName,
    lastName: summary.lastName,
    grade: summary.grade,
    dateOfBirth: summary.dateOfBirth,
    status: summary.status,
    familyId: summary.familyId,
    familyName: summary.familyName,
    primaryContactName: summary.primaryContactName,
    primaryContactEmail: summary.primaryContactEmail,
    programNames: summary.programNames,
    classroomNames: summary.classroomNames,
    enrolledAt: summary.enrolledAt,
    assignedTeachers: summary.assignedTeachers,
    assignedTeacherNames: summary.assignedTeacherNames,
    profilePhotoUrl: summary.profilePhotoUrl,
  }));
}

export function resolveGuardianDisplayName(
  guardianId: string,
  context: ParticipantDisplayContext,
): string | null {
  const guardian = context.guardians.get(guardianId);
  if (!guardian) return null;
  return [guardian.firstName, guardian.lastName].filter(Boolean).join(" ") || null;
}

export function guardianPhotoUrl(
  guardianId: string,
  context: ParticipantDisplayContext,
): string | null {
  return context.guardians.get(guardianId)?.profilePhotoUrl ?? null;
}

export function firstStudentProfilePhotoUrl(
  students: Array<{ profilePhotoUrl?: string | null }>,
): string | null {
  for (const student of students) {
    const url = student.profilePhotoUrl?.trim();
    if (url) return url;
  }
  return null;
}

export function resolveGuardianProfilePhotoUrl(
  guardianPhotoUrlValue: string | null | undefined,
  enrolledStudents: Array<{ profilePhotoUrl?: string | null }>,
): string | null {
  const guardianPhoto = guardianPhotoUrlValue?.trim();
  if (guardianPhoto) return guardianPhoto;
  return firstStudentProfilePhotoUrl(enrolledStudents);
}

export function guardianDisplayPhotoUrl(
  guardianId: string,
  context: ParticipantDisplayContext,
): string | null {
  const guardianPhoto = guardianPhotoUrl(guardianId, context);
  const familyId = context.guardians.get(guardianId)?.familyId ?? null;
  const enrolledStudents = familyId
    ? (context.familyEnrolledStudents.get(familyId) ?? [])
    : [];
  return resolveGuardianProfilePhotoUrl(guardianPhoto, enrolledStudents);
}

export function familyGuardianPhotoUrl(
  familyId: string,
  context: ParticipantDisplayContext,
  lastMessage?: PortalMessageRow | null,
  messages?: PortalMessageRow[] | null,
): string | null {
  const messagingGuardianId = findLastGuardianMessageSenderId(lastMessage, messages);
  if (messagingGuardianId) {
    const messagingPhoto = guardianDisplayPhotoUrl(messagingGuardianId, context);
    if (messagingPhoto) return messagingPhoto;
  }

  const primaryGuardianId = context.familyPrimaryGuardianIds.get(familyId);
  if (primaryGuardianId) {
    const primaryPhoto = guardianDisplayPhotoUrl(primaryGuardianId, context);
    if (primaryPhoto) return primaryPhoto;
  }

  const firstGuardianId = context.familyFirstGuardianIds.get(familyId);
  if (firstGuardianId) {
    const firstPhoto = guardianDisplayPhotoUrl(firstGuardianId, context);
    if (firstPhoto) return firstPhoto;
  }

  return firstStudentProfilePhotoUrl(context.familyEnrolledStudents.get(familyId) ?? []);
}

function findLastGuardianMessageSenderId(
  lastMessage: PortalMessageRow | null | undefined,
  messages: PortalMessageRow[] | null | undefined,
): string | null {
  if (messages && messages.length > 0) {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const row = messages[index];
      if (row.sender_kind === "guardian" && row.sender_guardian_id) {
        return String(row.sender_guardian_id);
      }
    }
    return null;
  }

  if (lastMessage?.sender_kind === "guardian" && lastMessage.sender_guardian_id) {
    return String(lastMessage.sender_guardian_id);
  }

  return null;
}

export function resolveTeacherFamilyThreadTitle(
  familyId: string,
  context: ParticipantDisplayContext,
  lastMessage?: PortalMessageRow | null,
  messages?: PortalMessageRow[] | null,
): string {
  const messagingGuardianId = findLastGuardianMessageSenderId(lastMessage, messages);
  if (messagingGuardianId) {
    const messagingName = resolveGuardianDisplayName(messagingGuardianId, context);
    if (messagingName) return messagingName;
  }

  const primaryGuardianId = context.familyPrimaryGuardianIds.get(familyId);
  if (primaryGuardianId) {
    const primaryName = resolveGuardianDisplayName(primaryGuardianId, context);
    if (primaryName) return primaryName;
  }

  const firstGuardianId = context.familyFirstGuardianIds.get(familyId);
  if (firstGuardianId) {
    const firstName = resolveGuardianDisplayName(firstGuardianId, context);
    if (firstName) return firstName;
  }

  return context.families.get(familyId)?.name ?? "Family";
}

export function appendStudentLabel(existing: string | undefined, name: string): string {
  if (!name) return existing ?? "";
  if (!existing) return name;
  if (existing.includes(name)) return existing;
  return `${existing} · ${name}`;
}

export function mapParticipantRow(
  row: MessageThreadParticipantRow,
): MessageThreadParticipant {
  return {
    id: String(row.id),
    kind: row.participant_kind,
    familyId: row.family_id ? String(row.family_id) : null,
    guardianId: row.guardian_id ? String(row.guardian_id) : null,
    staffMemberId: row.staff_member_id ? String(row.staff_member_id) : null,
  };
}

function guardianFamilyId(
  guardianId: string,
  context: ParticipantDisplayContext,
): string | null {
  return context.guardians.get(guardianId)?.familyId ?? null;
}

function resolveGuardianThreadTitle(
  guardianId: string,
  context: ParticipantDisplayContext,
): string {
  return resolveGuardianDisplayName(guardianId, context) ?? "Parent";
}

function staffFullName(
  staffMemberId: string,
  context: ParticipantDisplayContext,
): string | null {
  const staff = context.staffMembers.get(staffMemberId);
  if (!staff) return null;
  return [staff.firstName, staff.lastName].filter(Boolean).join(" ") || null;
}

/** Group members in a stable order: parents first, then staff, each by name. */
export function resolveGroupMembers(
  participants: MessageThreadParticipant[],
  context: ParticipantDisplayContext,
): MessageThreadGroupMember[] {
  const members: MessageThreadGroupMember[] = [];
  for (const participant of participants) {
    if (participant.kind === "guardian" && participant.guardianId) {
      members.push({
        kind: "guardian",
        id: participant.guardianId,
        name: resolveGuardianThreadTitle(participant.guardianId, context),
        color: colorForKey(participant.guardianId),
        profilePhotoUrl: guardianDisplayPhotoUrl(participant.guardianId, context),
      });
    } else if (participant.kind === "staff_member" && participant.staffMemberId) {
      members.push({
        kind: "staff_member",
        id: participant.staffMemberId,
        name: staffFullName(participant.staffMemberId, context) ?? "Staff",
        color: colorForKey(participant.staffMemberId),
        profilePhotoUrl:
          context.staffMembers.get(participant.staffMemberId)?.profilePhotoUrl ?? null,
      });
    }
  }
  const kindRank = (kind: MessageThreadGroupMember["kind"]) => (kind === "guardian" ? 0 : 1);
  return members.sort(
    (a, b) => kindRank(a.kind) - kindRank(b.kind) || a.name.localeCompare(b.name),
  );
}

const GROUP_TITLE_NAME_COUNT = 3;

/** "Ana, Ben, Cara +2": the group's fallback title when it has no name. */
export function formatGroupFallbackTitle(names: string[]): string {
  const firstNames = names.map((name) => name.trim().split(/\s+/)[0] || name);
  const shown = firstNames.slice(0, GROUP_TITLE_NAME_COUNT).join(", ");
  const extra = firstNames.length - GROUP_TITLE_NAME_COUNT;
  return extra > 0 ? `${shown} +${extra}` : shown || "Group";
}

function resolveGroupThreadDisplay(
  participants: MessageThreadParticipant[],
  context: ParticipantDisplayContext,
  options: { subject?: string | null; threadId?: string | null },
) {
  const members = resolveGroupMembers(participants, context);
  // The viewer doesn't need their own name in the fallback title.
  const others = members.filter(
    (member) => !(member.kind === "guardian" && member.id === context.viewerGuardianId),
  );
  const subject = options.subject?.trim();
  return {
    title: subject || formatGroupFallbackTitle((others.length > 0 ? others : members).map((m) => m.name)),
    subtitle: `Group · ${members.length} people`,
    listAvatars: members.slice(0, 2).map((member) => ({
      name: member.name,
      color: member.color,
      profilePhotoUrl: member.profilePhotoUrl ?? null,
    })),
    color: colorForKey(options.threadId ?? members.map((m) => m.id).join("|")),
  };
}

export function resolveThreadTitle(
  participants: MessageThreadParticipant[],
  context: ParticipantDisplayContext,
  viewer: "parent" | "teacher" | "admin",
  lastMessage?: PortalMessageRow | null,
  threadMessages?: PortalMessageRow[] | null,
  group?: { subject?: string | null; threadId?: string | null },
): {
  title: string;
  subtitle?: string;
  subtitleStudents?: MessageStudentRef[];
  subtitleStudentSummaries?: MessageStudentSummary[];
  listAvatars?: MessageThreadListAvatar[];
  photoUrl?: string | null;
  color: string;
} {
  const guardianParticipant = participants.find((p) => p.kind === "guardian");
  const guardianParticipants = participants.filter((p) => p.kind === "guardian");
  const legacyFamilyParticipant = participants.find((p) => p.kind === "family");
  const staffParticipants = participants.filter((p) => p.kind === "staff_member");
  const hasOffice = participants.some((p) => p.kind === "school_office");
  const hasPlatformSupport = participants.some((p) => p.kind === "platform_support");

  // Groups first: they also have an office and a parent, so the 1:1 office branch below
  // would otherwise title them after whichever parent came first.
  if (isGroupThread(participants)) {
    return resolveGroupThreadDisplay(participants, context, group ?? {});
  }

  if (
    hasPlatformSupport &&
    staffParticipants.length === 1 &&
    !guardianParticipant &&
    !legacyFamilyParticipant
  ) {
    const staffMemberId = staffParticipants[0]?.staffMemberId;
    if (staffMemberId) {
      if (viewer === "teacher") {
        return {
          title: MUDKITCHEN_SUPPORT_TEAM_NAME,
          subtitle: "Help with MudKitchen",
          photoUrl: MUDKITCHEN_SUPPORT_LOGO_URL,
          color: MUDKITCHEN_LOGO_BRAND.cream,
        };
      }
      const staff = context.staffMembers.get(staffMemberId);
      const staffName = staff
        ? [staff.firstName, staff.lastName].filter(Boolean).join(" ")
        : "Staff";
      return {
        title: staffName,
        subtitle: MUDKITCHEN_SUPPORT_TEAM_NAME,
        photoUrl: staff?.profilePhotoUrl ?? null,
        color: MUDKITCHEN_SUPPORT_COLOR,
      };
    }
  }

  if (hasPlatformSupport && guardianParticipant?.guardianId) {
    const guardianId = guardianParticipant.guardianId;
    if (viewer === "parent") {
      return {
        title: MUDKITCHEN_SUPPORT_TEAM_NAME,
        subtitle: "Help with MudKitchen",
        photoUrl: MUDKITCHEN_SUPPORT_LOGO_URL,
        color: MUDKITCHEN_LOGO_BRAND.cream,
      };
    }
    return {
      title: resolveGuardianThreadTitle(guardianId, context),
      subtitle: MUDKITCHEN_SUPPORT_TEAM_NAME,
      photoUrl: guardianDisplayPhotoUrl(guardianId, context),
      color: MUDKITCHEN_SUPPORT_COLOR,
    };
  }

  if (
    guardianParticipants.length === 2 &&
    !hasOffice &&
    staffParticipants.length === 0 &&
    !legacyFamilyParticipant
  ) {
    const otherGuardianId =
      guardianParticipants.find(
        (participant) =>
          participant.guardianId &&
          participant.guardianId !== context.viewerGuardianId,
      )?.guardianId ??
      guardianParticipants.find((participant) => participant.guardianId)?.guardianId;

    if (otherGuardianId) {
      const guardianName = resolveGuardianThreadTitle(otherGuardianId, context);
      const familyId = guardianFamilyId(otherGuardianId, context);
      const familyName = familyId ? context.families.get(familyId)?.name : null;

      return {
        title: guardianName,
        subtitle: familyName ?? "Co-op family",
        photoUrl: guardianDisplayPhotoUrl(otherGuardianId, context),
        color: colorForKey(otherGuardianId),
      };
    }
  }

  if (hasOffice && guardianParticipant?.guardianId) {
    const guardianId = guardianParticipant.guardianId;
    const guardianName = resolveGuardianThreadTitle(guardianId, context);
    if (viewer === "parent") {
      return {
        title: context.schoolOfficeLabel,
        subtitle: "Admin",
        color: "#4A6354",
      };
    }
    if (viewer === "admin") {
      return {
        title: guardianName,
        photoUrl: guardianDisplayPhotoUrl(guardianId, context),
        color: "#4A6354",
      };
    }
    return {
      title: guardianName,
      subtitle: context.schoolOfficeLabel,
      color: "#4A6354",
    };
  }

  if (hasOffice && legacyFamilyParticipant?.familyId) {
    const family = context.families.get(legacyFamilyParticipant.familyId);
    if (viewer === "parent") {
      return {
        title: context.schoolOfficeLabel,
        subtitle: "Admin",
        color: "#4A6354",
      };
    }
    if (viewer === "admin") {
      return {
        title: resolveTeacherFamilyThreadTitle(
          legacyFamilyParticipant.familyId,
          context,
          lastMessage,
          threadMessages,
        ),
        photoUrl: familyGuardianPhotoUrl(
          legacyFamilyParticipant.familyId,
          context,
          lastMessage,
          threadMessages,
        ),
        color: "#4A6354",
      };
    }
    return {
      title: family?.name ?? "Family",
      subtitle: context.schoolOfficeLabel,
      color: "#4A6354",
    };
  }

  if (hasOffice && staffParticipants.length === 1) {
    const staff = staffParticipants[0]?.staffMemberId
      ? context.staffMembers.get(staffParticipants[0].staffMemberId)
      : null;
    const staffName = staff
      ? [staff.firstName, staff.lastName].filter(Boolean).join(" ")
      : "Staff";

    if (viewer === "teacher") {
      return {
        title: context.schoolOfficeLabel,
        subtitle: "Admin",
        color: "#4A6354",
      };
    }

    return {
      title: staffName,
      subtitle: context.schoolOfficeLabel,
      photoUrl: staff?.profilePhotoUrl ?? null,
      color: "#4A6354",
    };
  }

  if (staffParticipants.length === 2 && !guardianParticipant && !legacyFamilyParticipant) {
    const names = staffParticipants.map((participant) => {
      const staff = participant.staffMemberId
        ? context.staffMembers.get(participant.staffMemberId)
        : null;
      if (!staff) return "Staff";
      return [staff.firstName, staff.lastName].filter(Boolean).join(" ");
    });
    return {
      title: names.join(" & "),
      subtitle: "Staff",
      color: "#5E7C68",
    };
  }

  if (guardianParticipant?.guardianId && staffParticipants.length === 1) {
    const guardianId = guardianParticipant.guardianId;
    const familyId = guardianFamilyId(guardianId, context);
    const staff = staffParticipants[0]?.staffMemberId
      ? context.staffMembers.get(staffParticipants[0].staffMemberId)
      : null;
    const staffName = staff
      ? [staff.firstName, staff.lastName].filter(Boolean).join(" ")
      : "Teacher";
    const guardianName = resolveGuardianThreadTitle(guardianId, context);
    const guardianPhoto = guardianDisplayPhotoUrl(guardianId, context);

    if (viewer === "parent") {
      return {
        title: staffName,
        subtitle: staff?.roleTitle ?? "Teacher",
        photoUrl: staff?.profilePhotoUrl ?? null,
        color: "#7FA888",
      };
    }

    if (viewer === "teacher") {
      const enrolledStudents =
        familyId ? (context.familyEnrolledStudents.get(familyId) ?? []) : [];
      return {
        title: guardianName,
        subtitle:
          enrolledStudents.length > 0
            ? formatEnrolledStudentSubtitle(enrolledStudents)
            : undefined,
        subtitleStudents: toMessageStudentRefs(enrolledStudents),
        subtitleStudentSummaries: toMessageStudentSummaries(enrolledStudents),
        photoUrl: guardianPhoto,
        color: "#7FA888",
      };
    }

    const staffParticipant = staffParticipants[0];
    const staffMemberId = staffParticipant?.staffMemberId ?? null;

    return {
      title: `${guardianName}, ${staffName}`,
      subtitle: undefined,
      listAvatars: [
        {
          name: guardianName,
          color: colorForKey(guardianId),
          profilePhotoUrl: guardianPhoto,
        },
        {
          name: staffName,
          color: colorForKey(staffMemberId ?? staffName),
          profilePhotoUrl: staff?.profilePhotoUrl ?? null,
        },
      ],
      color: "#7FA888",
    };
  }

  if (legacyFamilyParticipant?.familyId && staffParticipants.length === 1) {
    const familyId = legacyFamilyParticipant.familyId;
    const staff = staffParticipants[0]?.staffMemberId
      ? context.staffMembers.get(staffParticipants[0].staffMemberId)
      : null;
    const staffName = staff
      ? [staff.firstName, staff.lastName].filter(Boolean).join(" ")
      : "Teacher";

    if (viewer === "parent") {
      return {
        title: staffName,
        subtitle: staff?.roleTitle ?? "Teacher",
        photoUrl: staff?.profilePhotoUrl ?? null,
        color: "#7FA888",
      };
    }

    if (viewer === "teacher") {
      const enrolledStudents = context.familyEnrolledStudents.get(familyId) ?? [];
      return {
        title: resolveTeacherFamilyThreadTitle(
          familyId,
          context,
          lastMessage,
          threadMessages,
        ),
        subtitle:
          enrolledStudents.length > 0
            ? formatEnrolledStudentSubtitle(enrolledStudents)
            : undefined,
        subtitleStudents: toMessageStudentRefs(enrolledStudents),
        subtitleStudentSummaries: toMessageStudentSummaries(enrolledStudents),
        photoUrl: familyGuardianPhotoUrl(
          familyId,
          context,
          lastMessage,
          threadMessages,
        ),
        color: "#7FA888",
      };
    }

    const staffParticipant = staffParticipants[0];
    const staffMemberId = staffParticipant?.staffMemberId ?? null;
    const guardianName = resolveTeacherFamilyThreadTitle(
      familyId,
      context,
      lastMessage,
      threadMessages,
    );
    const guardianPhoto = familyGuardianPhotoUrl(
      familyId,
      context,
      lastMessage,
      threadMessages,
    );

    return {
      title: `${guardianName}, ${staffName}`,
      subtitle: undefined,
      listAvatars: [
        {
          name: guardianName,
          color: colorForKey(familyId),
          profilePhotoUrl: guardianPhoto,
        },
        {
          name: staffName,
          color: colorForKey(staffMemberId ?? staffName),
          profilePhotoUrl: staff?.profilePhotoUrl ?? null,
        },
      ],
      color: "#7FA888",
    };
  }

  return { title: "Conversation", color: "#827096" };
}

export function mapMessageRow(
  row: PortalMessageRow,
  context: ParticipantDisplayContext,
): PortalMessage {
  let senderName = "Unknown";
  let profilePhotoUrl: string | null = null;

  if (row.sender_kind === "platform_support") {
    senderName = MUDKITCHEN_SUPPORT_TEAM_NAME;
    profilePhotoUrl = MUDKITCHEN_SUPPORT_LOGO_URL;
  } else if (row.sender_kind === "org_admin") {
    senderName = context.schoolOfficeLabel;
  } else if (row.sender_kind === "guardian" && row.sender_guardian_id) {
    const guardian = context.guardians.get(row.sender_guardian_id);
    senderName = guardian
      ? [guardian.firstName, guardian.lastName].filter(Boolean).join(" ")
      : "Parent";
    profilePhotoUrl = guardianDisplayPhotoUrl(row.sender_guardian_id, context);
  } else if (row.sender_kind === "guardian") {
    senderName = "Parent";
  } else if (row.sender_kind === "staff_member" && row.sender_staff_member_id) {
    const staff = context.staffMembers.get(row.sender_staff_member_id);
    senderName = staff
      ? [staff.firstName, staff.lastName].filter(Boolean).join(" ")
      : "Staff";
    profilePhotoUrl = staff?.profilePhotoUrl ?? null;
  }

  const isDeleted = Boolean(row.deleted_at);

  return {
    id: String(row.id),
    threadId: String(row.thread_id),
    body: isDeleted ? "" : row.body,
    senderUserId: String(row.sender_user_id),
    senderKind: row.sender_kind,
    senderName,
    profilePhotoUrl,
    isOwn: row.sender_user_id === context.currentUserId,
    createdAt: row.created_at,
    timeLabel: formatMessageTime(row.created_at),
    editedAt: isDeleted ? null : row.edited_at ? String(row.edited_at) : null,
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    attachments: [],
  };
}

export function mapThreadSummary(
  thread: MessageThreadRow,
  participants: MessageThreadParticipant[],
  context: ParticipantDisplayContext,
  viewer: "parent" | "teacher" | "admin",
  lastMessage: PortalMessageRow | null,
  unreadCount: number,
  threadMessages?: PortalMessageRow[] | null,
): MessageThreadSummary {
  const display = resolveThreadTitle(
    participants,
    context,
    viewer,
    lastMessage,
    threadMessages,
    { subject: thread.subject, threadId: String(thread.id) },
  );
  const isGroup = isGroupThread(participants);

  return {
    id: String(thread.id),
    programId: thread.program_id ? String(thread.program_id) : undefined,
    subject: thread.subject,
    title: display.title,
    subtitle: display.subtitle,
    subtitleStudents: display.subtitleStudents,
    subtitleStudentSummaries: display.subtitleStudentSummaries,
    listAvatars: display.listAvatars,
    photoUrl: display.photoUrl,
    color: display.color,
    lastMessagePreview: lastMessage?.deleted_at
      ? PORTAL_MESSAGE_DELETED_PREVIEW
      : lastMessage?.body ?? null,
    lastMessageAt: thread.last_message_at,
    lastMessageTimeLabel: thread.last_message_at
      ? formatMessageTime(thread.last_message_at)
      : null,
    unreadCount,
    participants,
    ...(isGroup
      ? { isGroup: true, groupMembers: resolveGroupMembers(participants, context) }
      : {}),
  };
}
