"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAdminAction } from "@/components/school-admin/garden/useAdminAction";
import { resolveBulletinDisplayStatus } from "@/lib/school-bulletin/bulletin-audience";
import type {
  AdminBulletinPost,
  BulletinAudience,
  BulletinPost,
  BulletinPostDisplayStatus,
  BulletinSubmissionSettings,
  BulletinSubmissionsSnapshot,
  ProgramOption,
} from "@/lib/school-bulletin/types";
import { adminToast, formatActionError } from "@/lib/school-admin/admin-toast";
import { reportPortalOperationalError } from "@/lib/portal-operational-errors";

/*
 * Bulletin view-model (admin Garden). Same list API as before
 * (GET /api/school/{slug}/bulletin). A failed first load shows inline with
 * Try again (never a toast); a manual refresh toasts its result and keeps
 * what's on screen. `previewMode` (marketing demo) never fetches.
 */

/** Posts-tab filters. Pending/declined community posts live on the Pending tab. */
export type BulletinFilter =
  | "all"
  | Exclude<BulletinPostDisplayStatus, "pending" | "declined">;

export const BULLETIN_FILTER_LABELS: Record<BulletinFilter, string> = {
  all: "All",
  active: "Active",
  scheduled: "Scheduled",
  draft: "Drafts",
  expired: "Expired",
  archived: "Archived",
};

const FLASH_MS = 1600;

/** Bulletin tabs, kept in `?view=` (Posts has no param). `?post=` opens a review. */
export type BulletinView = "posts" | "pending" | "settings";

function viewFromQuery(value: string | null): BulletinView {
  return value === "pending" || value === "settings" ? value : "posts";
}

export type BulletinReviewEditsInput = {
  title?: string;
  body?: string;
  audiences?: BulletinAudience[];
  programIds?: string[];
  publishedAt?: string | null;
  expiresAt?: string | null;
};

export type BulletinReviewDecision =
  | { decision: "approve"; edits?: BulletinReviewEditsInput }
  | { decision: "decline"; declineReason?: string | null };

type ReviewOutcome =
  | { kind: "done"; post: AdminBulletinPost }
  | { kind: "conflict"; code: "already_reviewed" | "withdrawn"; message: string };

class BulletinRequestError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly status: number,
  ) {
    super(message);
  }
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; code?: string };
  if (!response.ok) {
    throw new BulletinRequestError(data.error ?? fallback, data.code ?? null, response.status);
  }
  return data;
}

const EMPTY_SUBMISSIONS: BulletinSubmissionsSnapshot = { pending: [], recent: [] };
const EMPTY_SETTINGS: BulletinSubmissionSettings = { familySubmissions: false, staffSubmissions: false };

function firstName(post: BulletinPost): string {
  return post.author?.name ?? "the author";
}

