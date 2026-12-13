import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMPARE_SCORECARD, SCORECARD_COLUMNS, SCORECARD_STRENGTHS } from "./compare-scorecard";
import { COMPARE_RIVAL_IDS, rivalComparison } from "./compare";
import { FEATURES } from "./features";
import { FEATURE_PAGE_RIVALS, RIVALS } from "./features/rivals";

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
/** Help centers a company runs on a hosted service, under its own name. */
const OWN_HOSTED_HELP: Record<string, string> = {
  "transparent-classroom.helpscoutdocs.com": "transparentclassroom.com",
  "gradelink.freshdesk.com": "gradelink.com",
};
const ownerOf = (url: string) => OWN_HOSTED_HELP[new URL(url).hostname] ?? hostOf(url);

describe("compare scorecard", () => {
  it("has MudKitchen and every rival as a column", () => {
    assert.equal(SCORECARD_COLUMNS[0].id, "mudkitchen");
    assert.deepEqual(new Set(SCORECARD_COLUMNS.slice(1).map((c) => c.id)), new Set(RIVALS.map((r) => r.id)));
  });

  it("fills every cell with a value and a mark", () => {
    for (const row of COMPARE_SCORECARD) {
      for (const col of SCORECARD_COLUMNS) {
        const cell = row.cells[col.id];
        assert.ok(cell?.value.trim(), `${row.label} / ${col.id}`);
        assert.ok(cell.mark, `${row.label} / ${col.id} needs a mark`);
      }
    }
  });

  it("sources every claim about another company from that company's own site", () => {
    for (const row of COMPARE_SCORECARD) {
      for (const col of SCORECARD_COLUMNS.slice(1)) {
        const cell = row.cells[col.id];
        assert.ok(cell.source, `${row.label} / ${col.id} needs a source`);
        const rival = RIVALS.find((r) => r.id === col.id)!;
        assert.equal(ownerOf(cell.source.url), hostOf(rival.url), `${row.label} / ${col.id}: ${cell.source.url}`);
      }
    }
    for (const s of SCORECARD_STRENGTHS) {
      const rival = RIVALS.find((r) => r.name === s.vendor);
      assert.ok(rival, s.vendor);
      assert.equal(ownerOf(s.source.url), hostOf(rival.url), s.vendor);
    }
  });

  it("is honest: MudKitchen loses at least one row", () => {
    assert.ok(COMPARE_SCORECARD.some((row) => row.cells.mudkitchen.mark === "no"));
  });
});

describe("rival comparisons", () => {
  it("gives every feature comparison row a cell for every rival", () => {
    for (const page of FEATURES) {
      for (const row of page.comparison) {
        for (const rival of RIVALS) {
          const cell = row.rivals[rival.id];
          assert.ok(cell?.value.trim(), `${page.slug} / ${row.label} / ${rival.id}`);
          assert.ok(cell.source?.label.trim(), `${page.slug} / ${row.label} / ${rival.id} needs a source`);
          assert.ok(cell.source?.url.trim(), `${page.slug} / ${row.label} / ${rival.id} needs a source`);
        }
      }
    }
  });

  it("has a compare page for every rival, and feature pages keep three columns", () => {
    assert.deepEqual([...COMPARE_RIVAL_IDS].sort(), RIVALS.map((r) => r.id).sort());
    assert.equal(FEATURE_PAGE_RIVALS.length, 3);
    for (const id of COMPARE_RIVAL_IDS) assert.ok(rivalComparison(id).sections.length > 0, id);
  });
});
