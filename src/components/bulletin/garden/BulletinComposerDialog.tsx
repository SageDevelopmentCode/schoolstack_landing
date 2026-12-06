"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, FileText, Image as ImageIcon, Paperclip, Send, X } from "lucide-react";
import { Tick } from "@/components/garden/ui";
import { GDialog } from "@/components/school-parent/garden/GDialog";
import { G_FOCUS, gBtnOutlineSm, gBtnPopSm } from "@/components/school-parent/garden/ui";
import { BusyLabel, GardenField, gInputClass } from "@/components/school-admin/garden/kit";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { parentToast } from "@/lib/school-parent/parent-toast";
import {
  MAX_BULLETIN_ATTACHMENTS,
  prepareBulletinAttachmentForUpload,
  validateBulletinAttachmentFile,
} from "@/lib/school-bulletin/attachment-storage";
import {
  BULLETIN_SUBMISSION_AUDIENCE_OPTIONS,
  defaultBulletinSubmissionAudience,
} from "@/lib/school-bulletin/bulletin-audience";
import type { BulletinSubmissionAudience, BulletinSubmitterKind } from "@/lib/school-bulletin/types";
import type { BulletinComposerInput } from "./useBulletinPanelModel";

const TITLE_MAX = 120;
const BODY_MAX = 4000;

type StagedFile = { key: string; file: File; error: string | null };

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

type BulletinComposerDialogProps = {
  theme: ParentThemeTokens;
  open: boolean;
  kind: BulletinSubmitterKind;
  schoolName?: string;
  /** Family posting from a program portal: posts go to that program. */
  programLabel?: string | null;
  disabledReason?: string | null;
  onClose: () => void;
  onSubmit: (input: BulletinComposerInput) => Promise<{ ok: true } | { ok: false; message: string }>;
  /** After the success screen's Done: go to "Your posts". */
  onDone: () => void;
};

/**
 * "Write a post" (Garden dialog; bottom sheet on phones). Title, message, who
 * sees it and attachments, then "Send for review". A failed send keeps the
 * draft, shows why inline and toasts with Retry. Success says what happens next.
 */
export default function BulletinComposerDialog(props: BulletinComposerDialogProps) {
  // Remount per open so every new post starts clean.
  return props.open ? <ComposerBody {...props} /> : null;
}