export function useBulletinModel({
  organizationId,
  slug,
  previewMode,
  initialPosts,
  initialPrograms,
  initialEditorPostId,
  initialSubmissions = EMPTY_SUBMISSIONS,
  initialSettings = EMPTY_SETTINGS,
  initialView = "posts",
}: {
  organizationId: string;
  slug: string;
  previewMode: boolean;
  initialPosts: BulletinPost[];
  initialPrograms: ProgramOption[];
  initialEditorPostId: string | null;
  initialSubmissions?: BulletinSubmissionsSnapshot;
  initialSettings?: BulletinSubmissionSettings;
  initialView?: BulletinView;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewFromUrl = previewMode ? initialView : viewFromQuery(searchParams.get("view"));
  const [view, setView] = useState<BulletinView>(viewFromUrl);
  const [urlView, setUrlView] = useState(viewFromUrl);
  if (viewFromUrl !== urlView) {
    setUrlView(viewFromUrl);
    setView(viewFromUrl);
  }
  /** `?post=` from an email, push or activity item; handled once after the first load. */
  const [pendingFocusPostId, setPendingFocusPostId] = useState<string | null>(() =>
    previewMode ? null : searchParams.get("post"),
  );

  const [loading, setLoading] = useState(!previewMode);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() => Date.now());
  const [posts, setPosts] = useState<BulletinPost[]>(() => (previewMode ? initialPosts : []));
  const [programs, setPrograms] = useState<ProgramOption[]>(() =>
    previewMode ? initialPrograms : [],
  );
  const [submissions, setSubmissions] = useState<BulletinSubmissionsSnapshot>(() =>
    previewMode ? initialSubmissions : EMPTY_SUBMISSIONS,
  );
  const [settings, setSettings] = useState<BulletinSubmissionSettings>(() =>
    previewMode ? initialSettings : EMPTY_SETTINGS,
  );
  const [reviewPostId, setReviewPostId] = useState<string | null>(null);
  const reviewAction = useAdminAction();
  const settingsAction = useAdminAction();
  /** Latest `review` / `toggleSetting`, so a toast's Retry runs the whole action again. */
  const reviewRef = useRef<(post: AdminBulletinPost, input: BulletinReviewDecision) => Promise<boolean>>(
    async () => false,
  );
  const toggleSettingRef = useRef<(key: keyof BulletinSubmissionSettings, next: boolean) => Promise<void>>(
    async () => {},
  );
  const [filter, setFilter] = useState<BulletinFilter>("all");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(
    previewMode ? initialEditorPostId : null,
  );
  const [editorOpen, setEditorOpen] = useState(Boolean(previewMode && initialEditorPostId));
  const [editorIsNew, setEditorIsNew] = useState(false);
  const [flashPostId, setFlashPostId] = useState<string | null>(null);
  const flashTimer = useRef<number | null>(null);
  const requestIdRef = useRef(0);
  const reloadRef = useRef<(options?: { silent?: boolean }) => Promise<void>>(async () => {});

  useEffect(
    () => () => {
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
    },
    [],
  );

  const flash = useCallback((postId: string) => {
    setFlashPostId(postId);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashPostId(null), FLASH_MS);
  }, []);

  const loadPosts = useCallback(
    async (options?: { silent?: boolean }) => {
      if (previewMode) return;
      const requestId = ++requestIdRef.current;
      if (options?.silent) setRefreshing(true);
      else {
        setLoading(true);
        setError(null);
      }
      try {
        const response = await fetch(`/api/school/${slug}/bulletin`);
        const data = (await response.json().catch(() => ({}))) as {
          posts?: BulletinPost[];
          programs?: ProgramOption[];
          submissions?: BulletinSubmissionsSnapshot;
          settings?: BulletinSubmissionSettings;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error ?? "Could not load bulletin posts.");
        }
        if (requestId !== requestIdRef.current) return;
        const nextPosts = data.posts ?? [];
        setPosts(nextPosts);
        setPrograms(data.programs ?? []);
        setSubmissions(data.submissions ?? EMPTY_SUBMISSIONS);
        if (data.settings) setSettings(data.settings);
        setError(null);
        setLastUpdatedAt(Date.now());
        if (options?.silent) {
          adminToast.dismiss("bulletin-refresh-error");
          const active = nextPosts.filter((p) => resolveBulletinDisplayStatus(p) === "active").length;
          const waiting = data.submissions?.pending.length ?? 0;
          adminToast.success("Bulletin is up to date.", {
            id: "bulletin-refresh",
            description: `${active} active ${active === 1 ? "post" : "posts"} on home pages right now${
              waiting > 0 ? ` · ${waiting} waiting for review` : ""
            }.`,
          });
        }
      } catch (loadError) {
        if (requestId !== requestIdRef.current) return;
        void reportPortalOperationalError(
          "school_admin",
          { organizationId, operation: "bulletin.load", error: "" },
          loadError,
        );
        const message = formatActionError(loadError, "Could not load bulletin posts.");
        if (options?.silent) {
          adminToast.error("Couldn't refresh the bulletin.", {
            id: "bulletin-refresh-error",
            description: `${message} The posts on screen haven't changed.`,
            action: { label: "Retry", onClick: () => void reloadRef.current({ silent: true }) },
          });
        } else {
          setError(message);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [organizationId, previewMode, slug],
  );

  useEffect(() => {
    reloadRef.current = loadPosts;
  }, [loadPosts]);

  useEffect(() => {
    if (previewMode) return;
    queueMicrotask(() => {
      void loadPosts();
    });
  }, [loadPosts, previewMode]);

  const selectView = useCallback(
    (nextView: BulletinView) => {
      setView(nextView);
      if (previewMode) return;
      const params = new URLSearchParams(searchParams.toString());
      if (nextView === "posts") params.delete("view");
      else params.set("view", nextView);
      params.delete("post");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, previewMode, router, searchParams],
  );

  // A deep link (`?view=pending&post=…`) opens that request once the list is in.
  if (pendingFocusPostId && !loading && !error) {
    const focusId = pendingFocusPostId;
    setPendingFocusPostId(null);
    if (submissions.pending.some((post) => post.id === focusId)) {
      setView("pending");
      setReviewPostId(focusId);
    } else {
      const reviewed = submissions.recent.find((post) => post.id === focusId);
      queueMicrotask(() =>
        adminToast.info(reviewed ? "This post was already reviewed." : "This post isn't waiting anymore.", {
          id: `bulletin-focus-${focusId}`,
          description: reviewed
            ? `${reviewed.status === "declined" ? "It was declined" : "It's on the bulletin"} — see Recently reviewed.`
            : "Its author may have withdrawn it.",
        }),
      );
    }
  }

  const reviewPost = useMemo(
    () => submissions.pending.find((post) => post.id === reviewPostId) ?? null,
    [reviewPostId, submissions.pending],
  );

  const openReview = useCallback((postId: string) => setReviewPostId(postId), []);
  const closeReview = useCallback(() => {
    setReviewPostId(null);
    if (previewMode || !searchParams.get("post")) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("post");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, previewMode, router, searchParams]);

  const review = useCallback(
    async (post: AdminBulletinPost, input: BulletinReviewDecision): Promise<boolean> => {
      if (previewMode || reviewAction.pendingKey) return false;
      const approve = input.decision === "approve";
      const result = await reviewAction.run<ReviewOutcome>(
        async () => {
          try {
            const response = await fetch(`/api/school/${slug}/bulletin/${post.id}/review`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input),
            });
            const data = await readJson<{ post: AdminBulletinPost }>(
              response,
              approve ? "Could not approve this post." : "Could not decline this post.",
            );
            return { kind: "done", post: data.post };
          } catch (err) {
            if (
              err instanceof BulletinRequestError &&
              err.status === 409 &&
              (err.code === "already_reviewed" || err.code === "withdrawn")
            ) {
              return { kind: "conflict", code: err.code, message: err.message };
            }
            if (!(err instanceof BulletinRequestError) || err.status >= 500) {
              void reportPortalOperationalError(
                "school_admin",
                {
                  organizationId,
                  operation: approve ? "bulletin.review_approve" : "bulletin.review_decline",
                  error: "",
                  entityType: "school_bulletin_post",
                  entityId: post.id,
                },
                err,
              );
            }
            throw err;
          }
        },
        {
          key: `review-${post.id}-${input.decision}`,
          id: `bulletin-review-${post.id}`,
          flashKey: post.id,
          success: (outcome) => {
            if (outcome.kind !== "done") return null;
            const author = firstName(post);
            if (!approve) {
              return {
                title: `Declined "${outcome.post.title}".`,
                description: `We let ${author} know${
                  input.decision === "decline" && input.declineReason?.trim() ? ", with your note" : ""
                }. It never went on the bulletin.`,
              };
            }
            const status = resolveBulletinDisplayStatus(outcome.post);
            return status === "scheduled"
              ? {
                  title: `Scheduled "${outcome.post.title}".`,
                  description: `It goes out ${new Date(outcome.post.publishedAt ?? "").toLocaleString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}. We let ${author} know.`,
                }
              : {
                  title: `"${outcome.post.title}" is on the bulletin.`,
                  description: `Families and staff it's for are being notified. We let ${author} know.`,
                };
          },
          error: {
            title: approve ? "Couldn't approve this post." : "Couldn't decline this post.",
            description: "It's still waiting for review.",
          },
          onRetry: () => void reviewRef.current(post, input),
        },
      );

      if (!result.ok) return false;
      const outcome = result.result;
      if (outcome.kind === "conflict") {
        adminToast.info(
          outcome.code === "withdrawn" ? "The author withdrew this post." : "Someone already reviewed this post.",
          {
            id: `bulletin-review-conflict-${post.id}`,
            description: "The list is up to date now.",
          },
        );
        setReviewPostId(null);
        void reloadRef.current({ silent: false });
        return true;
      }

      const reviewed = outcome.post;
      setSubmissions((current) => ({
        pending: current.pending.filter((entry) => entry.id !== reviewed.id),
        recent: [reviewed, ...current.recent.filter((entry) => entry.id !== reviewed.id)],
      }));
      if (reviewed.status === "published") {
        setPosts((current) => [reviewed, ...current.filter((entry) => entry.id !== reviewed.id)]);
      }
      flash(reviewed.id);
      closeReview();
      return true;
    },
    [closeReview, flash, organizationId, previewMode, reviewAction, slug],
  );

  const toggleSetting = useCallback(
    async (key: keyof BulletinSubmissionSettings, next: boolean) => {
      if (previewMode || settingsAction.pendingKey) return;
      const previous = settings;
      setSettings({ ...previous, [key]: next });
      const who = key === "familySubmissions" ? "Families" : "Staff";
      const result = await settingsAction.run(
        async () => {
          try {
            const response = await fetch(`/api/school/${slug}/bulletin/settings`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ [key]: next }),
            });
            const data = await readJson<{ settings: BulletinSubmissionSettings }>(
              response,
              "Could not save bulletin settings.",
            );
            return data.settings;
          } catch (err) {
            void reportPortalOperationalError(
              "school_admin",
              { organizationId, operation: "bulletin.settings_save", error: "" },
              err,
            );
            throw err;
          }
        },
        {
          key: `setting-${key}`,
          id: `bulletin-setting-${key}`,
          success: () =>
            next
              ? {
                  title: `${who} can now send bulletin posts.`,
                  description: "Each one waits in Pending until you approve it.",
                }
              : {
                  title: `${who} can no longer send bulletin posts.`,
                  description: "Posts already waiting stay in Pending for you to review.",
                },
          error: {
            title: "Couldn't save that setting.",
            description: `${who} ${previous[key] ? "can still" : "still can't"} send posts.`,
          },
          onRetry: () => void toggleSettingRef.current(key, next),
        },
      );
      if (result.ok) setSettings(result.result);
      else setSettings(previous);
    },
    [organizationId, previewMode, settings, settingsAction, slug],
  );

  useEffect(() => {
    reviewRef.current = review;
    toggleSettingRef.current = toggleSetting;
  }, [review, toggleSetting]);

  const editorPost = useMemo(() => {
    if (editorIsNew) return null;
    return posts.find((post) => post.id === selectedPostId) ?? null;
  }, [editorIsNew, posts, selectedPostId]);

  const counts = useMemo(() => {
    const result: Record<BulletinFilter, number> = {
      all: posts.length,
      active: 0,
      scheduled: 0,
      draft: 0,
      expired: 0,
      archived: 0,
    };
    for (const post of posts) {
      const status = resolveBulletinDisplayStatus(post);
      if (status !== "pending" && status !== "declined") result[status] += 1;
    }
    return result;
  }, [posts]);

  const visiblePosts = useMemo(
    () =>
      filter === "all"
        ? posts
        : posts.filter((post) => resolveBulletinDisplayStatus(post) === filter),
    [filter, posts],
  );

  const scheduledPosts = useMemo(
    () =>
      posts
        .filter((post) => resolveBulletinDisplayStatus(post) === "scheduled")
        .sort((a, b) => Date.parse(a.publishedAt ?? "") - Date.parse(b.publishedAt ?? "")),
    [posts],
  );

  const latestDraft = useMemo(
    () =>
      posts
        .filter((post) => post.status === "draft")
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0] ?? null,
    [posts],
  );

  const openNewEditor = useCallback(() => {
    setSelectedPostId(null);
    setEditorIsNew(true);
    setEditorOpen(true);
  }, []);

  const openExistingEditor = useCallback((postId: string) => {
    setSelectedPostId(postId);
    setEditorIsNew(false);
    setEditorOpen(true);
  }, []);

  const closeEditor = useCallback(() => {
    setEditorOpen(false);
    setEditorIsNew(false);
  }, []);

  const handleSaved = useCallback(
    (post: BulletinPost) => {
      setPosts((current) => {
        const existingIndex = current.findIndex((entry) => entry.id === post.id);
        if (existingIndex === -1) return [post, ...current];
        const next = [...current];
        next[existingIndex] = post;
        return next;
      });
      setSelectedPostId(post.id);
      setEditorIsNew(false);
      flash(post.id);
      // Keep the saved post visible even if the active filter no longer matches it.
      setFilter((current) =>
        current === "all" || current === resolveBulletinDisplayStatus(post) ? current : "all",
      );
    },
    [flash],
  );

  const handleDeleted = useCallback(() => {
    setPosts((current) => current.filter((post) => post.id !== selectedPostId));
    setSelectedPostId(null);
    setEditorOpen(false);
    setEditorIsNew(false);
  }, [selectedPostId]);

  return {
    view,
    selectView,
    submissions,
    settings,
    pendingCount: submissions.pending.length,
    submissionsOpen: settings.familySubmissions || settings.staffSubmissions,
    reviewPost,
    openReview,
    closeReview,
    review,
    reviewPendingKey: reviewAction.pendingKey,
    lastReviewedKey: reviewAction.lastSavedKey,
    toggleSetting,
    settingsSavingKey: settingsAction.pendingKey,
    previewMode,
    loading,
    refreshing,
    error,
    lastUpdatedAt,
    loadPosts,
    posts,
    programs,
    visiblePosts,
    counts,
    filter,
    setFilter,
    scheduledPosts,
    latestDraft,
    selectedPostId,
    editorOpen,
    editorIsNew,
    editorPost,
    flashPostId,
    openNewEditor,
    openExistingEditor,
    closeEditor,
    handleSaved,
    handleDeleted,
  };
}

export type BulletinModel = ReturnType<typeof useBulletinModel>;
