"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, MessageCircle, Send, Smartphone, Users } from "lucide-react";
import {
  AdminGardenPage,
  AdminGardenPageHeader,
  BusyLabel,
  GardenField,
  useGardenFieldId,
} from "@/components/school-admin/garden/kit";
import { PORTAL_EASE } from "@/components/school-parent/garden/motion";
import {
  GCard,
  GChip,
  G_FOCUS,
  G_INPUT,
  G_TOGGLE,
  G_TOGGLE_OFF,
  G_TOGGLE_ON,
  gBtnPopSm,
  gLinkSm,
} from "@/components/school-parent/garden/ui";
import { adminToast } from "@/lib/school-admin/admin-toast";
import type { ParentThemeTokens } from "@/lib/organization-settings/parent-theme";
import { ConceptAdminFrame } from "../frames";
import type { DemoConceptProps } from "../registry";
import { ConceptTapHint } from "../ConceptTapHint";
import { SCRIPT_RING, useConceptScript } from "../useConceptScript";
import {
  SENT_TEXTS,
  TEXT_AUDIENCES,
  TEXT_NO_MOBILE,
  TEXT_REPLY,
  TEXT_TEMPLATES,
  type SentText,
  type TextAudienceId,
} from "./concept-fixtures";
import { ConceptFootnote } from "./parts";

type ScriptFocus = "audience" | "template" | "send" | null;

const SMS_LIMIT = 160;
/** Long texts go out in parts of 153 characters (each part carries a small header). */
const SMS_PART = 153;
const SCRIPT_AUDIENCE: TextAudienceId = "hybrid";
const SCRIPT_TEMPLATE = TEXT_TEMPLATES[0];

function smsParts(length: number): number {
  return length <= SMS_LIMIT ? 1 : Math.ceil(length / SMS_PART);
}

/**
 * Concept J: Mass text. Pick who gets it (everyone, a program, a committee or a class),
 * write it once (or start from a template), see it on a family's phone, and send. Families
 * without a mobile number get it by email and in the app; replies land in Messages.
 * Text messages aren't in MudKitchen today, so this is drawn as a concept.
 */
export default function MassTextConcept({ demoSlug }: DemoConceptProps) {
  return (
    <ConceptAdminFrame demoSlug={demoSlug} feature="messages" testId="concept-mass-text">
      {({ theme, shortName }) => <MassTextBody theme={theme} shortName={shortName} />}
    </ConceptAdminFrame>
  );
}

