"use client";

import Link from "next/link";
import { ChevronRight, Megaphone, Newspaper } from "lucide-react";
import { GCard, G_FOCUS } from "@/components/school-parent/garden/ui";
import { schoolParentPath } from "@/lib/organization-settings/parent-routes";
import {
  contentTypeForKind,
  formatNewForYouWhen,
  markParentContentRead,
} from "@/lib/parent-portal/parent-content-reads-client";
import type { NewForYouItem } from "@/lib/parent-portal/parent-new-for-you";
import { weekLabel } from "@/lib/school-admin/newsletter/newsletter-dates";
import type { ParentHomePageProps } from "../parent-home-types";

/** Fixed red so "new" reads the same on every school colour (white text 5.1:1). */
export const NEW_RED = "#C93A2B";

/** Red "N new" / "New" pill. */
export function NewPill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white"
      style={{ backgroundColor: NEW_RED }}
    >
      {children}
    </span>
  );
}

/** The red dot on an icon. Decorative: rows say "New" in text for screen readers. */
export function NewDot({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-white ${className}`}
      style={{ backgroundColor: NEW_RED }}
    />
  );
}

const ROW = `group flex w-full items-center gap-3.5 rounded-2xl border-[1.5px] border-[var(--sf-ink)]/10 bg-[var(--sf-paper)] px-4 py-3 text-left transition-colors hover:bg-white ${G_FOCUS}`;

function RowBody({ item }: { item: NewForYouItem }) {
  const isBulletin = item.kind === "bulletin";
  const when = formatNewForYouWhen(item.publishedAt);
  const subtitle = isBulletin
    ? item.excerpt
    : item.week
      ? weekLabel({ week: item.week, weekEnd: item.weekEnd })
      : null;
  return (
    <>
      <span
        aria-hidden="true"
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-[1.5px] ring-[var(--sf-ink)] ${
          isBulletin ? "bg-[var(--sf-sky)]" : "bg-[var(--sf-mint)]"
        }`}
      >
        {isBulletin ? (
          <Megaphone className="h-[18px] w-[18px] text-[var(--sf-ink)]" strokeWidth={2.2} />
        ) : (
          <Newspaper className="h-[18px] w-[18px] text-[var(--sf-ink)]" strokeWidth={2.2} />
        )}
        <NewDot />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--sf-clay-deep)]">
          <span className="sr-only">New </span>
          {isBulletin ? "Bulletin" : "Newsletter"}
          {when ? (
            <span className="font-bold normal-case tracking-normal text-[var(--sf-soft)]">{`  ·  ${when}`}</span>
          ) : null}
        </span>
        <span className="block text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">{item.title}</span>
        {subtitle ? (
          <span className="block truncate text-[13px] font-semibold text-[var(--sf-soft)]">{subtitle}</span>
        ) : null}
      </span>
      <ChevronRight
        className="h-4 w-4 shrink-0 text-[var(--sf-ink)]/50 transition-transform duration-300 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </>
  );
}

/**
 * Top of the parent Home: bulletin posts and newsletters the parent has not opened, each with a
 * red dot. Hidden when there is nothing new. Messages keep their badge in the portal nav.
 * In preview (staff viewing a family) opening an item never marks it read for the parent.
 */
export default function HomeNewForYou({
  props,
  items,
  onOpenBulletinPost,
}: {
  props: ParentHomePageProps;
  items: NewForYouItem[];
  onOpenBulletinPost: (postId: string) => void;
}) {
  if (items.length === 0) return null;

  const newslettersBase = props.parentNavBasePath
    ? `${props.parentNavBasePath}/newsletters`
    : schoolParentPath(props.schoolSlug, "newsletters");

  const markRead = (item: NewForYouItem) => {
    if (props.previewMode) return;
    markParentContentRead(
      props.organizationId,
      contentTypeForKind(item.kind),
      item.id,
      props.userId,
    );
  };

  return (
    <GCard
      index={0}
      title="New for you"
      action={<NewPill>{items.length} new</NewPill>}
      data-testid="parent-home-new-for-you"
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((item) => (
          <li key={`${item.kind}:${item.id}`}>
            {item.kind === "bulletin" ? (
              <button
                type="button"
                className={ROW}
                data-testid={`parent-home-new-for-you-bulletin-${item.id}`}
                onClick={() => {
                  markRead(item);
                  onOpenBulletinPost(item.id);
                }}
              >
                <RowBody item={item} />
              </button>
            ) : (
              <Link
                href={`${newslettersBase}?edition=${encodeURIComponent(item.id)}`}
                className={ROW}
                data-testid={`parent-home-new-for-you-newsletter-${item.id}`}
                onClick={() => markRead(item)}
              >
                <RowBody item={item} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </GCard>
  );
}
