import type { SupabaseClient } from "@supabase/supabase-js";
import { isGroupThread } from "./group-threads";
import { formatGroupFallbackTitle } from "./mappers";
import type { MessageParticipantKind } from "./types";

/**
 * The display name of a group thread for notifications ("Field trip" or "Ana, Ben, Cara +2"),
 * or null when the thread is not a group.
 */
export async function loadGroupThreadLabel(
  admin: SupabaseClient,
  organizationId: string,
  threadId: string,
): Promise<string | null> {
  const [threadResult, participantsResult] = await Promise.all([
    admin
      .from("message_threads")
      .select("subject")
      .eq("id", threadId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    admin
      .from("message_thread_participants")
      .select("participant_kind, guardian_id, staff_member_id")
      .eq("thread_id", threadId)
      .eq("organization_id", organizationId),
  ]);
  if (threadResult.error) throw new Error(threadResult.error.message);
  if (participantsResult.error) throw new Error(participantsResult.error.message);

  const participants = (participantsResult.data ?? []) as {
    participant_kind: MessageParticipantKind;
    guardian_id: string | null;
    staff_member_id: string | null;
  }[];
  if (!isGroupThread(participants.map((row) => ({ kind: row.participant_kind })))) {
    return null;
  }

  const subject = typeof threadResult.data?.subject === "string"
    ? threadResult.data.subject.trim()
    : "";
  if (subject) return subject;

  const guardianIds = participants.flatMap((row) => (row.guardian_id ? [row.guardian_id] : []));
  const staffIds = participants.flatMap((row) =>
    row.staff_member_id ? [row.staff_member_id] : [],
  );
  const [guardians, staff] = await Promise.all([
    guardianIds.length > 0
      ? admin
          .from("guardians")
          .select("first_name")
          .eq("organization_id", organizationId)
          .in("id", guardianIds)
      : Promise.resolve({ data: [], error: null }),
    staffIds.length > 0
      ? admin
          .from("staff_members")
          .select("first_name")
          .eq("organization_id", organizationId)
          .in("id", staffIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const names = [...(guardians.data ?? []), ...(staff.data ?? [])]
    .map((row) => (typeof row.first_name === "string" ? row.first_name : ""))
    .filter(Boolean);
  return names.length > 0 ? formatGroupFallbackTitle(names) : "Group";
}

/** "Ana Smith in Field trip": the sender line for group notifications. */
export function groupSenderLabel(senderName: string, groupLabel: string | null): string {
  return groupLabel ? `${senderName} in ${groupLabel}` : senderName;
}
