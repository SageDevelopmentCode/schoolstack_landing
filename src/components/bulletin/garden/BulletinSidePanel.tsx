"use client";

import { useState } from "react";
import { Inbox, Loader2, Megaphone, PenLine, RotateCw } from "lucide-react";
import BulletinAttachmentPreviewGrid from "@/components/bulletin/BulletinAttachmentPreviewGrid";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { GConfirmDialog } from "@/components/school-parent/garden/GDialog";
import { G_FOCUS, GChip, GTabBar, gBtnOutlineSm, gBtnPopSm, gLinkSm, type GChipTone } from "@/components/school-parent/garden/ui";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { formatBulletinByline, resolveBulletinDisplayStatus } from "@/lib/school-bulletin/bulletin-audience";
import type { BulletinPost, MyBulletinSubmission } from "@/lib/school-bulletin/types";
import type { BulletinPanelModel } from "./useBulletinPanelModel";

function shortDate(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function excerpt(body: string, max = 180): string {
  const trimmed = body.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max).trim()}…`;
}

const MY_STATUS: Record<
  ReturnType<typeof resolveBulletinDisplayStatus>,
  { label: string; tone: GChipTone }
> = {
  pending: { label: "Waiting for review", tone: "warning" },
  active: { label: "On the bulletin", tone: "success" },
  scheduled: { label: "Scheduled", tone: "info" },
  declined: { label: "Declined", tone: "alert" },
  expired: { label: "Ended", tone: "neutral" },
  archived: { label: "Taken down", tone: "neutral" },
  draft: { label: "Draft", tone: "neutral" },
};

type BulletinSidePanelProps = {
  theme: ParentThemeTokens;
  open: boolean;
  onClose: () => void;
  model: BulletinPanelModel;
  bulletinEnabled: boolean;
  schoolName?: string;
  onOpenPost: (post: BulletinPost) => void;
};

/**
 * School Bulletin drawer (parent + teacher web, Garden). Posts: every active
 * post with its byline. Your posts: what this person sent and where it stands,
 * with Withdraw / Take down. "Write a post" is the panel's one toy button.
 */
export default function BulletinSidePanel({
  theme,
  open,
  onClose,
  model,
  bulletinEnabled,
  schoolName,
  onOpenPost,
}: BulletinSidePanelProps) {
  const [confirmPost, setConfirmPost] = useState<MyBulletinSubmission | null>(null);
  const showTabs = model.enabled || (model.mine?.length ?? 0) > 0;
  const mineCount = model.mine?.length ?? 0;

  const footer = model.enabled ? (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="m-0 min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-[var(--sf-soft)]">
        {model.previewMode
          ? "Families and staff can send posts here. It's turned off in this preview."
          : model.atPendingLimit
            ? `You have ${model.pendingCount} posts waiting for review. You can send another once one is reviewed.`
            : `Posts go to ${schoolName ?? "the school"} for review first.`}
      </p>
      <button
        type="button"
        className={gBtnPopSm}
        onClick={model.openComposer}
        disabled={model.previewMode || model.atPendingLimit}
        title={model.previewMode ? "Not available in preview" : undefined}
        data-testid="bulletin-write-post"
      >
        <PenLine className="h-4 w-4" aria-hidden />
        Write a post
      </button>
    </div>
  ) : undefined;

  return (
    <>
      <GSidePanel
        theme={theme}
        open={open}
        onClose={onClose}
        title="School Bulletin"
        kicker={schoolName ?? "Announcements"}
        subtitle={model.tab === "mine" ? "Posts you sent and where they stand." : "Announcements from your school."}
        testId="bulletin-side-panel"
        panelId="bulletin-panel"
        closeLabel="Close bulletin list"
        footer={footer}
        headerBelow={
          showTabs ? (
            <GTabBar
              ariaLabel="Bulletin"
              activeKey={model.tab}
              onChange={(key) => model.setTab(key as "posts" | "mine")}
              items={[
                { key: "posts", label: "Posts", icon: <Megaphone className="h-3.5 w-3.5" aria-hidden />, testId: "bulletin-tab-posts" },
                {
                  key: "mine",
                  label: "Your posts",
                  icon: <Inbox className="h-3.5 w-3.5" aria-hidden />,
                  testId: "bulletin-tab-mine",
                  suffix:
                    mineCount > 0 ? (
                      <span className="inline-flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--sf-butter)] px-1 text-[11px] font-extrabold leading-none tabular-nums text-[var(--sf-ink)]">
                        {mineCount}
                      </span>
                    ) : null,
                },
              ]}
            />
          ) : undefined
        }
      >
        {model.tab === "mine" && showTabs ? (
          <MyPostsList model={model} onWithdraw={setConfirmPost} onOpenPost={onOpenPost} />
        ) : (
          <PostsList theme={theme} model={model} bulletinEnabled={bulletinEnabled} onOpenPost={onOpenPost} />
        )}
      </GSidePanel>

      <GConfirmDialog
        theme={theme}
        open={Boolean(confirmPost)}
        title={confirmPost?.status === "pending" ? "Withdraw this post?" : "Take this post down?"}
        description={
          confirmPost?.status === "pending"
            ? "The school won't see it. You can write a new one any time."
            : "It comes off the bulletin for everyone. This can't be undone."
        }
        confirmLabel={confirmPost?.status === "pending" ? "Withdraw" : "Take down"}
        loadingLabel={confirmPost?.status === "pending" ? "Withdrawing…" : "Taking down…"}
        destructive
        loading={Boolean(confirmPost && model.withdrawingId === confirmPost.id)}
        onClose={() => setConfirmPost(null)}
        onConfirm={() => {
          if (!confirmPost) return;
          // Close either way: a failure toasts with Retry, so the dialog never
          // outlives a post that a later Retry removes.
          void model.withdraw(confirmPost).then(() => setConfirmPost(null));
        }}
        confirmTestId="bulletin-withdraw-confirm-button"
        data-testid="bulletin-withdraw-confirm"
      />
    </>
  );
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-[16px] border-[1.5px] border-[#b4412f]/25 bg-[#fdf0ec] p-3.5" role="alert">
      <p className="m-0 text-[13px] font-bold leading-snug text-[#9a3422]">{message}</p>
      <button type="button" className={`${gLinkSm} shrink-0`} onClick={onRetry}>
        <RotateCw className="h-3.5 w-3.5" aria-hidden />
        Try again
      </button>
    </div>
  );
}

function PostsList({
  theme,
  model,
  bulletinEnabled,
  onOpenPost,
}: {
  theme: ParentThemeTokens;
  model: BulletinPanelModel;
  bulletinEnabled: boolean;
  onOpenPost: (post: BulletinPost) => void;
}) {
  if (model.posts.length === 0) {
    if (model.postsLoading) return <LoadingRow label="Loading the bulletin…" />;
    if (model.postsError) return <InlineError message={model.postsError} onRetry={() => void model.retryPosts()} />;
    return (
      <div className="rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/15 bg-[var(--sf-paper)] px-5 py-8 text-center" data-testid="bulletin-empty">
        <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">
          {bulletinEnabled ? "No announcements right now" : "No bulletin yet"}
        </p>
        <p className="m-0 mt-1 text-[13px] font-semibold text-[var(--sf-soft)]">
          {bulletinEnabled
            ? "New updates from your school will show up here when they're posted."
            : "Your school hasn't turned on announcements here. Check back later."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="bulletin-panel-posts">
      {model.postsError ? (
        <InlineError message={`${model.postsError} Showing the latest posts.`} onRetry={() => void model.retryPosts()} />
      ) : null}
      {model.posts.map((post) => {
        const byline = formatBulletinByline(post.author);
        const preview = excerpt(post.body);
        return (
          <article
            key={post.id}
            className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-4"
            data-testid={`bulletin-panel-post-${post.id}`}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="m-0 min-w-0 text-[16px] font-extrabold leading-snug text-[var(--sf-ink)]">
                <button type="button" className={`text-left hover:underline ${G_FOCUS}`} onClick={() => onOpenPost(post)}>
                  {post.title}
                </button>
              </h3>
              <GChip tone="neutral" className="shrink-0 tabular-nums">
                {shortDate(post.publishedAt ?? post.createdAt)}
              </GChip>
            </div>
            {byline ? (
              <p className="m-0 mt-0.5 text-[12.5px] font-bold text-[var(--sf-ink)]/70" data-testid={`bulletin-byline-${post.id}`}>
                {byline}
              </p>
            ) : null}
            {preview ? (
              <p className="m-0 mt-2 line-clamp-3 text-[13.5px] font-medium leading-relaxed text-[var(--sf-ink)]/75">{preview}</p>
            ) : null}
            {post.attachments.length > 0 ? (
              <div className="mt-3">
                <BulletinAttachmentPreviewGrid theme={theme} attachments={post.attachments} onOpen={() => onOpenPost(post)} />
              </div>
            ) : null}
            <button type="button" className={`${gLinkSm} mt-3`} onClick={() => onOpenPost(post)} aria-label={`Read more: ${post.title}`}>
              Read more
            </button>
          </article>
        );
      })}
      {model.postsLoading ? <LoadingRow label="Loading older posts…" /> : null}
    </div>
  );
}

function LoadingRow({ label }: { label: string }) {
  return (
    <p className="m-0 flex items-center justify-center gap-2 py-4 text-[13px] font-semibold text-[var(--sf-soft)]" role="status">
      <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
      {label}
    </p>
  );
}

function MyPostsList({
  model,
  onWithdraw,
  onOpenPost,
}: {
  model: BulletinPanelModel;
  onWithdraw: (post: MyBulletinSubmission) => void;
  onOpenPost: (post: BulletinPost) => void;
}) {
  if (model.mineLoading) return <LoadingRow label="Loading your posts…" />;
  if (model.mineError) return <InlineError message={model.mineError} onRetry={() => void model.retryMine()} />;
  const posts = model.mine ?? [];
  if (posts.length === 0) {
    return (
      <div className="rounded-[18px] border-[1.5px] border-dashed border-[var(--sf-ink)]/15 bg-[var(--sf-paper)] px-5 py-8 text-center" data-testid="bulletin-mine-empty">
        <p className="m-0 text-[15px] font-extrabold text-[var(--sf-ink)]">You haven&apos;t sent any posts yet.</p>
        <p className="m-0 mt-1 text-[13px] font-semibold text-[var(--sf-soft)]">
          Share a lost-and-found, a bake sale or a thank-you. The school reviews each post before it goes up.
        </p>
      </div>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="bulletin-mine-list">
      {posts.map((post) => {
        const status = resolveBulletinDisplayStatus(post);
        const copy = MY_STATUS[status];
        const live = status === "active" || status === "scheduled";
        const busy = model.withdrawingId === post.id;
        return (
          <li
            key={post.id}
            className="rounded-[18px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-4"
            data-testid={`bulletin-mine-${post.id}`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="m-0 min-w-0 text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">{post.title}</p>
              <GChip tone={copy.tone} className="shrink-0">
                {copy.label}
              </GChip>
            </div>
            <p className="m-0 mt-0.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
              Sent {shortDate(post.submission.submittedAt)}
              {status === "scheduled" && post.publishedAt ? ` · goes up ${shortDate(post.publishedAt)}` : ""}
              {status === "active" && post.expiresAt ? ` · comes down ${shortDate(post.expiresAt)}` : ""}
            </p>
            {status === "declined" && post.submission.declineReason ? (
              <p className="m-0 mt-2 rounded-[12px] bg-[var(--sf-paper)] px-3 py-2 text-[13px] font-semibold italic leading-snug text-[var(--sf-ink)]/80">
                “{post.submission.declineReason}”
              </p>
            ) : null}
            {status === "pending" || live ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {status === "active" ? (
                  <button type="button" className={gLinkSm} onClick={() => onOpenPost(post)}>
                    View post
                  </button>
                ) : null}
                <button
                  type="button"
                  className={`${gBtnOutlineSm} !px-3 !py-1.5 text-[12.5px]`}
                  onClick={() => onWithdraw(post)}
                  disabled={model.previewMode || busy}
                  aria-busy={busy || undefined}
                  data-testid={`bulletin-mine-withdraw-${post.id}`}
                >
                  {status === "pending" ? "Withdraw" : "Take down"}
                </button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
