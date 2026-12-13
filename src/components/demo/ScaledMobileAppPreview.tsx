"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useSyncExternalStore,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import DemoPreviewFrame from "@/components/demo/DemoPreviewFrame";
import DevicePhoneCard from "@/components/demo/DevicePhoneCard";
import SchoolAppPhoneCard, { type SchoolAppBrand } from "@/components/demo/SchoolAppPhoneCard";
import MobileAppDownloadBadges from "@/components/download/MobileAppDownloadBadges";
import { Pill } from "@/components/garden/ui";
import { TAPES } from "@/components/home-garden/assets";
import PhoneCard from "@/components/home-garden/PhoneCard";
import {
  DOWNLOAD_APP_SLIDE_ASPECT_RATIO,
  DOWNLOAD_APP_SLIDES,
  type DownloadAppSlide,
} from "@/lib/marketing/download-app-slides";
import type {
  DemoWalkthroughFamily,
  DemoWalkthroughTuition,
} from "@/data/school-demos/walkthrough-story";
import type { DemoPhoneScreen } from "@/data/school-demos/walkthroughs/shared";

/** Stands in for the school's own branded phone (rendered, not an image). */
const SCHOOL_SLIDE_SRC = "school-app-home";
const AUTO_ADVANCE_MS = 6000;
/** Vertical room below the stage: caption, controls and store badges. */
const FOOTER_HEIGHT = 168;
/** Real screenshots: screen chips instead of a caption, so the phone gets more room. */
const SCREENS_FOOTER_HEIGHT = 112;
/** PhoneCard's white border (p-2 on each side). */
const CARD_PADDING = 16;
/** Neighbour cards: how much smaller and how far out each ring sits. */
const SIDE_SCALE = 0.8;
const SIDE_GAP = 28;
const TILTS = [-2, 2.5, -1.5, 2, -2.5];

const wrapIndex = (index: number, count: number) => ((index % count) + count) % count;

/** Signed distance from the active slide, the short way round the loop. */
function offsetFrom(active: number, index: number, count: number) {
  let offset = index - active;
  if (offset > count / 2) offset -= count;
  if (offset < -count / 2) offset += count;
  return offset;
}

/** SSR-safe media query: false on the server and during hydration. */
function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const controlButton =
  "flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--sf-ink)] bg-white text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_0_var(--sf-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-lav)]";

/**
 * The walkthrough's mobile step: the school's own parent-app home first (its logo and
 * colours, the walkthrough family), then the MudKitchen app store screenshots as taped
 * phone cards. No per-demo mobile code: the branded phone is built from the school's config.
 *
 * With `screens` (a `preview: "phone"` step) it shows those real app screenshots instead,
 * in a device bezel, with a chip per screen and the store badges only when asked.
 */
