"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { IconStamp, MobileShotCard, ROLE_META, ROLE_ORDER, WebShotFrame } from "@/components/features-garden/feature-ui";
import { Tape } from "@/components/garden/ui";
import { SAGEFIELD_PHOTOS } from "@/components/home-garden/assets";
import { FEATURES } from "@/lib/marketing/features";
import { FEATURES_PATH, featurePath } from "@/lib/marketing/features/paths";
import type { FeatureRole } from "@/lib/marketing/features/types";
import { pickRoleFeatures } from "./snapshot-about";
import { SNAPSHOT_COPY as COPY, SNAPSHOT_FOUNDERS } from "./snapshot-copy";

const focusRing = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30";

const ROLE_PICKED = Object.fromEntries(ROLE_ORDER.map((r) => [r, pickRoleFeatures(r)])) as Record<
  FeatureRole,
  ReturnType<typeof pickRoleFeatures>
>;

/**
 * "Who we are" on the snapshot: a thin strip (founders, one line, 0 → 40, story links) and a
 * condensed /features as You / Families / Teachers tabs. The tabs are open on laptops; phones
 * keep the page short and tuck them behind a toggle.
 */
export default function SnapshotWhoWeAre({ greeted = false }: { greeted?: boolean }) {
  const uid = useId();
  const reduce = useReducedMotion();
  const [role, setRole] = useState<FeatureRole>("admin");
  const [open, setOpen] = useState(false);
  const { features, shot } = ROLE_PICKED[role];

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = ROLE_ORDER.indexOf(role);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % ROLE_ORDER.length;
    if (e.key === "ArrowLeft") next = (i - 1 + ROLE_ORDER.length) % ROLE_ORDER.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = ROLE_ORDER.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setRole(ROLE_ORDER[next]);
    document.getElementById(`${uid}-tab-${ROLE_ORDER[next]}`)?.focus();
  };

  return (
    <section className="pb-12 lg:pb-16" aria-labelledby={`${uid}-title`} data-testid="snapshot-who-we-are">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="rounded-[28px] border-2 border-[var(--sf-ink)] bg-white p-5 shadow-[0_6px_0_0_var(--sf-ink)] sm:p-7">
          {/* The strip: who's writing to them */}
          <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
            {/* Phones: photos sit on the kicker row so the words get the full width. sm+: photos beside the text. */}
            <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 sm:items-start sm:gap-x-4">
              <div className="flex shrink-0 -space-x-3 sm:row-span-4 sm:pt-1">
                {SNAPSHOT_FOUNDERS.map((f) => (
                  <Image
                    key={f.src}
                    src={f.src}
                    alt={f.alt}
                    width={56}
                    height={56}
                    className="h-11 w-11 rounded-full object-cover ring-[3px] ring-white sm:h-14 sm:w-14"
                  />
                ))}
              </div>
              <p className="m-0 text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-forest)]">
                {COPY.aboutKicker}
                <span className="sf-hand block text-lg normal-case leading-tight tracking-normal text-[var(--sf-clay-deep)] sm:ml-2 sm:inline">{COPY.aboutPeople}</span>
              </p>
              <h2
                id={`${uid}-title`}
                className="sf-display col-span-2 mt-2 text-[1.7rem] leading-[1.05] sm:col-span-1 sm:col-start-2 sm:mt-1 sm:text-[2rem]"
              >
                {COPY.aboutTitle}
              </h2>
              <p className="col-span-2 m-0 mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[var(--sf-ink)]/80 sm:col-span-1 sm:col-start-2">
                {greeted ? (
                  COPY.aboutBodyShort
                ) : (
                  <>
                    {COPY.aboutBody}
                    {/* Phones skip this line: the demo above already says it. */}
                    <span className="hidden sm:inline"> {COPY.aboutBodyDemo}</span>
                  </>
                )}
              </p>
              <p className="col-span-2 m-0 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 sm:col-span-1 sm:col-start-2">
                {[
                  { href: COPY.aboutStoryHref, label: COPY.aboutStory },
                  { href: COPY.aboutCaseStudyHref, label: COPY.aboutCaseStudy },
                ].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 rounded-full text-sm font-extrabold text-[var(--sf-forest)] hover:underline ${focusRing}`}
                  >
                    {l.label}
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                  </Link>
                ))}
              </p>
            </div>

            <div className="flex items-center gap-5">
              {/* 0 → 40: a taped sticker, a chip-sized row on phones */}
              <div
                className="relative flex items-baseline gap-3 rounded-md bg-[var(--sf-butter)] px-4 py-3 shadow-[0_14px_30px_-18px_rgba(43,36,29,0.5)] lg:block lg:px-5 lg:py-4"
                style={{ rotate: "-1.5deg" }}
              >
                <Tape color="var(--sf-peach)" className="-top-3 left-1/2 w-14 -translate-x-1/2 rotate-2" />
                <p className="sf-display m-0 whitespace-nowrap text-[2rem] leading-none tabular-nums lg:text-[2.6rem]">{COPY.aboutStat}</p>
                <p className="m-0 text-[13px] font-bold leading-snug text-[var(--sf-ink)]/80 lg:mt-1 lg:max-w-[9rem]">{COPY.aboutStatLabel}</p>
              </div>
              <div className="sf-polaroid relative hidden w-[170px] bg-white p-2 pb-6 lg:block" style={{ rotate: "2.5deg" }}>
                <Image
                  src={SAGEFIELD_PHOTOS.running.src}
                  alt={SAGEFIELD_PHOTOS.running.alt}
                  width={SAGEFIELD_PHOTOS.running.w}
                  height={SAGEFIELD_PHOTOS.running.h}
                  sizes="170px"
                  className="aspect-[4/3] w-full rounded-[3px] object-cover"
                />
              </div>
            </div>
          </div>

          {/* Phones: the product tour waits behind a toggle */}
          <div className="mt-5 border-t-2 border-dashed border-[var(--sf-ink)]/15 pt-3 md:hidden">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${uid}-app`}
              onClick={() => setOpen((v) => !v)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl py-1.5 text-left text-[15px] font-extrabold text-[var(--sf-ink)] ${focusRing}`}
            >
              {COPY.appToggle}
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[var(--sf-forest)] transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                strokeWidth={2.6}
                aria-hidden
              />
            </button>
          </div>

          {/* What MudKitchen does, by who uses it */}
          <div
            id={`${uid}-app`}
            className={`${open ? "block" : "hidden"} mt-4 md:mt-7 md:block md:border-t-2 md:border-dashed md:border-[var(--sf-ink)]/15 md:pt-7`}
          >
            <div className="grid gap-8 md:grid-cols-[1fr_280px] md:items-center lg:grid-cols-[1fr_380px]">
              <div className="min-w-0">
                <p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)] md:block">{COPY.appKicker}</p>
                {/* Phones already read the toggle's question, so the heading starts at md. */}
                <h3 className="sf-display mt-1 hidden text-[1.8rem] leading-[1.05] md:block">{COPY.appTitle}</h3>

                <div role="tablist" aria-label={COPY.appTabsLabel} className="mt-1 flex flex-wrap gap-1.5 sm:gap-2 md:mt-4">
                  {ROLE_ORDER.map((r) => {
                    const selected = r === role;
                    return (
                      <button
                        key={r}
                        id={`${uid}-tab-${r}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`${uid}-panel`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setRole(r)}
                        onKeyDown={onTabKeyDown}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-extrabold sm:px-4 sm:py-2 sm:text-[14px] transition-colors ${focusRing} ${
                          selected
                            ? `${ROLE_META[r].bg} ring-2 ring-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)]`
                            : "bg-white ring-2 ring-[var(--sf-ink)]/15 hover:ring-[var(--sf-ink)]/40"
                        }`}
                      >
                        <span aria-hidden>{ROLE_META[r].emoji}</span>
                        {COPY.appTabs[r]}
                      </button>
                    );
                  })}
                </div>

                <motion.ul
                  key={role}
                  id={`${uid}-panel`}
                  role="tabpanel"
                  aria-labelledby={`${uid}-tab-${role}`}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="m-0 mt-4 grid list-none gap-1 p-0 lg:grid-cols-2 lg:gap-x-3"
                >
                  {features.map(({ feature, line }) => (
                    <li key={feature.slug}>
                      <Link
                        href={featurePath(feature.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group flex items-start gap-3 rounded-2xl p-2.5 transition-colors hover:bg-[var(--sf-cream)] ${focusRing}`}
                      >
                        <IconStamp feature={feature} size="sm" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-[15px] font-extrabold leading-snug text-[var(--sf-ink)]">
                            {feature.name}
                            <ArrowUpRight
                              className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60"
                              strokeWidth={2.6}
                              aria-hidden
                            />
                          </span>
                          <span className="mt-0.5 block text-[13.5px] font-semibold leading-snug text-[var(--sf-soft)]">{line}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </motion.ul>

                <Link
                  href={`${FEATURES_PATH}#${role}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 text-sm font-extrabold text-[var(--sf-forest)] hover:underline ${focusRing}`}
                >
                  {COPY.appAllFeatures(FEATURES.length)}
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                </Link>
              </div>

              {/* Laptops: one real screen for the open tab (never loaded on phones) */}
              <div className="hidden h-[440px] items-center justify-center md:flex">
                {shot ? (
                  <motion.div
                    key={role}
                    initial={reduce ? false : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className={shot.platform === "web" ? "w-full" : "w-[200px]"}
                  >
                    {shot.platform === "web" ? (
                      <WebShotFrame shot={shot} label={shot.caption} tilt={-1} sizes="(min-width: 1024px) 380px, 280px" />
                    ) : (
                      <MobileShotCard shot={shot} tilt={1.5} tape={`var(--sf-${role === "family" ? "sky" : "mint"})`} sizes="200px" />
                    )}
                  </motion.div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
