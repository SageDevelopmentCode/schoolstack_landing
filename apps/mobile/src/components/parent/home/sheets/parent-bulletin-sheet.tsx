import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BulletinAttachmentPreviewGrid } from '@/components/bulletin/bulletin-attachment-preview-grid';
import type { CommunityBulletinModel } from '@/components/bulletin/garden/use-community-bulletin';
import { GInlineBanner } from '@/components/parent/garden/fields';
import { GSegmented } from '@/components/parent/garden/segmented';
import { GSheet } from '@/components/parent/garden/sheet';
import { Garden, GardenFonts, useGardenAccent } from '@/components/parent/garden/tokens';
import {
  GChip,
  GIcon,
  GLink,
  GOutlineButton,
  GPressable,
  GTape,
  GToyButton,
} from '@/components/parent/garden/ui';
import { NewTag } from '@/components/parent/home/sections/new-for-you';
import { formatBulletinByline } from '@/lib/school-bulletin/bulletin-audience';
import { bulletinBodyExcerpt, formatBulletinListDate } from '@/lib/school-bulletin/bulletin-format';
import { myBulletinPostState } from '@/lib/school-bulletin/bulletin-submissions';
import type { BulletinPost, MyBulletinSubmission } from '@/lib/school-bulletin/types';

type ParentBulletinSheetProps = {
  visible: boolean;
  posts: BulletinPost[];
  /** Posts the parent has not opened yet (red "New" tag). */
  unreadPostIds?: ReadonlySet<string>;
  onClose: () => void;
  onOpenPost: (postId: string) => void;
  /** Community posts: tabs, "Your posts", "Write a post" (parent and teacher Home). */
  community?: CommunityBulletinModel;
  schoolName?: string;
  onWritePost?: () => void;
  /** Runs once the sheet has fully closed (open another sheet from here, not before). */
  onDismissed?: () => void;
};

function shortDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function BulletinPostCard({
  post,
  latest,
  isNew,
  onOpen,
}: {
  post: BulletinPost;
  latest: boolean;
  isNew: boolean;
  onOpen: () => void;
}) {
  const excerpt = bulletinBodyExcerpt(post.body, 160);
  const dateLabel = formatBulletinListDate(post.publishedAt, post.createdAt);
  const canOpenDetail = Boolean(post.body.trim() || post.attachments.length > 0);
  const accent = useGardenAccent();
  const byline = formatBulletinByline(post.author);

  return (
    <GPressable
      testID={`bulletin-post-${post.id}`}
      accessibilityLabel={`${isNew ? 'New: ' : ''}${post.title}${byline ? `, ${byline}` : ''}${dateLabel ? `, ${dateLabel}` : ''}. Open post`}
      pressedScale={0.98}
      onPress={onOpen}
      style={[styles.card, latest && styles.cardLatest]}>
      {latest ? <GTape /> : null}
      <View style={styles.cardTop}>
        <GIcon name="megaphone-outline" size="sm" />
        {isNew ? <NewTag /> : null}
        {latest && !isNew ? <GChip label="Latest" tone="warning" style={styles.latestChip} /> : null}
        {dateLabel ? <GChip label={dateLabel} tone="neutral" style={styles.date} /> : null}
      </View>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{post.title}</Text>
        {byline ? <Text style={styles.byline}>{byline}</Text> : null}
      </View>
      {excerpt ? (
        <Text style={styles.excerpt} numberOfLines={3}>
          {excerpt}
        </Text>
      ) : null}
      {post.attachments.length > 0 ? (
        <BulletinAttachmentPreviewGrid attachments={post.attachments} onOpen={onOpen} />
      ) : null}
      {canOpenDetail ? (
        // Visual only: the whole card is the button (no nested pressables).
        <Text style={[styles.readMore, { color: accent.clayDeep }]}>Read more →</Text>
      ) : null}
    </GPressable>
  );
}

function LoadingRow({ label }: { label: string }) {
  return (
    <View style={styles.loadingRow} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="small" color={Garden.soft} />
      <Text style={styles.loadingCopy}>{label}</Text>
    </View>
  );
}

function EmptyPanel({ title, body, testID }: { title: string; body?: string; testID?: string }) {
  return (
    <View style={styles.empty} testID={testID}>
      <GIcon name="megaphone-outline" size="lg" />
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyCopy}>{body}</Text> : null}
    </View>
  );
}

