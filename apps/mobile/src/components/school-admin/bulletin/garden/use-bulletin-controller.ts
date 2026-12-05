import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { resolveBulletinDisplayStatus } from "@/lib/school-bulletin/bulletin-audience";
import {
  bulletinReviewConflict,
  fetchBulletinPosts,
  formatBulletinApiError,
  patchBulletinSubmissionSettings,
  reviewBulletinSubmission,
  type BulletinAdminPageData,
} from "@/lib/school-bulletin/bulletin-api";
import type {
  AdminBulletinPost,
  BulletinPost,
  BulletinReviewEdits,
  BulletinSubmissionSettingKey,
} from "@/lib/school-bulletin/types";
import { useMobileErrorReporter } from "@/lib/use-mobile-error-reporter";

export type BulletinView = "posts" | "pending" | "settings";

export type BulletinReviewInput =
  | { decision: "approve"; edits?: BulletinReviewEdits }
  | { decision: "decline"; declineReason?: string | null };

export function parseBulletinView(
  value: string | string[] | undefined,
): BulletinView {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "pending" || raw === "settings" ? raw : "posts";
}

function firstParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.trim() ? raw.trim() : null;
}

/**
 * Data for School admin › More › Bulletin (no UI, no toasts). The tab lives in
 * the URL (`?tab=pending`); `?post=<id>` (push / activity deep link) opens that
 * request's review once loaded, refetching first if it isn't in the list yet.
 * Same `reportError` operations as the Story screen; mutations report, then rethrow.
 */
