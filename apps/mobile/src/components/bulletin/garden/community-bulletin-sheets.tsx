import { useCallback, useRef, useState } from 'react';

import { BulletinComposerSheet } from '@/components/bulletin/garden/bulletin-composer-sheet';
import {
  useCommunityBulletin,
  type CommunityBulletinTab,
} from '@/components/bulletin/garden/use-community-bulletin';
import { ParentBulletinSheet } from '@/components/parent/home/sheets/parent-bulletin-sheet';
import type { BulletinPost, BulletinSubmitterKind } from '@/lib/school-bulletin/types';

export type CommunityBulletinSheetsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Tab to start on when the sheet opens (`?bulletin=mine`, a declined-post push). */
  initialTab?: CommunityBulletinTab;
  kind: BulletinSubmitterKind;
  organizationId: string;
  /** Program (co-op) portal: posts and lists are scoped to that program. */
  programId?: string | null;
  programLabel?: string | null;
  schoolName: string;
  homePosts: BulletinPost[];
  unreadPostIds?: ReadonlySet<string>;
  submissionsEnabled: boolean;
  previewMode: boolean;
  /** Close the sheet first; this navigates to the post. */
  onOpenPost: (postId: string) => void;
};

/**
 * The Home bulletin sheet with community posts: Posts / Your posts and the
 * "Write a post" composer. Shared by the parent (main + program) and teacher Home.
 */
export function CommunityBulletinSheets({
  open,
  onOpenChange,
  initialTab = 'posts',
  kind,
  organizationId,
  programId,
  programLabel,
  schoolName,
  homePosts,
  unreadPostIds,
  submissionsEnabled,
  previewMode,
  onOpenPost,
}: CommunityBulletinSheetsProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const community = useCommunityBulletin({
    open,
    initialTab,
    kind,
    organizationId,
    programId,
    homePosts,
    previewMode,
    submissionsEnabled,
  });

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  // iOS can't present a modal while another is still dismissing, so the next
  // sheet opens from the closing sheet's onDismissed.
  const openComposerNext = useRef(false);
  const openMineNext = useRef(false);

  return (
    <>
      <ParentBulletinSheet
        visible={open}
        posts={homePosts}
        unreadPostIds={unreadPostIds}
        onClose={close}
        onOpenPost={onOpenPost}
        community={community}
        schoolName={schoolName}
        onWritePost={() => {
          openComposerNext.current = true;
          close();
        }}
        onDismissed={() => {
          if (!openComposerNext.current) return;
          openComposerNext.current = false;
          setComposerOpen(true);
        }}
      />
      <BulletinComposerSheet
        visible={composerOpen}
        onClose={() => setComposerOpen(false)}
        kind={kind}
        schoolName={schoolName}
        programLabel={programId ? programLabel : null}
        blockedReason={community.blockedReason}
        onSubmit={community.submit}
        onSeeYourPosts={() => {
          openMineNext.current = true;
          setComposerOpen(false);
        }}
        onDismissed={() => {
          if (!openMineNext.current) return;
          openMineNext.current = false;
          community.openOnTab('mine');
          onOpenChange(true);
        }}
      />
    </>
  );
}
