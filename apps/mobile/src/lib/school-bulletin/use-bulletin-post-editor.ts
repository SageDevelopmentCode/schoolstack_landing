import { useCallback, useMemo, useState } from 'react';

import {
  audiencesIncludeProgramTargeting,
  fromDateTimeLocalValue,
  normalizeBulletinAudiences,
  programSelectionRequired,
  toDateTimeLocalValue,
  toggleAudienceSelection,
  toggleProgramSelection,
} from '@/lib/school-bulletin/bulletin-audience';
import {
  createBulletinPost,
  deleteBulletinPost,
  removeBulletinAttachment,
  updateBulletinPost,
  uploadBulletinAttachments,
} from '@/lib/school-bulletin/bulletin-api';
import { MAX_BULLETIN_ATTACHMENTS } from '@/lib/school-bulletin/constants';
import type {
  BulletinAudience,
  BulletinPost,
  BulletinPostStatus,
  ProgramOption,
  SaveBulletinPostInput,
  StagedBulletinFile,
} from '@/lib/school-bulletin/types';
import { isBulletinEditorDirty } from '@/lib/school-bulletin/bulletin-form-dirty';
import { useMobileErrorReporter } from '@/lib/use-mobile-error-reporter';

/** Shown inside the editor sheet (toasts render behind native modals). */
export type BulletinEditorNotice = {
  tone: 'error' | 'info' | 'success' | 'warning';
  title: string;
  description?: string | null;
};

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

type UseBulletinPostEditorOptions = {
  slug: string;
  post: BulletinPost | null;
  programs: ProgramOption[];
  onSaved: (post: BulletinPost) => void;
  onDeleted?: () => void;
};

function buildSavePayload(
  title: string,
  body: string,
  audiences: BulletinAudience[],
  programIds: string[],
  showProgramPicker: boolean,
  status: BulletinPostStatus,
  publishedAt: string,
  expiresAt: string,
): SaveBulletinPostInput {
  return {
    title,
    body,
    audiences: normalizeBulletinAudiences(audiences),
    programIds: showProgramPicker ? programIds : [],
    status,
    publishedAt: fromDateTimeLocalValue(publishedAt),
    expiresAt: fromDateTimeLocalValue(expiresAt),
  };
}

