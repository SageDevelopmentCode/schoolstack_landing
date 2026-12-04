export function buildParentMessagesInboxQuery(
  organizationId: string,
  schoolName: string,
  programId?: string,
): string {
  const params = new URLSearchParams({
    organizationId,
    schoolName,
  });
  if (programId) {
    params.set('programId', programId);
  }
  return params.toString();
}

/**
 * Query for one parent thread. `markRead: false` is for pre-loads of threads the parent has not
 * opened: the server then leaves the read stamp alone (see `thread-read-on-load.ts` on the web).
 */
export function buildParentMessageThreadQuery(
  organizationId: string,
  schoolName: string,
  options?: { markRead?: boolean },
): string {
  const params = new URLSearchParams(buildParentMessagesInboxQuery(organizationId, schoolName));
  if (options?.markRead === false) {
    params.set('markRead', '0');
  }
  return params.toString();
}
