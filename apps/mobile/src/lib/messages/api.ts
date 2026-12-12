import {
  BroadcastSendError,
  type AdminBroadcastAudienceState,
  type AdminBroadcastOptionClassroom,
  type AdminBroadcastOptionProgram,
  type BroadcastPreviewResponse,
  type BroadcastSendResponse,
} from '@/lib/messages/admin-broadcast';
import {
  deletePortalMessageRequest,
  patchPortalMessage,
} from '@/lib/messages/message-mutations';
import {
  fetchSchoolAdminApi,
  fetchSchoolAdminApiFormData,
} from '@/lib/school-admin-api';
import { assertApiAuthenticated, getApiAuthHeaders } from '@/lib/auth/auth-session';
import {
  assertPreviewWriteAllowed,
  isPreviewSessionActive,
} from '@/lib/platform-admin/preview-session-store';
import { resolveSchoolAdminPreviewPath } from '@/lib/platform-admin/mobile-preview-api';
import { appendLocalFileToFormData } from '@/lib/upload/append-local-file-to-form-data';
import type {
  MessageContact,
  MessageThreadDetail,
  MessagesInboxData,
  PortalMessage,
  StagedMessageFile,
} from '@/lib/messages/types';

const BASE_PATH = '/api/school-admin/messages';

const siteUrl = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? 'https://trymudkitchen.com';

function buildQuery(organizationId: string, schoolName: string): string {
  return new URLSearchParams({
    organizationId,
    schoolName,
  }).toString();
}

export async function loadMessagesInbox(
  organizationId: string,
  schoolName: string,
): Promise<MessagesInboxData> {
  const query = buildQuery(organizationId, schoolName);
  return fetchSchoolAdminApi<MessagesInboxData>(`${BASE_PATH}/threads?${query}`);
}

export async function loadMessagesContacts(
  organizationId: string,
  schoolName: string,
): Promise<MessageContact[]> {
  const query = buildQuery(organizationId, schoolName);
  const payload = await fetchSchoolAdminApi<{ contacts: MessageContact[] }>(
    `${BASE_PATH}/contacts?${query}`,
  );
  return payload.contacts ?? [];
}

export async function loadMessageThread(
  threadId: string,
  organizationId: string,
  schoolName: string,
): Promise<MessageThreadDetail> {
  const query = buildQuery(organizationId, schoolName);
  const payload = await fetchSchoolAdminApi<{ thread: MessageThreadDetail }>(
    `${BASE_PATH}/threads/${threadId}?${query}`,
  );
  return payload.thread;
}

export async function createMessageThread(
  organizationId: string,
  contact: MessageContact,
): Promise<string> {
  const payload = await fetchSchoolAdminApi<{ threadId: string }>(`${BASE_PATH}/threads`, {
    method: 'POST',
    body: {
      organizationId,
      contact: {
        key: contact.key,
        kind: contact.kind,
        guardianId: contact.guardianId,
        familyId: contact.familyId,
        staffMemberId: contact.staffMemberId,
        name: contact.name,
      },
    },
  });
  return payload.threadId;
}

/**
 * Admin: start a group (school office + these parents/staff; everyone sees every reply).
 * Always creates a new thread, even when another group has the same people.
 */
export async function createMessageGroup(
  organizationId: string,
  members: MessageContact[],
  name: string,
): Promise<string> {
  const payload = await fetchSchoolAdminApi<{ threadId: string }>(`${BASE_PATH}/threads`, {
    method: 'POST',
    body: {
      organizationId,
      group: {
        name: name.trim() || undefined,
        members: members.map((member) => ({
          kind: member.kind,
          guardianId: member.guardianId,
          staffMemberId: member.staffMemberId,
        })),
      },
    },
  });
  return payload.threadId;
}

export async function sendMessage(
  threadId: string,
  params: {
    organizationId: string;
    organizationSlug: string;
    schoolName: string;
    body: string;
    files?: StagedMessageFile[];
  },
): Promise<PortalMessage> {
  const { organizationId, organizationSlug, schoolName, body, files = [] } = params;

  if (files.length > 0) {
    const formData = new FormData();
    formData.append('organizationId', organizationId);
    formData.append('organizationSlug', organizationSlug);
    formData.append('schoolName', schoolName);
    formData.append('body', body);
    for (const file of files) {
      await appendLocalFileToFormData(formData, 'files', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType ?? 'application/octet-stream',
      });
    }

    const payload = await fetchSchoolAdminApiFormData<{ message: PortalMessage }>(
      `${BASE_PATH}/threads/${threadId}/messages`,
      formData,
    );
    return payload.message;
  }

  const payload = await fetchSchoolAdminApi<{ message: PortalMessage }>(
    `${BASE_PATH}/threads/${threadId}/messages`,
    {
      method: 'POST',
      body: {
        organizationId,
        organizationSlug,
        schoolName,
        body,
      },
    },
  );
  return payload.message;
}

