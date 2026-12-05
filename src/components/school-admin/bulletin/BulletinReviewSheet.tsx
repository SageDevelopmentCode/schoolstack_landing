"use client";

import { useMemo, useState } from "react";
import { Camera, Check, PenLine, X } from "lucide-react";
import GSidePanel from "@/components/school-parent/garden/GSidePanel";
import { G_FOCUS, GChip, gBtnOutlineSm, gBtnPopSm, gLinkSm } from "@/components/school-parent/garden/ui";
import BulletinAttachmentList from "@/components/school-admin/bulletin/BulletinAttachmentList";
import { AUDIENCE_OPTIONS, formatBulletinDate } from "@/components/school-admin/bulletin/BulletinPostEditor";
import SchoolAdminDateTimePicker from "@/components/school-admin/ui/SchoolAdminDateTimePicker";
import { GardenFacts } from "@/components/school-admin/garden/blocks";
import {
  BusyLabel,
  GardenField,
  GardenNotice,
  GardenSwitch,
  gBtnDangerSm,
  gInputClass,
} from "@/components/school-admin/garden/kit";
import { useAdminConfirm } from "@/components/school-admin/garden/useAdminConfirm";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import type { AdminThemeTokens } from "@/lib/organization-settings/theme";
import {
  audiencesIncludeProgramTargeting,
  formatBulletinAudiencesLabel,
  formatBulletinByline,
  programSelectionRequired,
} from "@/lib/school-bulletin/bulletin-audience";
import type { AdminBulletinPost, BulletinAudience, ProgramOption } from "@/lib/school-bulletin/types";
import type { BulletinReviewDecision, BulletinReviewEditsInput } from "./useBulletinModel";

/** Matches `COMMUNITY_POST_DEFAULT_EXPIRY_DAYS` on the server. */
const DEFAULT_EXPIRY_DAYS = 14;
const TITLE_MAX = 120;
const BODY_MAX = 4000;
const REASON_MAX = 500;
const DAY_MS = 24 * 60 * 60 * 1000;

