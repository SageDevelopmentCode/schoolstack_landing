"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileSignature,
  Globe,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { WalkthroughBookingForm } from "@/components/demo/DemoContactPanel";
import SendToDesktop from "@/components/demo/SendToDesktop";
import { rememberSnapshotPath } from "@/components/demo/useSnapshotLink";
import { useViewBeacon } from "@/lib/outreach/view-beacon";
import { sendOutreachEvent } from "@/lib/outreach/outreach-event";
import { MUDKITCHEN_LOGO, SAGEFIELD_PHOTOS } from "@/components/home-garden/assets";
import { Pill, Tape, Tick, btnOutline, btnPop } from "@/components/garden/ui";
import {
  type OutreachSnapshot,
  type SnapshotArea,
} from "@/data/outreach/types";
import type { DemoWalkthroughLetter } from "@/data/school-demos/walkthrough-story";
import { MUDKITCHEN_CONTACT } from "@/lib/site";
import DemoPreview, { type DemoPreviewData } from "./DemoPreview";
import { PHONE_OBSERVATIONS, SNAPSHOT_COPY as COPY, SNAPSHOT_FOUNDERS } from "./snapshot-copy";
import { orderSnapshotObservations, smsWithBody } from "./snapshot-layout";

const AREA_STYLE: Record<SnapshotArea, { icon: LucideIcon; tint: string; tape: string; rotate: string }> = {
  find: { icon: Search, tint: "bg-[var(--sf-sky)]", tape: "var(--sf-sky)", rotate: "-0.6deg" },
  tour: { icon: MapPin, tint: "bg-[var(--sf-butter)]", tape: "var(--sf-butter)", rotate: "0.5deg" },
  apply: { icon: ClipboardList, tint: "bg-[var(--sf-mint)]", tape: "var(--sf-mint)", rotate: "-0.4deg" },
  enroll: { icon: FileSignature, tint: "bg-[var(--sf-lav)]", tape: "var(--sf-lav)", rotate: "0.6deg" },
  pay: { icon: CreditCard, tint: "bg-[var(--sf-peach)]", tape: "var(--sf-peach)", rotate: "-0.5deg" },
  updates: { icon: MessageCircle, tint: "bg-[var(--sf-sky)]", tape: "var(--sf-sky)", rotate: "0.4deg" },
  website: { icon: Globe, tint: "bg-[var(--sf-mint)]", tape: "var(--sf-mint)", rotate: "-0.6deg" },
};

/** Only show the Mobile speed sticker for a poor score (Google PageSpeed's red band, 0–49). */
const PAGESPEED_SHOW_BELOW = 50;

const focusRing ="focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30";

function formatDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const noSubscribe = () => () => {};

/**
 * True when they arrived from the QR card in the handwritten letter (`?via=letter`).
 * Read after mount so the page can be prerendered.
 */
function useCameFromLetter() {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("via") === "letter",
    () => false,
  );
}

/**
 * True when an admin opened this page with `?preview=1`.
 * Read after mount so the page can be prerendered. Demo links keep the flag so
 * the demo's view beacon stays silent (same check as `useViewBeacon`).
 */
function useIsPreviewVisit() {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).has("preview"),
    () => false,
  );
}

const JULIUS_PHOTO = SNAPSHOT_FOUNDERS[0];

/** A short note for someone who scanned the QR card from Julius's handwritten letter. It echoes the card. */
function LetterGreeting({ firstName, schoolName }: { firstName: string; schoolName: string }) {
  return (
    <section aria-label="From the letter" className="mx-auto max-w-6xl px-6 pt-6 sm:px-10" data-testid="snapshot-letter-greeting">
      <div className="flex items-start gap-3 rounded-[22px] border-2 border-[var(--sf-ink)] bg-[var(--sf-butter)] px-4 py-4 shadow-[0_4px_0_0_var(--sf-ink)] sm:items-center sm:px-5">
        <Image
          src={JULIUS_PHOTO.src}
          alt={JULIUS_PHOTO.alt}
          width={48}
          height={48}
          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[var(--sf-ink)]"
        />
        <p className="m-0 text-[15px] font-bold leading-snug">
          <span className="sf-hand mr-1 text-2xl text-[var(--sf-forest)]">Hi {firstName},</span>
          {COPY.greeting(schoolName)}
          <span className="sf-hand ml-1 text-2xl text-[var(--sf-forest)]">Julius</span>
        </p>
      </div>
    </section>
  );
}