export default function ScaledMobileAppPreview({
  school,
  family = null,
  tuition = null,
  screens,
  label = "Families · Teachers · Admins",
  showStoreBadges = true,
  variant = "mobile",
}: {
  school?: SchoolAppBrand;
  family?: DemoWalkthroughFamily | null;
  tuition?: DemoWalkthroughTuition | null;
  screens?: DemoPhoneScreen[];
  /** The pill beside the badges, and the carousel's name. */
  label?: string;
  showStoreBadges?: boolean;
  variant?: "mobile" | "phone";
} = {}) {
  const realScreens = screens && screens.length > 0 ? screens : null;
  const slides = useMemo<DownloadAppSlide[]>(
    () =>
      realScreens
        ? realScreens.map((screen) => ({
            src: screen.src,
            alt: screen.alt,
            caption: "",
            group: "connected" as const,
          }))
        : school
        ? [
            {
              src: SCHOOL_SLIDE_SRC,
              alt: `${school.name} in the MudKitchen parent app`,
              caption: `${school.name}'s parent app: your logo and colors on every family's phone.`,
              group: "connected",
            },
            ...DOWNLOAD_APP_SLIDES,
          ]
        : DOWNLOAD_APP_SLIDES,
    [realScreens, school],
  );
  const COUNT = slides.length;
  const wrap = useCallback((index: number) => wrapIndex(index, COUNT), [COUNT]);
  const renderSlide = (
    s: DownloadAppSlide,
    card: Omit<Parameters<typeof PhoneCard>[0], "slide">,
  ) =>
    realScreens ? (
      <DevicePhoneCard
        src={s.src}
        alt={s.alt}
        tilt={card.tilt}
        tape={card.tape}
        sizes={card.sizes}
        priority={card.priority}
        loading={card.loading}
      />
    ) : s.src === SCHOOL_SLIDE_SRC && school ? (
      <SchoolAppPhoneCard school={school} family={family} tuition={tuition} />
    ) : (
      <PhoneCard slide={s} {...card} />
    );
  const bodyRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  // Only mount the layout in use, so the hidden one doesn't fetch images too.
  const isPhone = useMedia("(max-width: 639px)");

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const update = () =>
      setStage({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback((index: number) => setActive(wrap(index)), [wrap]);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = window.setTimeout(
      () => setActive((i) => wrap(i + 1)),
      AUTO_ADVANCE_MS,
    );
    return () => window.clearTimeout(id);
  }, [active, paused, reducedMotion, wrap]);

  // Phones: keep the snap rail on the active slide (dots, auto-advance).
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || rail.offsetParent === null) return;
    const card = rail.children[active] as HTMLElement | undefined;
    if (!card) return;
    const left = card.offsetLeft - (rail.clientWidth - card.clientWidth) / 2;
    if (Math.abs(rail.scrollLeft - left) > 4) {
      rail.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
    }
  }, [active, reducedMotion]);

  // Screen chips: one line that scrolls sideways, keeping the active chip in view.
  // Instant on purpose: Chromium cancels one of two smooth scrolls started together,
  // and the rail above starts one on every change.
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.children[active] as HTMLElement | undefined;
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2;
    const max = row.scrollWidth - row.clientWidth;
    const target = Math.max(0, Math.min(max, left));
    if (Math.abs(row.scrollLeft - target) > 2) row.scrollLeft = target;
  }, [active]);

  // Wait for the rail to settle: syncing on every frame of a long smooth scroll
  // (a chip several screens away) would re-aim the rail at a card it passes.
  const railSettleTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(railSettleTimer.current), []);
  const onRailScroll = useCallback(() => {
    window.clearTimeout(railSettleTimer.current);
    railSettleTimer.current = window.setTimeout(() => {
      const rail = railRef.current;
      if (!rail) return;
      const centre = rail.scrollLeft + rail.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      Array.from(rail.children).forEach((child, i) => {
        const el = child as HTMLElement;
        const distance = Math.abs(el.offsetLeft + el.clientWidth / 2 - centre);
        if (distance < best) {
          best = distance;
          nearest = i;
        }
      });
      setActive((current) => (current === nearest ? current : nearest));
    }, 120);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  // Desktop stage: the active card fills the height; neighbours ring out while they fit.
  const imageHeight = Math.max(stage.height - CARD_PADDING - 12, 0);
  const cardWidth = Math.round(
    imageHeight * DOWNLOAD_APP_SLIDE_ASPECT_RATIO + CARD_PADDING,
  );
  const step = cardWidth * ((1 + SIDE_SCALE) / 2) + SIDE_GAP;
  const rings =
    cardWidth > 0
      ? Math.max(
          0,
          Math.min(
            2,
            Math.floor((stage.width / 2 - cardWidth / 2) / (step * 0.85)),
          ),
        )
      : 0;
  const slide = slides[active] ?? slides[0];
  // Phones: one card, as tall as fits, never wider than ~70% of the frame.
  const railCardWidth = Math.round(Math.min(stage.width * 0.7, cardWidth));
  const railPadding = Math.max(0, (stage.width - railCardWidth) / 2);

  return (
    <DemoPreviewFrame variant={variant}>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={realScreens ? `${label}: app screenshots` : "MudKitchen app screenshots"}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setPaused(false);
        }}
        className="flex h-full flex-col bg-[var(--sf-cream)] font-[family-name:var(--font-sf-body)] text-[var(--sf-ink)] outline-none sf-grid"
      >
        <div ref={bodyRef} className="relative mt-5 min-h-0 flex-1">
          {/* Desktop and tablet: a fanned stage sized from the frame height. */}
          <div className="absolute inset-0 hidden sm:block">
            {cardWidth > 0 && !isPhone
              ? slides.map((s, i) => {
                  const offset = offsetFrom(active, i, COUNT);
                  const distance = Math.abs(offset);
                  const visible = distance <= rings;
                  const scale = distance === 0 ? 1 : SIDE_SCALE ** distance;
                  return (
                    <div
                      key={s.src}
                      aria-hidden={offset !== 0}
                      className="absolute left-1/2 top-0 origin-top"
                      style={{
                        width: cardWidth,
                        transform: `translateX(calc(-50% + ${offset * step}px)) scale(${scale})`,
                        opacity: visible
                          ? distance === 0
                            ? 1
                            : distance === 1
                              ? 0.6
                              : 0.3
                          : 0,
                        zIndex: 10 - distance,
                        pointerEvents: visible ? "auto" : "none",
                        transition: reducedMotion
                          ? "opacity 200ms linear"
                          : "transform 600ms cubic-bezier(0.34,1.36,0.64,1), opacity 400ms ease",
                      }}
                    >
                      {offset === 0 ? (
                        renderSlide(s, {
                          tilt: 0,
                          tape: TAPES[i % TAPES.length],
                          sizes: `${cardWidth}px`,
                          showCaption: false,
                          priority: i === 0,
                        })
                      ) : (
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => goTo(i)}
                          aria-label={`Show screenshot ${i + 1}`}
                          className="block w-full cursor-pointer text-left"
                        >
                          {renderSlide(s, {
                            tilt: TILTS[i % TILTS.length],
                            tape: null,
                            sizes: `${Math.round(cardWidth * SIDE_SCALE)}px`,
                            showCaption: false,
                            loading: distance <= 1 ? "eager" : "lazy",
                          })}
                        </button>
                      )}
                    </div>
                  );
                })
              : null}
          </div>

          {/* Phones: one card at a time in a snap rail. */}
          <div
            ref={railRef}
            onScroll={onRailScroll}
            className="absolute inset-0 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
            style={{ paddingLeft: railPadding, paddingRight: railPadding }}
          >
            {railCardWidth > 0 && isPhone
              ? slides.map((s, i) => (
                  <div
                    key={s.src}
                    className="shrink-0 snap-center"
                    style={{ width: railCardWidth }}
                    aria-hidden={i !== active}
                  >
                    {renderSlide(s, {
                      tilt: 0,
                      tape: null,
                      sizes: `${railCardWidth}px`,
                      showCaption: false,
                      loading: Math.abs(offsetFrom(active, i, COUNT)) <= 1 ? "eager" : "lazy",
                    })}
                  </div>
                ))
              : null}
          </div>
        </div>

        <div
          className="flex shrink-0 flex-col items-center gap-2.5 px-4 pb-4 pt-3"
          style={{ minHeight: realScreens ? SCREENS_FOOTER_HEIGHT : FOOTER_HEIGHT }}
        >
          {realScreens ? (
            <div
              ref={chipsRef}
              className="relative flex w-full max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {realScreens.map((screen, i) => (
                <button
                  key={screen.src}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === active}
                  className={`shrink-0 whitespace-nowrap rounded-full border-2 first:ml-auto last:mr-auto border-[var(--sf-ink)] px-2.5 py-0.5 text-xs font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-lav)] ${
                    i === active
                      ? "bg-[var(--sf-ink)] text-white"
                      : "bg-white text-[var(--sf-ink)] hover:bg-[var(--sf-lav)]"
                  }`}
                >
                  {screen.title}
                </button>
              ))}
            </div>
          ) : null}
          {realScreens ? null : (
            <p
              aria-live="polite"
              className="max-w-md text-center text-sm font-bold leading-snug text-[var(--sf-soft)]"
            >
              {slide.caption}
            </p>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Previous screenshot"
              className={controlButton}
            >
              <ChevronLeft
                className="h-5 w-5"
                strokeWidth={2.6}
                aria-hidden="true"
              />
            </button>
            <div className={`items-center gap-1.5 ${realScreens ? "hidden" : "flex"}`}>
              {slides.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Screenshot ${i + 1} of ${COUNT}`}
                  aria-current={i === active}
                  className={`h-2.5 rounded-full border-2 border-[var(--sf-ink)] transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-lav)] ${
                    i === active
                      ? "w-6 bg-[var(--sf-ink)]"
                      : "w-2.5 bg-white hover:bg-[var(--sf-lav)]"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Next screenshot"
              className={controlButton}
            >
              <ChevronRight
                className="h-5 w-5"
                strokeWidth={2.6}
                aria-hidden="true"
              />
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            {/* Real screenshots: the step title already names the app. */}
            {realScreens ? null : (
              <Pill
                tint="lav"
                className="!px-3 !py-1 !text-xs max-md:!hidden"
              >
                <span aria-hidden="true">📱</span> {label}
              </Pill>
            )}
            {showStoreBadges ? (
              <MobileAppDownloadBadges
                className="flex items-center gap-2"
                badgeClassName="h-9 w-auto object-contain"
              />
            ) : null}
          </div>
        </div>
      </div>
    </DemoPreviewFrame>
  );
}
