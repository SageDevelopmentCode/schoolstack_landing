import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BulletinAttachmentList } from '@/components/bulletin/bulletin-attachment-list';
import { useBulletinDetailPost } from '@/components/bulletin/garden/use-bulletin-detail-post';
import { LinkifiedText } from '@/components/text/linkified-text';
import {
  BulletinAttachmentViewerModal,
  type BulletinAttachmentViewerState,
} from '@/components/bulletin/bulletin-attachment-viewer-modal';
import { StoryDisplayHeading } from '@/components/story/story-display-heading';
import { StorySectionKicker } from '@/components/story/story-section-kicker';
import { useParentHome } from '@/contexts/parent-home-context';
import { useParentPortalContext } from '@/contexts/parent-portal-context';
import { peekParentProgramHomeBulletinPosts } from '@/contexts/parent-program-home-context';
import { useParentTheme } from '@/contexts/parent-theme-context';
import { Story, StoryFonts } from '@/constants/story-theme';
import { SCREEN_HORIZONTAL_PADDING } from '@/constants/screen-layout';
import { Spacing } from '@/constants/theme';
import { buildBulletinImageViewerState } from '@/lib/school-bulletin/attachment-preview';
import { formatBulletinByline } from '@/lib/school-bulletin/bulletin-audience';
import { formatBulletinDetailDate } from '@/lib/school-bulletin/bulletin-format';
import { parentBulletinDetailLoadedPosts } from '@/lib/school-bulletin/find-bulletin-post';
import { markParentContentRead } from '@/lib/parent/parent-content-reads';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';
import { usePortalPreview } from '@/lib/portal-preview-gating';

type ParentBulletinDetailScreenProps = {
  postId: string;
  /** Opened from a program (co-op) portal: load the post in that program's scope. */
  programId?: string | null;
};

