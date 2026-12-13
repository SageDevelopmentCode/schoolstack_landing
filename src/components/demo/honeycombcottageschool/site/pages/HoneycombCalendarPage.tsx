"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock } from "lucide-react";
import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { SITE_CONTAINER, SITE_EASE } from "@/components/sections/website-demo/site-garden-theme";
import { SiteReveal } from "@/components/sections/website-demo/garden/SiteKit";
import { Bee } from "../motifs";
import { CALENDAR, type CalendarEvent, type CalendarKind } from "../pages-content";
import HoneycombPageHeader, { pageHeaderProps } from "./HoneycombPageHeader";

type DayKind = CalendarKind | "school";

/** The key colours of their printed calendar. */
const KIND_COLOR: Record<DayKind, string> = {
  firstLast: "#f2706d",
  school: "#fbdc6f",
  parentEd: "#5bbcbd",
  festival: "#c993e3",
  break: "#55c785",
};

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const isSchoolWeekday = (date: string) => {
  const day = utc(date).getUTCDay();
  return day >= 2 && day <= 4;
};
const fmt = (date: string, opts: Intl.DateTimeFormatOptions) => utc(date).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

function formatWhen(e: CalendarEvent) {
  if (!e.end) return fmt(e.start, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  return `${fmt(e.start, { weekday: "short", month: "short", day: "numeric" })} – ${fmt(e.end, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`;
}

const inRange = (date: string, e: CalendarEvent) => date >= e.start && date <= (e.end ?? e.start);

/** What colour a day is, and which important date it belongs to (if any). */
function classify(date: string): { kind: DayKind | null; eventIndex: number } {
  const single = CALENDAR.events.findIndex((e) => !e.end && e.start === date);
  if (single >= 0) return { kind: CALENDAR.events[single].kind, eventIndex: single };
  if (!isSchoolWeekday(date)) return { kind: null, eventIndex: -1 };
  const range = CALENDAR.events.findIndex((e) => e.end && inRange(date, e));
  if (range >= 0) return { kind: CALENDAR.events[range].kind, eventIndex: range };
  if (date >= CALENDAR.firstSchoolDay && date <= CALENDAR.lastSchoolDay) return { kind: "school", eventIndex: -1 };
  return { kind: null, eventIndex: -1 };
}

const DEFAULT_EVENT = CALENDAR.events.findIndex((e) => e.start === "2026-12-17");

/**
 * Their 2026–2027 calendar, rebuilt so it can be read and tapped: pick an important
 * date to see it on the year, tap a coloured day to see what it is, or filter by kind.
 */
export default function HoneycombCalendarPage({ api }: { api: WebsiteMainApi }) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(DEFAULT_EVENT);
  const [filter, setFilter] = useState<CalendarKind | null>(null);

  const months = useMemo(
    () =>
      CALENDAR.months.map(([y, m]) => {
        const lead = new Date(Date.UTC(y, m, 1)).getUTCDay();
        const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        const days = Array.from({ length: count }, (_, i) => {
          const date = iso(y, m, i + 1);
          return { date, day: i + 1, ...classify(date) };
        });
        return { key: `${y}-${m}`, label: MONTH_NAMES[m], year: y, lead, days };
      }),
    [],
  );

  const event = CALENDAR.events[selected];
  const visibleEvents = CALENDAR.events.map((e, i) => ({ e, i })).filter(({ e }) => !filter || e.kind === filter);

  return (
    <>
      <HoneycombPageHeader copy={CALENDAR.header} {...pageHeaderProps(api)} />
      <section className={`${SITE_CONTAINER} pb-20 pt-4 @3xl/site:pb-28`} aria-label="2026–2027 school calendar">
        {/* Key, which doubles as a filter */}
        <SiteReveal className="flex flex-wrap items-center gap-2">
          {CALENDAR.legend.map((item) => {
            const filterable = item.kind !== "school";
            const on = filter === item.kind;
            const dim = filter != null && !on;
            const swatch = <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-[var(--sf-ink)]" style={{ background: KIND_COLOR[item.kind] }} aria-hidden="true" />;
            return filterable ? (
              <button
                key={item.kind}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const next = on ? null : (item.kind as CalendarKind);
                  setFilter(next);
                  // Keep the card on a date the filter shows.
                  if (next && CALENDAR.events[selected]?.kind !== next) {
                    setSelected(CALENDAR.events.findIndex((e) => e.kind === next));
                  }
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[var(--sf-ink)] px-3.5 py-1.5 text-[13px] font-extrabold text-[var(--sf-ink)] transition-[opacity,background-color,box-shadow] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30 ${
                  on ? "bg-[var(--sf-butter)] shadow-[0_3px_0_0_var(--sf-ink)]" : "bg-white hover:bg-[var(--sf-accent-wash)]"
                } ${dim ? "opacity-60" : ""}`}
              >
                {swatch}
                {item.label}
              </button>
            ) : (
              <span key={item.kind} className={`inline-flex items-center gap-2 px-2 py-1.5 text-[13px] font-extrabold text-[var(--sf-soft)] ${dim ? "opacity-60" : ""}`}>
                {swatch}
                {item.label}
              </span>
            );
          })}
        </SiteReveal>

        <div className="mt-8 grid gap-8 @4xl/site:grid-cols-[minmax(0,1fr)_300px] @4xl/site:gap-8 @6xl/site:grid-cols-[minmax(0,1fr)_340px] @6xl/site:gap-10">
          {/* The year */}
          <ul className="grid grid-cols-2 gap-2.5 @xl/site:gap-4 @6xl/site:grid-cols-3">
            {months.map((month, mi) => (
              <SiteReveal as="li" key={month.key} delay={(mi % 3) * 0.05}>
                <div className="overflow-hidden rounded-[16px] border-2 border-[var(--sf-ink)] bg-white shadow-[0_3px_0_0_var(--sf-ink)] @xl/site:rounded-[20px] @xl/site:shadow-[0_4px_0_0_var(--sf-ink)]">
                  <p className="flex items-baseline justify-between bg-[var(--sf-forest)] px-2.5 py-1.5 text-[var(--sf-on-forest)] @xl/site:px-3.5 @xl/site:py-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] @xl/site:text-[13px] @xl/site:tracking-[0.16em]">{month.label}</span>
                    <span className="text-[11px] font-bold opacity-70">{month.year}</span>
                  </p>
                  <div className="grid grid-cols-7 gap-[2px] p-1.5 text-center @xl/site:gap-[3px] @xl/site:p-2.5">
                    {WEEKDAYS.map((d, i) => (
                      <span key={i} className="pb-1 text-[9px] font-extrabold text-[var(--sf-soft)] @xl/site:text-[10px]" aria-hidden="true">
                        {d}
                      </span>
                    ))}
                    {Array.from({ length: month.lead }, (_, i) => (
                      <span key={`lead-${i}`} aria-hidden="true" />
                    ))}
                    {month.days.map((d) => {
                      const isSelected = d.eventIndex >= 0 && d.eventIndex === selected && d.kind !== "school";
                      const faded = filter != null && d.kind !== filter;
                      const cell = `relative grid aspect-square place-items-center rounded-[4px] text-[10px] font-extrabold tabular-nums @xl/site:rounded-[6px] @xl/site:text-[11.5px] transition-[opacity,transform,box-shadow] duration-300`;
                      const style = d.kind ? { background: KIND_COLOR[d.kind], opacity: faded ? 0.25 : 1 } : undefined;
                      if (d.eventIndex < 0) {
                        return (
                          <span key={d.date} className={`${cell} ${d.kind ? "text-[var(--sf-ink)]" : "text-[var(--sf-ink)]/55"}`} style={style}>
                            {d.day}
                          </span>
                        );
                      }
                      return (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => setSelected(d.eventIndex)}
                          aria-label={`${fmt(d.date, { month: "long", day: "numeric" })}: ${CALENDAR.events[d.eventIndex].title}`}
                          aria-pressed={isSelected}
                          className={`${cell} cursor-pointer text-[var(--sf-ink)] hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-clay)] ${
                            isSelected ? "z-10 scale-110 shadow-[0_0_0_2px_var(--sf-ink)]" : ""
                          }`}
                          style={style}
                        >
                          {d.day}
                          {isSelected && !reduce && d.date === CALENDAR.events[selected].start ? (
                            <motion.span
                              className="pointer-events-none absolute -right-2.5 -top-3 w-4"
                              initial={{ opacity: 0, y: 6, rotate: -20 }}
                              animate={{ opacity: 1, y: 0, rotate: 8 }}
                              transition={{ type: "spring", stiffness: 260, damping: 14 }}
                              aria-hidden="true"
                            >
                              <Bee className="h-auto w-full" flutter={false} />
                            </motion.span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </SiteReveal>
            ))}
          </ul>

          {/* Important dates */}
          <div className="order-first flex flex-col gap-6 @4xl/site:order-none @4xl/site:sticky @4xl/site:top-[96px] @4xl/site:self-start">
            <div className="rounded-[24px] border-2 border-[var(--sf-ink)] p-5 shadow-[0_5px_0_0_var(--sf-ink)]" style={{ background: event ? KIND_COLOR[event.kind] : undefined }}>
              <AnimatePresence mode="wait" initial={false}>
                {event ? (
                  <motion.div
                    key={selected}
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: SITE_EASE }}
                    aria-live="polite"
                  >
                    <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--sf-ink)]/70">
                      {CALENDAR.legend.find((l) => l.kind === event.kind)?.label}
                    </p>
                    <p className="sf-display mt-2 text-[1.6rem] leading-[1.02] text-[var(--sf-ink)]">{event.title}</p>
                    <p className="mt-2 text-[14px] font-extrabold text-[var(--sf-ink)]/80">{formatWhen(event)}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="rounded-[24px] border-2 border-[var(--sf-ink)] bg-white p-2 shadow-[0_4px_0_0_var(--sf-ink)]">
              <p className="px-3 pb-1 pt-2 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-soft)]">Important dates</p>
              <ul className="max-h-[260px] overflow-y-auto overscroll-contain @4xl/site:max-h-[440px]">
                {visibleEvents.map(({ e, i }) => {
                  const on = i === selected;
                  return (
                    <li key={e.start + e.title}>
                      <button
                        type="button"
                        onClick={() => setSelected(i)}
                        aria-pressed={on}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30 ${
                          on ? "bg-[var(--sf-butter)]" : "hover:bg-[var(--sf-accent-wash)]"
                        }`}
                      >
                        <span className="h-3 w-3 shrink-0 rounded-[3px] border-2 border-[var(--sf-ink)]" style={{ background: KIND_COLOR[e.kind] }} aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-[12px] font-extrabold text-[var(--sf-soft)]">
                            {fmt(e.start, { month: "long", day: "numeric" })}
                            {e.end ? `–${fmt(e.end, { day: "numeric" })}` : ""}
                          </span>
                          <span className="block text-[14px] font-extrabold leading-snug text-[var(--sf-ink)]">{e.title}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-[24px] border-2 border-[var(--sf-ink)] bg-[var(--sf-forest)] p-5 text-[var(--sf-on-forest)] shadow-[0_5px_0_0_var(--sf-ink)]">
              <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[var(--sf-butter)]">
                <Clock className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                School schedule
              </p>
              <dl className="mt-3 space-y-2.5">
                {CALENDAR.schedule.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-3">
                    <dt className="text-[13px] font-bold text-[var(--sf-on-forest)]/75">{row.label}</dt>
                    <dd className="text-right text-[14px] font-extrabold">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
