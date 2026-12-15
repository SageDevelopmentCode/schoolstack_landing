import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { DEFAULT_FEATURES } from "@/lib/organization-settings/catalog";
import {
  allHelpGuideTemplates,
  buildAdminDocumentationGuides,
  groupAdminDocumentationByCategory,
} from "./admin-documentation";
import { CATEGORY_ICON_SLUGS } from "./admin-documentation-category-visual";
import { searchAdminDocumentationGuides } from "./admin-documentation-search";
import { HELP_SHOTS } from "./help-center/shots";
import { MOBILE_HELP_TOPICS, WEB_HELP_TOPICS } from "./help-center/types";

const SLUG = "school";

describe("buildAdminDocumentationGuides", () => {
  it("keeps the setup guide for a custom plan", () => {
    const guides = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom");
    assert.ok(guides.some((guide) => guide.id === "complete-setup-checklist"));
    assert.ok(guides.some((guide) => guide.id === "create-programs"));
  });

  it("drops the setup guide on the free plan (no Setup progress card there) but keeps open screens", () => {
    const guides = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "free");
    assert.equal(
      guides.some((guide) => guide.id === "complete-setup-checklist"),
      false,
    );
    assert.ok(guides.some((guide) => guide.id === "create-programs"));
  });

  it("hides guides for screens a free school can't open", () => {
    const guides = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "free");
    const ids = new Set(guides.map((guide) => guide.id));
    for (const locked of [
      "connect-stripe",
      "setup-tuition-rate-plan",
      "set-shadow-day-availability",
    ]) {
      assert.equal(ids.has(locked), false, `${locked} should be hidden on the free plan`);
    }
    // Paid plans see them.
    const paid = new Set(
      buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom").map((guide) => guide.id),
    );
    for (const id of ["connect-stripe", "setup-tuition-rate-plan", "set-shadow-day-availability"]) {
      assert.ok(paid.has(id), `${id} should show on a paid plan`);
    }
  });

  it("hides Friday Branch guides while Friday Branch is off", () => {
    const guides = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom");
    assert.equal(
      guides.some((guide) => guide.id.includes("friday-branch")),
      false,
    );
  });

  it("groups each platform in its own topic order", () => {
    const web = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "web");
    const mobile = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "mobile");
    assert.deepEqual(
      groupAdminDocumentationByCategory(web).map((group) => group.category),
      WEB_HELP_TOPICS.filter((topic) => web.some((guide) => guide.category === topic)),
    );
    assert.deepEqual(
      groupAdminDocumentationByCategory(mobile).map((group) => group.category),
      MOBILE_HELP_TOPICS.filter((topic) => mobile.some((guide) => guide.category === topic)),
    );
  });

  it("filters by platform", () => {
    const web = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "web");
    const mobile = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "mobile");
    assert.ok(web.length > 0 && mobile.length > 0);
    assert.ok(web.every((guide) => guide.platform === "web"));
    assert.ok(mobile.every((guide) => guide.platform === "mobile"));
  });

  it("links web steps into this school's admin, never to the retired ?flow= builder links", () => {
    const guides = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "web");
    for (const guide of guides) {
      for (const step of guide.steps) {
        if (!step.action || step.action.external) continue;
        assert.ok(
          step.action.href.startsWith(`/school/${SLUG}/admin/`),
          `${guide.id}: ${step.action.href}`,
        );
        assert.equal(/[?&]flow=/.test(step.action.href), false, `${guide.id}: ${step.action.href}`);
      }
    }
  });
});

describe("help center catalogue", () => {
  const templates = allHelpGuideTemplates();

  it("has unique guide ids across web and mobile", () => {
    const seen = new Set<string>();
    for (const guide of templates) {
      assert.equal(seen.has(guide.id), false, `duplicate guide id ${guide.id}`);
      seen.add(guide.id);
    }
  });

  it("puts every guide in a known topic for its platform, and every topic has an icon", () => {
    for (const guide of templates) {
      const topics: readonly string[] =
        guide.platform === "web" ? WEB_HELP_TOPICS : MOBILE_HELP_TOPICS;
      assert.ok(topics.includes(guide.topic), `${guide.id}: unknown topic ${guide.topic}`);
    }
    for (const topic of [...WEB_HELP_TOPICS, ...MOBILE_HELP_TOPICS]) {
      assert.ok(CATEGORY_ICON_SLUGS[topic.toLowerCase()], `no icon for topic ${topic}`);
    }
  });

  it("resolves every step screenshot to a manifest entry on the same platform", () => {
    for (const guide of templates) {
      for (const step of guide.steps) {
        if (!step.shot) continue;
        const shot = HELP_SHOTS.get(step.shot);
        assert.ok(shot, `${guide.id}: screenshot ${step.shot} is not in the manifest`);
        assert.equal(shot.platform, guide.platform, `${guide.id}: ${step.shot} is a ${shot.platform} shot`);
      }
    }
  });

  it("has an image file with alt text for every manifest entry", () => {
    for (const shot of HELP_SHOTS.values()) {
      const file = path.join(process.cwd(), "public", shot.src);
      assert.ok(fs.existsSync(file), `missing ${shot.src}`);
      assert.ok(shot.alt.trim().length > 20, `${shot.id}: alt text too short`);
      assert.ok(shot.width > 0 && shot.height > 0, `${shot.id}: no size`);
    }
  });
});

describe("searchAdminDocumentationGuides", () => {
  const web = buildAdminDocumentationGuides(SLUG, DEFAULT_FEATURES, "custom", "web");

  it("matches whole words, guides about the topic first", () => {
    const results = searchAdminDocumentationGuides(web, "observation");
    assert.ok(results.length > 0 && results.length < web.length / 3, `${results.length} results`);
    const ids = results.map((guide) => guide.id);
    assert.ok(ids.includes("observation-days-no-open-days"));
    assert.ok(ids.includes("set-shadow-day-availability"));
    // A guide titled with the word outranks one that only mentions it.
    const invoice = searchAdminDocumentationGuides(web, "invoice");
    const firstUntitled = invoice.findIndex((guide) => !/\binvoices?\b/i.test(guide.title));
    const lastTitled = invoice.map((guide) => /\binvoices?\b/i.test(guide.title)).lastIndexOf(true);
    assert.ok(/\binvoice\b/i.test(invoice[0].title), invoice[0].id);
    assert.ok(firstUntitled === -1 || lastTitled < firstUntitled, "titled guides first");
    assert.ok(invoice.some((guide) => guide.id === "send-tuition-invoice"));
    assert.ok(invoice.some((guide) => guide.id === "create-custom-invoice"));
  });

  it("needs every word of a multi-word query", () => {
    const results = searchAdminDocumentationGuides(web, "tuition invoice");
    assert.ok(results.length > 0);
    for (const guide of results) {
      const text = JSON.stringify(guide).toLowerCase();
      assert.ok(text.includes("tuition") && text.includes("invoice"), guide.id);
    }
  });

  it("still finds a guide with a typo, and nothing for gibberish", () => {
    assert.ok(searchAdminDocumentationGuides(web, "newsleter").length > 0);
    assert.equal(searchAdminDocumentationGuides(web, "zzzz-nothing").length, 0);
  });
});