export function useBulletinPostEditor({
  slug,
  post,
  programs: _programs,
  onSaved,
  onDeleted,
}: UseBulletinPostEditorOptions) {
  const { reportError } = useMobileErrorReporter();
  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [audiences, setAudiences] = useState<BulletinAudience[]>(
    post?.audiences?.length ? post.audiences : ['school_wide'],
  );
  const [programIds, setProgramIds] = useState<string[]>(post?.programIds ?? []);
  const [publishedAt, setPublishedAt] = useState(toDateTimeLocalValue(post?.publishedAt));
  const [expiresAt, setExpiresAt] = useState(toDateTimeLocalValue(post?.expiresAt));
  const [publishScheduleEnabled, setPublishScheduleEnabled] = useState(() =>
    Boolean(toDateTimeLocalValue(post?.publishedAt)),
  );
  const [expiryEnabled, setExpiryEnabled] = useState(() =>
    Boolean(toDateTimeLocalValue(post?.expiresAt)),
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingAttachmentId, setRemovingAttachmentId] = useState<string | null>(null);
  const [draftPost, setDraftPost] = useState<BulletinPost | null>(post);
  const [notice, setNotice] = useState<BulletinEditorNotice | null>(null);
  const postSyncKey = post ? `${post.id}:${post.updatedAt ?? ''}` : 'new';
  const [prevPostSyncKey, setPrevPostSyncKey] = useState(postSyncKey);

  if (postSyncKey !== prevPostSyncKey) {
    setPrevPostSyncKey(postSyncKey);
    setTitle(post?.title ?? '');
    setBody(post?.body ?? '');
    setAudiences(post?.audiences?.length ? post.audiences : ['school_wide']);
    setProgramIds(post?.programIds ?? []);
    const nextPublishedAt = toDateTimeLocalValue(post?.publishedAt);
    const nextExpiresAt = toDateTimeLocalValue(post?.expiresAt);
    setPublishedAt(nextPublishedAt);
    setExpiresAt(nextExpiresAt);
    setPublishScheduleEnabled(Boolean(nextPublishedAt));
    setExpiryEnabled(Boolean(nextExpiresAt));
    setDraftPost(post);
    setNotice(null);
  }

  const activePost = draftPost ?? post;
  const normalizedAudiences = normalizeBulletinAudiences(audiences);
  const showProgramPicker = audiencesIncludeProgramTargeting(normalizedAudiences);
  const programRequired = programSelectionRequired(normalizedAudiences);
  const editingExisting = Boolean(activePost);

  const isDirty = useMemo(
    () =>
      isBulletinEditorDirty(
        {
          title,
          body,
          audiences,
          programIds,
          publishScheduleEnabled,
          publishedAt,
          expiryEnabled,
          expiresAt,
        },
        activePost,
      ),
    [
      activePost,
      audiences,
      body,
      expiresAt,
      expiryEnabled,
      programIds,
      publishScheduleEnabled,
      publishedAt,
      title,
    ],
  );

  const toggleAudience = useCallback((audience: BulletinAudience) => {
    setAudiences((current) => {
      const next = toggleAudienceSelection(current, audience);
      if (!audiencesIncludeProgramTargeting(next)) {
        setProgramIds([]);
      }
      return next;
    });
  }, []);

  const toggleProgramId = useCallback((programId: string) => {
    setProgramIds((current) => toggleProgramSelection(current, programId));
  }, []);

  const togglePublishSchedule = useCallback((enabled: boolean) => {
    setPublishScheduleEnabled(enabled);
    if (!enabled) setPublishedAt('');
  }, []);

  const toggleExpiry = useCallback((enabled: boolean) => {
    setExpiryEnabled(enabled);
    if (!enabled) setExpiresAt('');
  }, []);

  const validateBeforeSave = useCallback((): boolean => {
    if (programRequired && programIds.length === 0) {
      setNotice({
        tone: 'warning',
        title: 'Choose a program',
        description: 'Pick at least one program for program-targeted bulletins.',
      });
      return false;
    }
    return true;
  }, [programIds.length, programRequired]);

  const persistPost = useCallback(
    async (
      status: BulletinPostStatus,
      options?: { silent?: boolean; existingPost?: BulletinPost | null },
    ): Promise<BulletinPost | null> => {
      if (!validateBeforeSave()) return null;

      const currentPost = options?.existingPost ?? draftPost ?? post;
      const payload = buildSavePayload(
        title,
        body,
        normalizedAudiences,
        programIds,
        showProgramPicker,
        status,
        publishScheduleEnabled ? publishedAt : '',
        expiryEnabled ? expiresAt : '',
      );

      const saved = currentPost
        ? await updateBulletinPost(slug, currentPost.id, payload)
        : await createBulletinPost(slug, payload);

      setDraftPost(saved);
      onSaved(saved);
      return saved;
    },
    [
      body,
      draftPost,
      expiryEnabled,
      expiresAt,
      normalizedAudiences,
      onSaved,
      post,
      programIds,
      publishScheduleEnabled,
      publishedAt,
      showProgramPicker,
      slug,
      title,
      validateBeforeSave,
    ],
  );

  /** Resolves the saved post, or `null` when it didn't save (the sheet shows why). */
  const savePost = useCallback(
    async (status: BulletinPostStatus): Promise<BulletinPost | null> => {
      setSaving(true);
      setNotice(null);
      try {
        return await persistPost(status);
      } catch (error) {
        reportError('school_admin_bulletin_save', error);
        setNotice({
          tone: 'error',
          title: status === 'published' ? 'Couldn’t publish' : 'Couldn’t save the draft',
          description: `${messageOf(error, 'Could not save bulletin post.')} Your changes are still here.`,
        });
        return null;
      } finally {
        setSaving(false);
      }
    },
    [persistPost, reportError],
  );

  const handleArchive = useCallback(async (): Promise<BulletinPost | null> => {
    if (!activePost) return null;
    setSaving(true);
    setNotice(null);
    try {
      const saved = await updateBulletinPost(slug, activePost.id, { status: 'archived' });
      setDraftPost(saved);
      onSaved(saved);
      return saved;
    } catch (error) {
      reportError('school_admin_bulletin_archive', error);
      setNotice({
        tone: 'error',
        title: 'Couldn’t archive',
        description: `${messageOf(error, 'Could not archive bulletin post.')} It’s still on the bulletin.`,
      });
      return null;
    } finally {
      setSaving(false);
    }
  }, [activePost, onSaved, reportError, slug]);

  /** Deletes after the caller confirmed. Resolves `true` when it's gone. */
  const handleDelete = useCallback(async (): Promise<boolean> => {
    if (!activePost || !onDeleted) return false;
    setSaving(true);
    setNotice(null);
    try {
      await deleteBulletinPost(slug, activePost.id);
      onDeleted();
      return true;
    } catch (error) {
      reportError('school_admin_bulletin_delete', error);
      setNotice({
        tone: 'error',
        title: 'Couldn’t delete',
        description: `${messageOf(error, 'Could not delete bulletin post.')} Nothing was removed.`,
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [activePost, onDeleted, reportError, slug]);

  const uploadFiles = useCallback(
    async (files: StagedBulletinFile[]) => {
      if (files.length === 0) return;

      if (!title.trim()) {
        setNotice({ tone: 'warning', title: 'Add a title first', description: 'Files are saved with a draft, which needs a title.' });
        return;
      }

      setUploading(true);
      setNotice(null);
      try {
        let postForUpload = activePost;
        if (!postForUpload) {
          postForUpload = await persistPost('draft', { silent: true });
          if (!postForUpload) return;
        }

        const saved = await uploadBulletinAttachments(slug, postForUpload.id, files);
        setDraftPost(saved);
        onSaved(saved);
      } catch (error) {
        reportError('school_admin_bulletin_upload_attachments', error);
        setNotice({
          tone: 'error',
          title: 'Upload failed',
          description: `${messageOf(error, 'Could not upload attachments.')} Try attaching them again.`,
        });
      } finally {
        setUploading(false);
      }
    },
    [activePost, onSaved, persistPost, reportError, slug, title],
  );

  const handleRemoveAttachment = useCallback(
    async (attachmentId: string) => {
      if (!activePost) return;
      setRemovingAttachmentId(attachmentId);
      setNotice(null);
      try {
        const saved = await removeBulletinAttachment(slug, activePost.id, attachmentId);
        setDraftPost(saved);
        onSaved(saved);
      } catch (error) {
        reportError('school_admin_bulletin_remove_attachment', error);
        setNotice({
          tone: 'error',
          title: 'Couldn’t remove the file',
          description: `${messageOf(error, 'Could not remove attachment.')} It’s still attached.`,
        });
      } finally {
        setRemovingAttachmentId(null);
      }
    },
    [activePost, onSaved, reportError, slug],
  );

  return {
    notice,
    setNotice,
    title,
    setTitle,
    body,
    setBody,
    audiences,
    toggleAudience,
    programIds,
    toggleProgramId,
    publishedAt,
    setPublishedAt,
    expiresAt,
    setExpiresAt,
    publishScheduleEnabled,
    expiryEnabled,
    togglePublishSchedule,
    toggleExpiry,
    saving,
    uploading,
    removingAttachmentId,
    activePost,
    showProgramPicker,
    programRequired,
    editingExisting,
    isDirty,
    canUploadAttachments: Boolean(title.trim()),
    atAttachmentLimit: (activePost?.attachments.length ?? 0) >= MAX_BULLETIN_ATTACHMENTS,
    savePost,
    handleArchive,
    handleDelete,
    uploadFiles,
    handleRemoveAttachment,
  };
}

export function bulletinEditorSheetTitle(isNew: boolean, post: BulletinPost | null): string {
  if (isNew) return 'New bulletin post';
  return post?.title?.trim() || 'Bulletin post';
}

export function bulletinEditorSheetSubtitle(isNew: boolean): string {
  if (isNew) {
    return 'Draft announcements for families and staff.';
  }
  return 'Update audience, schedule, and attachments.';
}