function ComposerBody({
  theme,
  kind,
  schoolName,
  programLabel,
  disabledReason,
  onClose,
  onSubmit,
  onDone,
}: BulletinComposerDialogProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<BulletinSubmissionAudience>(() => defaultBulletinSubmissionAudience(kind));
  const [files, setFiles] = useState<StagedFile[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [triedSend, setTriedSend] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const school = schoolName ?? "the school";

  const options = BULLETIN_SUBMISSION_AUDIENCE_OPTIONS[kind].map((option) =>
    kind === "family" && programLabel
      ? {
          ...option,
          description:
            option.value === "families" ? `Families in ${programLabel}` : `Families in ${programLabel} and staff`,
        }
      : option,
  );

  const goodFiles = files.filter((entry) => !entry.error);
  const hasPhotos = goodFiles.some((entry) => entry.file.type.startsWith("image/"));
  const titleError = triedSend
    ? !title.trim()
      ? "Add a title for your post."
      : title.trim().length > TITLE_MAX
        ? `Keep the title under ${TITLE_MAX} characters.`
        : null
    : null;
  const bodyError =
    body.length > BODY_MAX
      ? `Keep the message under ${BODY_MAX.toLocaleString("en-US")} characters.`
      : triedSend && !body.trim() && goodFiles.length === 0
        ? "Add a message or attach a file."
        : null;
  const fileError = files.some((entry) => entry.error) ? "Remove the files that can't be attached." : null;
  const dirty = Boolean(title.trim() || body.trim() || files.length > 0);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    // Copy now: resetting the input below empties the live FileList.
    const list = Array.from(fileList);
    const room = Math.max(0, MAX_BULLETIN_ATTACHMENTS - files.length);
    const stamp = Date.now();
    const next = list.slice(0, room).map((picked, index) => {
      let file = picked;
      let error: string | null = null;
      try {
        // Returns the file retyped from its extension when the browser gave no type.
        file = validateBulletinAttachmentFile(picked);
      } catch (err) {
        error = err instanceof Error ? err.message : "This file can't be attached.";
      }
      return { key: `${stamp}-${index}-${picked.name}`, file, error };
    });
    if (list.length > room) {
      parentToast.info(`Each post can have up to ${MAX_BULLETIN_ATTACHMENTS} files.`, {
        id: "bulletin-composer-file-limit",
      });
    }
    setFiles((current) => [...current, ...next]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const send = async () => {
    setTriedSend(true);
    if (sending || disabledReason) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle || trimmedTitle.length > TITLE_MAX || body.length > BODY_MAX) return;
    if (!body.trim() && goodFiles.length === 0) return;
    if (fileError) return;

    setSending(true);
    setSendError(null);
    try {
      const prepared = await Promise.all(goodFiles.map((entry) => prepareBulletinAttachmentForUpload(entry.file)));
      const result = await onSubmit({ title: trimmedTitle, body: body.trim(), audience, files: prepared });
      if (result.ok) {
        parentToast.dismiss("bulletin-composer-error");
        setSent(true);
      } else {
        setSendError(result.message);
        parentToast.error("Your post wasn't sent.", {
          id: "bulletin-composer-error",
          description: `${result.message} Your draft is still here.`,
          // Retry sends the draft as it is then, edits included.
          action: { label: "Retry", onClick: () => void sendRef.current() },
        });
      }
    } finally {
      setSending(false);
    }
  };

  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });
  // Closing the composer drops the draft, so its Retry toast goes too.
  useEffect(
    () => () => {
      parentToast.dismiss("bulletin-composer-error");
    },
    [],
  );

  const requestClose = () => {
    if (sending) return;
    if (!sent && dirty) {
      setConfirmDiscard(true);
      return;
    }
    if (sent) onDone();
    else onClose();
  };

  if (sent) {
    return (
      <GDialog
        theme={theme}
        open
        onClose={requestClose}
        title="Sent for review"
        size="md"
        data-testid="bulletin-composer-sent"
        footer={
          <div className="flex justify-end">
            <button type="button" className={gBtnPopSm} onClick={onDone} data-testid="bulletin-composer-done">
              See your posts
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3 rounded-[16px] bg-[var(--sf-mint)] p-4">
          <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--sf-forest)] bg-white">
            <Tick className="h-5 w-5 text-[var(--sf-forest)]" />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-[15px] font-extrabold text-[var(--sf-forest)]">Sent to {school} for review.</p>
            <p className="m-0 mt-1 text-[13px] font-semibold leading-snug text-[var(--sf-forest)]/85">
              Nobody else sees it until the school approves it. We&apos;ll email you when they do, and you can check on it
              under Your posts.
            </p>
          </div>
        </div>
      </GDialog>
    );
  }

  return (
    <GDialog
      theme={theme}
      open
      onClose={requestClose}
      closeDisabled={sending}
      title="Write a post"
      description={`It goes to ${school} for review before anyone sees it.`}
      size="lg"
      data-testid="bulletin-composer"
      footer={
        confirmDiscard ? (
          <div className="flex flex-wrap items-center justify-between gap-3" role="alertdialog" aria-label="Discard this post?">
            <p className="m-0 text-[13.5px] font-extrabold text-[var(--sf-ink)]">Discard this post?</p>
            <div className="flex gap-2">
              <button type="button" className={gBtnOutlineSm} onClick={() => setConfirmDiscard(false)} autoFocus>
                Keep writing
              </button>
              <button type="button" className={gBtnOutlineSm} onClick={onClose} data-testid="bulletin-composer-discard">
                Discard
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className={gBtnOutlineSm} onClick={requestClose} disabled={sending}>
              Cancel
            </button>
            <button
              type="button"
              className={gBtnPopSm}
              onClick={() => void send()}
              disabled={sending || Boolean(disabledReason)}
              aria-busy={sending || undefined}
              title={disabledReason ?? undefined}
              data-testid="bulletin-composer-send"
            >
              <BusyLabel busy={sending} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                Send for review
              </BusyLabel>
            </button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {disabledReason ? (
          <p className="m-0 rounded-[14px] bg-[var(--sf-butter)]/70 px-3.5 py-2.5 text-[13px] font-bold text-[#6b4f00]">{disabledReason}</p>
        ) : null}
        {sendError ? (
          <p role="alert" className="m-0 rounded-[14px] border-[1.5px] border-[#b4412f]/25 bg-[#fdf0ec] px-3.5 py-2.5 text-[13px] font-bold text-[#9a3422]" data-testid="bulletin-composer-error">
            {sendError} Your draft is still here.
          </p>
        ) : null}

        <GardenField id="bulletin-compose-title" label="Title" required error={titleError} counter={{ value: title.length, max: TITLE_MAX }}>
          <input
            id="bulletin-compose-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={gInputClass(titleError)}
            placeholder="Lost: blue rain jacket"
            maxLength={TITLE_MAX + 20}
            aria-invalid={titleError ? true : undefined}
            data-testid="bulletin-composer-title"
          />
        </GardenField>

        <GardenField id="bulletin-compose-body" label="Message" error={bodyError} counter={{ value: body.length, max: BODY_MAX }}>
          <textarea
            id="bulletin-compose-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={6}
            className={gInputClass(bodyError, "min-h-[140px] resize-y leading-relaxed")}
            placeholder={kind === "staff" ? "What families or staff need to know." : "What other families need to know."}
            aria-invalid={bodyError ? true : undefined}
            data-testid="bulletin-composer-body"
          />
        </GardenField>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-[13px] font-extrabold text-[var(--sf-ink)]">Who should see it</legend>
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Who should see it">
            {options.map((option) => {
              const selected = audience === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAudience(option.value)}
                  className={`flex w-full items-start gap-2.5 rounded-[14px] border-[1.5px] px-3 py-2.5 text-left transition-colors ${G_FOCUS} ${
                    selected ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)]" : "border-[var(--sf-ink)]/15 bg-white hover:border-[var(--sf-ink)]/35"
                  }`}
                  data-testid={`bulletin-composer-audience-${option.value}`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                      selected ? "border-[var(--sf-ink)]" : "border-[var(--sf-ink)]/30"
                    }`}
                  >
                    {selected ? <span className="h-2 w-2 rounded-full bg-[var(--sf-clay)]" /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-extrabold text-[var(--sf-ink)]">{option.label}</span>
                    <span className="block text-[12px] font-semibold leading-snug text-[var(--sf-soft)]">{option.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="m-0 text-[13px] font-extrabold text-[var(--sf-ink)]">
              Attachments <span className="ml-1 text-[12px] font-bold text-[var(--sf-soft)]">Optional · PDFs or images, 10 MB each</span>
            </p>
            <span className="text-[11.5px] font-bold tabular-nums text-[var(--sf-soft)]">
              {files.length}/{MAX_BULLETIN_ATTACHMENTS}
            </span>
          </div>
          <input
            ref={fileInputRef}
            id="bulletin-compose-files"
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
            disabled={files.length >= MAX_BULLETIN_ATTACHMENTS || sending}
            data-testid="bulletin-composer-files"
          />
          <label
            htmlFor="bulletin-compose-files"
            className={`${gBtnOutlineSm} ${files.length >= MAX_BULLETIN_ATTACHMENTS ? "pointer-events-none opacity-50" : ""}`}
          >
            <Paperclip className="h-4 w-4" aria-hidden />
            Attach files
          </label>
          {files.length > 0 ? (
            <ul className="m-0 mt-3 flex list-none flex-col gap-1.5 p-0" aria-label="Attached files">
              {files.map((entry) => {
                const Icon = entry.file.type.startsWith("image/") ? ImageIcon : FileText;
                return (
                  <li
                    key={entry.key}
                    className={`flex items-center gap-2.5 rounded-[12px] border-[1.5px] px-3 py-2 ${
                      entry.error ? "border-[#b4412f]/30 bg-[#fdf0ec]" : "border-[var(--sf-ink)]/10 bg-[var(--sf-paper)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[var(--sf-ink)]/60" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-[var(--sf-ink)]">{entry.file.name}</span>
                      <span className={`block text-[12px] font-semibold ${entry.error ? "text-[#9a3422]" : "text-[var(--sf-soft)]"}`}>
                        {entry.error ?? formatSize(entry.file.size)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[var(--sf-ink)]/[0.06] ${G_FOCUS}`}
                      onClick={() => setFiles((current) => current.filter((item) => item.key !== entry.key))}
                      aria-label={`Remove ${entry.file.name}`}
                      disabled={sending}
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {fileError ? (
            <p role="alert" className="m-0 mt-2 text-[12.5px] font-bold text-[#9a3422]">
              {fileError}
            </p>
          ) : null}
          {hasPhotos ? (
            <p className="m-0 mt-3 flex items-start gap-2 rounded-[12px] bg-[var(--sf-butter)]/60 px-3 py-2 text-[12.5px] font-bold leading-snug text-[#6b4f00]">
              <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Only share photos of children whose families have agreed.
            </p>
          ) : null}
        </div>
      </div>
    </GDialog>
  );
}
