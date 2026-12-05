"use client";

import { Megaphone } from "lucide-react";
import BulletinAttachmentViewer from "@/components/bulletin/BulletinAttachmentViewer";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { GIcon, GKicker } from "@/components/school-parent/garden/ui";
import LinkifiedText from "@/components/text/LinkifiedText";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { formatBulletinByline } from "@/lib/school-bulletin/bulletin-audience";
import type { BulletinAttachment, BulletinPost } from "@/lib/school-bulletin/types";

type BulletinPostDetailDialogProps = {
  theme: ParentThemeTokens;
  post: BulletinPost | null;
  open: boolean;
  /** The fullscreen attachment viewer is on top: it owns Escape. */
  closeDisabled?: boolean;
  onClose: () => void;
  onOpenAttachment: (attachment: BulletinAttachment, index: number) => void;
};

function formatBulletinDetailDate(value?: string): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * One bulletin post (parent + teacher web, Garden dialog; a bottom sheet on
 * phones). Community posts show who wrote them under the title.
 */
export default function BulletinPostDetailDialog({
  theme,
  post,
  open,
  closeDisabled = false,
  onClose,
  onOpenAttachment,
}: BulletinPostDetailDialogProps) {
  const dateLabel = formatBulletinDetailDate(post?.publishedAt ?? post?.createdAt);
  const byline = post ? formatBulletinByline(post.author) : "";
  const meta = [byline, dateLabel].filter(Boolean).join(" · ");

  return (
    <GDialog
      theme={theme}
      open={open && Boolean(post)}
      onClose={onClose}
      closeDisabled={closeDisabled}
      title={post?.title ?? ""}
      description={meta || undefined}
      icon={<GIcon size="md"><Megaphone aria-hidden /></GIcon>}
      size="lg"
      data-testid="bulletin-post-dialog"
    >
      {post ? (
        <div className="flex flex-col gap-5">
          {post.body.trim() ? (
            <LinkifiedText
              as="p"
              text={post.body}
              className="m-0 whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-[var(--sf-ink)]/85"
              linkColor={theme.primaryDark}
            />
          ) : null}
          {post.attachments.length > 0 ? (
            <div>
              <GKicker className="mb-2">Attachments</GKicker>
              <BulletinAttachmentViewer theme={theme} attachments={post.attachments} onOpenAttachment={onOpenAttachment} />
            </div>
          ) : null}
        </div>
      ) : null}
    </GDialog>
  );
}
