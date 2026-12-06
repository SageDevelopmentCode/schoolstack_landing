import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { GCelebrate } from "@/components/parent/garden/celebrate";
import { GInlineBanner, GSwitchRow } from "@/components/parent/garden/fields";
import { GSegmented } from "@/components/parent/garden/segmented";
import {
  Garden,
  GardenFonts,
  PORTAL_EASE,
} from "@/components/parent/garden/tokens";
import {
  GCard,
  GChip,
  GErrorCard,
  GLink,
  GOutlineButton,
  GSkeleton,
} from "@/components/parent/garden/ui";
import {
  notifyWebOnly,
  webAdminPath,
} from "@/components/school-admin/garden/admin-feedback";
import { AdminInitialsAvatar } from "@/components/school-admin/garden/admin-people";
import {
  AdminTabHeader,
  useAdminTopBleed,
} from "@/components/school-admin/garden/admin-tab-header";
import {
  AdminEmptyPanel,
  AdminLeadStrip,
  AdminStatStrip,
  AdminToolbarButton,
  AdminWorkRow,
} from "@/components/school-admin/garden/admin-ui";
import {
  displayStatusLabel,
  displayStatusTone,
  formatBulletinAudiencesLabel,
  formatBulletinByline,
  formatBulletinPostDate,
  resolveBulletinDisplayStatus,
} from "@/lib/school-bulletin/bulletin-audience";
import { bulletinStatusLine } from "@/lib/school-bulletin/bulletin-review-draft";
import type { AdminBulletinPost } from "@/lib/school-bulletin/types";
import { useMobileErrorReporter } from "@/lib/use-mobile-error-reporter";

import { BulletinPostFormSheet } from "./bulletin-post-form-sheet";
import { BulletinReviewSheet } from "./bulletin-review-sheet";
import {
  useBulletinController,
  type BulletinController,
  type BulletinView,
} from "./use-bulletin-controller";
import {
  useBulletinFeedback,
  type BulletinFeedback,
} from "./use-bulletin-feedback";

type Props = {
  organizationId: string;
  slug: string;
  tabParam?: string | string[];
  postParam?: string | string[];
};

const CHIP_TONE = {
  success: "success",
  info: "info",
  warning: "warning",
  alert: "alert",
} as const;

function sentLabel(post: AdminBulletinPost): string {
  return formatBulletinPostDate(post.submission?.submittedAt ?? post.createdAt);
}

/** School admin › More › Bulletin (Garden): Posts / Pending / Settings. */
export function SchoolAdminBulletinScreen(props: Props) {
  const controller = useBulletinController(props);
  if (controller.status === "loading") return <BulletinSkeleton />;
  if (controller.status === "error")
    return <BulletinError controller={controller} />;
  return <BulletinContent controller={controller} />;
}

export function BulletinContent({
  controller,
}: {
  controller: BulletinController;
}) {
  const feedback = useBulletinFeedback(controller);
  const bleed = useAdminTopBleed();
  const { view, pending } = controller;

  return (
    <View style={[styles.root, bleed]} testID="bulletin-screen">
      <StatusBar style="dark" />
      <View style={styles.top}>
        <AdminTabHeader
          title="Bulletin"
          accentWord="Bulletin"
          statusLine={bulletinStatusLine(controller.liveCount, pending.length)}
          lastUpdatedAt={controller.lastUpdatedAt}
          statusTestID="bulletin-status-line"
          toolbar={
            view === "posts" ? (
              <AdminToolbarButton
                icon="add"
                label="New"
                accessibilityLabel="New bulletin post"
                onPress={
                  feedback.readOnly
                    ? feedback.notifyReadOnly
                    : controller.openNewPost
                }
                testID="bulletin-new-post"
              />
            ) : null
          }
        />
        <GSegmented<BulletinView>
          accessibilityLabel="Bulletin views"
          compact
          items={[
            {
              id: "posts",
              label: "Posts",
              icon: "megaphone-outline",
              testID: "bulletin-tab-posts",
            },
            {
              id: "pending",
              label: "Pending",
              icon: "hourglass-outline",
              badge: pending.length,
              testID: "bulletin-tab-pending",
            },
            {
              id: "settings",
              label: "Settings",
              icon: "settings-outline",
              testID: "bulletin-tab-settings",
            },
          ]}
          activeId={view}
          onChange={feedback.changeView}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={feedback.pullRefreshing}
            onRefresh={() => void feedback.onPullRefresh()}
            tintColor={Garden.soft}
          />
        }
      >
        {controller.error ? (
          <GInlineBanner
            tone="error"
            title="Couldn't refresh the bulletin"
            description={`${controller.error} Showing what we already have.`}
            action={
              <GLink
                label="Try again"
                icon="refresh"
                onPress={() => void feedback.onPullRefresh()}
              />
            }
          />
        ) : null}
        <Animated.View
          key={view}
          entering={FadeIn.duration(220).easing(PORTAL_EASE)}
          style={styles.panel}
        >
          {view === "posts" ? (
            <PostsPanel controller={controller} feedback={feedback} />
          ) : view === "pending" ? (
            <PendingPanel controller={controller} feedback={feedback} />
          ) : (
            <SettingsPanel controller={controller} feedback={feedback} />
          )}
        </Animated.View>
      </ScrollView>

      <BulletinPostFormSheet
        visible={controller.editorOpen}
        onClose={controller.closeEditor}
        slug={controller.slug}
        post={controller.editorPost}
        programs={controller.programs}
        isNew={controller.editorIsNew}
        readOnly={feedback.readOnly}
        onSaved={controller.onPostSaved}
        onDeleted={controller.onPostDeleted}
      />
      <BulletinReviewSheet
        post={controller.reviewPost}
        organizationId={controller.organizationId}
        programs={controller.programs}
        readOnly={feedback.readOnly}
        onClose={controller.closeReview}
        onDecide={feedback.decide}
        onBlocked={feedback.notifyReadOnly}
      />
      <GCelebrate
        active={feedback.caughtUp}
        celebrationKey={`admin-bulletin-caught-up-${controller.organizationId}`}
      />
    </View>
  );
}

