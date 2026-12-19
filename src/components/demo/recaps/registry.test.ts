import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { DEMO_ROUTES } from "../../../data/school-demos/demo-routes";
import { RECAP_PAGES } from "./pages";
import { RECAP_PDFS, RECAP_REGISTRY, getRecapLoader, getRecapPdf } from "./registry";

const ROOT = path.resolve(__dirname, "../../../..");

/** The file a registry loader imports, read from its source (loaders aren't run in node). */
function importedFile(slug: string): string {
  const match = RECAP_REGISTRY[slug].toString().match(/@\/(components\/demo\/recaps\/[^"'`]+)/);
  assert.ok(match, `${slug}: loader should import a module under @/components/demo/recaps/`);
  return path.join(ROOT, "src", `${match[1]}.tsx`);
}

describe("demo recap registry", () => {
  for (const slug of Object.keys(RECAP_REGISTRY)) {
    it(`${slug} resolves to a recap file with a default export`, () => {
      const file = importedFile(slug);
      assert.ok(fs.existsSync(file), `${path.relative(ROOT, file)} doesn't exist`);
      assert.match(fs.readFileSync(file, "utf8"), /export default function/);
    });
  }

  it("returns null for schools without a recap", () => {
    assert.equal(getRecapLoader("no-such-school"), null);
    assert.equal(getRecapLoader("constructor"), null);
    assert.equal(getRecapPdf("constructor"), null);
  });

  it("every recap has a print page, and the print pages match the registry", () => {
    assert.deepEqual(Object.keys(RECAP_PAGES).sort(), Object.keys(RECAP_REGISTRY).sort());
  });

  for (const [slug, pdf] of Object.entries(RECAP_PDFS)) {
    it(`${slug}: its exported PDF is in public/ (npm run export:recap-pdf)`, () => {
      assert.ok(RECAP_REGISTRY[slug], `${slug} has a PDF but no recap`);
      const file = path.join(ROOT, "public", pdf.href);
      assert.ok(fs.existsSync(file), `${path.relative(ROOT, file)} doesn't exist`);
      assert.equal(fs.readFileSync(file).subarray(0, 5).toString(), "%PDF-");
    });
  }

  for (const [route, demo] of Object.entries(DEMO_ROUTES)) {
    if (!demo.steps.some((step) => step.preview === "recap")) continue;
    it(`${route}: its recap step has a registered recap`, () => {
      assert.ok(getRecapLoader(demo.config.slug), `${demo.config.slug} isn't in the recap registry`);
    });
  }
});
