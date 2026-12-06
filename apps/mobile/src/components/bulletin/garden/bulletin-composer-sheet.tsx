import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { confirmDestructive } from '@/components/parent/garden/feedback';
import { GChoiceChips, GInlineBanner, GTextField } from '@/components/parent/garden/fields';
import { Garden, GardenFonts } from '@/components/parent/garden/tokens';
import { GLink, GOutlineButton, GPressable, GTick, GToyButton } from '@/components/parent/garden/ui';
import { AdminSheetHeader } from '@/components/school-admin/garden/admin-sheet';
import { BottomSheetShell } from '@/components/story/bottom-sheet-shell';
import { useBottomSheetKeyboardScrollStyle } from '@/hooks/use-bottom-sheet-keyboard-scroll-style';
import { haptic } from '@/lib/haptics';
import type { SubmitBulletinPostInput } from '@/lib/school-bulletin/bulletin-submissions-api';
import {
  bulletinSubmissionAudienceOptions,
  defaultBulletinSubmissionAudience,
  validateBulletinComposer,
} from '@/lib/school-bulletin/bulletin-submissions';
import { MAX_BULLETIN_ATTACHMENTS } from '@/lib/school-bulletin/constants';
import { pickBulletinFiles } from '@/lib/school-bulletin/pick-bulletin-files';
import type {
  BulletinSubmissionAudience,
  BulletinSubmitterKind,
  StagedBulletinFile,
} from '@/lib/school-bulletin/types';

type Notice = { tone: 'error' | 'warning' | 'info'; title: string; description?: string | null; retry?: boolean };

export type BulletinComposerSheetProps = {
  visible: boolean;
  onClose: () => void;
  kind: BulletinSubmitterKind;
  schoolName: string;
  /** From a program (co-op) portal: posts go to that program's families. */
  programLabel?: string | null;
  /** Why sending is off (preview, school closed posting, queue full). */
  blockedReason: string | null;
  /** Sends the post; throws when it wasn't sent. The caller reports the error. */
  onSubmit: (input: SubmitBulletinPostInput) => Promise<void>;
  onSeeYourPosts: () => void;
  /** Runs once the sheet has fully closed. */
  onDismissed?: () => void;
};

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'Something went wrong.';
}

