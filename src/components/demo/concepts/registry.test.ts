import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { DEMO_ROUTES } from "../../../data/school-demos/demo-routes";
import type { DemoConceptId } from "../../../data/school-demos/walkthroughs/shared";
import { CONCEPT_REGISTRY, conceptKey, getConceptLoader } from "./registry";

/** Every concept id in the `DemoConceptId` union (keep in step with walkthroughs/shared.ts). */
const CONCEPT_IDS: DemoConceptId[] = [
  "sponsor-tuition-admin",
  "sponsor-tuition-parent",
  "fundraiser-events",
  "learning-profile",
  "homeschool-records",
  "skills-tracker",
  "student-summary",
  "education-plan",
  "impact-dashboard",
  "mass-text",
];

const ROOT = path.resolve(__dirname, "../../../..");

/** The file a registry loader imports, read from its source (loaders aren't run in node). */
function importedFile(key: string): string {
  const source = CONCEPT_REGISTRY[key].toString();
  const match = source.match(/@\/(components\/demo\/concepts\/[^"'`]+)/);
  assert.ok(match, `${key}: loader should import a module under @/components/demo/concepts/`);
  return path.join(ROOT, "src", `${match[1]}.tsx`);
}

describe("demo concept registry", () => {
  it("covers every Micah's Mission concept", () => {
    for (const id of CONCEPT_IDS) {
      assert.ok(getConceptLoader("micahs-mission-school", id), `missing ${conceptKey("micahs-mission-school", id)}`);
    }
  });

  for (const key of Object.keys(CONCEPT_REGISTRY)) {
    it(`${key} resolves to a concept file`, () => {
      const [slug, id] = key.split(":");
      assert.ok(slug && id, `${key}: key should be "<slug>:<conceptId>"`);
      assert.ok(CONCEPT_IDS.includes(id as DemoConceptId), `${key}: "${id}" isn't a DemoConceptId`);
      const file = importedFile(key);
      assert.ok(fs.existsSync(file), `${key}: ${path.relative(ROOT, file)} doesn't exist`);
      assert.match(fs.readFileSync(file, "utf8"), /export default function/, `${key}: needs a default export`);
    });
  }

  it("returns null for unknown concepts", () => {
    assert.equal(getConceptLoader("micahs-mission-school", undefined), null);
    assert.equal(getConceptLoader("no-such-school", "learning-profile"), null);
    assert.equal(getConceptLoader("micahs-mission-school", "constructor" as DemoConceptId), null);
  });

  it("the Micah's Mission tour runs the skills concepts in order", () => {
    const tour = Object.values(DEMO_ROUTES).find((demo) => demo.steps.some((step) => step.id === "skills-tracker"));
    assert.ok(tour, "no demo route has the skills-tracker step");
    const ids = tour.steps.map((step) => step.id);
    assert.equal(ids.length, 24);
    const order = ["learning-profile", "skills-tracker", "student-summary", "education-plan", "teacher-hours"];
    const at = ids.indexOf(order[0]);
    assert.deepEqual(ids.slice(at, at + order.length), order);
    assert.equal(ids[ids.indexOf("fundraiser-events") + 1], "impact-dashboard");
    const roles = Object.fromEntries(tour.steps.filter((s) => s.preview === "concept").map((s) => [s.id, s.conceptRole]));
    assert.equal(roles["skills-tracker"], "teacher");
    assert.equal(roles["student-summary"], "admin");
    assert.equal(roles["education-plan"], "admin");
    assert.equal(roles["impact-dashboard"], "admin");
    assert.equal(ids[ids.indexOf("teacher-messages") + 1], "mass-text");
    assert.equal(roles["mass-text"], "admin");
    // We've met Dr. Em, so the tour ends on her meeting recap, not a booking step.
    assert.equal(ids.at(-1), "meeting-recap");
    assert.equal(tour.steps.at(-1)?.preview, "recap");
    assert.ok(!tour.steps.some((step) => step.preview === "contact"), "no contact step");
  });

  for (const [route, demo] of Object.entries(DEMO_ROUTES)) {
    const conceptSteps = demo.steps.filter((step) => step.preview === "concept");
    if (conceptSteps.length === 0) continue;
    it(`${route}: every concept step has a registered concept`, () => {
      for (const step of conceptSteps) {
        assert.ok(step.concept, `${step.id}: preview "concept" needs a concept id`);
        assert.ok(step.conceptRole, `${step.id}: preview "concept" needs a conceptRole`);
        assert.ok(
          getConceptLoader(demo.config.slug, step.concept),
          `${step.id}: ${conceptKey(demo.config.slug, step.concept)} isn't in the concept registry`,
        );
      }
    });
  }
});
