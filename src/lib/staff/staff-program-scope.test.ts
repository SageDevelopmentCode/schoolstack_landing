import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_FEATURES } from "@/lib/organization-settings/catalog";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { parseStaffProgramAccess, StaffMemberError } from "./staff-members";
import { staffProgramAccessLabel } from "./staff-display";
import {
  combineStaffProgramScopes,
  eventAudienceForStaffScope,
  isProgramInStaffScope,
  resolveScopedTeacherFeatures,
  scopedProgramIds,
  staffProgramScopeFromRow,
  WHOLE_SCHOOL_SCOPE,
  type StaffProgramScope,
} from "./staff-program-scope";

const selected = (...programIds: string[]): StaffProgramScope => ({ mode: "selected", programIds });

describe("staffProgramScopeFromRow", () => {
  it("is the whole school by default", () => {
    assert.deepEqual(staffProgramScopeFromRow({}), WHOLE_SCHOOL_SCOPE);
    assert.deepEqual(staffProgramScopeFromRow({ program_access: "all" }), WHOLE_SCHOOL_SCOPE);
  });

  it("reads the chosen programs", () => {
    assert.deepEqual(
      staffProgramScopeFromRow({
        program_access: "selected",
        staff_program_access: [{ program_id: "a" }, { program_id: "b" }],
      }),
      selected("a", "b"),
    );
  });

  it("stays limited when every chosen program was deleted", () => {
    const scope = staffProgramScopeFromRow({ program_access: "selected", staff_program_access: [] });
    assert.deepEqual(scope, selected());
    assert.deepEqual(scopedProgramIds(scope), []);
  });

  it("treats an unknown mode as limited", () => {
    assert.equal(staffProgramScopeFromRow({ program_access: "other" }).mode, "selected");
  });
});

describe("combineStaffProgramScopes", () => {
  it("joins the programs of linked staff logins", () => {
    assert.deepEqual(
      combineStaffProgramScopes([
        { role: "teacher", scope: selected("a") },
        { role: "staff", scope: selected("a", "b") },
        { role: "parent", scope: WHOLE_SCHOOL_SCOPE },
      ]),
      selected("a", "b"),
    );
  });

  it("is the whole school when one staff login is", () => {
    assert.deepEqual(
      combineStaffProgramScopes([
        { role: "teacher", scope: selected("a") },
        { role: "staff", scope: WHOLE_SCHOOL_SCOPE },
      ]),
      WHOLE_SCHOOL_SCOPE,
    );
  });

  it("never limits a school admin", () => {
    for (const role of ["owner", "admin"]) {
      assert.deepEqual(
        combineStaffProgramScopes([
          { role: "teacher", scope: selected("a") },
          { role, scope: selected("a") },
        ]),
        WHOLE_SCHOOL_SCOPE,
      );
    }
  });
});

describe("scope checks", () => {
  it("keeps rows with no program in every scope", () => {
    assert.equal(isProgramInStaffScope(selected("a"), null), true);
    assert.equal(isProgramInStaffScope(selected("a"), "a"), true);
    assert.equal(isProgramInStaffScope(selected("a"), "b"), false);
    assert.equal(isProgramInStaffScope(selected(), "b"), false);
  });

  it("maps to a calendar audience", () => {
    assert.deepEqual(eventAudienceForStaffScope(WHOLE_SCHOOL_SCOPE), { mode: "all" });
    assert.deepEqual(eventAudienceForStaffScope(selected("a")), { mode: "programs", programIds: ["a"] });
  });
});

describe("resolveScopedTeacherFeatures", () => {
  const features = {
    ...DEFAULT_FEATURES,
    teacher: { ...DEFAULT_FEATURES.teacher, attendance: true },
    parent: { ...DEFAULT_FEATURES.parent, attendance: true },
  } as OrganizationFeatures;

  const adminWithPrograms = (rows: unknown[]) => {
    const query = {
      select: () => query,
      eq: () => query,
      in: async () => ({ data: rows, error: null }),
    };
    return { from: () => query } as unknown as SupabaseClient;
  };
  const unused = {
    from() {
      throw new Error("should not query");
    },
  } as unknown as SupabaseClient;

  it("leaves whole-school staff alone without a query", async () => {
    assert.equal(await resolveScopedTeacherFeatures(unused, "org", features, WHOLE_SCHOOL_SCOPE), features);
  });

  it("keeps attendance when a program takes it", async () => {
    const admin = adminWithPrograms([{ id: "a", parent_portal_settings: {} }]);
    const result = await resolveScopedTeacherFeatures(admin, "org", features, selected("a"));
    assert.equal(result.teacher.attendance, true);
  });

  it("hides attendance when none of the programs take it", async () => {
    const admin = adminWithPrograms([
      { id: "a", parent_portal_settings: { mode: "isolated", features: { attendance: false } } },
    ]);
    const result = await resolveScopedTeacherFeatures(admin, "org", features, selected("a"));
    assert.equal(result.teacher.attendance, false);
    assert.equal(result.teacher.my_students, features.teacher.my_students);
    assert.equal(features.teacher.attendance, true);
  });

  it("hides attendance when no programs are left", async () => {
    const result = await resolveScopedTeacherFeatures(unused, "org", features, selected());
    assert.equal(result.teacher.attendance, false);
  });
});

describe("parseStaffProgramAccess", () => {
  it("ignores requests that don't mention it", () => {
    assert.equal(parseStaffProgramAccess({ programIds: ["a"] }), undefined);
  });

  it("drops the programs when the whole school is chosen", () => {
    assert.deepEqual(parseStaffProgramAccess({ programAccess: "all", programIds: ["a"] }), {
      programAccess: "all",
      programIds: [],
    });
  });

  it("needs a known mode and at least one program", () => {
    for (const body of [
      { programAccess: "selected" },
      { programAccess: "selected", programIds: [] },
      { programAccess: "selected", programIds: [3] },
      { programAccess: "none" },
      { programAccess: null },
    ]) {
      assert.throws(() => parseStaffProgramAccess(body), StaffMemberError);
    }
  });
});

describe("staffProgramAccessLabel", () => {
  const programs = [
    { id: "a", name: "Kindergarten Co-op" },
    { id: "b", name: "Grades" },
  ];
  it("names one program and counts several", () => {
    assert.equal(staffProgramAccessLabel({ programAccess: "all" }, programs), null);
    assert.equal(staffProgramAccessLabel({}, programs), null);
    assert.equal(
      staffProgramAccessLabel({ programAccess: "selected", programIds: ["a"] }, programs),
      "Kindergarten Co-op only",
    );
    assert.equal(
      staffProgramAccessLabel({ programAccess: "selected", programIds: ["a", "b"] }, programs),
      "2 programs only",
    );
    assert.equal(staffProgramAccessLabel({ programAccess: "selected", programIds: [] }, programs), "No programs");
  });
});
