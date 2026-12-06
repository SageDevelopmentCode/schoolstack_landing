import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  GDateTimeField,
  GSwitchRow,
  GTextField,
} from "@/components/parent/garden/fields";
import { Garden, GardenFonts } from "@/components/parent/garden/tokens";
import { GChip, GLink } from "@/components/parent/garden/ui";
import {
  AdminFormSheet,
  READ_ONLY_NOTICE,
  type AdminSheetNotice,
} from "@/components/school-admin/garden/admin-sheet";
import { AdminInfoRow } from "@/components/school-admin/garden/admin-ui";
import {
  audiencesIncludeProgramTargeting,
  formatBulletinAudiencesLabel,
  formatBulletinByline,
  formatBulletinPostDate,
  toDateTimeLocalValue,
  toggleProgramSelection,
} from "@/lib/school-bulletin/bulletin-audience";
import {
  COMMUNITY_POST_DEFAULT_EXPIRY_DAYS,
  evaluateReviewDraft,
  initialReviewDraft,
  REVIEW_BODY_MAX,
  REVIEW_REASON_MAX,
  REVIEW_TITLE_MAX,
  toggleReviewAudience,
  type BulletinReviewDraft,
} from "@/lib/school-bulletin/bulletin-review-draft";
import type {
  AdminBulletinPost,
  BulletinAttachment,
  ProgramOption,
} from "@/lib/school-bulletin/types";
import { openExternalUrlSafely } from "@/lib/open-external-url";
import { useMobileErrorReporter } from "@/lib/use-mobile-error-reporter";

import {
  BulletinAttachmentRows,
  BulletinAudienceChecks,
  BulletinFieldLabel,
  BulletinProgramChecks,
} from "./bulletin-form-parts";
import type { BulletinReviewInput } from "./use-bulletin-controller";
import type { BulletinReviewResult } from "./use-bulletin-feedback";

/**
 * Review a community post (Garden form sheet; mirror of web `BulletinReviewSheet`).
 * Preview as readers will see it, optional edits, then Approve (toy button) or
 * Decline with an optional note. Failures show inside the sheet; success closes
 * it and toasts (see `useBulletinFeedback.decide`). Attachments open in the
 * in-app browser so the admin can check them before approving.
 */
