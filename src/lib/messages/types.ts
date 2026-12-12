export type MessageParticipantKind =
  | "family"
  | "guardian"
  | "staff_member"
  | "school_office"
  | "platform_support";

export type PortalMessageSenderKind =
  | "guardian"
  | "staff_member"
  | "org_admin"
  | "platform_support";

export type MessageParticipantInput =
  | { kind: "family"; familyId: string }
  | { kind: "guardian"; guardianId: string }
  | { kind: "staff_member"; staffMemberId: string }
  | { kind: "school_office" }
  | { kind: "platform_support" };

export type MessageContactKind =
  | "guardian"
  | "staff_member"
  | "school_office"
  | "platform_support";

export type MessageStudentRef = {
  id: string;
  name: string;
};

export type MessageStudentSummary = {
  id: string;
  firstName: string;
  lastName: string;
  grade: string | null;
  dateOfBirth: string | null;
  status: string;
  familyId: string;
  familyName: string | null;
  primaryContactName: string | null;
  primaryContactEmail: string | null;
  programNames: string[];
  classroomNames: string[];
  enrolledAt: string;
  assignedTeachers: { id: string; name: string }[];
  assignedTeacherNames: string;
  profilePhotoUrl: string | null;
};

export type MessageContact = {
  key: string;
  kind: MessageContactKind;
  guardianId?: string;
  familyId?: string;
  staffMemberId?: string;
  name: string;
  subtitle?: string;
  subtitleStudents?: MessageStudentRef[];
  subtitleStudentSummaries?: MessageStudentSummary[];
  color: string;
  profilePhotoUrl?: string | null;
};

export type MessageContactInput = Omit<MessageContact, "color"> & {
  color?: string;
};

export type MessageThreadParticipant = {
  id: string;
  kind: MessageParticipantKind;
  familyId: string | null;
  guardianId: string | null;
  staffMemberId: string | null;
};

export type PortalMessage = {
  id: string;
  threadId: string;
  body: string;
  senderUserId: string;
  senderKind: PortalMessageSenderKind;
  senderName: string;
  profilePhotoUrl?: string | null;
  isOwn: boolean;
  createdAt: string;
  timeLabel: string;
  editedAt: string | null;
  deletedAt: string | null;
  attachments: MessageAttachment[];
  pending?: boolean;
};

export type MessageAttachment = {
  id: string;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number | null;
  url?: string | null;
};

export type MessageThreadListAvatar = {
  name: string;
  color: string;
  profilePhotoUrl?: string | null;
};

/** One person in an admin-created group thread (the school office is not listed). */
export type MessageThreadGroupMember = {
  kind: "guardian" | "staff_member";
  id: string;
  name: string;
  color: string;
  profilePhotoUrl?: string | null;
};

export type MessageThreadSummary = {
  id: string;
  programId?: string;
  subject: string | null;
  title: string;
  subtitle?: string;
  subtitleStudents?: MessageStudentRef[];
  subtitleStudentSummaries?: MessageStudentSummary[];
  listAvatars?: MessageThreadListAvatar[];
  photoUrl?: string | null;
  color: string;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  lastMessageTimeLabel: string | null;
  unreadCount: number;
  participants: MessageThreadParticipant[];
  /** Set only for group threads (office + 2 or more people); see `isGroupThread`. */
  isGroup?: boolean;
  groupMembers?: MessageThreadGroupMember[];
};

export type MessageThreadDetail = MessageThreadSummary & {
  messages: PortalMessage[];
};

export type MessagesViewerContext = {
  staffMemberId?: string | null;
  staffDisplayName?: string | null;
};

export type MessagesInboxData = {
  threads: MessageThreadSummary[];
  contacts: MessageContact[];
  viewerContext?: MessagesViewerContext;
  guardianId?: string | null;
  threadsDeferred?: boolean;
};
