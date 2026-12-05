import * as DocumentPicker from "expo-document-picker";
import { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  closeThen,
  confirmDestructive,
} from "@/components/parent/garden/feedback";
import {
  GDateTimeField,
  GSwitchRow,
  GTextField,
} from "@/components/parent/garden/fields";
import { useGardenToast } from "@/components/parent/garden/toast";
import { Garden, GardenFonts } from "@/components/parent/garden/tokens";
import { GChip, GLink, GOutlineButton } from "@/components/parent/garden/ui";
import {
  AdminFormSheet,
  READ_ONLY_NOTICE,
} from "@/components/school-admin/garden/admin-sheet";
import {
  formatBulletinByline,
  resolveBulletinDisplayStatus,
} from "@/lib/school-bulletin/bulletin-audience";
import {
  BULLETIN_ATTACHMENT_MIME_TYPES,
  MAX_BULLETIN_ATTACHMENT_BYTES,
  MAX_BULLETIN_ATTACHMENTS,
} from "@/lib/school-bulletin/constants";
import type {
  BulletinPost,
  ProgramOption,
  StagedBulletinFile,
} from "@/lib/school-bulletin/types";
import { useBulletinPostEditor } from "@/lib/school-bulletin/use-bulletin-post-editor";

import {
  BulletinAttachmentRows,
  BulletinAudienceChecks,
  BulletinFieldLabel,
  BulletinProgramChecks,
} from "./bulletin-form-parts";

/**
 * New / edit an admin bulletin post (Garden form sheet). Same editor hook and
 * `reportError` operations as before; failures show inside the sheet, and
 * Publish / Archive / Delete close it, then toast.
 */