function MassTextBody({ theme, shortName }: { theme: ParentThemeTokens; shortName: string }) {
  const reduce = useReducedMotion() === true;
  const [audienceId, setAudienceId] = useState<TextAudienceId | null>(null);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SentText[]>(SENT_TEXTS);
  const [justSent, setJustSent] = useState<SentText | null>(null);
  const [replyShown, setReplyShown] = useState(false);
  const [focus, setFocus] = useState<ScriptFocus>(null);
  /** Set once the visitor picks an audience themselves, then once they send. */
  const [picked, setPicked] = useState(false);
  const [tried, setTried] = useState(false);

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const bodyId = useGardenFieldId("mass-text-body");
  const audience = TEXT_AUDIENCES.find((a) => a.id === audienceId) ?? null;
  const prefix = `${shortName}: `;
  const length = prefix.length + body.trim().length;
  const parts = smsParts(length);
  const allFamilies = TEXT_AUDIENCES[0].families;
  /** Phone Delivered/reply belong to the last send, and only while the draft is still that text. */
  const draftMatchesSent = Boolean(justSent) && body.trim() === justSent?.body;

  /** Pick a template, or tap the picked one again to deselect it (clearing its text if unedited). */
  const pickTemplate = useCallback(
    (id: string) => {
      const template = TEXT_TEMPLATES.find((t) => t.id === id);
      if (!template) return;
      setError(null);
      if (templateId === id) {
        setTemplateId(null);
        if (body === template.body) setBody("");
        return;
      }
      setTemplateId(id);
      setBody(template.body);
    },
    [body, templateId],
  );

  const send = useCallback(() => {
    if (!audience) {
      setError("Pick who gets the text first.");
      return;
    }
    if (body.trim().length < 2) {
      setError("Write the text first, or start from a template.");
      return;
    }
    setError(null);
    setSending(true);
    setReplyShown(false);
    later(900, () => {
      const text: SentText = {
        id: `new-${Date.now()}`,
        audience: audience.label,
        body: body.trim(),
        families: audience.families,
        when: "Just now",
      };
      setSent((list) => [text, ...list]);
      setJustSent(text);
      setSending(false);
      const noMobile = TEXT_NO_MOBILE[audience.id];
      adminToast.success(`Text sent to ${audience.families} ${audience.label === "All families" ? "families" : `${audience.label} families`}.`, {
        id: "concept-mass-text-sent",
        description: `${noMobile ? `${noMobile} without a mobile number get it by email and in the app. ` : ""}Replies land in Messages, one thread per family.`,
      });
      later(1800, () => setReplyShown(true));
    });
  }, [audience, body, later]);

  const { interruptProps, done } = useConceptScript(
    "micahs-mission:mass-text",
    useMemo(
      () => [
        { wait: 1100, run: () => setFocus("audience") },
        { wait: 800, run: () => { setFocus(null); setAudienceId(SCRIPT_AUDIENCE); } },
        { wait: 900, run: () => setFocus("template") },
        { wait: 600, run: () => { setFocus(null); setTemplateId(SCRIPT_TEMPLATE.id); setBody(SCRIPT_TEMPLATE.body.slice(0, 40)); } },
        { wait: 220, run: () => setBody(SCRIPT_TEMPLATE.body.slice(0, 85)) },
        { wait: 220, run: () => setBody(SCRIPT_TEMPLATE.body) },
        { wait: 1000, run: () => setFocus("send") },
        { wait: 700, run: () => { setFocus(null); document.querySelector<HTMLButtonElement>("[data-concept-send-text]")?.click(); } },
      ],
      [],
    ),
  );
  const ring = (key: ScriptFocus) => (focus === key ? SCRIPT_RING : "");
  /**
   * The next thing to press, once the script is done: a program, then a template
   * (or writing) if the box is still empty, then Send text. Reduced motion skips
   * the script, so the body starts empty and Send would fail without this step.
   */
  const hint =
    !done || tried || sending
      ? null
      : !picked
        ? "audience"
        : body.trim().length < 2
          ? "template"
          : "send";

  return (
    <div className="contents" {...interruptProps}>
      <AdminGardenPage theme={theme} data-testid="concept-mass-text-page">
        <AdminGardenPageHeader
          kicker="Messages · Text families"
          title={
            <>
              One text to <span className="text-[var(--sf-clay)]">every family</span>
            </>
          }
          subtitle={
            <span className="tabular-nums">
              {allFamilies} families with a mobile number · texts come from {shortName}, and replies land in Messages
            </span>
          }
        />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">
            <GCard index={1} kicker="Step 1" title="Who gets it">
              <div className={`grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-2.5 rounded-[18px] ${ring("audience")}`} role="radiogroup" aria-label="Who gets the text">
                {TEXT_AUDIENCES.map((a) => {
                  const selected = audienceId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setAudienceId(a.id);
                        setError(null);
                        if (done) setPicked(true);
                      }}
                      className={`relative flex items-center gap-3 rounded-[16px] border-2 px-3.5 py-3 text-left transition-colors ${G_FOCUS} ${
                        selected
                          ? "border-[var(--sf-ink)] bg-[var(--sf-accent-wash)] shadow-[0_3px_0_0_var(--sf-ink)]"
                          : "border-[var(--sf-ink)]/12 bg-white hover:border-[var(--sf-ink)]/30"
                      }`}
                      data-testid={`concept-mass-text-audience-${a.id}`}
                    >
                      {a.id === "microschool" ? (
                        <ConceptTapHint show={hint === "audience"} label="Pick a program" labelSide="left" />
                      ) : null}
                      <span
                        aria-hidden
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[var(--sf-ink)]/20 ${
                          selected ? "bg-[var(--sf-clay)] text-white" : "bg-[var(--sf-paper)] text-[var(--sf-ink)]/60"
                        }`}
                      >
                        {selected ? <Check className="h-4 w-4" strokeWidth={3} /> : <Users className="h-4 w-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-extrabold leading-tight text-[var(--sf-ink)]">{a.label}</span>
                        <span className="block text-[12px] font-semibold text-[var(--sf-soft)]">
                          {a.kind} · <span className="tabular-nums">{a.families}</span> families
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </GCard>

            <GCard index={2} kicker="Step 2" title="Write it once">
              <div className="flex flex-col gap-4">
                <div className={`flex flex-wrap items-center gap-2 rounded-full ${ring("template")}`}>
                  <span className="text-[12.5px] font-extrabold text-[var(--sf-soft)]">Start from</span>
                  {TEXT_TEMPLATES.map((t, index) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`relative ${G_TOGGLE} ${templateId === t.id ? G_TOGGLE_ON : G_TOGGLE_OFF}`}
                      aria-pressed={templateId === t.id}
                      onClick={() => pickTemplate(t.id)}
                    >
                      {index === 0 ? (
                        <ConceptTapHint show={hint === "template"} />
                      ) : null}
                      {t.label}
                    </button>
                  ))}
                </div>
                <GardenField
                  id={bodyId}
                  label="Text"
                  hint={`Starts with “${shortName}:” so families know who it's from.`}
                  error={error}
                  counter={{ value: length, max: SMS_LIMIT }}
                >
                  <textarea
                    id={bodyId}
                    rows={4}
                    className={`${G_INPUT} resize-none`}
                    placeholder="Write the text families will get…"
                    value={body}
                    onChange={(event) => {
                      setBody(event.target.value);
                      setTemplateId(null);
                      setError(null);
                    }}
                    data-testid="concept-mass-text-body"
                  />
                </GardenField>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[12.5px] font-semibold tabular-nums text-[var(--sf-soft)]">
                    {audience ? (
                      <>
                        {audience.families} families · {parts === 1 ? "1 text each" : `${parts} texts each (it's over ${SMS_LIMIT} characters)`}
                      </>
                    ) : (
                      "Pick who gets it above."
                    )}
                  </span>
                  <button
                    type="button"
                    className={`${gBtnPopSm} relative ${ring("send")}`}
                    onClick={() => {
                      if (done) setTried(true);
                      send();
                    }}
                    disabled={sending}
                    aria-busy={sending || undefined}
                    data-concept-send-text
                    data-testid="concept-mass-text-send"
                  >
                    <ConceptTapHint show={hint === "send"} />
                    <BusyLabel busy={sending} busyLabel="Sending…" icon={<Send className="h-4 w-4" aria-hidden />}>
                      Send text
                    </BusyLabel>
                  </button>
                </div>
              </div>
            </GCard>

            <GCard index={3} kicker="This month" title="Sent texts">
              <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="concept-mass-text-history">
                <AnimatePresence initial={false}>
                  {sent.map((t) => (
                    <motion.li
                      key={t.id}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: PORTAL_EASE }}
                      className="flex items-start gap-3 rounded-[14px] bg-[var(--sf-paper)] px-3.5 py-3"
                    >
                      <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-clay-deep)]" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-[13px] font-extrabold text-[var(--sf-ink)]">
                          {t.audience}
                          <GChip tone="success">
                            <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> Delivered to {t.families}
                          </GChip>
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] font-semibold text-[var(--sf-soft)]">{t.body}</span>
                      </span>
                      <span className="shrink-0 text-[12px] font-bold text-[var(--sf-soft)]">{t.when}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </GCard>
          </div>

          <div className="flex flex-col gap-3 lg:sticky lg:top-4">
            <p className="m-0 flex items-center gap-1.5 text-[12.5px] font-extrabold text-[var(--sf-soft)]">
              <Smartphone className="h-4 w-4" aria-hidden /> On a family&rsquo;s phone
            </p>
            <PhonePreview
              shortName={shortName}
              body={body.trim()}
              sent={draftMatchesSent}
              reply={draftMatchesSent && replyShown ? TEXT_REPLY : null}
            />
            {draftMatchesSent && replyShown ? (
              <button
                type="button"
                className={`${gLinkSm} self-start`}
                onClick={() =>
                  adminToast.info(`${TEXT_REPLY.family} replied.`, {
                    description: "Their reply is in Messages, in their family thread, like any other message.",
                  })
                }
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> See the reply in Messages
              </button>
            ) : null}
            <ConceptFootnote>
              Families can reply STOP to stop texts. Anyone without a mobile number gets the same message by email and in
              the app.
            </ConceptFootnote>
          </div>
        </div>
      </AdminGardenPage>
    </div>
  );
}

