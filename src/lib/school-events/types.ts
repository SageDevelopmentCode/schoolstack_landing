export type SchoolEventType =
  | "field_trip"
  | "no_school"
  | "community"
  | "academic"
  | "other";

export type SchoolEventColorKey =
  | "emerald"
  | "red"
  | "olive"
  | "purple"
  | "slate"
  | "blue"
  | "amber"
  | "rose"
  | "teal"
  | "indigo";

export type OrganizationEvent = {
  id: string;
  organizationId: string;
  /** Null = visible on the main portal and all program portals. */
  programId?: string;
  title: string;
  date: string;
  time?: string;
  endTime?: string;
  isAllDay: boolean;
  type: SchoolEventType;
  colorKey?: SchoolEventColorKey;
  location?: string;
  description?: string;
  sortOrder: number;
};

export type ParentCalendarInitialData = {
  events: OrganizationEvent[];
  windowStartDate?: string;
  windowEndDate?: string;
};

export type TeacherCalendarInitialData = ParentCalendarInitialData & {
  canManageEvents: boolean;
  /** Set for staff limited to certain programs: the only programs they can add events to. */
  programIds?: string[];
};