export function useBulletinController({
  organizationId,
  slug,
  tabParam,
  postParam,
}: {
  organizationId: string;
  slug: string;
  tabParam?: string | string[];
  postParam?: string | string[];
}) {
  const router = useRouter();
  const { reportError } = useMobileErrorReporter(organizationId);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const view = parseBulletinView(tabParam);
  const focusPostId = firstParam(postParam);

  const [data, setData] = useState<BulletinAdminPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [editor, setEditor] = useState<{
    open: boolean;
    postId: string | null;
  }>({ open: false, postId: null });
  const [reviewPostId, setReviewPostId] = useState<string | null>(null);
  const [savingSettingKey, setSavingSettingKey] =
    useState<BulletinSubmissionSettingKey | null>(null);
  /** A deep-linked request that is no longer waiting (the screen toasts it once). */
  const [focusMiss, setFocusMiss] = useState<{
    postId: string;
    at: number;
  } | null>(null);
  const dataRef = useRef<BulletinAdminPageData | null>(null);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const fetchPage = useCallback(async () => {
    const next = await fetchBulletinPosts(slug);
    if (mounted.current) {
      setData(next);
      setLastUpdatedAt(Date.now());
      setError(null);
    }
    return next;
  }, [slug]);

  /** Pull, focus and after-conflict refresh: keeps what's on screen on failure. */
  const refresh = useCallback(async () => {
    try {
      await fetchPage();
    } catch (err) {
      reportError("school_admin_bulletin_load", err);
      if (mounted.current)
        setError(formatBulletinApiError(err, "Could not load bulletin posts."));
    }
  }, [fetchPage, reportError]);

  const initialLoad = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await fetchPage();
    } catch (err) {
      reportError("school_admin_bulletin_load", err);
      if (mounted.current)
        setError(formatBulletinApiError(err, "Could not load bulletin posts."));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [fetchPage, reportError]);

  // First focus loads; later focuses refresh quietly (same as the Story screen's focus reload).
  useFocusEffect(
    useCallback(() => {
      if (dataRef.current) void refresh();
      else void initialLoad();
    }, [initialLoad, refresh]),
  );

  const setView = useCallback(
    (next: BulletinView) => {
      router.setParams({ tab: next === "posts" ? undefined : next });
    },
    [router],
  );

  // `?post=` → open that review once data is here. Not in the list → refetch once, then decide.
  const handledFocus = useRef<string | null>(null);
  const hasData = data !== null;
  useEffect(() => {
    if (!focusPostId) {
      handledFocus.current = null;
      return;
    }
    if (!hasData || handledFocus.current === focusPostId) return;
    handledFocus.current = focusPostId;
    void (async () => {
      let pending = dataRef.current?.submissions.pending ?? [];
      if (!pending.some((post) => post.id === focusPostId)) {
        const fresh = await fetchPage().catch(() => null);
        if (fresh) pending = fresh.submissions.pending;
      }
      if (!mounted.current) return;
      if (pending.some((post) => post.id === focusPostId))
        setReviewPostId(focusPostId);
      else setFocusMiss({ postId: focusPostId, at: Date.now() });
      router.setParams({ post: undefined, tab: "pending" });
    })();
  }, [fetchPage, focusPostId, hasData, router]);

  const review = useCallback(
    async (
      post: AdminBulletinPost,
      input: BulletinReviewInput,
    ): Promise<AdminBulletinPost> => {
      try {
        const reviewed = await reviewBulletinSubmission(slug, post.id, input);
        if (mounted.current) {
          setData((current) => {
            if (!current) return current;
            const recent = [
              reviewed,
              ...current.submissions.recent.filter(
                (entry) => entry.id !== reviewed.id,
              ),
            ];
            return {
              ...current,
              posts:
                reviewed.status === "published"
                  ? [reviewed, ...current.posts]
                  : current.posts,
              submissions: {
                pending: current.submissions.pending.filter(
                  (entry) => entry.id !== post.id,
                ),
                recent,
              },
            };
          });
        }
        return reviewed;
      } catch (err) {
        // A lost race (409) is expected; anything else goes to Discord.
        if (!bulletinReviewConflict(err)) {
          reportError("school_admin_bulletin_review", err, {
            entityType: "school_bulletin_post",
            entityId: post.id,
            metadata: { decision: input.decision },
          });
        }
        throw err instanceof Error
          ? err
          : new Error("Could not review this post.");
      }
    },
    [reportError, slug],
  );

  /** Optimistic: flips now, reverts on failure. Both switches wait while either saves. */
  const toggleSetting = useCallback(
    async (key: BulletinSubmissionSettingKey, next: boolean) => {
      setSavingSettingKey(key);
      setData((current) =>
        current
          ? { ...current, settings: { ...current.settings, [key]: next } }
          : current,
      );
      try {
        const settings = await patchBulletinSubmissionSettings(slug, {
          [key]: next,
        });
        if (mounted.current)
          setData((current) => (current ? { ...current, settings } : current));
      } catch (err) {
        if (mounted.current) {
          setData((current) =>
            current
              ? { ...current, settings: { ...current.settings, [key]: !next } }
              : current,
          );
        }
        reportError("school_admin_bulletin_settings", err, {
          metadata: { key, next },
        });
        throw err instanceof Error
          ? err
          : new Error("Could not save bulletin settings.");
      } finally {
        if (mounted.current) setSavingSettingKey(null);
      }
    },
    [reportError, slug],
  );

  const onPostSaved = useCallback((post: BulletinPost) => {
    setData((current) => {
      if (!current) return current;
      const index = current.posts.findIndex((entry) => entry.id === post.id);
      const posts =
        index === -1
          ? [post, ...current.posts]
          : current.posts.map((entry) => (entry.id === post.id ? post : entry));
      return { ...current, posts };
    });
    setEditor({ open: true, postId: post.id });
  }, []);

  const onPostDeleted = useCallback((postId: string) => {
    setData((current) =>
      current
        ? {
            ...current,
            posts: current.posts.filter((post) => post.id !== postId),
          }
        : current,
    );
    setEditor({ open: false, postId: null });
  }, []);

  const posts = useMemo(() => data?.posts ?? [], [data?.posts]);
  const pending = useMemo(
    () => data?.submissions.pending ?? [],
    [data?.submissions.pending],
  );
  const recent = useMemo(
    () => data?.submissions.recent ?? [],
    [data?.submissions.recent],
  );
  const liveCount = useMemo(
    () =>
      posts.filter((post) => resolveBulletinDisplayStatus(post) === "active")
        .length,
    [posts],
  );

  return {
    organizationId,
    slug,
    status: (loading && !data ? "loading" : !data ? "error" : "ready") as
      "loading" | "error" | "ready",
    view,
    setView,
    data,
    posts,
    programs: data?.programs ?? [],
    pending,
    recent,
    settings: data?.settings ?? {
      familySubmissions: false,
      staffSubmissions: false,
    },
    submissionsOpen: Boolean(
      data?.settings.familySubmissions || data?.settings.staffSubmissions,
    ),
    liveCount,
    error,
    lastUpdatedAt,
    refresh,
    retryInitial: initialLoad,
    // Editor (admin posts)
    editorOpen: editor.open,
    editorPost: editor.postId
      ? (posts.find((post) => post.id === editor.postId) ?? null)
      : null,
    editorIsNew: editor.open && editor.postId === null,
    openNewPost: useCallback(() => setEditor({ open: true, postId: null }), []),
    openPost: useCallback(
      (postId: string) => setEditor({ open: true, postId }),
      [],
    ),
    closeEditor: useCallback(
      () => setEditor({ open: false, postId: null }),
      [],
    ),
    onPostSaved,
    onPostDeleted,
    // Review (community posts)
    reviewPost: reviewPostId
      ? (pending.find((post) => post.id === reviewPostId) ?? null)
      : null,
    openReview: useCallback((postId: string) => setReviewPostId(postId), []),
    closeReview: useCallback(() => setReviewPostId(null), []),
    review,
    focusMiss,
    // Settings
    savingSettingKey,
    toggleSetting,
  };
}

export type BulletinController = ReturnType<typeof useBulletinController>;