function toLocalInput(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function fromLocalInput(value: string): Date | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

type Draft = {
  title: string;
  body: string;
  audiences: BulletinAudience[];
  programIds: string[];
  scheduleOn: boolean;
  publishAt: string;
  expiryOn: boolean;
  expiresAt: string;
};

function initialDraft(post: AdminBulletinPost): Draft {
  return {
    title: post.title,
    body: post.body,
    audiences: post.audiences,
    programIds: post.programIds,
    scheduleOn: false,
    publishAt: "",
    expiryOn: true,
    expiresAt: "",
  };
}

type BulletinReviewSheetProps = {
  post: AdminBulletinPost | null;
  programs: ProgramOption[];
  onClose: () => void;
  onReview: (post: AdminBulletinPost, input: BulletinReviewDecision) => Promise<boolean>;
  pendingKey: string | null;
  previewMode?: boolean;
  theme: ParentThemeTokens;
  C: AdminThemeTokens;
};

/**
 * Review a community post: a preview exactly as readers see it, optional edits
 * (content, audience, timing), then Decline (with an optional note) or toy
 * Approve & publish. Keyed by post id so a new request starts clean.
 */
export default function BulletinReviewSheet(props: BulletinReviewSheetProps) {
  if (!props.post) return null;
  return <ReviewSheetBody key={props.post.id} {...props} post={props.post} />;
}

function ReviewSheetBody({
  post,
  programs,
  onClose,
  onReview,
  pendingKey,
  previewMode = false,
  theme,
  C,
}: BulletinReviewSheetProps & { post: AdminBulletinPost }) {
  const [draft, setDraft] = useState<Draft>(() => initialDraft(post));
  const [editing, setEditing] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [now] = useState(() => Date.now());
  const { confirm, dialog } = useAdminConfirm(C);

  const approving = pendingKey === `review-${post.id}-approve`;
  const decliningBusy = pendingKey === `review-${post.id}-decline`;
  const busy = approving || decliningBusy;

  const programNameById = useMemo(() => new Map(programs.map((p) => [p.id, p.name])), [programs]);
  const byline = formatBulletinByline(post.author);
  const hasPhotos = post.attachments.some((file) => file.mimeType?.startsWith("image/"));

  const publishDate = draft.scheduleOn ? fromLocalInput(draft.publishAt) : null;
  const effectivePublish = publishDate ?? new Date(now);
  const defaultExpiry = new Date(effectivePublish.getTime() + DEFAULT_EXPIRY_DAYS * DAY_MS);
  const expiryDate = draft.expiryOn ? (fromLocalInput(draft.expiresAt) ?? defaultExpiry) : null;

  const titleError = !draft.title.trim()
    ? "Add a title."
    : draft.title.trim().length > TITLE_MAX
      ? `Keep it under ${TITLE_MAX} characters.`
      : null;
  const bodyError = draft.body.length > BODY_MAX ? `Keep it under ${BODY_MAX.toLocaleString("en-US")} characters.` : null;
  const scheduleError =
    draft.scheduleOn && !publishDate
      ? "Pick when it should go out."
      : publishDate && publishDate.getTime() <= now
        ? "Pick a time in the future."
        : null;
  const expiryError = expiryDate && expiryDate <= effectivePublish ? "The expiry has to be after it goes out." : null;
  const programRequired = programSelectionRequired(draft.audiences);
  const programError = programRequired && draft.programIds.length === 0 ? "Choose at least one program." : null;
  const formError = titleError ?? bodyError ?? scheduleError ?? expiryError ?? programError;

  const contentChanged =
    draft.title.trim() !== post.title.trim() ||
    draft.body.trim() !== post.body.trim() ||
    !sameSet(draft.audiences, post.audiences) ||
    !sameSet(draft.programIds, post.programIds);
  const timingChanged = draft.scheduleOn || !draft.expiryOn || Boolean(draft.expiresAt);
  const dirty = contentChanged || timingChanged || reason.trim().length > 0;

  const audienceLabel = formatBulletinAudiencesLabel(draft.audiences, programNameById, draft.programIds);
  const approveLabel = publishDate ? "Approve & schedule" : "Approve & publish";

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const toggleAudience = (audience: BulletinAudience) =>
    setDraft((current) => {
      const has = current.audiences.includes(audience);
      if (has && current.audiences.length === 1) return current;
      const audiences = has
        ? current.audiences.filter((value) => value !== audience)
        : [...current.audiences, audience];
      return {
        ...current,
        audiences,
        programIds: audiencesIncludeProgramTargeting(audiences) ? current.programIds : [],
      };
    });

  const toggleProgram = (programId: string) =>
    setDraft((current) => ({
      ...current,
      programIds: current.programIds.includes(programId)
        ? current.programIds.filter((id) => id !== programId)
        : [...current.programIds, programId],
    }));

  const requestClose = async () => {
    if (busy) return;
    if (dirty) {
      const ok = await confirm({
        title: "Close without reviewing?",
        description: "Your edits and note will be lost. The post stays waiting in Pending.",
        confirmLabel: "Close",
        cancelLabel: "Keep reviewing",
        destructive: true,
      });
      if (!ok) return;
    }
    onClose();
  };

  const approve = async () => {
    if (formError || busy || previewMode) {
      if (formError) setEditing(true);
      return;
    }
    const edits: BulletinReviewEditsInput = {};
    if (draft.title.trim() !== post.title.trim()) edits.title = draft.title.trim();
    if (draft.body.trim() !== post.body.trim()) edits.body = draft.body.trim();
    if (!sameSet(draft.audiences, post.audiences) || !sameSet(draft.programIds, post.programIds)) {
      edits.audiences = draft.audiences;
      edits.programIds = audiencesIncludeProgramTargeting(draft.audiences) ? draft.programIds : [];
    }
    if (publishDate) edits.publishedAt = publishDate.toISOString();
    if (!draft.expiryOn) edits.expiresAt = null;
    else if (draft.expiresAt) edits.expiresAt = expiryDate?.toISOString() ?? null;
    await onReview(post, { decision: "approve", edits });
  };

  const decline = async () => {
    if (busy || previewMode || reason.length > REASON_MAX) return;
    await onReview(post, { decision: "decline", declineReason: reason.trim() || null });
  };

  const footer = declining ? (
    <div className="flex flex-col gap-3" data-testid="bulletin-review-decline-form">
      <GardenField
        id="bulletin-decline-reason"
        label={`Note for ${post.author?.name ?? "the author"}`}
        optional
        hint="We include it in the email and in their Your posts list."
        error={reason.length > REASON_MAX ? `Keep it under ${REASON_MAX} characters.` : null}
        counter={{ value: reason.length, max: REASON_MAX }}
      >
        <textarea
          id="bulletin-decline-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          className={gInputClass(null, "resize-y leading-relaxed")}
          placeholder="Thanks for sharing! This one fits better in the class group chat."
          data-garden-skip
          data-testid="bulletin-decline-reason"
        />
      </GardenField>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          className={gBtnOutlineSm}
          onClick={() => setDeclining(false)}
          disabled={decliningBusy}
        >
          Back
        </button>
        <button
          type="button"
          className={gBtnDangerSm}
          onClick={() => void decline()}
          disabled={busy || previewMode || reason.length > REASON_MAX}
          aria-busy={decliningBusy || undefined}
          data-testid="bulletin-review-decline-confirm"
        >
          <BusyLabel busy={decliningBusy} busyLabel="Declining…" icon={<X className="h-4 w-4" aria-hidden />}>
            Decline post
          </BusyLabel>
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        className={gBtnDangerSm}
        onClick={() => setDeclining(true)}
        disabled={busy || previewMode}
        data-testid="bulletin-review-decline"
      >
        <X className="h-4 w-4" aria-hidden />
        Decline
      </button>
      <button
        type="button"
        className={gBtnPopSm}
        onClick={() => void approve()}
        disabled={busy || previewMode}
        aria-busy={approving || undefined}
        data-testid="bulletin-review-approve"
      >
        <BusyLabel busy={approving} busyLabel="Publishing…" icon={<Check className="h-4 w-4" aria-hidden />}>
          {approveLabel}
        </BusyLabel>
      </button>
    </div>
  );

  return (
    <>
      <GSidePanel
        theme={theme}
        open
        onClose={() => void requestClose()}
        title={post.title || "Untitled post"}
        kicker="Community post · waiting for review"
        subtitle={`${byline || "From a community member"} · sent ${formatBulletinDate(post.submission?.submittedAt ?? post.createdAt)}`}
        headerAside={<GChip tone="warning">Waiting for review</GChip>}
        size="xl"
        testId="bulletin-review-panel"
        panelId="bulletin-review"
        footer={footer}
      >
        <div className="flex flex-col gap-6">
          {hasPhotos ? (
            <GardenNotice tone="warning" icon={Camera} title="This post has photos">
              Check that every child pictured has a family who agreed to share photos before you approve it.
            </GardenNotice>
          ) : null}

          <section aria-labelledby="bulletin-review-preview-heading">
            <p
              id="bulletin-review-preview-heading"
              className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-soft)]"
            >
              How it will look
            </p>
            <article
              className="rounded-[20px] border-[1.5px] border-[var(--sf-ink)]/12 bg-white p-5"
              data-testid="bulletin-review-preview"
            >
              <h3 className="m-0 text-[18px] font-extrabold leading-snug text-[var(--sf-ink)]">
                {draft.title.trim() || "Untitled post"}
              </h3>
              {byline ? (
                <p className="m-0 mt-1 text-[12.5px] font-bold text-[var(--sf-soft)]" data-testid="bulletin-review-byline">
                  {byline}
                </p>
              ) : null}
              {draft.body.trim() ? (
                <p className="m-0 mt-3 whitespace-pre-wrap break-words text-[14px] font-medium leading-relaxed text-[var(--sf-ink)]/85">
                  {draft.body.trim()}
                </p>
              ) : null}
              {post.attachments.length > 0 ? (
                <div className="mt-4">
                  <BulletinAttachmentList attachments={post.attachments} />
                </div>
              ) : null}
            </article>
          </section>

          <GardenFacts
            items={[
              { label: "Who sees it", value: audienceLabel },
              {
                label: "Goes out",
                value: publishDate ? formatBulletinDate(publishDate.toISOString()) : "As soon as you approve",
              },
              {
                label: "Comes down",
                value: expiryDate ? formatBulletinDate(expiryDate.toISOString()) : "Stays until you archive it",
                hint: draft.expiryOn && !draft.expiresAt ? `${DEFAULT_EXPIRY_DAYS} days after it goes out` : undefined,
              },
              {
                label: "Notifications",
                value: "Readers get the usual bulletin email and push",
                hint: `${post.author?.name ?? "The author"} hears whether it was approved`,
              },
            ]}
          />

          {!editing ? (
            <button
              type="button"
              className={`${gLinkSm} self-start`}
              onClick={() => setEditing(true)}
              disabled={busy || previewMode}
              data-testid="bulletin-review-edit"
            >
              <PenLine className="h-4 w-4" aria-hidden />
              Edit before publishing
            </button>
          ) : (
            <section
              className="flex flex-col gap-5 rounded-[20px] border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] p-4 sm:p-5"
              aria-label="Edit before publishing"
              data-testid="bulletin-review-edit-form"
            >
              <p className="m-0 text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">
                Changes apply when you approve. {post.author?.name ?? "The author"} sees the published version.
              </p>
              <GardenField id="bulletin-review-field-title" label="Title" required error={titleError} counter={{ value: draft.title.length, max: TITLE_MAX }}>
                <input
                  id="bulletin-review-field-title"
                  value={draft.title}
                  onChange={(event) => update("title", event.target.value)}
                  className={gInputClass(titleError)}
                  aria-invalid={titleError ? true : undefined}
                  data-garden-skip
                />
              </GardenField>
              <GardenField id="bulletin-review-field-body" label="Message" optional error={bodyError}>
                <textarea
                  id="bulletin-review-field-body"
                  value={draft.body}
                  onChange={(event) => update("body", event.target.value)}
                  rows={6}
                  className={gInputClass(bodyError, "min-h-[140px] resize-y leading-relaxed")}
                  data-garden-skip
                />
              </GardenField>

              <div>
                <p className="m-0 mb-2 text-[13px] font-extrabold text-[var(--sf-ink)]">Who sees it</p>
                <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Audience">
                  {AUDIENCE_OPTIONS.map((option) => {
                    const selected = draft.audiences.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="checkbox"
                        aria-checked={selected}
                        onClick={() => toggleAudience(option.value)}
                        className={`flex w-full items-start gap-2.5 rounded-[14px] border-[1.5px] px-3 py-2.5 text-left transition-colors ${G_FOCUS} ${
                          selected
                            ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)]"
                            : "border-[var(--sf-ink)]/15 bg-white hover:border-[var(--sf-ink)]/35"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border-2 text-[10px] font-black ${
                            selected ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white" : "border-[var(--sf-ink)]/30 bg-white"
                          }`}
                        >
                          {selected ? "✓" : ""}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-extrabold text-[var(--sf-ink)]">{option.label}</span>
                          <span className="block text-[12px] font-semibold leading-snug text-[var(--sf-soft)]">
                            {option.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {audiencesIncludeProgramTargeting(draft.audiences) && programs.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Programs">
                    {programs.map((program) => {
                      const selected = draft.programIds.includes(program.id);
                      return (
                        <button
                          key={program.id}
                          type="button"
                          role="checkbox"
                          aria-checked={selected}
                          onClick={() => toggleProgram(program.id)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1 text-[12.5px] font-extrabold ${G_FOCUS} ${
                            selected
                              ? "border-[var(--sf-ink)] bg-[var(--sf-clay)] text-white"
                              : "border-[var(--sf-ink)]/20 bg-white text-[var(--sf-ink)] hover:border-[var(--sf-ink)]/45"
                          }`}
                        >
                          {selected ? <span aria-hidden>✓</span> : null}
                          {program.name}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {programError ? (
                  <p role="alert" className="m-0 mt-2 text-[12.5px] font-bold text-[#9a3422]">
                    {programError}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-3">
                <div className="rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-3.5">
                  <GardenSwitch
                    checked={draft.scheduleOn}
                    onChange={(next) => update("scheduleOn", next)}
                    label="Schedule it"
                    description="Publish later instead of right away"
                  />
                  {draft.scheduleOn ? (
                    <div className="mt-3">
                      <SchoolAdminDateTimePicker
                        id="bulletin-review-publish-at"
                        value={draft.publishAt}
                        onChange={(value) => update("publishAt", value)}
                        C={C}
                        theme={theme}
                        placeholder="Select publish date…"
                        timeAriaLabel="Publish time"
                        ariaLabel="Publish date and time"
                        error={scheduleError}
                      />
                    </div>
                  ) : null}
                </div>
                <div className="rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/10 bg-white p-3.5">
                  <GardenSwitch
                    checked={draft.expiryOn}
                    onChange={(next) => update("expiryOn", next)}
                    label="Take it down automatically"
                    description={`Community posts come down after ${DEFAULT_EXPIRY_DAYS} days unless you pick another date`}
                  />
                  {draft.expiryOn ? (
                    <div className="mt-3">
                      <SchoolAdminDateTimePicker
                        id="bulletin-review-expires-at"
                        value={draft.expiresAt || toLocalInput(defaultExpiry)}
                        onChange={(value) => update("expiresAt", value)}
                        C={C}
                        theme={theme}
                        placeholder="Select expiry date…"
                        timeAriaLabel="Expiry time"
                        ariaLabel="Expiry date and time"
                        error={expiryError}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          )}
        </div>
      </GSidePanel>
      {dialog}
    </>
  );
}
