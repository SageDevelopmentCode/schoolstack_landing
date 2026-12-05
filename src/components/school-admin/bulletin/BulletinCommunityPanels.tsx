"use client";

import Link from "next/link";
import { BellRing, Check, ChevronRight, Inbox, MessageSquareText, Paperclip, Settings2 } from "lucide-react";
import { formatBulletinDate } from "@/components/school-admin/bulletin/BulletinPostEditor";
import { BulletinStatusChip } from "@/components/school-admin/bulletin/bulletin-status";
import { GardenAvatar, GardenGroupHeading, GardenLeadStrip } from "@/components/school-admin/garden/blocks";
import { GardenEmptyState, GardenSwitch, ROW_INTERACTIVE } from "@/components/school-admin/garden/kit";
import { G_FOCUS, GCard, GChip, gBtnOutlineSm, gLinkSm } from "@/components/school-parent/garden/ui";
import { schoolAdminPath } from "@/lib/organization-settings/admin-routes";
import {
  formatBulletinAudiencesLabel,
  formatBulletinByline,
  resolveBulletinDisplayStatus,
} from "@/lib/school-bulletin/bulletin-audience";
import type { AdminBulletinPost } from "@/lib/school-bulletin/types";
import type { BulletinModel } from "./useBulletinModel";

function sentLabel(post: AdminBulletinPost): string {
  return formatBulletinDate(post.submission?.submittedAt ?? post.createdAt);
}

/* ------------------------------------------------------------------ */
/* Pending                                                             */
/* ------------------------------------------------------------------ */