/** What a family sees today, why it matters, and where we read it. */
function ObservationDetails({ o }: { o: OutreachSnapshot["observations"][number] }) {
  return (
    <>
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sf-soft)]">{COPY.todayLabel}</p>
        <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--sf-ink)]/85">{o.saw}</p>
      </div>
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sf-clay-deep)]">{COPY.impactLabel}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-[var(--sf-ink)]/85">{o.impact}</p>
      </div>
      <p className="mt-auto text-[13px] text-[var(--sf-soft)]">
        {COPY.sourceLabel}:{" "}
        <a
          href={o.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`font-extrabold underline decoration-[var(--sf-moss)] underline-offset-2 hover:text-[var(--sf-ink)] ${focusRing}`}
        >
          {o.source || hostOf(o.url)}
        </a>{" "}
        · {formatDate(o.readOn)}
      </p>
    </>
  );
}

export default function SnapshotPage({
  slug,
  token,
  schoolName,
  demoHref,
  snapshot,
  letter,
  demoPreview,
  platform,
}: {
  slug: string;
  token: string;
  schoolName: string;
  /** Their demo's public path (`/demo/<route>`). */
  demoHref: string;
  snapshot: OutreachSnapshot;
  /** Who the handwritten letter went to; greets them and fills in the booking form after a QR scan. */
  letter?: DemoWalkthroughLetter | null;
  /** Their demo homepage, drawn in a phone frame at the top. Null when the demo has no website config. */
  demoPreview?: DemoPreviewData | null;
  /** The all-in-one platform they run on today, for the switching line. */
  platform?: { name: string; compareHref?: string };
}) {
  const fromLetter = useCameFromLetter();
  const previewVisit = useIsPreviewVisit();
  // Tells Julius (Discord) the school opened it.
  useViewBeacon({
    endpoint: "/api/outreach-snapshot/view",
    storageKey: `snapshot-viewed:${slug}`,
    body: { slug, token, via: fromLetter ? "letter" : undefined },
  });
  // Demo links say where they came from, for the demo's own Discord alert.
  // Preview visits keep `preview=1` so an admin check does not count as a school visit.
  const demoLink = (path = "") => {
    const url = new URL(`${demoHref}${path}`, "https://trymudkitchen.com");
    url.searchParams.set("via", fromLetter ? "letter" : "snapshot");
    if (previewVisit) url.searchParams.set("preview", "1");
    return `${url.pathname}${url.search}${url.hash}`;
  };
  // Lets their demo (opened in a new tab) link back here on this device.
  useEffect(() => {
    rememberSnapshotPath(slug, `/snapshot/${slug}/${token}`);
  }, [slug, token]);
  const speed = snapshot.pageSpeed;
  const { ordered: observations, phoneCount } = orderSnapshotObservations(snapshot.observations, PHONE_OBSERVATIONS);
  const greeted = fromLetter && Boolean(letter);
  // Only after a QR scan do we know who's reading; an email link could be forwarded.
  const knownLetter = greeted ? (letter ?? null) : null;
  const textHref = smsWithBody(
    MUDKITCHEN_CONTACT.smsHref,
    COPY.textBody(knownLetter?.founderFirstName, knownLetter?.shortSchoolName),
  );
  const onBookTap = () => sendOutreachEvent({ slug, kind: "book_opened", via: "snapshot" });
  const onTextTap = () => sendOutreachEvent({ slug, kind: "text_tapped", via: "snapshot" });

  // The phone bar waits until they scroll past the first screen, and steps aside at the booking form.
  const [pastFirstScreen, setPastFirstScreen] = useState(false);
  const [bookInView, setBookInView] = useState(false);
  useEffect(() => {
    const onScroll = () => setPastFirstScreen(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const book = document.getElementById("book");
    const observer =
      book && typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => setBookInView(entry.isIntersecting), { threshold: 0.05 })
        : null;
    if (book) observer?.observe(book);
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);
  const showStickyBar = pastFirstScreen && !bookInView;

  return (
    <div className="overflow-x-clip pb-20 text-[var(--sf-ink)] lg:pb-0">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 pt-6 sm:px-10">
        <Link href="/" className={`inline-flex items-center gap-2 rounded-full ${focusRing}`} aria-label="MudKitchen home">
          <Image src={MUDKITCHEN_LOGO} alt="" width={36} height={36} className="h-9 w-9" />
          <span className="text-lg font-extrabold">MudKitchen</span>
        </Link>
        <a
          href="#book"
          onClick={onBookTap}
          className={`hidden rounded-full px-4 py-2 text-sm font-extrabold text-[var(--sf-clay-deep)] ring-2 ring-[var(--sf-ink)]/15 hover:bg-white sm:inline-flex ${focusRing}`}
        >
          {COPY.ctaBookShort}
        </a>
      </header>

      {greeted && letter ? <LetterGreeting firstName={letter.founderFirstName} schoolName={schoolName} /> : null}

      {/* Hero: their school, already running */}
      <section className="sf-grid">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 pb-12 pt-10 sm:px-10 lg:grid-cols-[1fr_320px] lg:gap-10 lg:pb-20 lg:pt-16">
          <div>
            <h1 className="sf-display max-w-4xl text-[11vw] leading-[0.9] sm:text-6xl lg:text-[4.6rem]">
              {COPY.title(schoolName)}
            </h1>
            {greeted ? null : (
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--sf-soft)]">{COPY.intro}</p>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Link href={demoLink()} target="_blank" rel="noopener noreferrer" className={`${btnPop} w-full sm:w-auto`}>
                {COPY.ctaDemo}
                <ArrowUpRight className="h-5 w-5" strokeWidth={2.4} aria-hidden />
              </Link>
            </div>
          </div>

          {demoPreview ? (
            <Link
              href={demoLink()}
              target="_blank"
              rel="noopener noreferrer"
              className={`group mx-auto block w-full max-w-[280px] rounded-[30px] lg:max-w-[320px] ${focusRing}`}
              data-testid="snapshot-demo-preview"
            >
              <p className="text-center text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-forest)]">{COPY.previewKicker}</p>
              <div className="mt-3 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1" style={{ rotate: "-1.5deg" }}>
                <DemoPreview data={demoPreview} />
              </div>
              <p className="mt-4 text-center text-[15px] font-extrabold leading-snug">{COPY.previewCaption(schoolName)}</p>
            </Link>
          ) : null}
        </div>
      </section>

      {/* What they already do well: one line on phones, a row of chips on wider screens */}
      {snapshot.strengths && snapshot.strengths.length > 0 ? (
        <section className="pb-10 lg:pb-14" aria-label={COPY.strengthLead}>
          <ul className="mx-auto m-0 flex max-w-6xl list-none flex-wrap gap-3 px-6 sm:px-10">
            {snapshot.strengths.map((s, i) => (
              <li
                key={s.title}
                className={`${i > 0 ? "hidden md:flex" : "flex"} items-start gap-2.5 rounded-2xl bg-[var(--sf-mint)] px-4 py-3 ring-2 ring-[var(--sf-ink)]`}
              >
                <Heart className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sf-forest)]" strokeWidth={2.4} aria-hidden />
                <p className="m-0 text-[15px] font-bold leading-snug">
                  <span className="text-[var(--sf-forest)]">{COPY.strengthLead}: </span>
                  {s.title}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Tools families juggle today → one place (wider screens only; phones keep it short) */}
      {snapshot.toolStack && snapshot.toolStack.length >= 2 ? (
        <section className="hidden pb-12 md:block lg:pb-16" aria-labelledby="snapshot-tools">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="rounded-[28px] border-2 border-[var(--sf-ink)] bg-white p-5 shadow-[0_6px_0_0_var(--sf-ink)] sm:p-7">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">{COPY.toolsKicker}</p>
              <h2 id="snapshot-tools" className="sf-display mt-1 text-[1.9rem] leading-[1.05] sm:text-[2.2rem]">
                {COPY.toolsTitle(snapshot.toolStack.length)}
              </h2>
              <div className="mt-5 flex flex-col items-stretch gap-4 lg:flex-row lg:items-center">
                <ul className="m-0 grid flex-1 list-none grid-cols-1 gap-2.5 p-0 min-[460px]:grid-cols-2 md:grid-cols-3">
                  {snapshot.toolStack.map((tool) => (
                    <li key={tool.name} className="min-w-0 rounded-2xl border-[1.5px] border-dashed border-[var(--sf-ink)]/25 bg-[var(--sf-cream)] px-3.5 py-2.5">
                      <a
                        href={tool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`block rounded-md ${focusRing}`}
                      >
                        <span className="block truncate text-[15px] font-extrabold text-[var(--sf-ink)]">
                          {tool.name}
                          {tool.network ? (
                            <span className="ml-1.5 text-[12px] font-bold text-[var(--sf-soft)]">{COPY.toolsNetworkNote(tool.network)}</span>
                          ) : null}
                        </span>
                        <span className="line-clamp-2 block text-[13px] font-semibold leading-snug text-[var(--sf-soft)]">{tool.usedFor}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <span className="self-center text-[var(--sf-ink)]/40" aria-hidden>
                  <ArrowRight className="h-7 w-7 rotate-90 lg:rotate-0" strokeWidth={2.6} />
                </span>
                <div className="flex items-center gap-3 rounded-2xl bg-[var(--sf-mint)] px-4 py-3.5 ring-2 ring-[var(--sf-ink)] lg:w-[250px]">
                  <Image src={MUDKITCHEN_LOGO} alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-extrabold text-[var(--sf-forest)]">{COPY.toolsOneLogin}</p>
                    <p className="text-[13.5px] font-semibold leading-snug text-[var(--sf-ink)]/80">{COPY.toolsOneLoginBody}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* What gets easier: up to 3 on phones (fix first, no detail), all of them with the detail on wider screens */}
      <section id="snapshot-noticed" className="scroll-mt-8 pb-14 lg:pb-24" aria-labelledby="snapshot-observations">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 sm:px-10 lg:grid-cols-[1fr_260px] lg:items-start">
          <div className="min-w-0">
          <h2 id="snapshot-observations" className="sf-display text-[1.9rem] leading-[1.05] sm:text-[2.2rem]">
            {COPY.noticedTitle}
          </h2>
          <ol className="m-0 mt-6 grid list-none gap-6 p-0 md:mt-7 md:gap-7">
            {observations.map((o, i) => {
              const style = AREA_STYLE[o.area];
              const Icon = style.icon;
              const inDemo = o.fix.label === "in_demo";
              return (
                <li
                  key={`${o.area}-${i}`}
                  id={`snapshot-obs-${i + 1}`}
                  className={`${i >= phoneCount ? "hidden md:block" : ""} relative scroll-mt-8 rounded-[28px] border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] p-5 shadow-[0_6px_0_0_var(--sf-ink)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:!rotate-0 sm:p-7`}
                  style={{ rotate: style.rotate }}
                >
                  <Tape color={style.tape} className="-top-3 left-10 -rotate-3" />
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-2 ring-[var(--sf-ink)] ${style.tint}`}
                      aria-hidden
                    >
                      <Icon className="h-5 w-5" strokeWidth={2.4} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-clay-deep)]">{COPY.todayTag}</p>
                      <h3 className="sf-display mt-1 text-2xl leading-[1.05] sm:text-[1.9rem]">{o.gap}</h3>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:mt-5 md:grid-cols-2">
                    <div className="hidden flex-col gap-3 rounded-2xl bg-[var(--sf-cream)] p-4 md:flex">
                      <ObservationDetails o={o} />
                    </div>
                    <div className="flex flex-col rounded-2xl bg-[var(--sf-mint)] p-4">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sf-forest)]">
                        <Tick className="h-4 w-4" />
                        {COPY.fixTag}
                      </p>
                      <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--sf-ink)]">{o.fix.text}</p>
                      {inDemo ? (
                        <Link
                          href={demoLink(o.fix.demoPath)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-auto inline-flex items-center gap-1.5 rounded-full pt-3 text-sm font-extrabold text-[var(--sf-forest)] hover:underline ${focusRing}`}
                        >
                          {COPY.openInDemo}
                          <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                        </Link>
                      ) : (
                        <p className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-bold text-[var(--sf-ink)]/70">
                          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
                          {COPY.fixSetUp}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          </div>

          {/* Rail (wide screens): speed sticker + CTA */}
          <aside className="hidden gap-6 lg:sticky lg:top-8 lg:grid">
            {speed && speed.mobileScore < PAGESPEED_SHOW_BELOW ? (
              <div
                className="relative rounded-md bg-[var(--sf-butter)] p-5 shadow-[0_14px_30px_-16px_rgba(43,36,29,0.5)]"
                style={{ rotate: "1.5deg" }}
              >
                <Tape color="var(--sf-peach)" className="-top-3 left-1/2 -translate-x-1/2 rotate-2" />
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6b4f00]">{COPY.pageSpeedTitle}</p>
                <p className="sf-display mt-1 text-[3.6rem] leading-none tabular-nums">
                  {speed.mobileScore}
                  <span className="text-2xl text-[var(--sf-ink)]/60">/100</span>
                </p>
                <p className="mt-2 text-[13px] leading-snug text-[var(--sf-ink)]/80">{COPY.pageSpeedBody}</p>
                <p className="mt-2 text-[12px] text-[var(--sf-ink)]/70">
                  {hostOf(speed.url)} · {formatDate(speed.checkedOn)}
                </p>
              </div>
            ) : null}
            <div className="rounded-[26px] border-2 border-[var(--sf-ink)] bg-white p-5 shadow-[0_6px_0_0_var(--sf-ink)]">
              <p className="sf-display text-2xl leading-[1.05]">{COPY.ctaTitle}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--sf-soft)]">{COPY.ctaBody}</p>
              <a href="#book" onClick={onBookTap} className={`${btnPop} mt-4 w-full whitespace-nowrap !px-3 !py-3 text-[14px]`}>
                {COPY.ctaBookShort}
              </a>
              <Link
                href={demoLink()}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btnOutline} mt-3 w-full !px-3 !py-[10px] text-[14px]`}
              >
                {COPY.ctaDemo}
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Proof: the page's one forest panel */}
      <section className="px-3 pb-14 lg:px-6 lg:pb-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 rounded-[44px] bg-[var(--sf-forest)] px-6 py-10 text-white sm:px-10 lg:grid-cols-[1.3fr_1fr] lg:px-14 lg:py-16">
          <div>
            <Pill tint="ink">🌱 {COPY.proofKicker}</Pill>
            <h2 className="sf-display mt-5 text-[2.6rem] leading-[0.95] md:text-6xl">
              {COPY.proofLead} <span className="text-[var(--sf-butter)]">{COPY.proofAccent}</span>
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/85">{COPY.proofBody}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-3">
                  {SNAPSHOT_FOUNDERS.map((f) => (
                    <Image
                      key={f.src}
                      src={f.src}
                      alt={f.alt}
                      width={56}
                      height={56}
                      className="h-14 w-14 rounded-full object-cover ring-[3px] ring-[var(--sf-forest)]"
                    />
                  ))}
                </div>
                <p className="sf-hand ml-1 text-[22px] leading-tight text-[var(--sf-butter)]">{COPY.proofPeople}</p>
              </div>
              <a
                href={COPY.proofStoryHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-full text-sm font-extrabold text-white/90 underline decoration-white/40 underline-offset-4 hover:text-white ${focusRing}`}
              >
                {COPY.proofStory}
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              </a>
            </div>
          </div>
          <div className="relative mx-auto hidden w-full max-w-[300px] lg:block" style={{ rotate: "2deg" }}>
            <div className="sf-polaroid relative bg-white p-3 pb-10">
              <Tape color="var(--sf-butter)" className="-top-3 left-1/2 -translate-x-1/2 -rotate-3" />
              <Image
                src={SAGEFIELD_PHOTOS.running.src}
                alt={SAGEFIELD_PHOTOS.running.alt}
                width={SAGEFIELD_PHOTOS.running.w}
                height={SAGEFIELD_PHOTOS.running.h}
                sizes="300px"
                className="aspect-[4/3] w-full rounded-[3px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Book: open times right here, their name and school already filled in after a QR scan */}
      <section id="book" className="scroll-mt-4 pb-14 lg:pb-20" aria-labelledby="snapshot-book" data-testid="snapshot-book">
        <div className="mx-auto max-w-3xl px-6 sm:px-10">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-forest)]">
            <CalendarCheck className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            {COPY.stickyBook}
          </div>
          <h2 id="snapshot-book" className="sf-display mt-1 text-[2.1rem] leading-[1] sm:text-[2.6rem]">
            {COPY.bookTitle} <span className="text-[var(--sf-clay)]">{COPY.bookAccent}</span>
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <Image
              src={JULIUS_PHOTO.src}
              alt={JULIUS_PHOTO.alt}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[var(--sf-ink)]"
            />
            <p className="m-0 text-[15px] font-semibold leading-snug text-[var(--sf-soft)]">
              {COPY.bookNote(knownLetter?.founderFirstName)}
            </p>
          </div>

          <div className="mt-8">
            <WalkthroughBookingForm
              idPrefix="snapshot-book"
              schoolSlug={slug}
              schoolName={schoolName}
              letter={knownLetter}
              prepNote={
                knownLetter
                  ? `Booked from the outreach snapshot (${slug}), opened from the handwritten letter.`
                  : `Booked from the outreach snapshot (${slug}).`
              }
              onBooked={() => sendOutreachEvent({ slug, kind: "booked", via: "snapshot" })}
            />
          </div>

          {/* Switching objections, in one line */}
          <div className="mt-6 flex flex-wrap items-center gap-2" data-testid="snapshot-switch">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sf-forest)]">
              <Truck className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              {COPY.switchKicker}
            </span>
            {COPY.switchChips.map((chip) => (
              <span key={chip} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold ring-2 ring-[var(--sf-ink)]/15">
                <Tick className="h-4 w-4" />
                {chip}
              </span>
            ))}
            {platform?.compareHref ? (
              <Link
                href={platform.compareHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 rounded-full px-1 text-[13px] font-extrabold text-[var(--sf-forest)] hover:underline ${focusRing}`}
              >
                {COPY.switchCompare(platform.name)}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden />
              </Link>
            ) : null}
          </div>

          {/* The soft way in: a text, first line already typed */}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-dashed border-[var(--sf-ink)]/15 pt-5" data-testid="snapshot-contact">
            <span className="text-[15px] font-bold text-[var(--sf-soft)]">{COPY.textLead}</span>
            <a
              href={textHref}
              onClick={onTextTap}
              className={`inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[15px] font-extrabold ring-2 ring-[var(--sf-ink)] hover:bg-[var(--sf-butter)] ${focusRing}`}
            >
              <MessageSquare className="h-4 w-4 text-[var(--sf-forest)]" strokeWidth={2.4} aria-hidden />
              {COPY.textMe}
            </a>
            <a
              href={`mailto:${MUDKITCHEN_CONTACT.email}`}
              className={`inline-flex items-center gap-1.5 rounded-md text-[14px] font-extrabold text-[var(--sf-ink)] hover:text-[var(--sf-clay-deep)] hover:underline ${focusRing}`}
            >
              <Mail className="h-4 w-4 text-[var(--sf-forest)]" strokeWidth={2.4} aria-hidden />
              {COPY.emailMe}
            </a>
          </div>
          {/* Phones: the demo is roomier on a laptop, so let them send it there. */}
          <SendToDesktop path={demoLink()} subject={COPY.sendSubject(schoolName)} className="mt-6 lg:hidden" />
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 pb-12 sm:px-10">
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--sf-soft)]">{COPY.footnote}</p>
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-dashed border-[var(--sf-ink)]/15 pt-5 text-[13px] font-bold text-[var(--sf-soft)]">
          <span>© {new Date().getFullYear()} MudKitchen</span>
          <Link href="/about" className={`rounded hover:underline ${focusRing}`}>About us</Link>
          <Link href="/privacy" className={`rounded hover:underline ${focusRing}`}>Privacy</Link>
        </p>
      </footer>

      {/* Phones: book first, demo second; in reach once they scroll past the first screen */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--sf-ink)] bg-[var(--sf-cream)]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-300 lg:hidden ${
          showStickyBar ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showStickyBar}
        inert={!showStickyBar}
        data-testid="snapshot-sticky-bar"
      >
        <div className="mx-auto flex max-w-md gap-2.5">
          <a href="#book" onClick={onBookTap} className={`${btnPop} flex-[1.3] !px-4 !py-3 text-[15px]`}>
            <CalendarCheck className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            {COPY.stickyBook}
          </a>
          <Link href={demoLink()} target="_blank" rel="noopener noreferrer" className={`${btnOutline} flex-1 !px-4 !py-[10px] text-[15px]`}>
            {COPY.stickyDemo}
          </Link>
        </div>
      </div>
    </div>
  );
}
