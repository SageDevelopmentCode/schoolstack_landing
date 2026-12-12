"use client";

import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { G_FOCUS } from "@/components/school-parent/garden/ui";
import type { HelpShot } from "@/lib/school-admin/help-center/shots";

/**
 * A help-center screenshot inside a guide step. Web shots sit in a quiet
 * browser frame, mobile shots in a phone card. Tapping opens it full size.
 * Lighter than the marketing frames (no tape, tilt or toy shadow): it lives
 * inside an admin drawer, not on a poster.
 */
export function HelpShotFigure({
  shot,
  onZoom,
  sizes,
}: {
  shot: HelpShot;
  onZoom: (shot: HelpShot) => void;
  sizes?: string;
}) {
  const mobile = shot.platform === "mobile";
  return (
    <figure className={`m-0 ${mobile ? "w-[min(100%,15rem)]" : "w-full"}`} data-testid="help-shot">
      <button
        type="button"
        onClick={() => onZoom(shot)}
        className={`group relative block w-full cursor-zoom-in overflow-hidden bg-white text-left ${
          mobile
            ? "rounded-[24px] p-1.5 ring-2 ring-[var(--sf-ink)]/80 shadow-[0_14px_30px_-20px_rgba(43,36,29,0.55)]"
            : "rounded-[16px] border-[1.5px] border-[var(--sf-ink)]/25 shadow-[0_14px_30px_-22px_rgba(43,36,29,0.5)]"
        } ${G_FOCUS}`}
        aria-label={`Enlarge screenshot: ${shot.caption}`}
      >
        {mobile ? null : (
          <span
            className="flex items-center gap-1.5 border-b-[1.5px] border-[var(--sf-ink)]/12 bg-[var(--sf-paper)] px-3 py-1.5"
            aria-hidden
          >
            <span className="h-2 w-2 rounded-full bg-[var(--sf-peach)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--sf-butter)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--sf-mint)]" />
          </span>
        )}
        <span
          className={`relative block overflow-hidden ${mobile ? "rounded-[18px]" : ""}`}
          style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
        >
          <Image
            src={shot.src}
            alt={shot.alt}
            fill
            sizes={sizes ?? (mobile ? "240px" : "(min-width: 640px) 680px, 92vw")}
            className="object-cover object-top"
            loading="lazy"
          />
        </span>
        <span
          className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[var(--sf-ink)] opacity-0 shadow ring-1 ring-[var(--sf-ink)]/15 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </button>
      <figcaption className="mt-2 text-[12px] font-bold text-[var(--sf-ink)]/55">{shot.caption}</figcaption>
    </figure>
  );
}

/** Full-size view inside the zoom dialog. */
export function HelpShotZoomImage({ shot }: { shot: HelpShot }) {
  const mobile = shot.platform === "mobile";
  return (
    <div
      className={`relative mx-auto overflow-hidden bg-white ${
        mobile ? "w-[min(100%,24rem)] rounded-[24px] ring-2 ring-[var(--sf-ink)]/80" : "w-full rounded-[14px] ring-1 ring-[var(--sf-ink)]/15"
      }`}
      style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
    >
      <Image src={shot.src} alt={shot.alt} fill sizes={mobile ? "384px" : "(min-width: 640px) 880px, 96vw"} className="object-contain" />
    </div>
  );
}