export function BulletinPendingPanel({ model }: { model: BulletinModel }) {
  const pending = model.submissions.pending;
  const programNameById = new Map(model.programs.map((program) => [program.id, program.name]));
  const next = pending[0] ?? null;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]" data-testid="bulletin-pending-view">
      <div className="flex min-w-0 flex-col gap-5">
        {next ? (
          <GardenLeadStrip
            icon={MessageSquareText}
            kicker="Waiting longest"
            title={`Review ${next.author?.name ?? "this"}'s post`}
            meta={`"${next.title}" · sent ${sentLabel(next)}`}
            cta="Review"
            onClick={() => model.openReview(next.id)}
            data-testid="bulletin-review-next"
          />
        ) : null}

        <GCard
          index={1}
          kicker="Community posts"
          title="Waiting for review"
          action={pending.length > 0 ? <GChip tone="warning">{pending.length}</GChip> : undefined}
        >
          {pending.length === 0 ? (
            model.submissionsOpen ? (
              <div
                className="flex items-start gap-3 rounded-[16px] bg-[var(--sf-mint)] p-4"
                data-testid="bulletin-pending-caught-up"
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--sf-forest)] bg-white"
                >
                  <Check className="h-4 w-4 text-[var(--sf-forest)]" />
                </span>
                <div className="min-w-0">
                  <p className="m-0 text-[14px] font-extrabold text-[var(--sf-forest)]">Nothing waiting for review.</p>
                  <p className="m-0 mt-0.5 text-[12.5px] font-semibold leading-snug text-[var(--sf-forest)]/80">
                    New posts from {settingsAudience(model)} show up here, and we email you when one arrives.
                  </p>
                </div>
              </div>
            ) : (
              <GardenEmptyState
                icon={Inbox}
                title="Community posts are off"
                description="Let families or staff send posts to the bulletin. You approve each one before anyone sees it."
                action={
                  <button
                    type="button"
                    className={gBtnOutlineSm}
                    onClick={() => model.selectView("settings")}
                    data-testid="bulletin-pending-open-settings"
                  >
                    <Settings2 className="h-4 w-4" aria-hidden />
                    Open settings
                  </button>
                }
              />
            )
          ) : (
            <ul className="m-0 -mx-2 flex list-none flex-col gap-0.5 p-0" aria-label="Posts waiting for review">
              {pending.map((post) => {
                const flashed = model.lastReviewedKey === post.id;
                return (
                  <li key={post.id}>
                    <button
                      type="button"
                      className={`${ROW_INTERACTIVE} ${flashed ? "!bg-[var(--sf-mint)]" : ""}`}
                      onClick={() => model.openReview(post.id)}
                      data-testid={`bulletin-pending-row-${post.id}`}
                    >
                      <GardenAvatar name={post.author?.name ?? post.title} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-extrabold text-[var(--sf-ink)]">
                          {post.title}
                        </span>
                        <span className="block truncate text-[12.5px] font-bold text-[var(--sf-ink)]/75">
                          {formatBulletinByline(post.author)}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-semibold text-[var(--sf-soft)]">
                          <span>Sent {sentLabel(post)}</span>
                          <span aria-hidden>·</span>
                          <span className="truncate">
                            {formatBulletinAudiencesLabel(post.audiences, programNameById, post.programIds)}
                          </span>
                          {post.attachments.length > 0 ? (
                            <>
                              <span aria-hidden>·</span>
                              <span className="inline-flex items-center gap-0.5 tabular-nums">
                                <Paperclip className="h-3 w-3" aria-hidden />
                                {post.attachments.length}
                                <span className="sr-only">
                                  {" "}
                                  {post.attachments.length === 1 ? "attachment" : "attachments"}
                                </span>
                              </span>
                            </>
                          ) : null}
                        </span>
                      </span>
                      <span className="hidden shrink-0 sm:block" aria-hidden>
                        <span className={`${gBtnOutlineSm} pointer-events-none`}>Review</span>
                      </span>
                      <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-[var(--sf-ink)]/30 sm:hidden" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </GCard>
      </div>

      <RecentlyReviewedCard model={model} />
    </div>
  );
}

function settingsAudience(model: BulletinModel): string {
  const { familySubmissions, staffSubmissions } = model.settings;
  if (familySubmissions && staffSubmissions) return "families and staff";
  return familySubmissions ? "families" : "staff";
}

function RecentlyReviewedCard({ model }: { model: BulletinModel }) {
  const recent = model.submissions.recent.slice(0, 8);
  return (
    <GCard index={2} tone="paper" kicker="Last 30 days" title="Recently reviewed">
      {recent.length === 0 ? (
        <p className="m-0 text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">
          Posts you approve or decline show up here, so you can find them again.
        </p>
      ) : (
        <ul className="m-0 -mx-2 flex list-none flex-col gap-0.5 p-0" aria-label="Recently reviewed posts">
          {recent.map((post) => {
            const status = resolveBulletinDisplayStatus(post);
            const declined = post.status === "declined";
            const flashed = model.lastReviewedKey === post.id;
            const meta = [
              post.author?.name,
              post.submission?.reviewedAt ? `reviewed ${formatBulletinDate(post.submission.reviewedAt)}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-[var(--sf-ink)]">{post.title}</span>
                  <span className="block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">{meta}</span>
                  {declined && post.submission?.declineReason ? (
                    <span className="mt-0.5 block text-[12.5px] font-semibold italic leading-snug text-[var(--sf-ink)]/70">
                      “{post.submission.declineReason}”
                    </span>
                  ) : null}
                </span>
                <BulletinStatusChip status={status} />
              </>
            );
            return (
              <li key={post.id} data-testid={`bulletin-recent-row-${post.id}`}>
                {declined ? (
                  <div
                    className={`flex items-start gap-3 rounded-[14px] px-2 py-2.5 transition-colors duration-300 ${
                      flashed ? "bg-[var(--sf-mint)]" : ""
                    }`}
                  >
                    {body}
                  </div>
                ) : (
                  <button
                    type="button"
                    className={`${ROW_INTERACTIVE} ${flashed ? "!bg-[var(--sf-mint)]" : ""}`}
                    onClick={() => {
                      model.selectView("posts");
                      model.openExistingEditor(post.id);
                    }}
                    aria-label={`Open ${post.title}`}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </GCard>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export function BulletinSettingsPanel({ model, slug }: { model: BulletinModel; slug: string }) {
  const busy = model.settingsSavingKey !== null;
  const { familySubmissions, staffSubmissions } = model.settings;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]" data-testid="bulletin-settings-view">
      <GCard index={1} kicker="Who can post" title="Community posts">
        <div className="flex flex-col gap-4">
          <GardenSwitch
            checked={familySubmissions}
            onChange={(next) => void model.toggleSetting("familySubmissions", next)}
            busy={model.settingsSavingKey === "setting-familySubmissions"}
            disabled={busy || model.previewMode}
            label="Families can send posts"
            description="Parents in any of your programs can write a post from their portal or the app."
            data-testid="bulletin-setting-families"
          />
          <div className="border-t border-[var(--sf-ink)]/[0.08]" />
          <GardenSwitch
            checked={staffSubmissions}
            onChange={(next) => void model.toggleSetting("staffSubmissions", next)}
            busy={model.settingsSavingKey === "setting-staffSubmissions"}
            disabled={busy || model.previewMode}
            label="Staff can send posts"
            description="Teachers and staff can write a post from the staff portal or the app."
            data-testid="bulletin-setting-staff"
          />
        </div>
        <div className="mt-4 rounded-[16px] bg-[var(--sf-paper)] p-4 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/80">
          {familySubmissions || staffSubmissions ? (
            <>
              <b className="text-[var(--sf-ink)]">On:</b> every post waits under{" "}
              <button
                type="button"
                className={`font-extrabold text-[var(--sf-clay-deep)] hover:underline ${G_FOCUS}`}
                onClick={() => model.selectView("pending")}
              >
                Pending
              </button>{" "}
              until you approve it. Nobody else sees it before then.
            </>
          ) : (
            <>
              <b className="text-[var(--sf-ink)]">Off:</b> only school admins can post to the bulletin.
            </>
          )}
        </div>
      </GCard>

      <GCard index={2} tone="paper" kicker="Good to know" title="How community posts work">
        <GardenGroupHeading>Approval</GardenGroupHeading>
        <p className="m-0 mb-3 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/80">
          You can edit a post before approving it, or decline it with a note. The author hears either way.
        </p>
        <GardenGroupHeading>Bylines</GardenGroupHeading>
        <p className="m-0 mb-3 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/80">
          Approved posts show who wrote them, like “By Sarah M. · Parent”. Your own posts don&apos;t get a byline.
        </p>
        <GardenGroupHeading>Limits</GardenGroupHeading>
        <p className="m-0 mb-3 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]/80">
          Each person can have 3 posts waiting and send 5 a day. Approved posts come down after 14 days unless you
          pick another date.
        </p>
        <Link
          href={schoolAdminPath(slug, "notifications")}
          className={gLinkSm}
          data-testid="bulletin-settings-notifications-link"
        >
          <BellRing className="h-4 w-4" aria-hidden />
          Choose who gets emailed about new posts
        </Link>
      </GCard>
    </div>
  );
}