function PostsList({
  posts,
  unreadPostIds,
  community,
  onOpenPost,
}: {
  posts: BulletinPost[];
  unreadPostIds?: ReadonlySet<string>;
  community?: CommunityBulletinModel;
  onOpenPost: (postId: string) => void;
}) {
  if (posts.length === 0) {
    if (community?.postsLoading) return <LoadingRow label="Loading the bulletin…" />;
    if (community?.postsError) {
      return (
        <GInlineBanner
          tone="error"
          title="Couldn’t load the bulletin"
          description={community.postsError}
          action={<GLink label="Try again" icon="refresh" onPress={() => void community.retryPosts()} />}
        />
      );
    }
    return (
      <EmptyPanel
        title="No announcements right now"
        body="New updates from your school will show up here when they’re posted."
        testID="bulletin-empty"
      />
    );
  }
  return (
    <>
      {community?.postsError ? (
        <GInlineBanner
          tone="warning"
          title="Showing the latest posts"
          description={community.postsError}
          action={<GLink label="Try again" icon="refresh" onPress={() => void community.retryPosts()} />}
        />
      ) : null}
      {posts.map((post, index) => (
        <BulletinPostCard
          key={post.id}
          post={post}
          latest={index === 0}
          isNew={unreadPostIds?.has(post.id) ?? false}
          onOpen={() => onOpenPost(post.id)}
        />
      ))}
      {community?.postsLoading ? <LoadingRow label="Loading older posts…" /> : null}
    </>
  );
}