function PostsPanel({
  controller,
  feedback,
}: {
  controller: BulletinController;
  feedback: BulletinFeedback;
}) {
  const { posts, programs } = controller;
  const programNameById = useMemo(
    () => new Map(programs.map((program) => [program.id, program.name])),
    [programs],
  );
  const counts = useMemo(() => {
    let scheduled = 0;
    let drafts = 0;
    for (const post of posts) {
      const status = resolveBulletinDisplayStatus(post);
      if (status === "scheduled") scheduled += 1;
      else if (status === "draft") drafts += 1;
    }
    return { scheduled, drafts };
  }, [posts]);

  return (
    <>
      <AdminStatStrip
        live={controller.liveCount > 0}
        stats={[
          { label: "Live", value: String(controller.liveCount) },
          { label: "Scheduled", value: String(counts.scheduled) },
          { label: "Drafts", value: String(counts.drafts) },
        ]}
      />
      <GCard
        title="All posts"
        action={
          posts.length > 0 ? (
            <GChip label={String(posts.length)} tone="neutral" />
          ) : null
        }
        testID="bulletin-posts-panel"
      >
        {posts.length === 0 ? (
          <AdminEmptyPanel
            icon="megaphone-outline"
            title="No bulletin posts yet"
            body="Create your first announcement for families and staff."
            actionLabel={feedback.readOnly ? undefined : "New post"}
            onAction={feedback.readOnly ? undefined : controller.openNewPost}
            testID="bulletin-posts-empty"
          />
        ) : (
          posts.map((post, index) => {
            const status = resolveBulletinDisplayStatus(post);
            const byline = formatBulletinByline(post.author);
            const audience = formatBulletinAudiencesLabel(
              post.audiences,
              programNameById,
              post.programIds,
            );
            const meta = [
              byline,
              audience,
              `Updated ${formatBulletinPostDate(post.updatedAt)}`,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <AdminWorkRow
                key={post.id}
                divider={index > 0}
                title={post.title.trim() || "Untitled post"}
                meta={meta}
                icon={byline ? "people-outline" : "megaphone-outline"}
                onPress={() => controller.openPost(post.id)}
                accessibilityLabel={`${post.title.trim() || "Untitled post"}, ${displayStatusLabel(status)}. ${meta}. Open`}
                trailing={
                  <GChip
                    label={displayStatusLabel(status)}
                    tone={CHIP_TONE[displayStatusTone(status)]}
                  />
                }
                testID={`bulletin-post-row-${post.id}`}
              />
            );
          })
        )}
      </GCard>
    </>
  );
}

function settingsAudience(controller: BulletinController): string {
  const { familySubmissions, staffSubmissions } = controller.settings;
  if (familySubmissions && staffSubmissions) return "families and staff";
  return familySubmissions ? "families" : "staff";
}

