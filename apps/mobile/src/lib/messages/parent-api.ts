import {
  deletePortalMessageRequest,
  patchPortalMessage,
} from '@/lib/messages/message-mutations';
import { fetchParentApi, fetchParentApiFormData } from '@/lib/parent/parent-portal-api';
import { appendLocalFileToFormData } from '@/lib/upload/append-local-file-to-form-data';
import {
  buildParentMessageThreadQuery,
  buildParentMessagesInboxQuery,
} from '@/lib/messages/parent-messages-inbox-query';
import { mudKitchenSupportContact } from '@/lib/messages/platform-support';
import type {
  MessageContact,
  MessageThreadDetail,
  MessagesInboxData,
  PortalMessage,
  StagedMessageFile,
} from '@/lib/messages/types';

const BASE_PATH = '/api/parent-portal/messages';

export async function loadParentMessagesInbox(
  organizationId: string,
  schoolName: string,
  programId?: string,
): Promise<MessagesInboxData> {
  const query = buildParentMessagesInboxQuery(organizationId, schoolName, programId);
  return fetchParentApi<MessagesInboxData>(`${BASE_PATH}/threads?${query}`);
}

export async function loadParentMessageThread(
  threadId: string,
  organizationId: string,
  schoolName: string,
  options?: { preload?: boolean },
): Promise<MessageThreadDetail> {
  // A pre-load must not mark the thread read: the parent hasn't opened it yet.
  const query = buildParentMessageThreadQuery(organizationId, schoolName, {
    markRead: !options?.preload,
  });
  const payload = await fetchParentApi<{ thread: MessageThreadDetail }>(
    `${BASE_PATH}/threads/${threadId}?${query}`,
  );
  return payload.thread;
}

export async function createParentMessageThread(
  organizationId: string,
  contact: MessageContact,
  options?: { programId?: string },
): Promise<string> {
  const payload = await fetchParentApi<{ threadId: string }>(`${BASE_PATH}/threads`, {
    method: 'POST',
    body: {
      organizationId,
      programId: options?.programId,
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

export async function createMudKitchenSupportThread(organizationId: string): Promise<string> {
  return createParentMessageThread(organizationId, mudKitchenSupportContact());
}

export async function sendParentMessage(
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

    const payload = await fetchParentApiFormData<{ message: PortalMessage }>(
      `${BASE_PATH}/threads/${threadId}/messages`,
      formData,
    );
    return payload.message;
  }

  const payload = await fetchParentApi<{ message: PortalMessage }>(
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

export async function editParentMessage(
  threadId: string,
  messageId: string,
  params: { organizationId: string; schoolName: string; body: string },
): Promise<PortalMessage> {
  return patchPortalMessage(fetchParentApi, BASE_PATH, threadId, messageId, params);
}

export async function deleteParentMessage(
  threadId: string,
  messageId: string,
  params: { organizationId: string; schoolName: string },
): Promise<PortalMessage> {
  return deletePortalMessageRequest(fetchParentApi, BASE_PATH, threadId, messageId, params);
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
