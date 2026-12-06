"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";
import { parentToast } from "@/lib/school-parent/parent-toast";
import type {
  BulletinPost,
  BulletinSubmissionAudience,
  BulletinSubmissionsPayload,
  MyBulletinSubmission,
} from "@/lib/school-bulletin/types";
import {
  BulletinPortalRequestError,
  fetchAllBulletinPosts,
  fetchMyBulletinSubmissions,
  submitBulletinPost,
  withdrawMyBulletinPost,
  type BulletinViewer,
} from "./bulletin-portal-client";

export type BulletinPanelTab = "posts" | "mine";

export type BulletinComposerInput = {
  title: string;
  body: string;
  audience: BulletinSubmissionAudience;
  files: File[];
};

/*
 * Parent / teacher bulletin panel view-model (web). The home payload carries the
 * latest few posts; opening the panel fetches the full list (keeping the home
 * posts on screen until it arrives) and the viewer's own posts. Load failures
 * show inline with Try again; actions toast. Preview and demos never fetch.
 */
export function useBulletinPanelModel({
  viewer,
  homePosts,
  previewMode,
  submissionsEnabled,
  initialMine,
}: {
  viewer: BulletinViewer | null;
  homePosts: BulletinPost[];
  previewMode: boolean;
  /** From the home payload, so "Write a post" shows before "Your posts" loads. */
  submissionsEnabled: boolean;
  /** Demos and family preview: the viewer's own posts, loaded on the server. */
  initialMine?: MyBulletinSubmission[];
}) {
  const live = Boolean(viewer) && !previewMode;
  const surface = viewer?.kind === "staff" ? "teacher_portal" : "parent_portal";

  const [tab, setTab] = useState<BulletinPanelTab>("posts");
  const [allPosts, setAllPosts] = useState<BulletinPost[] | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [mine, setMine] = useState<BulletinSubmissionsPayload | null>(() =>
    initialMine
      ? {
          enabled: submissionsEnabled,
          canSubmit: false,
          posts: initialMine,
          limits: { maxPending: 3, pending: 0, maxAttachments: 5, maxBytes: 10 * 1024 * 1024, titleMax: 120, bodyMax: 4000 },
        }
      : null,
  );
  const [mineError, setMineError] = useState<string | null>(null);
  const [mineLoading, setMineLoading] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const requestId = useRef(0);

  const report = useCallback(
    (operation: string, err: unknown, postId?: string) => {
      if (!viewer) return;
      if (err instanceof BulletinPortalRequestError && err.status < 500) return;
      void reportPortalOperationalError(
        surface,
        {
          organizationId: viewer.organizationId,
          operation,
          error: "",
          ...(postId ? { entityType: "school_bulletin_post", entityId: postId } : {}),
        },
        err,
      );
    },
    [surface, viewer],
  );

  const loadPosts = useCallback(async () => {
    if (!live || !viewer) return;
    const id = ++requestId.current;
    setPostsLoading(true);
    setPostsError(null);
    try {
      const posts = await fetchAllBulletinPosts(viewer);
      if (id === requestId.current) setAllPosts(posts);
    } catch (err) {
      report("bulletin.load_all", err);
      setPostsError(err instanceof Error ? err.message : "Couldn't load the bulletin.");
    } finally {
      setPostsLoading(false);
    }
  }, [live, report, viewer]);

  const loadMine = useCallback(async () => {
    if (!live || !viewer) return;
    setMineLoading(true);
    setMineError(null);
    try {
      setMine(await fetchMyBulletinSubmissions(viewer));
    } catch (err) {
      report("bulletin.load_mine", err);
      setMineError(err instanceof Error ? err.message : "Couldn't load your posts.");
    } finally {
      setMineLoading(false);
    }
  }, [live, report, viewer]);

  /** Called by the launcher when the panel opens. */
  const onOpen = useCallback(
    (initialTab: BulletinPanelTab = "posts") => {
      setTab(initialTab);
      queueMicrotask(() => {
        void loadPosts();
        void loadMine();
      });
    },
    [loadMine, loadPosts],
  );

  const enabled = mine?.enabled ?? submissionsEnabled;
  // Shared across parent and staff portals. This portal's list can be empty
  // while posts waiting in the other portal still fill the queue.
  const pendingCount = mine?.limits.pending ?? 0;
  const maxPending = mine?.limits.maxPending ?? 3;
  const atPendingLimit = pendingCount >= maxPending;

  const submit = useCallback(
    async (input: BulletinComposerInput): Promise<{ ok: true } | { ok: false; message: string }> => {
      if (!live || !viewer) return { ok: false, message: "Posting isn't available in this preview." };
      try {
        const post = await submitBulletinPost(viewer, input);
        setMine((current) =>
          current
            ? {
                ...current,
                posts: [post, ...current.posts],
                limits: { ...current.limits, pending: current.limits.pending + 1 },
                canSubmit: current.limits.pending + 1 < current.limits.maxPending,
              }
            : current,
        );
        return { ok: true };
      } catch (err) {
        report("bulletin.submit", err);
        return {
          ok: false,
          message: err instanceof Error ? err.message : "Your post wasn't sent. Please try again.",
        };
      }
    },
    [live, report, viewer],
  );

  // Toast Retry re-runs the latest `withdraw` (fresh state), not the stale closure.
  const withdrawRef = useRef<(post: MyBulletinSubmission) => Promise<boolean>>(async () => false);
  const withdraw = useCallback(
    async (post: MyBulletinSubmission): Promise<boolean> => {
      if (!live || !viewer || withdrawingId) return false;
      setWithdrawingId(post.id);
      const errorId = `bulletin-withdraw-error-${post.id}`;
      try {
        const outcome = await withdrawMyBulletinPost(viewer, post.id);
        parentToast.dismiss(errorId);
        setMine((current) => {
          if (!current) return current;
          const releasedPending = outcome === "withdrawn" && post.status === "pending";
          const pending = releasedPending
            ? Math.max(0, current.limits.pending - 1)
            : current.limits.pending;
          return {
            ...current,
            posts:
              outcome === "withdrawn"
                ? current.posts.filter((entry) => entry.id !== post.id)
                : current.posts.map((entry) =>
                    entry.id === post.id ? { ...entry, status: "archived" as const } : entry,
                  ),
            limits: { ...current.limits, pending },
            canSubmit: current.enabled && pending < current.limits.maxPending,
          };
        });
        if (outcome === "taken_down") {
          setAllPosts((current) => current?.filter((entry) => entry.id !== post.id) ?? current);
        }
        parentToast.success(
          outcome === "withdrawn" ? "Post withdrawn." : "Post taken down.",
          {
            id: `bulletin-withdraw-${post.id}`,
            description:
              outcome === "withdrawn"
                ? `"${post.title}" won't go to the school for review.`
                : `"${post.title}" is no longer on the bulletin.`,
          },
        );
        return true;
      } catch (err) {
        report("bulletin.withdraw", err, post.id);
        const conflict = err instanceof BulletinPortalRequestError && err.status === 409;
        parentToast.error(conflict ? "That post already changed." : "Couldn't remove your post.", {
          id: errorId,
          description: conflict
            ? post.status === "pending"
              ? "The school reviewed it in the meantime. Your list is up to date now."
              : "The school changed it in the meantime. Your list is up to date now."
            : `${err instanceof Error ? err.message : ""} It's still where it was.`.trim(),
          action: conflict ? undefined : { label: "Retry", onClick: () => void withdrawRef.current(post) },
        });
        if (conflict) void loadMine();
        return false;
      } finally {
        setWithdrawingId(null);
      }
    },
    [live, loadMine, report, viewer, withdrawingId],
  );
  useEffect(() => {
    withdrawRef.current = withdraw;
  }, [withdraw]);

  return {
    live,
    previewMode,
    tab,
    setTab,
    onOpen,
    posts: allPosts ?? homePosts,
    postsLoading: postsLoading && allPosts === null,
    postsError: allPosts === null ? postsError : null,
    retryPosts: loadPosts,
    mine: mine?.posts ?? null,
    mineLoading: mineLoading && mine === null,
    mineError: mine === null ? mineError : null,
    retryMine: loadMine,
    enabled,
    pendingCount,
    maxPending,
    atPendingLimit,
    limits: mine?.limits ?? null,
    composerOpen,
    openComposer: () => setComposerOpen(true),
    closeComposer: () => setComposerOpen(false),
    submit,
    afterSubmitted: () => {
      setComposerOpen(false);
      setTab("mine");
    },
    withdraw,
    withdrawingId,
  };
}

export type BulletinPanelModel = ReturnType<typeof useBulletinPanelModel>;
