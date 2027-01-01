import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_FEATURES } from "@/lib/organization-settings/catalog";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { POSTGREST_DEFAULT_MAX_ROWS } from "@/lib/supabase/fetch-all-rows";
import { parseStaffProgramAccess, StaffMemberError } from "./staff-members";
import { staffProgramAccessLabel } from "./staff-display";
import {
  combineStaffProgramScopes,
  eventAudienceForStaffScope,
  isProgramInStaffScope,
  loadStaffScopedLearners,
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

describe("loadStaffScopedLearners", () => {
  type EnrollmentRow = {
    id: string;
    student_id: string;
    students: { family_id: string; families: { name: string } };
  };

  /** One enrollment per learner, `learnersEach` to a family, in no useful order. */
  const enrollmentsFor = (familyIds: string[], learnersEach: number): EnrollmentRow[] =>
    familyIds
      .flatMap((familyId) =>
        Array.from({ length: learnersEach }, (_, index) => ({
          id: `enrollment-${familyId}-${index}`,
          student_id: `student-${familyId}-${index}`,
          students: { family_id: familyId, families: { name: `Name ${familyId}` } },
        })),
      )
      .reverse();

  const familyIdList = (count: number) =>
    Array.from({ length: count }, (_, index) => `family-${String(index).padStart(4, "0")}`);

  /** Answers like PostgREST: never more than the row cap, and no error when it cuts rows. */
  const cappedClient = (rows: EnrollmentRow[], failFromRow = Infinity) => {
    const requests: Array<{ familyIds: string[]; from: number }> = [];
    const from = () => {
      let familyIds: string[] = [];
      let orderedBy: string | null = null;
      let range = { from: 0, to: Infinity };
      const query = {
        select: () => query,
        eq: () => query,
        in(column: string, values: string[]) {
          if (column === "students.family_id") familyIds = values;
          return query;
        },
        order(column: string) {
          orderedBy = column;
          return query;
        },
        range(first: number, last: number) {
          assert.equal(orderedBy, "id", "pages need a stable order");
          range = { from: first, to: last };
          return query;
        },
        then(resolve: (result: unknown) => void) {
          requests.push({ familyIds, from: range.from });
          if (range.from >= failFromRow) {
            resolve({ data: null, error: { message: "page failed" } });
            return;
          }
          const matching = rows.filter((row) => familyIds.includes(row.students.family_id));
          if (orderedBy) matching.sort((a, b) => a.id.localeCompare(b.id));
          const end = Math.min(range.to + 1, range.from + POSTGREST_DEFAULT_MAX_ROWS);
          resolve({ data: matching.slice(range.from, end), error: null });
        },
      };
      return query;
    };
    return { client: { from } as unknown as SupabaseClient, requests };
  };

  it("keeps the families past the row cap", async () => {
    const familyIds = familyIdList(150);
    const { client, requests } = cappedClient(enrollmentsFor(familyIds, 8));

    const learners = await loadStaffScopedLearners(client, "org", selected("a"), familyIds);

    assert.equal(learners?.studentIds.size, 1200);
    assert.deepEqual([...learners!.familyNameById.keys()].sort(), familyIds);
    assert.equal(learners?.familyNameById.get("family-0149"), "Name family-0149");
    assert.deepEqual(requests.map((request) => request.from), [0, POSTGREST_DEFAULT_MAX_ROWS]);
  });

  it("asks for many families in groups, once each", async () => {
    const familyIds = familyIdList(450);
    const { client, requests } = cappedClient(enrollmentsFor(familyIds, 1));

    const learners = await loadStaffScopedLearners(client, "org", selected("a"), [
      ...familyIds,
      ...familyIds,
    ]);

    assert.equal(learners?.familyNameById.size, 450);
    assert.deepEqual(requests.map((request) => request.familyIds.length), [200, 200, 50]);
    assert.deepEqual(requests.flatMap((request) => request.familyIds), familyIds);
  });

  it("fails rather than return part of the list", async () => {
    const familyIds = familyIdList(150);
    const { client } = cappedClient(enrollmentsFor(familyIds, 8), POSTGREST_DEFAULT_MAX_ROWS);
    await assert.rejects(
      loadStaffScopedLearners(client, "org", selected("a"), familyIds),
      /page failed/,
    );
  });

  it("doesn't query when there is nothing to look up", async () => {
    const { client, requests } = cappedClient([]);
    const empty = { studentIds: new Set(), familyNameById: new Map() };
    assert.equal(await loadStaffScopedLearners(client, "org", WHOLE_SCHOOL_SCOPE, ["f"]), null);
    assert.deepEqual(await loadStaffScopedLearners(client, "org", selected(), ["f"]), empty);
    assert.deepEqual(await loadStaffScopedLearners(client, "org", selected("a"), []), empty);
    assert.equal(requests.length, 0);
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
