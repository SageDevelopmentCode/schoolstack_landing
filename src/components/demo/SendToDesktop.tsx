"use client";

import { Check, Laptop, Link2, Mail, MessageSquare } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

const SITE_ORIGIN = "https://trymudkitchen.com";
const noSubscribe = () => () => {};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30";
const CHIP = `inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] font-extrabold text-[var(--sf-ink)] ring-1 ring-inset ring-[var(--sf-ink)]/20 transition hover:ring-[var(--sf-ink)] active:translate-y-px ${FOCUS}`;

/** This site's origin after mount (so previews and localhost link to themselves); the live site on the server. */
function useOrigin() {
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => SITE_ORIGIN,
  );
}

/** Copy through a hidden textarea and `execCommand`; true when the browser says it copied. */
function legacyCopy(text: string) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/**
 * Phones: a quiet "send this to your laptop" line. The demo is easier to click through on a
 * bigger screen, so they can copy the link, or email or text it to themselves.
 */
export default function SendToDesktop({
  path,
  subject,
  className = "",
}: {
  /** Site path to send (`/demo/<slug>?via=snapshot`). */
  path: string;
  /** Email subject, e.g. "Your MudKitchen demo". */
  subject: string;
  className?: string;
}) {
  const origin = useOrigin();
  const url = new URL(path, origin).toString();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard API blocked (permissions, in-app browsers): the old copy command still works there.
      if (legacyCopy(url)) setCopied(true);
    }
  };

  const body = `Open this on a laptop: ${url}`;

  return (
    <div
      className={`rounded-2xl border-[1.5px] border-dashed border-[var(--sf-ink)]/25 px-4 py-3 ${className}`}
      data-testid="send-to-desktop"
    >
      <p className="flex items-start gap-2 text-[13px] font-bold leading-snug text-[var(--sf-soft)]">
        <Laptop className="mt-px h-4 w-4 shrink-0 text-[var(--sf-forest)]" strokeWidth={2.4} aria-hidden />
        <span>
          <span className="text-[var(--sf-ink)]">Want the full experience on a laptop?</span> Send yourself the link.
        </span>
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy()} className={CHIP} aria-live="polite">
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[var(--sf-forest)]" strokeWidth={2.8} aria-hidden />
          ) : (
            <Link2 className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
          )}
          {copied ? "Copied" : "Copy link"}
        </button>
        <a
          href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
          className={CHIP}
        >
          <Mail className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
          Email
        </a>
        <a href={`sms:?&body=${encodeURIComponent(body)}`} className={CHIP}>
          <MessageSquare className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
          Text
        </a>
      </div>
    </div>
  );
}