function PhonePreview({
  shortName,
  body,
  sent,
  reply,
}: {
  shortName: string;
  body: string;
  sent: boolean;
  reply: { family: string; text: string } | null;
}) {
  const reduce = useReducedMotion() === true;
  const initials = shortName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div
      className="mx-auto w-full max-w-[300px] rounded-[36px] border-[3px] border-[var(--sf-ink)] bg-white p-2.5 shadow-[0_6px_0_0_var(--sf-ink)]"
      data-testid="concept-mass-text-phone"
    >
      <div className="flex flex-col items-center gap-1 border-b-[1.5px] border-[var(--sf-ink)]/[0.08] pb-2.5 pt-2">
        <span
          aria-hidden
          className="sf-display flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sf-clay)] text-[14px] text-white"
        >
          {initials}
        </span>
        <span className="text-[12.5px] font-extrabold text-[var(--sf-ink)]">{shortName}</span>
      </div>
      <div className="flex min-h-[260px] flex-col gap-2 px-2 py-3" aria-live="polite">
        <p className="m-0 text-center text-[11px] font-bold text-[var(--sf-soft)]">Text message · Today 11:42 AM</p>
        {body ? (
          <motion.div
            key="msg"
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: PORTAL_EASE }}
            className="max-w-[88%] self-start rounded-[18px] rounded-bl-[6px] bg-[var(--sf-ink)]/[0.07] px-3 py-2 text-[13px] font-semibold leading-snug text-[var(--sf-ink)]"
          >
            <span className="font-extrabold">{shortName}:</span> {body}
            <span className="mt-1 block text-[11px] font-semibold text-[var(--sf-soft)]">Reply STOP to stop texts.</span>
          </motion.div>
        ) : (
          <p className="m-0 mt-6 text-center text-[12.5px] font-semibold text-[var(--sf-soft)]">Your text shows here as you write it.</p>
        )}
        {sent ? (
          <p className="m-0 self-start pl-1 text-[11px] font-bold text-[var(--sf-soft)]">Delivered</p>
        ) : null}
        <AnimatePresence>
          {reply ? (
            <motion.div
              key="reply"
              initial={reduce ? false : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: PORTAL_EASE }}
              className="mt-1 max-w-[85%] self-end rounded-[18px] rounded-br-[6px] bg-[var(--sf-clay)] px-3 py-2 text-[13px] font-semibold leading-snug text-white"
              data-testid="concept-mass-text-reply"
            >
              {reply.text}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