export function BulletinPostFormSheet({
  visible,
  onClose,
  slug,
  post,
  programs,
  isNew,
  readOnly,
  onSaved,
  onDeleted,
}: {
  visible: boolean;
  onClose: () => void;
  slug: string;
  post: BulletinPost | null;
  programs: ProgramOption[];
  isNew: boolean;
  readOnly: boolean;
  onSaved: (post: BulletinPost) => void;
  onDeleted: (postId: string) => void;
}) {
  const toast = useGardenToast();
  const postId = post?.id ?? null;
  const editor = useBulletinPostEditor({
    slug,
    post,
    programs,
    onSaved,
    onDeleted: postId ? () => onDeleted(postId) : undefined,
  });
  const scheduleMinimumDate = useMemo(() => new Date(), []);
  const { activePost } = editor;
  const byline = formatBulletinByline(activePost?.author);
  const status = activePost ? resolveBulletinDisplayStatus(activePost) : null;
  const busy = editor.saving || editor.uploading;

  const publish = useCallback(async () => {
    const saved = await editor.savePost("published");
    if (!saved) return;
    const scheduled = resolveBulletinDisplayStatus(saved) === "scheduled";
    closeThen(onClose, () =>
      toast.success(
        scheduled ? "Bulletin post scheduled." : "Bulletin published.",
        {
          id: `bulletin-post-${saved.id}`,
          description: scheduled
            ? "It goes up at the time you picked."
            : "Families and staff in its audience can see it now.",
        },
      ),
    );
  }, [editor, onClose, toast]);

  const saveDraft = useCallback(async () => {
    const saved = await editor.savePost("draft");
    if (saved)
      editor.setNotice({
        tone: "success",
        title: "Draft saved.",
        description: "Only admins can see drafts.",
      });
  }, [editor]);

  const archive = useCallback(async () => {
    const saved = await editor.handleArchive();
    if (!saved) return;
    closeThen(onClose, () =>
      toast.success("Post archived.", {
        id: `bulletin-post-${saved.id}`,
        description:
          "It’s off the bulletin. You can still find it in the list.",
      }),
    );
  }, [editor, onClose, toast]);

  const remove = useCallback(async () => {
    const ok = await confirmDestructive({
      title: "Delete bulletin post?",
      message: "This permanently deletes the post and its attachments.",
    });
    if (!ok) return;
    const title = activePost?.title;
    if (await editor.handleDelete()) {
      setTimeout(
        () =>
          toast.success("Post deleted.", {
            id: "bulletin-post-deleted",
            description: title ? `“${title}” is gone.` : undefined,
          }),
        250,
      );
    }
  }, [activePost?.title, editor, toast]);

  const pickFiles = useCallback(async () => {
    if (editor.uploading || editor.atAttachmentLimit) return;
    if (!editor.canUploadAttachments) {
      editor.setNotice({
        tone: "warning",
        title: "Add a title first",
        description: "Files are saved with a draft, which needs a title.",
      });
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
      type: [...BULLETIN_ATTACHMENT_MIME_TYPES],
    });
    if (result.canceled) return;

    const files: StagedBulletinFile[] = [];
    let skipped = 0;
    for (const asset of result.assets) {
      if (
        files.length + (activePost?.attachments.length ?? 0) >=
        MAX_BULLETIN_ATTACHMENTS
      ) {
        skipped += 1;
        continue;
      }
      const size = asset.size ?? null;
      if (size != null && size > MAX_BULLETIN_ATTACHMENT_BYTES) {
        skipped += 1;
        continue;
      }
      files.push({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? null,
        size,
      });
    }
    if (files.length > 0) await editor.uploadFiles(files);
    if (skipped > 0) {
      editor.setNotice({
        tone: "warning",
        title: `${skipped} file${skipped === 1 ? "" : "s"} not attached`,
        description: `Each post can have ${MAX_BULLETIN_ATTACHMENTS} files of up to 10 MB.`,
      });
    }
  }, [activePost?.attachments.length, editor]);

  const attachmentCount = activePost?.attachments.length ?? 0;
  const statusLine = editor.uploading
    ? "Uploading files…"
    : editor.programRequired && editor.programIds.length === 0
      ? "Choose at least one program"
      : editor.publishScheduleEnabled && !editor.publishedAt
        ? "Pick when it should go out"
        : null;

  return (
    <AdminFormSheet
      visible={visible}
      onClose={onClose}
      title={
        isNew && !activePost
          ? "New bulletin post"
          : activePost?.title?.trim() || "Bulletin post"
      }
      subtitle={
        byline
          ? `${byline} · community post you approved`
          : isNew
            ? "Draft announcements for families and staff."
            : "Update audience, schedule, and attachments."
      }
      headerAside={
        editor.isDirty && !busy ? (
          <GChip label="Not saved yet" tone="warning" />
        ) : status === "active" ? (
          <GChip label="Live" tone="success" />
        ) : null
      }
      isDirty={editor.isDirty}
      saving={editor.saving}
      canSave={!readOnly && !busy && Boolean(editor.title.trim())}
      saveLabel={editor.publishScheduleEnabled ? "Schedule" : "Publish"}
      savingLabel="Saving…"
      saveIcon={editor.publishScheduleEnabled ? "time-outline" : "send"}
      onSave={() => void publish()}
      statusLine={statusLine}
      notice={readOnly ? READ_ONLY_NOTICE : editor.notice}
      secondaryAction={
        readOnly ? null : (
          <GLink
            label="Save draft"
            icon="save-outline"
            reverse
            onPress={() => void saveDraft()}
            testID="bulletin-editor-save-draft"
          />
        )
      }
      testID="bulletin-post-form-sheet"
      saveTestID="bulletin-editor-publish"
    >
      <GTextField
        label="Title"
        value={editor.title}
        onChangeText={editor.setTitle}
        placeholder="Spring festival flyer"
        disabled={readOnly}
        testID="bulletin-editor-title"
      />
      <GTextField
        label="Message"
        value={editor.body}
        onChangeText={editor.setBody}
        placeholder="Share details families and staff should know…"
        multiline
        numberOfLines={6}
        textAlignVertical="top"
        disabled={readOnly}
        testID="bulletin-editor-body"
      />

      <View style={styles.section}>
        <BulletinFieldLabel
          label={`Attachments · ${attachmentCount}/${MAX_BULLETIN_ATTACHMENTS}`}
          hint="PDFs or images, 10 MB each. Attaching saves a draft first."
        />
        <BulletinAttachmentRows
          attachments={activePost?.attachments ?? []}
          removingId={editor.removingAttachmentId}
          onRemove={
            readOnly
              ? undefined
              : (id) => void editor.handleRemoveAttachment(id)
          }
        />
        {!readOnly && !editor.atAttachmentLimit ? (
          <GOutlineButton
            label={editor.uploading ? "Uploading…" : "Attach files"}
            icon="attach"
            onPress={() => void pickFiles()}
            accessibilityLabel={
              editor.uploading ? "Uploading files" : "Attach PDFs or images"
            }
            testID="bulletin-editor-attach"
          />
        ) : null}
      </View>

      <View style={styles.section}>
        <BulletinFieldLabel
          label="Who sees it"
          hint="Select one or more audiences."
        />
        <BulletinAudienceChecks
          audiences={editor.audiences}
          onToggle={editor.toggleAudience}
          disabled={readOnly}
        />
      </View>

      {editor.showProgramPicker ? (
        <View style={styles.section}>
          <BulletinFieldLabel
            label="Programs"
            hint={
              editor.programRequired ? "Choose at least one program." : null
            }
          />
          <BulletinProgramChecks
            programs={programs}
            programIds={editor.programIds}
            onToggle={editor.toggleProgramId}
            disabled={readOnly}
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <GSwitchRow
          label="Schedule publish"
          meta="Publish later instead of right away"
          value={editor.publishScheduleEnabled}
          onValueChange={editor.togglePublishSchedule}
          disabled={readOnly}
        />
        {editor.publishScheduleEnabled ? (
          <GDateTimeField
            label="Goes out"
            value={editor.publishedAt}
            onChange={editor.setPublishedAt}
            placeholder="Select publish date and time"
            minimumDate={scheduleMinimumDate}
            disabled={readOnly}
          />
        ) : null}
      </View>

      <View style={styles.section}>
        <GSwitchRow
          label="Set expiry"
          meta="Hide from feeds after this date"
          value={editor.expiryEnabled}
          onValueChange={editor.toggleExpiry}
          disabled={readOnly}
        />
        {editor.expiryEnabled ? (
          <GDateTimeField
            label="Comes down"
            value={editor.expiresAt}
            onChange={editor.setExpiresAt}
            placeholder="Select expiry date and time"
            minimumDate={scheduleMinimumDate}
            disabled={readOnly}
          />
        ) : null}
      </View>

      {activePost && !readOnly ? (
        <View style={[styles.section, styles.manage]}>
          <BulletinFieldLabel label="Manage" />
          <View style={styles.manageRow}>
            {activePost.status !== "archived" ? (
              <GLink
                label="Archive"
                icon="archive-outline"
                reverse
                onPress={() => void archive()}
                testID="bulletin-editor-archive"
              />
            ) : (
              <Text style={styles.archived}>Archived</Text>
            )}
            <GLink
              label="Delete"
              icon="trash-outline"
              reverse
              onPress={() => void remove()}
              testID="bulletin-editor-delete"
            />
          </View>
        </View>
      ) : null}
    </AdminFormSheet>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  manage: { paddingTop: 12, borderTopWidth: 1, borderTopColor: Garden.ink10 },
  manageRow: { flexDirection: "row", gap: 20, alignItems: "center" },
  archived: {
    fontFamily: GardenFonts.bodyBold,
    fontSize: 14,
    color: Garden.soft,
  },
});