export function ParentBulletinDetailScreen({ postId, programId = null }: ParentBulletinDetailScreenProps) {
  const theme = useParentTheme();
  const router = useRouter();
  const { data } = useParentHome();
  const {
    organizationId: portalOrganizationId,
    slug,
    programsByPortalSlug,
    isLoading: portalContextsLoading,
  } = useParentPortalContext();
  const [viewerState, setViewerState] = useState<BulletinAttachmentViewerState | null>(null);

  // The main Home may never load in a program-only session.
  const organizationId = data?.organizationId ?? portalOrganizationId;
  const { reportError } = useMobileErrorReporter(organizationId);
  const { isPreview } = usePortalPreview();
  // Opened from a program Home: that Home's posts are still in memory, though
  // its provider has no data on this route (it sits outside the program's routes).
  const programPortalSlug = programId
    ? Object.entries(programsByPortalSlug).find(([, program]) => program.programId === programId)?.[0]
    : undefined;
  const mainHomeBulletinPosts = data?.bulletinPosts;
  const mainHomeLoaded = data != null;
  const homePosts = useMemo(
    () =>
      parentBulletinDetailLoadedPosts({
        programId,
        mainHomePosts: mainHomeLoaded ? mainHomeBulletinPosts ?? [] : null,
        programHomePosts:
          programPortalSlug && organizationId
            ? peekParentProgramHomeBulletinPosts(organizationId, slug, programPortalSlug)
            : null,
      }),
    [mainHomeBulletinPosts, mainHomeLoaded, organizationId, programId, programPortalSlug, slug],
  );
  const { post, status, retry } = useBulletinDetailPost({
    postId,
    // Posts either Home already showed open at once (preview never fetches);
    // anything else is fetched, in the program's scope when there is one.
    homePosts,
    kind: 'family',
    organizationId,
    programId,
    // A push or link doesn't say which program: try the family's programs too.
    fallbackProgramIds: programId
      ? []
      : portalContextsLoading
        ? null
        : Object.values(programsByPortalSlug).map((program) => program.programId),
    previewMode: isPreview,
  });
  const dateLabel = post ? formatBulletinDetailDate(post.publishedAt, post.createdAt) : '';
  const byline = formatBulletinByline(post?.author);
  const postFound = post != null;
  // Opening the post clears it from the Home "New for you" strip (never in staff preview).
  useEffect(() => {
    if (!postFound || isPreview) return;
    markParentContentRead(organizationId, 'bulletin_post', postId, reportError);
  }, [isPreview, organizationId, postFound, postId, reportError]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: Story.paper }]} edges={['top', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: theme.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}>
          <Ionicons name="chevron-back" size={20} color={theme.primary} />
          <Text style={[styles.backLabel, { color: theme.primary }]}>Back</Text>
        </Pressable>

        {post ? (
          <View style={styles.hero}>
            <View style={[styles.iconTile, { backgroundColor: theme.infoBg }]}>
              <Ionicons name="megaphone-outline" size={18} color={theme.info} />
            </View>
            <View style={styles.heroCopy}>
              <StorySectionKicker style={styles.kicker}>School bulletin</StorySectionKicker>
              <StoryDisplayHeading size="section">{post.title}</StoryDisplayHeading>
              {byline ? (
                <Text style={[styles.byline, { color: theme.ink }]} testID="bulletin-detail-byline">
                  {byline}
                </Text>
              ) : null}
              {dateLabel ? (
                <Text style={[styles.date, { color: theme.muted }]}>{dateLabel}</Text>
              ) : null}
            </View>
          </View>
        ) : status === 'loading' ? (
          <StoryDisplayHeading size="section">School bulletin</StoryDisplayHeading>
        ) : status === 'error' ? (
          <StoryDisplayHeading size="section">Couldn’t load this post</StoryDisplayHeading>
        ) : (
          <StoryDisplayHeading size="section">Announcement not found</StoryDisplayHeading>
        )}
      </View>

      {post ? (
        <ScrollView contentContainerStyle={styles.content}>
          {post.body.trim() ? (
            <LinkifiedText text={post.body} style={[styles.body, { color: theme.ink }]} linkColor={theme.primary} />
          ) : null}

          {post.attachments.length > 0 ? (
            <View style={post.body.trim() ? styles.attachmentsSection : undefined}>
              <Text style={[styles.attachmentsLabel, { color: theme.muted }]}>Attachments</Text>
              <BulletinAttachmentList
                attachments={post.attachments}
                onOpenAttachment={(attachment) => {
                  setViewerState(buildBulletinImageViewerState(post.attachments, attachment));
                }}
              />
            </View>
          ) : null}
        </ScrollView>
      ) : status === 'loading' ? (
        <View style={styles.notFound} accessibilityLabel="Loading post">
          <ActivityIndicator color={theme.muted} />
        </View>
      ) : status === 'error' ? (
        <View style={styles.notFound}>
          <Text style={[styles.notFoundCopy, { color: theme.muted }]}>
            Check your connection and try again.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try again"
            onPress={retry}
            style={({ pressed }) => [styles.retryButton, pressed && { opacity: 0.7 }]}>
            <Text style={[styles.backLabel, { color: theme.primary }]}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.notFound}>
          <Text style={[styles.notFoundCopy, { color: theme.muted }]}>
            This post is no longer on the bulletin. It may have ended or been taken down.
          </Text>
        </View>
      )}

      <BulletinAttachmentViewerModal
        viewerState={viewerState}
        visible={Boolean(viewerState)}
        onClose={() => setViewerState(null)}
        onChangeIndex={(index) => {
          if (!viewerState) return;
          setViewerState({ ...viewerState, index });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
    borderBottomWidth: 1,
    gap: Spacing.three,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
  },
  backLabel: {
    fontFamily: StoryFonts.bodySemiBold,
    fontSize: 15,
    fontWeight: '600',
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  kicker: {
    marginBottom: 0,
  },
  byline: {
    fontFamily: StoryFonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
  date: {
    fontFamily: StoryFonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  content: {
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  body: {
    fontFamily: StoryFonts.body,
    fontSize: 15,
    lineHeight: 24,
  },
  attachmentsSection: {
    gap: Spacing.three,
  },
  attachmentsLabel: {
    fontFamily: StoryFonts.bodySemiBold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  notFound: {
    flex: 1,
    paddingHorizontal: SCREEN_HORIZONTAL_PADDING,
    paddingTop: Spacing.four,
  },
  notFoundCopy: {
    fontFamily: StoryFonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
