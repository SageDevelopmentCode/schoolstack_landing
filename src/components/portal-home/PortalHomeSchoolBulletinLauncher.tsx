"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Megaphone } from "lucide-react";
import BulletinAllPostsSidebar from "@/components/bulletin/BulletinAllPostsSidebar";
import BulletinAttachmentFullscreenViewer, {
  type BulletinAttachmentViewerState,
} from "@/components/bulletin/BulletinAttachmentFullscreenViewer";
import BulletinPostDetailDialog from "@/components/bulletin/BulletinPostDetailDialog";
import { canPreviewBulletinAttachment } from "@/lib/school-bulletin/attachment-preview";
import type { BulletinAttachment, BulletinPost } from "@/lib/school-bulletin/types";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";

type PortalHomeSchoolBulletinLauncherProps = {
  theme: ParentThemeTokens;
  bulletinEnabled: boolean;
  bulletinPosts: BulletinPost[];
  /** Optional custom trigger; receives `open` to show the bulletin sidebar. */
  renderTrigger?: (open: () => void) => ReactNode;
  /**
   * Controlled open post (parent Home "New for you" opens a post directly). When
   * `onOpenPostIdChange` is set the launcher reads the open post from `openPostId`.
   */
  openPostId?: string | null;
  onOpenPostIdChange?: (postId: string | null) => void;
  /** Called whenever a post opens (parent Home marks it read). */
  onPostOpened?: (post: BulletinPost) => void;
};

function buildViewerState(
  attachments: BulletinAttachment[],
  attachment: BulletinAttachment,
): BulletinAttachmentViewerState {
  const previewable = attachments.filter(
    (item) => item.downloadUrl && canPreviewBulletinAttachment(item.mimeType),
  );
  const index = previewable.findIndex((item) => item.id === attachment.id);
  return {
    attachments: previewable,
    index: index >= 0 ? index : 0,
  };
}

export default function PortalHomeSchoolBulletinLauncher({
  theme,
  bulletinEnabled,
  bulletinPosts,
  renderTrigger,
  openPostId,
  onOpenPostIdChange,
  onPostOpened,
}: PortalHomeSchoolBulletinLauncherProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalPost, setInternalPost] = useState<BulletinPost | null>(null);
  const controlled = onOpenPostIdChange !== undefined;
  const selectedPost = controlled
    ? (bulletinPosts.find((post) => post.id === openPostId) ?? null)
    : internalPost;
  const setSelectedPost = useCallback(
    (post: BulletinPost | null) => {
      if (onOpenPostIdChange) onOpenPostIdChange(post?.id ?? null);
      else setInternalPost(post);
      if (post) onPostOpened?.(post);
    },
    [onOpenPostIdChange, onPostOpened],
  );
  const [viewerState, setViewerState] = useState<BulletinAttachmentViewerState | null>(
    null,
  );

  useEffect(() => {
    if (!sidebarOpen && !selectedPost && !viewerState) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (viewerState) {
        setViewerState(null);
      } else if (selectedPost) {
        setSelectedPost(null);
      } else if (sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen, selectedPost, setSelectedPost, viewerState]);

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
    setSelectedPost(null);
    setViewerState(null);
  };

  return (
    <>
      {renderTrigger ? renderTrigger(() => setSidebarOpen(true)) : (
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-opacity hover:opacity-90"
        style={{
          backgroundColor: theme.info,
          color: theme.white,
          boxShadow: theme.shadowPill,
        }}
      >
        <Megaphone className="h-4 w-4" aria-hidden="true" />
        School Bulletin
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
      )}

      <BulletinAllPostsSidebar
        theme={theme}
        posts={bulletinPosts}
        bulletinEnabled={bulletinEnabled}
        open={sidebarOpen}
        onClose={handleCloseSidebar}
        onOpenPost={setSelectedPost}
      />

      <BulletinPostDetailDialog
        theme={theme}
        post={selectedPost}
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        onOpenAttachment={(attachment) => {
          if (!selectedPost) return;
          setViewerState(buildViewerState(selectedPost.attachments, attachment));
        }}
      />

      <BulletinAttachmentFullscreenViewer
        theme={theme}
        viewerState={viewerState}
        open={Boolean(viewerState)}
        onClose={() => setViewerState(null)}
        onChangeIndex={(index) => {
          if (!viewerState) return;
          setViewerState({ ...viewerState, index });
        }}
      />
    </>
  );
}
