import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { FeatureRole } from "@/lib/marketing/features/types";
import { ROLE_PICK_COUNT, ROLE_PICKS, pickRoleFeatures } from "./snapshot-about";

const ROLES: FeatureRole[] = ["admin", "family", "staff"];

describe("pickRoleFeatures", () => {
  for (const role of ROLES) {
    it(`gives ${role} ${ROLE_PICK_COUNT} distinct features, each with a line for that role`, () => {
      const { features } = pickRoleFeatures(role);
      assert.equal(features.length, ROLE_PICK_COUNT);
      assert.equal(new Set(features.map((p) => p.feature.slug)).size, ROLE_PICK_COUNT);
      for (const { feature, line } of features) {
        assert.ok(feature.roles.includes(role), `${feature.slug} serves ${role}`);
        assert.ok(line.trim().length > 0, `${feature.slug} has a ${role} line`);
      }
    });

    it(`uses the hand-picked ${role} features as written`, () => {
      assert.deepEqual(
        pickRoleFeatures(role).features.map((p) => p.feature.slug),
        ROLE_PICKS[role].slugs,
      );
    });

    it(`has a real ${role} screenshot on disk`, () => {
      const { shot } = pickRoleFeatures(role);
      assert.ok(shot, `${ROLE_PICKS[role].shot} is in FEATURE_SHOTS`);
      assert.equal(shot.platform, role === "admin" ? "web" : "mobile");
      assert.ok(existsSync(path.join(process.cwd(), "public", shot.src)), `${shot.src} exists`);
    });
  }
});