function MyPostRow({
  post,
  community,
  onOpenPost,
}: {
  post: MyBulletinSubmission;
  community: CommunityBulletinModel;
  onOpenPost: (postId: string) => void;
}) {
  const state = myBulletinPostState(post);
  const busy = community.withdrawingId === post.id;
  const meta = [
    `Sent ${shortDate(post.submission.submittedAt)}`,
    state.status === 'scheduled' && post.publishedAt ? `goes up ${shortDate(post.publishedAt)}` : null,
    state.status === 'active' && post.expiresAt ? `comes down ${shortDate(post.expiresAt)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.mineRow} testID={`bulletin-mine-${post.id}`}>
      <View style={styles.mineTop}>
        <Text style={styles.mineTitle}>{post.title}</Text>
        <GChip label={state.copy.label} tone={state.copy.tone} />
      </View>
      <Text style={styles.mineMeta}>{meta}</Text>
      {state.status === 'declined' && post.submission.declineReason ? (
        <Text style={styles.declineReason}>“{post.submission.declineReason}”</Text>
      ) : null}
      {state.canWithdraw || state.canTakeDown ? (
        <View style={styles.mineActions}>
          {state.canView ? (
            <GLink label="View post" onPress={() => onOpenPost(post.id)} />
          ) : null}
          {busy ? (
            <ActivityIndicator size="small" color={Garden.soft} accessibilityLabel="Removing post" />
          ) : (
            <GOutlineButton
              testID={`bulletin-mine-withdraw-${post.id}`}
              label={state.canWithdraw ? 'Withdraw' : 'Take down'}
              accessibilityLabel={`${state.canWithdraw ? 'Withdraw' : 'Take down'} ${post.title}`}
              onPress={() => void community.withdraw(post)}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

function MyPostsList({
  community,
  onOpenPost,
}: {
  community: CommunityBulletinModel;
  onOpenPost: (postId: string) => void;
}) {
  if (community.mineLoading) return <LoadingRow label="Loading your posts…" />;
  const posts = community.mine;
  const loadFailed = (
    <GInlineBanner
      tone="error"
      title="Couldn’t load your posts"
      description={community.mineError}
      action={<GLink label="Try again" icon="refresh" onPress={() => void community.retryMine()} />}
    />
  );
  // No saved list yet, or the last successful load was empty: a failure is the
  // whole panel. Don't present the empty state as current.
  if (posts === null || posts.length === 0) {
    if (community.mineError) return loadFailed;
    return (
      <EmptyPanel
        title="You haven’t sent any posts yet."
        body="Share a lost-and-found, a bake sale or a thank-you. The school reviews each post before it goes up."
        testID="bulletin-mine-empty"
      />
    );
  }
  return (
    <>
      {community.mineError ? (
        <GInlineBanner
          tone="warning"
          title="Showing your saved posts"
          description={community.mineError}
          action={<GLink label="Try again" icon="refresh" onPress={() => void community.retryMine()} />}
        />
      ) : null}
      {posts.map((post) => (
        <MyPostRow key={post.id} post={post} community={community} onOpenPost={onOpenPost} />
      ))}
    </>
  );
}

/** Parent / teacher Home: the school bulletin as a Garden card feed, plus "Your posts". */
export function ParentBulletinSheet({
  visible,
  posts,
  unreadPostIds,
  onClose,
  onOpenPost,
  community,
  schoolName,
  onWritePost,
  onDismissed,
}: ParentBulletinSheetProps) {
  const showTabs = Boolean(community?.showTabs);
  const onMine = showTabs && community?.tab === 'mine';
  const listedPosts = community?.posts ?? posts;
  const blockedReason = community?.blockedReason ?? null;

  const footer =
    community?.enabled && onWritePost ? (
      <View style={styles.footer}>
        <Text style={styles.footerCopy} accessibilityLiveRegion="polite">
          {blockedReason ?? `Posts go to ${schoolName ?? 'the school'} for review first.`}
        </Text>
        <GToyButton
          testID="bulletin-write-post"
          label="Write a post"
          icon="create-outline"
          fullWidth
          disabled={Boolean(blockedReason)}
          accessibilityHint={blockedReason ?? undefined}
          onPress={onWritePost}
        />
      </View>
    ) : undefined;

  const subtitle = onMine
    ? 'Posts you sent and where they stand.'
    : listedPosts.length > 0
      ? `${listedPosts.length} post${listedPosts.length === 1 ? '' : 's'}`
      : undefined;

  return (
    <GSheet
      visible={visible}
      onClose={onClose}
      title="School bulletin"
      subtitle={subtitle}
      footer={footer}
      onDismissed={onDismissed}
      accessibilityLabel="Close school bulletin">
      {showTabs && community ? (
        <GSegmented
          accessibilityLabel="Bulletin"
          activeId={community.tab}
          onChange={community.setTab}
          items={[
            { id: 'posts', label: 'Posts', icon: 'megaphone-outline', testID: 'bulletin-tab-posts' },
            {
              id: 'mine',
              label: 'Your posts',
              icon: 'file-tray-outline',
              badge: community.mineCount > 0 ? community.mineCount : undefined,
              testID: 'bulletin-tab-mine',
            },
          ]}
        />
      ) : null}
      {community?.notice ? (
        <GInlineBanner
          tone={community.notice.tone}
          title={community.notice.title}
          description={community.notice.description}
          action={
            community.notice.retry ? (
              <GLink label="Retry" icon="refresh" onPress={community.notice.retry} />
            ) : null
          }
        />
      ) : null}
      {onMine && community ? (
        <MyPostsList community={community} onOpenPost={onOpenPost} />
      ) : (
        <PostsList
          posts={listedPosts}
          unreadPostIds={unreadPostIds}
          community={community}
          onOpenPost={onOpenPost}
        />
      )}
    </GSheet>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Garden.white,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Garden.ink12,
    padding: 16,
    gap: 10,
    shadowColor: Garden.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 0,
  },
  cardLatest: {
    backgroundColor: Garden.butter,
    borderColor: 'transparent',
    paddingTop: 20,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  date: {
    marginLeft: 'auto',
  },
  latestChip: {
    backgroundColor: Garden.white,
  },
  titleBlock: {
    gap: 2,
  },
  title: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 16,
    lineHeight: 21,
    color: Garden.ink,
  },
  byline: {
    fontFamily: GardenFonts.bodyBold,
    fontSize: 12.5,
    color: Garden.ink65,
  },
  excerpt: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 14,
    lineHeight: 20,
    color: Garden.ink65,
  },
  readMore: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 14,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: Garden.paper,
    borderWidth: 1.5,
    borderColor: Garden.ink10,
  },
  emptyTitle: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 15,
    color: Garden.ink,
    textAlign: 'center',
  },
  emptyCopy: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13.5,
    lineHeight: 19,
    color: Garden.soft,
    textAlign: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  loadingCopy: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    color: Garden.soft,
  },
  mineRow: {
    backgroundColor: Garden.white,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Garden.ink12,
    padding: 16,
    gap: 6,
  },
  mineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  mineTitle: {
    flex: 1,
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 15,
    lineHeight: 20,
    color: Garden.ink,
  },
  mineMeta: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 12.5,
    color: Garden.soft,
    fontVariant: ['tabular-nums'],
  },
  declineReason: {
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Garden.paper,
    fontFamily: GardenFonts.bodySemi,
    fontStyle: 'italic',
    fontSize: 13,
    lineHeight: 18,
    color: Garden.ink65,
  },
  mineActions: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 14,
  },
  footer: {
    gap: 10,
  },
  footerCopy: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 12.5,
    lineHeight: 17,
    color: Garden.soft,
  },
});