function PendingPanel({
  controller,
  feedback,
}: {
  controller: BulletinController;
  feedback: BulletinFeedback;
}) {
  const { pending, programs } = controller;
  const programNameById = useMemo(
    () => new Map(programs.map((program) => [program.id, program.name])),
    [programs],
  );
  const next = pending[0] ?? null;

  return (
    <View style={styles.panel} testID="bulletin-pending-view">
      {next ? (
        <AdminLeadStrip
          label="Waiting longest"
          title={`Review ${next.author?.name ?? "this"}'s post`}
          subtitle={`“${next.title}” · sent ${sentLabel(next)}`}
          icon="chatbox-ellipses-outline"
          pillLabel="Review"
          onPress={() => controller.openReview(next.id)}
          testID="bulletin-review-next"
        />
      ) : null}

      <GCard
        title="Waiting for review"
        action={
          pending.length > 0 ? (
            <GChip label={String(pending.length)} tone="warning" />
          ) : null
        }
      >
        {pending.length === 0 ? (
          controller.submissionsOpen ? (
            <View
              style={styles.caughtUp}
              testID="bulletin-pending-caught-up"
              accessibilityLiveRegion="polite"
            >
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={Garden.forest}
              />
              <View style={styles.caughtUpCopy}>
                <Text style={styles.caughtUpTitle}>
                  Nothing waiting for review.
                </Text>
                <Text style={styles.caughtUpBody}>
                  New posts from {settingsAudience(controller)} show up here,
                  and we email you when one arrives.
                </Text>
                {feedback.caughtUp ? (
                  <Text
                    style={styles.hand}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  >
                    enjoy the quiet ✿
                  </Text>
                ) : null}
              </View>
            </View>
          ) : (
            <AdminEmptyPanel
              icon="file-tray-outline"
              title="Community posts are off"
              body="Let families or staff send posts to the bulletin. You approve each one before anyone sees it."
              actionLabel="Open settings"
              onAction={() => feedback.changeView("settings")}
              testID="bulletin-pending-open-settings"
            />
          )
        ) : (
          pending.map((post, index) => {
            const audience = formatBulletinAudiencesLabel(
              post.audiences,
              programNameById,
              post.programIds,
            );
            const files = post.attachments.length;
            const meta = [
              formatBulletinByline(post.author),
              `Sent ${sentLabel(post)}`,
              files > 0
                ? `${files} ${files === 1 ? "attachment" : "attachments"}`
                : null,
              audience,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <AdminWorkRow
                key={post.id}
                divider={index > 0}
                title={post.title}
                meta={meta}
                leading={
                  <AdminInitialsAvatar
                    name={post.author?.name ?? post.title}
                    size="sm"
                  />
                }
                ctaLabel="Review"
                onPress={() => controller.openReview(post.id)}
                accessibilityLabel={`${post.title}. ${meta}. Review`}
                testID={`bulletin-pending-row-${post.id}`}
              />
            );
          })
        )}
      </GCard>

      <RecentlyReviewedCard controller={controller} feedback={feedback} />
    </View>
  );
}

function RecentlyReviewedCard({
  controller,
  feedback,
}: {
  controller: BulletinController;
  feedback: BulletinFeedback;
}) {
  const recent = controller.recent.slice(0, 8);
  return (
    <GCard
      index={2}
      tone="paper"
      title="Recently reviewed"
      action={<Text style={styles.cardMeta}>Last 30 days</Text>}
    >
      {recent.length === 0 ? (
        <Text style={styles.empty}>
          Posts you approve or decline show up here, so you can find them again.
        </Text>
      ) : (
        recent.map((post, index) => {
          const status = resolveBulletinDisplayStatus(post);
          const declined = post.status === "declined";
          const live = controller.posts.some((entry) => entry.id === post.id);
          const meta = [
            post.author?.name,
            post.submission?.reviewedAt
              ? `reviewed ${formatBulletinPostDate(post.submission.reviewedAt)}`
              : null,
            declined && post.submission?.declineReason
              ? `“${post.submission.declineReason}”`
              : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <AdminWorkRow
              key={post.id}
              divider={index > 0}
              title={post.title}
              meta={meta}
              flash={feedback.action.flashKey === `bulletin-review-${post.id}`}
              onPress={
                !declined && live
                  ? () => controller.openPost(post.id)
                  : undefined
              }
              trailing={
                <GChip
                  label={displayStatusLabel(status)}
                  tone={CHIP_TONE[displayStatusTone(status)]}
                />
              }
              testID={`bulletin-recent-row-${post.id}`}
            />
          );
        })
      )}
    </GCard>
  );
}

