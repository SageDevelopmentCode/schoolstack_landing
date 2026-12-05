import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildNewsletterArticleHtml } from "./newsletter-render";
import { newsletterOutline } from "./newsletter-readiness";
import { createBlankEdition } from "./newsletter-sample";
import {
  defaultSectionKeys,
  moveVisibleSection,
  orderedSectionKeys,
  reorderVisibleSections,
} from "./newsletter-section-order";
import { applyTemplateToEdition, createEditionFromTemplate, defaultSchoolTemplate, templateFromEdition } from "./newsletter-template";
import type { NewsletterEdition, NewsletterSchoolMeta, NewsletterSectionKey } from "./newsletter-types";

const school: NewsletterSchoolMeta = { name: "Rooted Meadows", signature: "Warmly", primary: "#6B4E8F" };

function edition(): NewsletterEdition {
  return createBlankEdition(defaultSchoolTemplate());
}

describe("orderedSectionKeys", () => {
  it("defaults to story sections (minus the welcome) then the fixed sections", () => {
    const e = edition();
    assert.deepEqual(orderedSectionKeys(e), [
      "story:learning",
      "story:moment",
      "story:next",
      "story:family",
      "story:quote",
      "teachers",
      "events",
      "reminders",
      "photos",
    ]);
    assert.deepEqual(orderedSectionKeys(e), defaultSectionKeys(e));
  });

  it("follows the saved order, drops stale keys and slots new sections after their default neighbour", () => {
    const e = edition();
    e.sectionOrder = ["photos", "story:gone", "story:moment", "story:learning", "teachers", "events", "reminders", "story:next", "story:family", "story:quote"];
    e.storyBlocks.push({ id: "c1", kind: "custom", heading: "Garden", prompt: "Garden", enabled: true, value: "" });
    assert.deepEqual(orderedSectionKeys(e), [
      "photos",
      "story:moment",
      "story:learning",
      "teachers",
      "events",
      "reminders",
      "story:next",
      "story:family",
      "story:quote",
      "story:c1",
    ]);
  });
});

describe("reorderVisibleSections", () => {
  it("keeps hidden sections in their slots", () => {
    const e = edition(); // story:quote is off by default
    const visible: NewsletterSectionKey[] = ["photos", "story:learning", "story:moment", "story:next", "story:family", "teachers", "events", "reminders"];
    assert.deepEqual(reorderVisibleSections(e, visible), [
      "photos",
      "story:learning",
      "story:moment",
      "story:next",
      "story:quote",
      "story:family",
      "teachers",
      "events",
      "reminders",
    ]);
  });

  it("ignores a visible list that doesn't match the edition", () => {
    const e = edition();
    assert.deepEqual(reorderVisibleSections(e, ["story:nope"]), orderedSectionKeys(e));
  });
});

describe("moveVisibleSection", () => {
  const visible: NewsletterSectionKey[] = ["story:learning", "teachers", "photos"];
  it("swaps with the visible neighbour", () => {
    const e = edition();
    const order = moveVisibleSection(e, visible, "photos", "up");
    assert.ok(order);
    assert.ok(order.indexOf("photos") < order.indexOf("teachers"));
  });
  it("returns null at the edges", () => {
    const e = edition();
    assert.equal(moveVisibleSection(e, visible, "story:learning", "up"), null);
    assert.equal(moveVisibleSection(e, visible, "photos", "down"), null);
  });
});

describe("section order in the newsletter", () => {
  it("renders and outlines sections in the saved order", () => {
    const e = edition();
    e.storyBlocks = e.storyBlocks.map((b) => (b.kind === "learning" ? { ...b, value: "We explored seeds." } : b));
    e.reminders = [{ id: "r1", text: "Bring boots", keep: false }];
    e.sectionOrder = reorderVisibleSections(e, ["reminders", "story:learning"]);

    const html = buildNewsletterArticleHtml(e, school);
    assert.ok(html.indexOf("Bring boots") < html.indexOf("We explored seeds."));

    const regions = newsletterOutline(e, defaultSchoolTemplate(), []).map((row) => row.region);
    assert.equal(regions[0], "cover");
    assert.ok(regions.indexOf("reminders") < regions.indexOf("story:learning"));
  });

  it("carries the order to the school template and the next edition", () => {
    const e = edition();
    e.sectionOrder = ["photos", ...defaultSectionKeys(e).filter((k) => k !== "photos")];
    const template = templateFromEdition(e, defaultSchoolTemplate());
    assert.deepEqual(template.sectionOrder, e.sectionOrder);
    assert.deepEqual(createEditionFromTemplate(template).sectionOrder, e.sectionOrder);
    assert.deepEqual(applyTemplateToEdition(template, edition()).sectionOrder, e.sectionOrder);
  });
});
