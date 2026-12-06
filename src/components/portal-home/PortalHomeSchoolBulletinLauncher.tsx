"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Megaphone } from "lucide-react";
import BulletinAttachmentFullscreenViewer, {
  type BulletinAttachmentViewerState,
} from "@/components/bulletin/BulletinAttachmentFullscreenViewer";
import BulletinPostDetailDialog from "@/components/bulletin/BulletinPostDetailDialog";
import BulletinComposerDialog from "@/components/bulletin/garden/BulletinComposerDialog";
import BulletinSidePanel from "@/components/bulletin/garden/BulletinSidePanel";
import type { BulletinViewer } from "@/components/bulletin/garden/bulletin-portal-client";
import {
  useBulletinPanelModel,
  type BulletinPanelTab,
} from "@/components/bulletin/garden/useBulletinPanelModel";
import { canPreviewBulletinAttachment } from "@/lib/school-bulletin/attachment-preview";
import type {
  BulletinAttachment,
  BulletinPost,
  MyBulletinSubmission,
} from "@/lib/school-bulletin/types";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";

type PortalHomeSchoolBulletinLauncherProps = {
  theme: ParentThemeTokens;
  bulletinEnabled: boolean;
  bulletinPosts: BulletinPost[];
  /** Optional custom trigger; receives `open` to show the bulletin panel. */
  renderTrigger?: (open: () => void) => ReactNode;
  /**
   * Controlled open post (parent Home "New for you" opens a post directly). When
   * `onOpenPostIdChange` is set the launcher reads the open post from `openPostId`.
   */
  openPostId?: string | null;
  onOpenPostIdChange?: (postId: string | null) => void;
  /** Called whenever a post opens (parent Home marks it read). */
  onPostOpened?: (post: BulletinPost) => void;
  /** Who is reading (live portals). Omit in demos: nothing is fetched. */
  viewer?: BulletinViewer | null;
  /** Admin preview + demos: "Write a post" shows but is disabled. */
  previewMode?: boolean;
  /** Families/staff can send posts (from the home payload). */
  submissionsEnabled?: boolean;
  schoolName?: string;
  /** Family program portal: posts go to this program's families. */
  programLabel?: string | null;
  /** Demos and family preview: the viewer's own posts, loaded on the server. */
  initialMine?: MyBulletinSubmission[];
  /**
   * Live home pages: `?bulletin=mine` (outcome emails, activity items) opens the
   * panel on "Your posts"; `?bulletin=open` opens it on Posts. The param is
   * removed once read.
   */
  readDeepLink?: boolean;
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
  viewer = null,
  previewMode = false,
  submissionsEnabled = false,
  schoolName,
  programLabel,
  initialMine,
  readDeepLink = false,
}: PortalHomeSchoolBulletinLauncherProps) {
  const model = useBulletinPanelModel({
    viewer,
    homePosts: bulletinPosts,
    previewMode: previewMode || !viewer,
    submissionsEnabled,
    initialMine,
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalPost, setInternalPost] = useState<BulletinPost | null>(null);
  const controlled = onOpenPostIdChange !== undefined;
  // "Your posts" can sit outside the public feed (a program post on the main
  // portal, or anything past the latest 50). Those still need to open.
  const selectedPost = controlled
    ? (model.posts.find((post) => post.id === openPostId) ??
      bulletinPosts.find((post) => post.id === openPostId) ??
      model.mine?.find((post) => post.id === openPostId) ??
      null)
    : internalPost;
  const setSelectedPost = useCallback(
    (post: BulletinPost | null) => {
      if (onOpenPostIdChange) onOpenPostIdChange(post?.id ?? null);
      else setInternalPost(post);
      if (post) onPostOpened?.(post);
    },
    [onOpenPostIdChange, onPostOpened],
  );
  const [viewerState, setViewerState] = useState<BulletinAttachmentViewerState | null>(null);

  const { onOpen } = model;
  const openPanel = useCallback(
    (tab: BulletinPanelTab = "posts") => {
      setSidebarOpen(true);
      onOpen(tab);
    },
    [onOpen],
  );

  // Escape: the fullscreen viewer has no handler of its own. The detail dialog
  // and composer close themselves; the panel ignores Escape while they're up.
  useEffect(() => {
    if (!viewerState) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setViewerState(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewerState]);

  useEffect(() => {
    if (!readDeepLink || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const value = url.searchParams.get("bulletin");
    if (value !== "mine" && value !== "open") return;
    url.searchParams.delete("bulletin");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    queueMicrotask(() => openPanel(value === "mine" ? "mine" : "posts"));
  }, [openPanel, readDeepLink]);

  const handleCloseSidebar = () => {
    // A dialog or the viewer is on top: Escape belongs to it.
    if (selectedPost || viewerState || model.composerOpen) return;
    setSidebarOpen(false);
    setSelectedPost(null);
    setViewerState(null);
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger(() => openPanel("posts"))
      ) : (
        <button
          type="button"
          onClick={() => openPanel("posts")}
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

      <BulletinSidePanel
        theme={theme}
        open={sidebarOpen}
        onClose={handleCloseSidebar}
        model={model}
        bulletinEnabled={bulletinEnabled}
        schoolName={schoolName}
        onOpenPost={setSelectedPost}
      />

      <BulletinComposerDialog
        theme={theme}
        open={model.composerOpen}
        kind={viewer?.kind ?? "family"}
        schoolName={schoolName}
        programLabel={programLabel}
        disabledReason={
          model.previewMode
            ? "Posting is turned off in this preview."
            : model.atPendingLimit
              ? `You have ${model.pendingCount} posts waiting for review. You can send another once one is reviewed.`
              : null
        }
        onClose={model.closeComposer}
        onSubmit={model.submit}
        onDone={model.afterSubmitted}
      />

      <BulletinPostDetailDialog
        theme={theme}
        post={selectedPost}
        open={Boolean(selectedPost)}
        closeDisabled={Boolean(viewerState)}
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
