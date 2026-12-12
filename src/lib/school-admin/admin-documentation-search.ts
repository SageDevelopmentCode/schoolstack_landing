import fuzzysort from "fuzzysort";
import type { AdminDocGuide } from "./admin-documentation";

type PreparedGuide = {
  guide: AdminDocGuide;
  /** Title, summary, topic and keywords: what a guide is about. */
  about: string;
  /** Step titles and descriptions: what it mentions along the way. */
  steps: string;
};

function prepare(guide: AdminDocGuide): PreparedGuide {
  return {
    guide,
    about: [guide.title, guide.summary, guide.category, guide.keywords.join(" ")].join(" ").toLowerCase(),
    steps: guide.steps.map((step) => `${step.title} ${step.description}`).join(" ").toLowerCase(),
  };
}

/**
 * Guides whose text contains every word of the query, guides *about* it first
 * (title, summary, keywords), then ones that only mention it in a step. When no
 * guide has every word, falls back to a strict fuzzy match on titles and
 * keywords so a typo ("obsevation") still finds something.
 */
export function searchAdminDocumentationGuides(
  guides: AdminDocGuide[],
  query: string,
): AdminDocGuide[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return guides;
  }

  const words = trimmed.split(/\s+/);
  const prepared = guides.map(prepare);

  const ranked = prepared
    .map((item, index) => {
      let score = 0;
      for (const word of words) {
        if (item.guide.title.toLowerCase().includes(word)) score += 4;
        else if (item.about.includes(word)) score += 2;
        else if (item.steps.includes(word)) score += 1;
        else return null;
      }
      return { item, index, score };
    })
    .filter((hit): hit is { item: PreparedGuide; index: number; score: number } => hit !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  if (ranked.length > 0) {
    return ranked.map((hit) => hit.item.guide);
  }

  // Scores run 0–1; 0.25 keeps one- or two-letter typos and drops letters scattered across a long title.
  return fuzzysort
    .go(trimmed, guides, { keys: ["title", (guide) => guide.keywords.join(" ")], threshold: 0.25 })
    .map((result) => result.obj);
}