export function BulletinReviewSheet({
  post: livePost,
  organizationId,
  programs,
  readOnly,
  onClose,
  onDecide,
  onBlocked,
}: {
  post: AdminBulletinPost | null;
  organizationId: string;
  programs: ProgramOption[];
  readOnly: boolean;
  onClose: () => void;
  onDecide: (
    post: AdminBulletinPost,
    input: BulletinReviewInput,
  ) => Promise<BulletinReviewResult>;
  onBlocked?: () => void;
}) {
  // Keep the last post so the content stays put while the sheet animates out.
  const [post, setPost] = useState<AdminBulletinPost | null>(livePost);
  const [draft, setDraft] = useState<BulletinReviewDraft | null>(
    livePost ? initialReviewDraft(livePost) : null,
  );
  const [editing, setEditing] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState<"approve" | "decline" | null>(
    null,
  );
  const [notice, setNotice] = useState<AdminSheetNotice | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const { reportError } = useMobileErrorReporter(organizationId);

  // Fresh draft each time a review opens (previous-value pattern, no reset effect).
  const liveId = livePost?.id ?? null;
  const [openedId, setOpenedId] = useState<string | null>(liveId);
  if (liveId !== openedId) {
    setOpenedId(liveId);
  }
  if (livePost && liveId !== openedId) {
    setPost(livePost);
    setDraft(initialReviewDraft(livePost));
    setEditing(false);
    setDeclining(false);
    setReason("");
    setNotice(null);
    setSubmitting(null);
  } else if (livePost && livePost !== post) {
    setPost(livePost);
  }

  // "Now" for the schedule checks and the default expiry: ticks while the sheet is open.
  const open = Boolean(livePost);
  useEffect(() => {
    if (!open) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [open]);

  const programNameById = useMemo(
    () => new Map(programs.map((program) => [program.id, program.name])),
    [programs],
  );
  const scheduleMinimumDate = useMemo(() => new Date(now), [now]);

  const evaluation = useMemo(
    () =>
      post && draft ? evaluateReviewDraft(post, draft, now, reason) : null,
    [draft, now, post, reason],
  );

  const update = useCallback(
    <K extends keyof BulletinReviewDraft>(
      key: K,
      value: BulletinReviewDraft[K],
    ) => {
      setDraft((current) => (current ? { ...current, [key]: value } : current));
    },
    [],
  );

  const decide = useCallback(
    async (decision: "approve" | "decline") => {
      if (!post || !draft || submitting) return;
      if (readOnly) {
        onBlocked?.();
        return;
      }
      // Check against the real time, not the last tick.
      const fresh = evaluateReviewDraft(post, draft, Date.now(), reason);
      if (decision === "approve" && fresh.formError) {
        setEditing(true);
        setNotice({
          tone: "warning",
          title: "Check the post first",
          description: fresh.formError,
        });
        return;
      }
      setNotice(null);
      setSubmitting(decision);
      const result = await onDecide(
        post,
        decision === "approve"
          ? { decision: "approve", edits: fresh.edits }
          : { decision: "decline", declineReason: reason.trim() || null },
      );
      setSubmitting(null);
      if (!result.ok) {
        setNotice({
          tone: "error",
          title:
            decision === "approve"
              ? "Could not approve this post"
              : "Could not decline this post",
          description: result.message,
        });
      }
    },
    [draft, onBlocked, onDecide, post, readOnly, reason, submitting],
  );

  const postId = post?.id ?? null;
  const openAttachment = useCallback(
    (attachment: BulletinAttachment) => {
      if (!attachment.downloadUrl) return;
      void openExternalUrlSafely(attachment.downloadUrl, reportError, {
        operation: "bulletin_review_attachment_open",
        entityType: "bulletin_post",
        entityId: postId ?? undefined,
        metadata: {
          attachmentId: attachment.id,
          mimeType: attachment.mimeType,
        },
        errorTitle: "Couldn’t open this file",
      });
    },
    [postId, reportError],
  );

  if (!post || !draft || !evaluation) {
    return null;
  }

  const authorName = post.author?.name ?? "the author";
  const byline = formatBulletinByline(post.author);
  const hasPhotos = post.attachments.some((attachment) =>
    attachment.mimeType?.startsWith("image/"),
  );
  const audienceLabel = formatBulletinAudiencesLabel(
    draft.audiences,
    programNameById,
    draft.programIds,
  );
  const sentAt = formatBulletinPostDate(
    post.submission?.submittedAt ?? post.createdAt,
  );
  const reasonTooLong = reason.length > REVIEW_REASON_MAX;
  const { errors } = evaluation;
  const defaultExpiryValue = evaluation.expiryDate
    ? toDateTimeLocalValue(evaluation.expiryDate.toISOString())
    : "";

  const statusLine = declining
    ? reasonTooLong
      ? `Keep the note under ${REVIEW_REASON_MAX} characters`
      : `${authorName} gets an email saying it wasn’t published`
    : evaluation.formError
      ? evaluation.formError.replace(/\.$/, "")
      : evaluation.publishDate
        ? `Goes out ${formatBulletinPostDate(evaluation.publishDate.toISOString())}`
        : "Goes out as soon as you approve";

  return (
    <AdminFormSheet
      visible={Boolean(livePost)}
      onClose={onClose}
      title={draft.title.trim() || post.title || "Untitled post"}
      subtitle={`${byline || "From a community member"} · sent ${sentAt}`}
      headerAside={<GChip label="Waiting for review" tone="warning" />}
      isDirty={evaluation.dirty}
      saving={submitting !== null}
      canSave={!readOnly && (declining ? !reasonTooLong : true)}
      saveLabel={declining ? "Decline post" : evaluation.approveLabel}
      savingLabel={declining ? "Declining…" : "Publishing…"}
      saveIcon={declining ? "close" : "checkmark"}
      onSave={() => void decide(declining ? "decline" : "approve")}
      statusLine={statusLine}
      notice={readOnly ? READ_ONLY_NOTICE : notice}
      secondaryAction={
        readOnly ? null : declining ? (
          <GLink
            label="Back"
            icon="arrow-back"
            reverse
            onPress={() => {
              setNotice(null);
              setDeclining(false);
            }}
            testID="bulletin-review-decline-back"
          />
        ) : (
          <GLink
            label="Decline"
            icon="close-circle-outline"
            reverse
            onPress={() => {
              setNotice(null);
              setDeclining(true);
            }}
            testID="bulletin-review-decline"
          />
        )
      }
      testID="bulletin-review-sheet"
      saveTestID={
        declining
          ? "bulletin-review-decline-confirm"
          : "bulletin-review-approve"
      }
    >
      {declining ? (
        <GTextField
          label={`Note for ${authorName}`}
          optional
          value={reason}
          onChangeText={setReason}
          placeholder="Thanks for sharing! This one fits better in the class group chat."
          helper={`We include it in the email and in their Your posts list. ${reason.length}/${REVIEW_REASON_MAX}`}
          error={
            reasonTooLong
              ? `Keep it under ${REVIEW_REASON_MAX} characters.`
              : null
          }
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          testID="bulletin-decline-reason"
        />
      ) : null}

      {hasPhotos && !declining ? (
        <View style={styles.photoNote} accessibilityRole="summary">
          <Text style={styles.photoTitle}>This post has photos</Text>
          <Text style={styles.photoBody}>
            Check that every child pictured has a family who agreed to share
            photos before you approve it.
          </Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <BulletinFieldLabel label="How it will look" />
        <View style={styles.preview} testID="bulletin-review-preview">
          <Text style={styles.previewTitle}>
            {draft.title.trim() || "Untitled post"}
          </Text>
          {byline ? <Text style={styles.previewByline}>{byline}</Text> : null}
          {draft.body.trim() ? (
            <Text style={styles.previewBody} selectable>
              {draft.body.trim()}
            </Text>
          ) : null}
          <BulletinAttachmentRows
            attachments={post.attachments}
            onOpen={openAttachment}
          />
        </View>
      </View>

      <View style={styles.facts}>
        <AdminInfoRow label="Who sees it" value={audienceLabel} />
        <AdminInfoRow
          label="Goes out"
          divider
          value={
            evaluation.publishDate
              ? formatBulletinPostDate(evaluation.publishDate.toISOString())
              : "As soon as you approve"
          }
        />
        <AdminInfoRow
          label="Comes down"
          divider
          value={
            evaluation.expiryDate
              ? `${formatBulletinPostDate(evaluation.expiryDate.toISOString())}${evaluation.usesDefaultExpiry ? ` (after ${COMMUNITY_POST_DEFAULT_EXPIRY_DAYS} days)` : ""}`
              : "Stays until you archive it"
          }
        />
        <AdminInfoRow
          label="Notifications"
          divider
          value={`Readers get the usual bulletin email and push. ${post.author?.name ?? "The author"} hears whether it was approved.`}
        />
      </View>

      {!declining ? (
        <View style={styles.section}>
          <GSwitchRow
            label="Edit before publishing"
            meta={`Changes apply when you approve. ${post.author?.name ?? "The author"} sees the published version.`}
            value={editing}
            onValueChange={setEditing}
            disabled={readOnly}
          />
        </View>
      ) : null}

      {editing && !declining ? (
        <View style={styles.editor} testID="bulletin-review-editor">
          <GTextField
            label="Title"
            value={draft.title}
            onChangeText={(value) => update("title", value)}
            maxLength={REVIEW_TITLE_MAX + 20}
            error={errors.title}
            disabled={readOnly}
            testID="bulletin-review-title"
          />
          <GTextField
            label="Message"
            optional
            value={draft.body}
            onChangeText={(value) => update("body", value)}
            error={errors.body}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            disabled={readOnly}
            testID="bulletin-review-body"
          />
          {draft.body.length > REVIEW_BODY_MAX * 0.9 ? (
            <Text style={styles.counter}>
              {draft.body.length.toLocaleString("en-US")}/
              {REVIEW_BODY_MAX.toLocaleString("en-US")}
            </Text>
          ) : null}

          <View style={styles.section}>
            <BulletinFieldLabel
              label="Who sees it"
              hint="Select one or more audiences."
            />
            <BulletinAudienceChecks
              audiences={draft.audiences}
              onToggle={(audience) =>
                setDraft((current) =>
                  current ? toggleReviewAudience(current, audience) : current,
                )
              }
              disabled={readOnly}
              onBlocked={onBlocked}
              testIDPrefix="bulletin-review-audience"
            />
          </View>

          {audiencesIncludeProgramTargeting(draft.audiences) ? (
            <View style={styles.section}>
              <BulletinFieldLabel label="Programs" />
              <BulletinProgramChecks
                programs={programs}
                programIds={draft.programIds}
                onToggle={(programId) =>
                  update(
                    "programIds",
                    toggleProgramSelection(draft.programIds, programId),
                  )
                }
                error={errors.programs}
                disabled={readOnly}
                onBlocked={onBlocked}
              />
            </View>
          ) : null}

          <View style={styles.section}>
            <GSwitchRow
              label="Schedule it"
              meta="Publish later instead of right away"
              value={draft.scheduleOn}
              onValueChange={(next) => update("scheduleOn", next)}
              disabled={readOnly}
            />
            {draft.scheduleOn ? (
              <GDateTimeField
                label="Goes out"
                value={draft.publishAt}
                onChange={(value) => update("publishAt", value)}
                placeholder="Select publish date and time"
                minimumDate={scheduleMinimumDate}
                error={errors.schedule}
                disabled={readOnly}
                testID="bulletin-review-publish-at"
              />
            ) : null}
          </View>

          <View style={styles.section}>
            <GSwitchRow
              label="Take it down automatically"
              meta={`Community posts come down after ${COMMUNITY_POST_DEFAULT_EXPIRY_DAYS} days unless you pick another date`}
              value={draft.expiryOn}
              onValueChange={(next) => update("expiryOn", next)}
              disabled={readOnly}
            />
            {draft.expiryOn ? (
              <GDateTimeField
                label="Comes down"
                value={draft.expiresAt || defaultExpiryValue}
                onChange={(value) => update("expiresAt", value)}
                placeholder="Select expiry date and time"
                minimumDate={scheduleMinimumDate}
                error={errors.expiry}
                disabled={readOnly}
                testID="bulletin-review-expires-at"
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </AdminFormSheet>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  editor: { gap: 16 },
  photoNote: {
    gap: 4,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Garden.butter,
  },
  photoTitle: {
    fontFamily: GardenFonts.bodyExtra,
    fontSize: 14,
    color: Garden.ink,
  },
  photoBody: {
    fontFamily: GardenFonts.bodySemi,
    fontSize: 13,
    lineHeight: 18,
    color: Garden.ink65,
  },
  preview: {
    gap: 8,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Garden.ink12,
    backgroundColor: Garden.white,
  },
  previewTitle: {
    fontFamily: GardenFonts.display,
    fontSize: 19,
    lineHeight: 24,
    color: Garden.ink,
  },
  previewByline: {
    fontFamily: GardenFonts.bodyBold,
    fontSize: 13,
    color: Garden.soft,
  },
  previewBody: {
    fontFamily: GardenFonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: Garden.ink,
  },
  facts: {
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Garden.ink10,
    backgroundColor: Garden.paper,
  },
  counter: {
    marginTop: -10,
    alignSelf: "flex-end",
    fontFamily: GardenFonts.bodySemi,
    fontSize: 12,
    color: Garden.soft,
    fontVariant: ["tabular-nums"],
  },
});
