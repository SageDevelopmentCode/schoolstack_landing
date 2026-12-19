import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import * as walkthroughs from "./walkthrough-placeholder";
import type { DemoWalkthroughStep } from "./walkthrough-placeholder";

const entries = Object.entries(walkthroughs).filter(
  (entry): entry is [string, DemoWalkthroughStep[]] =>
    entry[0].endsWith("WalkthroughPlaceholder") && Array.isArray(entry[1]),
);

describe("demo walkthroughs", () => {
  it("exports walkthroughs to check", () => {
    assert.ok(entries.length > 40, `expected every demo walkthrough, found ${entries.length}`);
  });

  for (const [name, steps] of entries) {
    it(`${name} shows the mobile app step right before the contact step`, () => {
      const mobile = steps.filter((step) => step.preview === "mobile");
      assert.equal(mobile.length, 1, "needs exactly one createMobileAppWalkthroughStep()");

      const mobileIndex = steps.indexOf(mobile[0]);
      const contactIndex = steps.findIndex((step) => step.preview === "contact");
      assert.equal(contactIndex, steps.length - 1, "contact should be the last step");
      assert.equal(mobileIndex, contactIndex - 1, "mobile step should sit just before contact");
    });

    it(`${name} has unique step ids`, () => {
      const ids = steps.map((step) => step.id);
      assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.join(", ")}`);
    });
  }
});

/** The standard 12 steps; `null` is the inquiry form, whose id varies by school. */
const STANDARD_STEP_IDS: (string | null)[] = [
  "discover",
  null,
  "view-lead",
  "send-application-link",
  "parent-enrollment",
  "parent-pays-tuition",
  "admin-tuition",
  "committees",
  "teacher-attendance",
  "teacher-messages",
  "mobile-app",
  "get-in-touch",
];

describe("standard demo walkthroughs", () => {
  // Rooted Meadows keeps its own custom walkthroughs.
  const standard = entries.filter(([name]) => !name.startsWith("rootedMeadows"));

  for (const [name, steps] of standard) {
    it(`${name} has the 12 standard steps in order`, () => {
      const ids = steps.map((step) => step.id);
      assert.equal(ids.length, STANDARD_STEP_IDS.length, ids.join(", "));
      STANDARD_STEP_IDS.forEach((expected, index) => {
        if (expected) assert.equal(ids[index], expected, `step ${index + 1}`);
      });
    });

    it(`${name} lets the visitor pay the enrollment fee`, () => {
      const enrollment = steps.find((step) => step.id === "parent-enrollment");
      assert.equal(enrollment?.interactivePayment, true);
    });
  }
});

/**
 * Product tours (DemoRoute mode "tour"): shared with a school, so no booking shortcuts; they may
 * end on one "Ready for next steps?" contact step, or (for a school we've met) one meeting recap.
 */
const tours = Object.entries(walkthroughs).filter(
  (entry): entry is [string, DemoWalkthroughStep[]] =>
    entry[0].endsWith("TourWalkthrough") && Array.isArray(entry[1]),
);

describe("demo product tours", () => {
  it("exports tours to check", () => {
    assert.ok(tours.length > 0);
  });

  for (const [name, steps] of tours) {
    it(`${name} has at most one contact or recap step, and only last`, () => {
      const closing = steps.flatMap((step, index) => (step.preview === "contact" || step.preview === "recap" ? [index] : []));
      assert.ok(closing.length <= 1, `${closing.length} contact or recap steps`);
      if (closing.length === 1) assert.equal(closing[0], steps.length - 1);
    });

    it(`${name} ends its tour on a phone step and every phone step has screenshots`, () => {
      const last = steps.at(-1)?.preview;
      const tourSteps = last === "contact" || last === "recap" ? steps.slice(0, -1) : steps;
      assert.equal(tourSteps.at(-1)?.preview, "phone");
      for (const step of steps.filter((s) => s.preview === "phone")) {
        assert.ok((step.phoneScreens?.length ?? 0) > 0, `${step.id} has no phoneScreens`);
        for (const screen of step.phoneScreens ?? []) {
          assert.ok(screen.src.startsWith("/images/"), `${step.id}: ${screen.src}`);
          assert.ok(screen.title && screen.alt, `${step.id}: ${screen.src} needs title and alt`);
        }
      }
    });

    it(`${name} has unique step ids`, () => {
      const ids = steps.map((step) => step.id);
      assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.join(", ")}`);
    });
  }
});

const words = (text: string) => text.trim().split(/\s+/).length;

describe("Honeycomb Cottage School tour", () => {
  const steps = walkthroughs.honeycombCottageSchoolTourWalkthrough;

  it("has 15 steps: the family, volunteering, teacher and admin apps, then next steps", () => {
    assert.equal(steps.length, 15);
    assert.deepEqual(
      [steps[14].id, steps[14].preview, steps[14].contactPanelVariant ?? "schedule"],
      ["get-in-touch", "contact", "schedule"],
    );
    assert.deepEqual(
      steps.slice(10, 14).map((step) => [step.id, step.preview, step.phoneApp]),
      [
        ["family-app", "phone", "parent"],
        ["volunteer-app", "phone", "parent"],
        ["teacher-app", "phone", "teacher"],
        ["admin-app", "phone", "admin"],
      ],
    );
    assert.equal(steps.filter((s) => s.preview === "phone").length, 4);
  });

  it("keeps store badges on the last step only", () => {
    assert.deepEqual(
      steps.filter((step) => step.phoneStoreBadges).map((step) => step.id),
      ["admin-app"],
    );
  });

  it("keeps step text short: one sentence of 16 words or fewer, no talking points", () => {
    for (const step of steps) {
      assert.equal(step.talkingPoint, undefined, `${step.id} has a talkingPoint`);
      assert.ok(words(step.description) <= 16, `${step.id}: ${words(step.description)} words`);
      assert.equal(step.description.match(/[.!?](\s|$)/g)?.length ?? 0, 1, `${step.id}: one sentence`);
    }
  });

  it("keeps every screenshot on disk, once", () => {
    const srcs = new Set<string>();
    for (const step of steps.filter((s) => s.preview === "phone")) {
      for (const screen of step.phoneScreens ?? []) {
        assert.ok(fs.existsSync(path.join(process.cwd(), "public", screen.src)), `missing ${screen.src}`);
        assert.ok(!srcs.has(screen.src), `${screen.src} is used twice`);
        srcs.add(screen.src);
      }
    }
  });
});
