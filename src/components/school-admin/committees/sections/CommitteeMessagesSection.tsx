"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import CommitteeSectionEmptyState from "@/components/school-admin/committees/CommitteeSectionEmptyState";
import CommitteeWorkspaceSectionFrame from "@/components/school-admin/committees/CommitteeWorkspaceSectionFrame";
import MessagesAvatar from "@/components/messages/MessagesAvatar";
import MessageAttachments from "@/components/messages/MessageAttachments";
import MessagesComposeBar from "@/components/messages/MessagesComposeBar";
import LinkifiedText from "@/components/text/LinkifiedText";
import ParentCard from "@/components/school-parent/ui/ParentCard";
import type { Committee, CommitteeMessage } from "@/lib/committees/types";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import { postCommitteeMessageViaApi } from "@/lib/committees/committee-messages-api-client";
import { formatCommitteeMessageTime } from "@/lib/committees/format-committee-message-time";
import { resolveCommitteeMessageAttachmentUrl } from "@/lib/committees/open-committee-message-attachment";
import {
  formatCommitteeAttribution,
  SCHOOL_ADMIN_ATTRIBUTION,
} from "@/lib/committees/attribution";
import { colorForKey } from "@/lib/messages/format";
import { formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { committeeOperationalSurface } from "@/components/school-admin/committees/CommitteeAttributionLabel";
import { useCommitteeNotify, useIsGardenCommittee } from "@/components/school-admin/committees/committee-surface";
import GardenCommitteeMessages from "@/components/school-admin/committees/sections/garden/GardenCommitteeMessages";
import { useCommitteePreviewData } from "@/components/school-admin/committees/committee-preview-data";

function isOwnCommitteeMessage(
  msg: CommitteeMessage,
  currentMemberId?: string,
  isAdmin = true,
): boolean {
  if (currentMemberId && msg.senderId === currentMemberId) return true;
  if (isAdmin && !msg.senderId) return true;
  return false;
}

function senderLabel(msg: CommitteeMessage): string {
  if (msg.senderRole != null) {
    return formatCommitteeAttribution({
      name: msg.senderName,
      role: msg.senderRole,
    });
  }
  if (msg.senderName === SCHOOL_ADMIN_ATTRIBUTION) {
    return SCHOOL_ADMIN_ATTRIBUTION;
  }
  return msg.senderName;
}

function CommitteeMessageBubble({
  msg,
  theme,
  composeTokens,
  currentMemberId,
  isAdmin,
  supabase,
}: {
  msg: CommitteeMessage;
  theme: ParentThemeTokens;
  composeTokens: AdminThemeTokens;
  currentMemberId?: string;
  isAdmin: boolean;
  supabase: SupabaseClient;
}) {
  const own = isOwnCommitteeMessage(msg, currentMemberId, isAdmin);
  const label = senderLabel(msg);
  const avatarKey = msg.senderId || msg.senderName;
  const attachments = msg.attachments ?? [];
  const bodyColor = own ? "#ffffff" : theme.ink;
  const linkColor =
    bodyColor === "#ffffff" || bodyColor === "#FFFFFF"
      ? "rgba(255,255,255,0.92)"
      : theme.primary;

  return (
    <div
      className={`flex items-start gap-2 ${own ? "flex-row-reverse" : ""}`}
    >
      <MessagesAvatar
        name={label}
        color={colorForKey(avatarKey)}
        size="sm"
      />
      <div
        className="max-w-[min(78%,20rem)] rounded-2xl px-2.5 py-1.5"
        style={{
          backgroundColor: own ? theme.primary : theme.white,
          border: own ? undefined : `1px solid ${theme.line}`,
        }}
      >
        {!own ? (
          <p
            className="mb-0.5 text-[10px] font-semibold leading-snug"
            style={{ color: theme.primary }}
          >
            {label}
          </p>
        ) : null}
        {msg.text ? (
          <LinkifiedText
            as="p"
            text={msg.text}
            className="whitespace-pre-wrap text-xs leading-snug"
            style={{ color: bodyColor }}
            linkColor={linkColor}
          />
        ) : null}
        {attachments.length > 0 ? (
          <MessageAttachments
            attachments={attachments}
            C={composeTokens}
            splitPane
            isOwn={own}
            resolveAttachmentUrl={(attachment) =>
              resolveCommitteeMessageAttachmentUrl(supabase, attachment)
            }
          />
        ) : null}
        <p
          className={`mt-0.5 text-right text-[10px] ${own ? "text-white/70" : ""}`}
          style={own ? undefined : { color: theme.muted }}
        >
          {formatCommitteeMessageTime(msg.createdAt ?? msg.time)}
        </p>
      </div>
    </div>
  );
}

export default function CommitteeMessagesSection({
  committee,
  theme,
  supabase,
  organizationId,
  onCommitteeChange,
  readOnly = false,
  currentMemberId,
  isAdmin = true,
  composeTokens,
  messagesApiBase,
}: {
  committee: Committee;
  theme: ParentThemeTokens;
  supabase: SupabaseClient;
  organizationId: string;
  onCommitteeChange: (committee: Committee) => void;
  readOnly?: boolean;
  currentMemberId?: string;
  isAdmin?: boolean;
  composeTokens: AdminThemeTokens;
  messagesApiBase: string;
}) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const garden = useIsGardenCommittee();
  const notify = useCommitteeNotify();
  const preview = useCommitteePreviewData();
  /** Garden: id of the message this person just sent (drives the "Sent" line). */
  const [lastSentId, setLastSentId] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [committee.messages]);

  const handleSend = async () => {
    if (!text.trim() && files.length === 0) return;
    setSending(true);
    try {
      // Marketing demos: the message only joins the thread on screen.
      // Keep chosen files on that local message (blob URLs) so a file-only
      // send still shows the attachment. Leave the URLs for the session —
      // the message lives on parent committee state across section changes.
      const newMessage: CommitteeMessage = preview
        ? {
            id: `preview-message-${committee.messages.length + 1}`,
            senderId: "",
            senderName: preview.adminName,
            senderRole: "admin",
            text: text.trim(),
            time: "",
            createdAt: new Date().toISOString(),
            ...(files.length > 0
              ? {
                  attachments: files.map((file) => ({
                    id: `preview-attachment-${crypto.randomUUID()}`,
                    fileName: file.name,
                    mimeType: file.type || null,
                    sizeBytes: file.size,
                    url: URL.createObjectURL(file),
                  })),
                }
              : {}),
          }
        : await postCommitteeMessageViaApi(messagesApiBase, committee.id, {
            organizationId,
            body: text.trim(),
            files,
          });
      setText("");
      setFiles([]);
      onCommitteeChange({
        ...committee,
        messages: [...committee.messages, newMessage],
      });
      if (garden) {
        // Garden: the "Sent" line under the conversation is the confirmation.
        setLastSentId(newMessage.id);
        notify.clearError(`committee-message-${committee.id}`);
      } else {
        notify.success("Message sent");
      }
    } catch (err) {
      notify.error(formatActionError(err, "Failed to send message."), {
        title: "Couldn't send your message",
        retry: () => void handleSend(),
        id: `committee-message-${committee.id}`,
      });
      void reportPortalOperationalError(committeeOperationalSurface(isAdmin), {
        organizationId,
        operation: "committees.messages.send",
        error: "",
      }, err);
    } finally {
      setSending(false);
    }
  };

  if (garden) {
    const lastMessage = committee.messages.at(-1);
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <GardenCommitteeMessages
          committee={committee}
          composeTokens={composeTokens}
          readOnly={readOnly}
          isOwn={(message) => isOwnCommitteeMessage(message, currentMemberId, isAdmin)}
          senderLabel={senderLabel}
          resolveAttachmentUrl={(attachment) => resolveCommitteeMessageAttachmentUrl(supabase, attachment)}
          text={text}
          onTextChange={setText}
          files={files}
          onFilesChange={setFiles}
          sending={sending}
          onSend={() => void handleSend()}
          showSent={lastSentId != null && lastMessage?.id === lastSentId}
          panelTestId="committee-messages-panel"
        />
      </div>
    );
  }

  return (
    <CommitteeWorkspaceSectionFrame
      width="narrow"
      className="flex h-full min-h-0 flex-1 flex-col"
    >
      <ParentCard
        theme={theme}
        className="flex h-full min-h-0 flex-1 flex-col !overflow-hidden !p-0"
      >
        <div
          className="flex-1 overflow-y-auto p-3 sm:p-4"
          data-testid="committee-messages-panel"
          style={{ backgroundColor: theme.white }}
        >
          {committee.messages.length === 0 ? (
            <CommitteeSectionEmptyState
              theme={theme}
              icon={MessageCircle}
              title="No messages yet"
              description="Start the conversation with your committee. Share updates, questions, and coordination with other members."
              className="!border-0 !bg-transparent !shadow-none"
            />
          ) : (
            <div className="space-y-2">
              {committee.messages.map((msg) => (
                <CommitteeMessageBubble
                  key={msg.id}
                  msg={msg}
                  theme={theme}
                  composeTokens={composeTokens}
                  currentMemberId={currentMemberId}
                  isAdmin={isAdmin}
                  supabase={supabase}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
        {!readOnly && (
          <MessagesComposeBar
            value={text}
            onChange={setText}
            files={files}
            onFilesChange={setFiles}
            onSend={() => void handleSend()}
            sending={sending}
            C={composeTokens}
            theme={theme}
            variant="parent-story"
            placeholder="Write a message…"
          />
        )}
      </ParentCard>
    </CommitteeWorkspaceSectionFrame>
  );
}
