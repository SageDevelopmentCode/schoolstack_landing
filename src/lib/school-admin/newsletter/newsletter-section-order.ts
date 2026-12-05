import type { NewsletterEdition, NewsletterSectionKey } from "./newsletter-types";

/*
 * Reading order of the newsletter body (everything below the cover). The order
 * is stored as `sectionOrder` on the edition (and copied to the school template
 * so next week starts the same way). Absent = the default order: story
 * sections in `storyBlocks` order, then class updates, dates, reminders, photos.
 */

const FIXED_SECTION_KEYS: NewsletterSectionKey[] = ["teachers", "events", "reminders", "photos"];

type OrderSource = Pick<NewsletterEdition, "storyBlocks" | "sectionOrder">;

/** Every body section (enabled or not) in the default order. */
export function defaultSectionKeys(edition: Pick<NewsletterEdition, "storyBlocks">): NewsletterSectionKey[] {
  const stories = edition.storyBlocks
    .filter((block) => block.kind !== "welcome")
    .map((block) => `story:${block.id}` as NewsletterSectionKey);
  return [...stories, ...FIXED_SECTION_KEYS];
}

/**
 * Every body section (enabled or not) in reading order. Saved keys that no
 * longer exist are dropped; sections missing from the saved order (e.g. a new
 * custom section) go right after the section that precedes them by default.
 */
export function orderedSectionKeys(edition: OrderSource): NewsletterSectionKey[] {
  const defaults = defaultSectionKeys(edition);
  const saved = edition.sectionOrder;
  if (!saved?.length) return defaults;

  const known = new Set(defaults);
  const out: NewsletterSectionKey[] = [];
  const seen = new Set<NewsletterSectionKey>();
  for (const key of saved) {
    if (known.has(key) && !seen.has(key)) {
      out.push(key);
      seen.add(key);
    }
  }
  defaults.forEach((key, index) => {
    if (seen.has(key)) return;
    const before = index > 0 ? defaults[index - 1] : null;
    const at = before ? out.indexOf(before) + 1 : 0;
    out.splice(at, 0, key);
    seen.add(key);
  });
  return out;
}

/**
 * Apply a new order for the visible sections only: hidden (turned off)
 * sections keep their slots, and the visible ones fill the slots they held,
 * in the new sequence.
 */
export function reorderVisibleSections(
  edition: OrderSource,
  visibleInNewOrder: NewsletterSectionKey[],
): NewsletterSectionKey[] {
  const full = orderedSectionKeys(edition);
  const visible = new Set(visibleInNewOrder);
  const queue = visibleInNewOrder.filter((key) => full.includes(key));
  if (queue.length !== visible.size) return full;
  let next = 0;
  return full.map((key) => (visible.has(key) ? queue[next++] : key));
}

/** Swap a visible section with its visible neighbour above or below. */
export function moveVisibleSection(
  edition: OrderSource,
  visibleKeys: NewsletterSectionKey[],
  key: NewsletterSectionKey,
  direction: "up" | "down",
): NewsletterSectionKey[] | null {
  const index = visibleKeys.indexOf(key);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= visibleKeys.length) return null;
  const nextVisible = [...visibleKeys];
  [nextVisible[index], nextVisible[target]] = [nextVisible[target], nextVisible[index]];
  return reorderVisibleSections(edition, nextVisible);
}