function formatSize(bytes: number | null): string | null {
  if (bytes == null) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * "Write a post": a family or staff member sends a bulletin post for review.
 * Garden form sheet on the approved keyboard path (BottomSheetShell
 * keyboardAvoiding + useBottomSheetKeyboardScrollStyle, as AdminFormSheet).
 * Failures show inside the sheet (toasts render behind it) and keep the draft.
 */
export function BulletinComposerSheet({
  visible,
  onClose,
  kind,
  schoolName,
  programLabel,
  blockedReason,
  onSubmit,
  onSeeYourPosts,
  onDismissed,
}: BulletinComposerSheetProps) {
  const { keyboardOpen, scrollContentStyle } = useBottomSheetKeyboardScrollStyle(styles.content);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<BulletinSubmissionAudience>(() =>
    defaultBulletinSubmissionAudience(kind),
  );
  const [files, setFiles] = useState<StagedBulletinFile[]>([]);
  const [triedSend, setTriedSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const reset = useCallback(() => {
    setTitle('');
    setBody('');
    setAudience(defaultBulletinSubmissionAudience(kind));
    setFiles([]);
    setTriedSend(false);
    setSent(false);
    setNotice(null);
  }, [kind]);

  // A new draft each time the sheet opens after a post was sent.
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible && sent) reset();
  }

  const audienceOptions = useMemo(
    () =>
      bulletinSubmissionAudienceOptions(kind, programLabel).map((option) => ({
        id: option.value,
        label: option.label,
        description: option.description,
        testID: `bulletin-composer-audience-${option.value}`,
      })),
    [kind, programLabel],
  );

  const validation = validateBulletinComposer({
    title,
    body,
    fileCount: files.length,
    triedSend,
  });
  const dirty = !sent && Boolean(title.trim() || body.trim() || files.length > 0);
  const blocked = Boolean(blockedReason);

  const requestClose = useCallback(() => {
    if (sending) return;
    if (!dirty) {
      onClose();
      return;
    }
    void confirmDestructive({
      title: 'Discard this post?',
      message: 'What you wrote here will be lost.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep writing',
    }).then((discard) => {
      if (!discard) return;
      reset();
      onClose();
    });
  }, [dirty, onClose, reset, sending]);

  const send = useCallback(async () => {
    if (sending || blocked) return;
    setTriedSend(true);
    const check = validateBulletinComposer({ title, body, fileCount: files.length, triedSend: true });
    if (!check.canSend) {
      haptic.warning();
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      await onSubmit({ title: title.trim(), body: body.trim(), audience, files });
      haptic.success();
      setSent(true);
    } catch (err) {
      haptic.error();
      setNotice({
        tone: 'error',
        title: 'Your post wasn’t sent.',
        description: `${messageOf(err)} Your draft is still here.`,
        retry: true,
      });
    } finally {
      setSending(false);
    }
  }, [audience, blocked, body, files, onSubmit, sending, title]);

  const addFiles = useCallback(() => {
    const slots = MAX_BULLETIN_ATTACHMENTS - files.length;
    if (slots <= 0) return;
    const pick = async (source: 'photos' | 'files') => {
      const picked = await pickBulletinFiles(source, slots);
      if (picked.files.length > 0) setFiles((current) => [...current, ...picked.files].slice(0, MAX_BULLETIN_ATTACHMENTS));
      if (picked.skipped > 0) {
        setNotice({
          tone: 'warning',
          title: `${picked.skipped} file${picked.skipped === 1 ? '' : 's'} not attached`,
          description: `Each post can have ${MAX_BULLETIN_ATTACHMENTS} PDFs or images of up to 10 MB.`,
        });
      }
    };
    Alert.alert('Attach', undefined, [
      { text: 'Photo Library', onPress: () => void pick('photos') },
      { text: 'Choose File', onPress: () => void pick('files') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [files.length]);

  const statusLine = blocked
    ? null
    : sending
      ? 'Sending…'
      : !validation.canSend && !triedSend
        ? 'Add a title and a message or a file.'
        : null;

  return (
    <BottomSheetShell
      visible={visible}
      onClose={requestClose}
      keyboardAvoiding
      keyboardShouldPersistTaps="handled"
      accessibilityLabel="Close Write a post"
      backgroundColor={Garden.cream}
      borderColor={Garden.ink12}
      handleColor={Garden.ink25}
      maxHeight="92%"
      enableDragToDismiss={!dirty && !sending}
      scrollContentStyle={scrollContentStyle}
      onDismissed={onDismissed}
      header={
        <View style={styles.headerPad} testID="bulletin-composer-sheet">
          <AdminSheetHeader
            title={sent ? 'Sent for review' : 'Write a post'}
            subtitle={
              sent
                ? `Sent to ${schoolName} for review.`
                : `It goes to ${schoolName} for review before anyone sees it.`
            }
            onClose={requestClose}
            closeAccessibilityLabel="Close Write a post"
          />
        </View>
      }
      footer={
        keyboardOpen ? null : (
          <View style={styles.footer}>
            {statusLine ? (
              <Text style={styles.footerStatus} accessibilityLiveRegion="polite">
                {statusLine}
              </Text>
            ) : null}
            <View style={styles.footerButtons}>
              {sent ? (
                <>
                  <GOutlineButton label="Done" onPress={onClose} />
                  <GToyButton
                    testID="bulletin-composer-see-posts"
                    label="See your posts"
                    icon="arrow-forward"
                    onPress={onSeeYourPosts}
                  />
                </>
              ) : (
                <>
                  <GOutlineButton label="Cancel" onPress={requestClose} />
                  <GToyButton
                    testID="bulletin-composer-send"
                    label={sending ? 'Sending…' : 'Send for review'}
                    icon="paper-plane-outline"
                    loading={sending}
                    disabled={sending || blocked}
                    onPress={() => void send()}
                  />
                </>
              )}
            </View>
          </View>
        )
      }>
      {sent ? (
        <View style={styles.sentPanel} accessibilityLiveRegion="polite">
          <GTick />
          <Text style={styles.sentCopy}>
            Nobody else sees it until the school approves it. We’ll email you when they do, and you can
            check on it under Your posts.
          </Text>
        </View>
      ) : (
        <>
          {blockedReason ? <GInlineBanner tone="info" title={blockedReason} /> : null}
          {notice ? (
            <GInlineBanner
              tone={notice.tone}
              title={notice.title}
              description={notice.description}
              action={
                notice.retry ? (
                  <GLink label="Retry" icon="refresh" onPress={() => void send()} style={styles.retry} />
                ) : null
              }
            />
          ) : null}
          <GTextField
            testID="bulletin-composer-title"
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Lost: blue rain jacket"
            maxLength={160}
            error={validation.title}
            disabled={sending || blocked}
            returnKeyType="next"
          />
          <GTextField
            testID="bulletin-composer-body"
            label="Message"
            value={body}
            onChangeText={setBody}
            placeholder={
              kind === 'family'
                ? 'What other families need to know.'
                : 'What families or staff need to know.'
            }
            multiline
            error={validation.body}
            disabled={sending || blocked}
          />
          <GChoiceChips
            label="Who should see it"
            options={audienceOptions}
            value={audience}
            onChange={setAudience}
            layout="stack"
            disabled={sending || blocked}
          />
          <View style={styles.attachments}>
            <Text style={styles.label}>
              Attachments <Text style={styles.optional}>· Optional · PDFs or images, 10 MB each</Text>
            </Text>
            {files.map((file, index) => {
              const image = file.mimeType?.startsWith('image/');
              const size = formatSize(file.size);
              return (
                <View key={`${file.uri}-${index}`} style={styles.file}>
                  <Ionicons
                    name={image ? 'image-outline' : 'document-text-outline'}
                    size={18}
                    color={Garden.ink65}
                  />
                  <View style={styles.fileCopy}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {file.name}
                    </Text>
                    {size ? <Text style={styles.fileMeta}>{size}</Text> : null}
                  </View>
                  <GPressable
                    accessibilityLabel={`Remove ${file.name}`}
                    hitSlop={8}
                    disabled={sending}
                    onPress={() => setFiles((current) => current.filter((_, i) => i !== index))}
                    style={styles.remove}>
                    <Ionicons name="close" size={18} color={Garden.ink} />
                  </GPressable>
                </View>
              );
            })}
            {files.length < MAX_BULLETIN_ATTACHMENTS && !blocked ? (
              <GOutlineButton
                label={files.length > 0 ? 'Add another' : 'Add photos or files'}
                icon="attach"
                onPress={addFiles}
                style={styles.attach}
                testID="bulletin-composer-attach"
              />
            ) : null}
            <View style={styles.photoNote}>
              <Ionicons name="shield-checkmark-outline" size={15} color={Garden.soft} />
              <Text style={styles.photoNoteCopy}>
                Only share photos of children whose families have agreed.
              </Text>
            </View>
          </View>
        </>
      )}
    </BottomSheetShell>
  );
}

const styles = StyleSheet.create({
  headerPad: { paddingHorizontal: 16 },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20, gap: 16 },
  footer: {
    gap: 10,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1.5,
    borderTopColor: Garden.ink10,
  },
  footerStatus: { fontFamily: GardenFonts.bodyBold, fontSize: 13, color: Garden.soft },
  footerButtons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  retry: { marginTop: 6 },
  attachments: { gap: 8 },
  label: { fontFamily: GardenFonts.bodyExtra, fontSize: 14, color: Garden.ink },
  optional: { fontFamily: GardenFonts.bodySemi, fontSize: 13, color: Garden.soft },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Garden.ink12,
    backgroundColor: Garden.white,
  },
  fileCopy: { flex: 1, minWidth: 0 },
  fileName: { fontFamily: GardenFonts.bodyBold, fontSize: 14, color: Garden.ink },
  fileMeta: { fontFamily: GardenFonts.bodySemi, fontSize: 12, color: Garden.soft },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  attach: { alignSelf: 'flex-start' },
  photoNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoNoteCopy: { flex: 1, fontFamily: GardenFonts.bodySemi, fontSize: 12.5, color: Garden.soft },
  sentPanel: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 18,
    backgroundColor: Garden.mint,
  },
  sentCopy: {
    flex: 1,
    fontFamily: GardenFonts.bodySemi,
    fontSize: 14,
    lineHeight: 20,
    color: Garden.forestDeep,
  },
});
