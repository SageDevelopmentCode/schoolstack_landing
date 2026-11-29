import type { SupabaseClient } from "@supabase/supabase-js";
import { PortalRouteError } from "@/lib/api/portal-route-errors";
import {
  mapParticipantRow,
  type MessageThreadParticipantRow,
} from "@/lib/messages/mappers";
import { shouldOmitPlatformSupportThreadForViewer } from "@/lib/messages/platform-support";

export async function assertSchoolAdminCanAccessThread(
  admin: SupabaseClient,
  organizationId: string,
  threadId: string,
): Promise<void> {
  const [threadResult, participantsResult] = await Promise.all([
    admin
      .from("message_threads")
      .select("id")
      .eq("id", threadId)
      .eq("organization_id", organizationId)
      .maybeSingle(),
    admin
      .from("message_thread_participants")
      .select("*")
      .eq("thread_id", threadId)
      .eq("organization_id", organizationId),
  ]);

  if (threadResult.error) throw new Error(threadResult.error.message);
  if (participantsResult.error) throw new Error(participantsResult.error.message);
  // A thread from another school (or a made-up id) must not pass as "no restrictions".
  if (!threadResult.data) {
    throw new PortalRouteError("Thread not found.", 404, "not_found");
  }
  const participantRows = participantsResult.data;

  const participants = ((participantRows ?? []) as MessageThreadParticipantRow[]).map(
    mapParticipantRow,
  );

  if (shouldOmitPlatformSupportThreadForViewer(participants, "admin")) {
    throw new PortalRouteError("You do not have access to this thread.", 403, "forbidden");
  }
}