function SettingsPanel({
  controller,
  feedback,
}: {
  controller: BulletinController;
  feedback: BulletinFeedback;
}) {
  const { reportError } = useMobileErrorReporter(controller.organizationId);
  const { settings, savingSettingKey } = controller;
  const saving = savingSettingKey !== null;

  return (
    <View style={styles.panel} testID="bulletin-settings-panel">
      <GCard title="Community posts">
        <View style={styles.switches}>
          <GSwitchRow
            label="Families can send posts"
            meta="Parents in any of your programs can write a post from their portal or the app."
            value={settings.familySubmissions}
            disabled={saving}
            onValueChange={(next) =>
              feedback.changeSetting("familySubmissions", next)
            }
          />
          <GSwitchRow
            label="Staff can send posts"
            meta="Teachers and staff can write a post from the staff portal or the app."
            value={settings.staffSubmissions}
            disabled={saving}
            onValueChange={(next) =>
              feedback.changeSetting("staffSubmissions", next)
            }
          />
        </View>
        <Text style={styles.settingsNote} accessibilityLiveRegion="polite">
          {saving
            ? "Saving…"
            : "Every post waits under Pending until you approve it. Nobody else sees it before then."}
        </Text>
      </GCard>

      <GCard index={1} tone="paper" title="How community posts work">
        <View style={styles.howList}>
          <Text style={styles.howItem}>
            You can edit a post before approving it, or decline it with a note.
            The author hears either way.
          </Text>
          <Text style={styles.howItem}>
            Approved posts show who wrote them, like “By Sarah M. · Parent”.
            Your own posts don’t get a byline.
          </Text>
          <Text style={styles.howItem}>
            Each person can have 3 posts waiting and send 5 a day. Approved
            posts come down after 14 days unless you pick another date.
          </Text>
        </View>
        <GOutlineButton
          label="Choose who gets emailed"
          icon="mail-outline"
          accessibilityLabel="Choose who gets emailed about new posts. Opens on the web portal"
          onPress={() =>
            notifyWebOnly(feedback.action.toast, {
              webPath: webAdminPath(controller.slug, "notifications"),
              reportError,
              title: "Notification settings open on the web portal",
              description:
                "Choose who gets emailed about new bulletin posts there.",
            })
          }
          testID="bulletin-settings-notifications"
        />
      </GCard>
    </View>
  );
}

export function BulletinError({
  controller,
}: {
  controller: BulletinController;
}) {
  const bleed = useAdminTopBleed();
  return (
    <ScrollView
      style={[styles.root, bleed]}
      contentContainerStyle={styles.errorWrap}
      testID="bulletin-screen"
    >
      <StatusBar style="dark" />
      <AdminTabHeader title="Bulletin" accentWord="Bulletin" />
      <GErrorCard
        title="We couldn't load the bulletin"
        message={controller.error ?? "Could not load bulletin posts."}
        onRetry={() => void controller.retryInitial()}
      />
    </ScrollView>
  );
}

export function BulletinSkeleton() {
  const bleed = useAdminTopBleed();
  return (
    <ScrollView
      style={[styles.root, bleed]}
      scrollEnabled={false}
      accessibilityLabel="Loading the bulletin"
      testID="bulletin-screen-loading"
      contentContainerStyle={styles.skeleton}
    >
      <GSkeleton style={styles.skTitle} />
      <GSkeleton style={styles.skStatus} />
      <GSkeleton style={styles.skTabs} />
      <GSkeleton style={styles.skStrip} />
      <GSkeleton style={styles.skCard} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Garden.cream },
  top: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 12 },
  content: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 40, gap: 14 },
  panel: { gap: 14 },
  empty: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 14,
    lineHeight: 20,
    color: Garden.soft,
    paddingVertical: 6,
  },
  cardMeta: {
    fontFamily: GardenFonts.bodyBold,
    fontSize: 12.5,
    color: Garden.soft,
  },
  caughtUp: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Garden.mint,
  },
  caughtUpCopy: { flex: 1, gap: 2 },
  caughtUpTitle: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 14,
    color: Garden.forestDeep,
  },
  caughtUpBody: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    lineHeight: 18,
    color: Garden.forestDeep,
  },
  hand: {
    fontFamily: GardenFonts.hand,
    fontSize: 18,
    color: Garden.forest,
    marginTop: 4,
  },
  switches: { gap: 14 },
  settingsNote: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    lineHeight: 18,
    color: Garden.soft,
    marginTop: 4,
  },
  howList: { gap: 8, marginBottom: 12 },
  howItem: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 14,
    lineHeight: 20,
    color: Garden.ink65,
  },
  errorWrap: { paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  skeleton: { paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  skTitle: { width: "45%", height: 32, borderRadius: 10, marginTop: 6 },
  skStatus: { width: "65%", height: 16, borderRadius: 8 },
  skTabs: { height: 40, borderRadius: 20 },
  skStrip: { height: 70, borderRadius: 16 },
  skCard: { height: 240, borderRadius: 22 },
});
