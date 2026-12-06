import { useCallback, useEffect, useRef, useState } from "react";

import {
  closeThen,
  useGardenPullRefresh,
  useGardenReadOnlyGate,
} from "@/components/parent/garden/feedback";
import { errorText } from "@/components/school-admin/garden/admin-sheet";
import { useAdminAction } from "@/components/school-admin/garden/use-admin-action";
import { bulletinReviewConflict } from "@/lib/school-bulletin/bulletin-api";
import type {
  AdminBulletinPost,
  BulletinSubmissionSettingKey,
} from "@/lib/school-bulletin/types";

import type {
  BulletinController,
  BulletinReviewInput,
  BulletinView,
} from "./use-bulletin-controller";

/** What the review sheet shows after a failed decision (toasts sit behind sheets). */
export type BulletinReviewResult =
  { ok: true } | { ok: false; message: string };

const SETTING_COPY: Record<BulletinSubmissionSettingKey, { who: string }> = {
  familySubmissions: { who: "Families" },
  staffSubmissions: { who: "Staff" },
};

function authorName(post: AdminBulletinPost): string {
  return post.author?.name ?? "the author";
}

/**
 * Feedback for the Bulletin screen (skill §3). Wraps controller callbacks with
 * toasts, haptics, Retry, mint flash and the read-only gate; never changes
 * what they do.
 */
export function useBulletinFeedback(controller: BulletinController) {
  const action = useAdminAction(controller.organizationId);
  const { readOnly, notifyReadOnly } = useGardenReadOnlyGate();
  const [caughtUp, setCaughtUp] = useState(false);
  const { review, toggleSetting, closeReview, refresh, setView, focusMiss } =
    controller;

  const { pullRefreshing, onPullRefresh } = useGardenPullRefresh({
    refresh,
    error: controller.error,
    label: "Bulletin",
    id: "admin-bulletin-refresh",
  });

  // A deep link to a request that's no longer waiting: say why nothing opened.
  const toastedMiss = useRef<number | null>(null);
  useEffect(() => {
    if (!focusMiss || toastedMiss.current === focusMiss.at) return;
    toastedMiss.current = focusMiss.at;
    action.toast.info("That post was already reviewed.", {
      id: "bulletin-focus-miss",
      description:
        "It isn’t waiting anymore. Recently reviewed posts are listed under Pending.",
    });
  }, [action.toast, focusMiss]);

  /**
   * Approve / decline from the review sheet. Runs silently (the sheet shows
   * failures); on success the sheet closes, then the toast. A lost race closes
   * the sheet, says who got there first, and refreshes.
   */
  const decide = useCallback(
    async (
      post: AdminBulletinPost,
      input: BulletinReviewInput,
    ): Promise<BulletinReviewResult> => {
      if (readOnly) {
        notifyReadOnly();
        return {
          ok: false,
          message: "Actions are turned off while previewing.",
        };
      }
      const remaining = controller.pending.filter(
        (entry) => entry.id !== post.id,
      ).length;
      let failure: unknown = null;
      let reviewed: AdminBulletinPost | null = null;
      const ok = await action.run(
        async () => {
          reviewed = await review(post, input);
          return reviewed;
        },
        {
          key: `bulletin-review-${post.id}`,
          silent: true,
          error: (err) => {
            failure = err;
            return { title: "Could not review this post" };
          },
        },
      );

      if (!ok) {
        const conflict = bulletinReviewConflict(failure);
        if (conflict) {
          closeThen(closeReview, () => {
            action.toast.info(
              conflict === "withdrawn"
                ? "The author withdrew this post."
                : "Someone already reviewed this post.",
              {
                id: `bulletin-review-${post.id}-conflict`,
                description: "Your list is up to date now.",
              },
            );
          });
          void refresh();
          return { ok: true };
        }
        return {
          ok: false,
          message: `${errorText(failure, "Could not review this post.")} It’s still waiting for review.`,
        };
      }

      const result = reviewed as AdminBulletinPost | null;
      const scheduled =
        input.decision === "approve" &&
        result?.publishedAt &&
        new Date(result.publishedAt).getTime() > Date.now();
      const more = remaining > 0 ? ` ${remaining} more waiting.` : "";
      closeThen(closeReview, () => {
        if (input.decision === "decline") {
          action.toast.success("Post declined.", {
            id: `bulletin-review-${post.id}`,
            description: `We let ${authorName(post)} know.${more}`,
          });
        } else {
          action.toast.success(
            scheduled
              ? "Post approved and scheduled."
              : "Post approved and published.",
            {
              id: `bulletin-review-${post.id}`,
              description: `${scheduled ? "It goes up on schedule" : "It’s on the bulletin now"} and ${authorName(post)} has been told.${more}`,
            },
          );
        }
        if (remaining === 0) setCaughtUp(true);
      });
      return { ok: true };
    },
    [
      action,
      closeReview,
      controller.pending,
      notifyReadOnly,
      readOnly,
      refresh,
      review,
    ],
  );

  const changeSetting = useCallback(
    (key: BulletinSubmissionSettingKey, next: boolean) => {
      if (readOnly) return notifyReadOnly();
      const { who } = SETTING_COPY[key];
      void action.run(() => toggleSetting(key, next), {
        key: `bulletin-setting-${key}`,
        retry: true,
        success: {
          title: next
            ? `${who} can send posts now.`
            : `${who} can’t send posts anymore.`,
          description: next
            ? "Every post waits under Pending until you approve it."
            : "Posts already waiting stay in Pending for you to review.",
        },
        error: (err) => ({
          title: "Could not save bulletin settings",
          description: `${errorText(err, "Could not save bulletin settings.")} The setting is back to how it was.`,
        }),
      });
    },
    [action, notifyReadOnly, readOnly, toggleSetting],
  );

  const changeView = useCallback(
    (next: BulletinView) => setView(next),
    [setView],
  );

  return {
    action,
    readOnly,
    notifyReadOnly,
    pullRefreshing,
    onPullRefresh,
    decide,
    changeSetting,
    changeView,
    caughtUp,
  };
}

export type BulletinFeedback = ReturnType<typeof useBulletinFeedback>;