export async function editMessage(
  threadId: string,
  messageId: string,
  params: { organizationId: string; schoolName: string; body: string },
): Promise<PortalMessage> {
  return patchPortalMessage(fetchSchoolAdminApi, BASE_PATH, threadId, messageId, params);
}

export async function deleteMessage(
  threadId: string,
  messageId: string,
  params: { organizationId: string; schoolName: string },
): Promise<PortalMessage> {
  return deletePortalMessageRequest(
    fetchSchoolAdminApi,
    BASE_PATH,
    threadId,
    messageId,
    params,
  );
}

export async function fetchMessagesUnreadCount(
  organizationId: string,
  schoolName: string,
): Promise<number> {
  const query = buildQuery(organizationId, schoolName);
  const payload = await fetchSchoolAdminApi<{ unreadCount: number }>(
    `${BASE_PATH}/unread-count?${query}`,
  );
  return payload.unreadCount ?? 0;
}

export async function loadBroadcastOptions(organizationId: string): Promise<{
  programs: AdminBroadcastOptionProgram[];
  classrooms: AdminBroadcastOptionClassroom[];
}> {
  const query = new URLSearchParams({ organizationId }).toString();
  return fetchSchoolAdminApi<{
    programs: AdminBroadcastOptionProgram[];
    classrooms: AdminBroadcastOptionClassroom[];
  }>(`${BASE_PATH}/broadcast/options?${query}`);
}

export async function previewBroadcastAudience(
  organizationId: string,
  audience: AdminBroadcastAudienceState,
): Promise<BroadcastPreviewResponse> {
  return fetchSchoolAdminApi<BroadcastPreviewResponse>(`${BASE_PATH}/broadcast/preview`, {
    method: 'POST',
    body: { organizationId, audience },
  });
}

export async function sendBroadcast(params: {
  organizationId: string;
  organizationSlug: string;
  schoolName: string;
  body: string;
  audience: AdminBroadcastAudienceState;
  broadcastBatchId: string;
  files?: StagedMessageFile[];
}): Promise<BroadcastSendResponse> {
  const {
    organizationId,
    organizationSlug,
    schoolName,
    body,
    audience,
    broadcastBatchId,
    files = [],
  } = params;

  assertPreviewWriteAllowed('POST');
  const path = `${BASE_PATH}/broadcast`;
  if (resolveSchoolAdminPreviewPath(path) || isPreviewSessionActive()) {
    throw new Error('Preview mode is read-only.');
  }

  const formData = new FormData();
  formData.append('organizationId', organizationId);
  formData.append('organizationSlug', organizationSlug);
  formData.append('schoolName', schoolName);
  formData.append('body', body);
  formData.append('audience', JSON.stringify(audience));
  formData.append('broadcastBatchId', broadcastBatchId);
  for (const file of files) {
    await appendLocalFileToFormData(formData, 'files', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    });
  }

  const response = await fetch(`${siteUrl}${path}`, {
    method: 'POST',
    headers: await getApiAuthHeaders(false),
    body: formData,
  });

  const rawText = await response.text();
  let payload = {} as BroadcastSendResponse & { error?: string; failures?: BroadcastSendResponse['failures'] };
  if (rawText.trim()) {
    try {
      payload = JSON.parse(rawText) as typeof payload;
    } catch {
      payload = {} as typeof payload;
    }
  }

  await assertApiAuthenticated(response);
  if (!response.ok) {
    const failures = Array.isArray(payload.failures) ? payload.failures : [];
    throw new BroadcastSendError(
      typeof payload.error === 'string' ? payload.error : 'Request failed.',
      failures,
    );
  }

  return {
    sentCount: payload.sentCount ?? 0,
    failedCount: payload.failedCount ?? 0,
    failures: Array.isArray(payload.failures) ? payload.failures : [],
  };
}

export function mergeMessages(
  existing: PortalMessage[],
  incoming: PortalMessage[],
): PortalMessage[] {
  const map = new Map<string, PortalMessage>();
  for (const message of existing) {
    map.set(message.id, message);
  }
  for (const message of incoming) {
    map.set(message.id, message);
  }
  return [...map.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
