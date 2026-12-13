"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CommitteeActivityItem } from "@/lib/committees/activity-feed";
import type { CommitteeJoinRequest, CommitteeRole } from "@/lib/committees/types";

/*
 * Fixture data for marketing demos of the admin Committees pages (e.g. the walkthrough's
 * DemoAdminGardenCommittees). When provided, nothing touches the network:
 * - the views that load their own data on mount (join requests, home and Activity feeds)
 *   read it from here;
 * - tasks and messages change locally, through `onCommitteeChange`, instead of saving;
 * - join requests resolve through `resolveJoinRequest`;
 * - the workspace shows the other sections read-only and leaves out Projects and Settings.
 * Absent (every real admin page), nothing changes.
 */
export type CommitteePreviewData = {
  joinRequests: CommitteeJoinRequest[];
  activityByCommitteeId: Record<string, CommitteeActivityItem[]>;
  /** Who the demo admin is, for messages they send. */
  adminName: string;
  /** Approve or decline a request in the demo's own state. */
  resolveJoinRequest: (
    request: CommitteeJoinRequest,
    outcome: "approved" | "declined",
    memberRole: CommitteeRole,
    /** The duty role the new member takes over, if any. */
    dutyRoleId: string | null,
  ) => void;
};

const CommitteePreviewDataContext = createContext<CommitteePreviewData | null>(null);

export function CommitteePreviewDataProvider({
  value,
  children,
}: {
  value: CommitteePreviewData;
  children: ReactNode;
}) {
  return <CommitteePreviewDataContext.Provider value={value}>{children}</CommitteePreviewDataContext.Provider>;
}

export function useCommitteePreviewData(): CommitteePreviewData | null {
  return useContext(CommitteePreviewDataContext);
}
