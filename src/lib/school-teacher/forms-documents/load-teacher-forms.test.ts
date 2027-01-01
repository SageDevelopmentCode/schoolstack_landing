import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listOrgParentForms } from "@/lib/school-admin/forms-documents/load-admin-forms";
import { POSTGREST_DEFAULT_MAX_ROWS } from "@/lib/supabase/fetch-all-rows";
import {
  limitFormsToScope,
  listFormResponsesByFormIds,
  listFormResponsesForForm,
  listTeacherParentForms,
} from "./load-teacher-forms";
import type { TeacherParentForm } from "./types";

type Row = Record<string, unknown>;

const SENT_AT = "2027-01-01T00:00:00.000Z";
const TOTAL = POSTGREST_DEFAULT_MAX_ROWS + 200;

const pad = (index: number) => String(index).padStart(5, "0");
const times = <T,>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => make(index));

/**
 * Answers like PostgREST: never more than the row cap, no error when it cuts rows, and no
 * promise about the order of ties, which here changes with every request.
 */
function cappedClient(tables: Record<string, Row[]>) {
  const requests: Array<{ table: string; ids: number }> = [];

  const from = (table: string) => {
    const filters: Array<(row: Row) => boolean> = [];
    const orders: Array<{ column: string; ascending: boolean }> = [];
    let range = { from: 0, to: Infinity };
    let ids = 0;

    const run = () => {
      requests.push({ table, ids });
      const rows = tables[table] ?? [];
      const turn = (requests.length * 37) % Math.max(rows.length, 1);
      const matching = [...rows.slice(turn), ...rows.slice(0, turn)]
        .filter((row) => filters.every((matches) => matches(row)))
        .sort((a, b) => {
          for (const { column, ascending } of orders) {
            const compared = String(a[column]).localeCompare(String(b[column]));
            if (compared !== 0) return ascending ? compared : -compared;
          }
          return 0;
        });
      const end = Math.min(range.to + 1, range.from + POSTGREST_DEFAULT_MAX_ROWS);
      return matching.slice(range.from, end);
    };

    const query = {
      select: () => query,
      eq(column: string, value: unknown) {
        filters.push((row) => row[column] === value);
        return query;
      },
      in(column: string, values: unknown[]) {
        const allowed = new Set(values);
        ids = values.length;
        filters.push((row) => allowed.has(row[column]));
        return query;
      },
      order(column: string, options: { ascending: boolean }) {
        orders.push({ column, ascending: options.ascending });
        return query;
      },
      range(first: number, last: number) {
        range = { from: first, to: last };
        return query;
      },
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then(resolve: (result: unknown) => void) {
        resolve({ data: run(), error: null });
      },
    };
    return query;
  };

  return { client: { from } as unknown as SupabaseClient, requests };
}

const formRow = (index: number): Row => ({
  id: `form-${pad(index)}`,
  organization_id: "org",
  created_by_staff_member_id: "staff",
  title: `Form ${index}`,
  description: "",
  form_type: "builder",
  status: "active",
  classroom_ids: [],
  family_ids: [],
  due_date: null,
  require_signature: true,
  config: {},
  total_families: 0,
  signed_families: 0,
  created_at: SENT_AT,
  updated_at: SENT_AT,
});

/** Sending a form adds every response in one statement, so they share a `created_at`. */
const responseRow = (formId: string, index: number): Row => ({
  id: `response-${formId}-${pad(index)}`,
  organization_id: "org",
  form_id: formId,
  family_id: `family-${pad(index)}`,
  student_ids: [`student-${pad(index)}`],
  status: "pending",
  responses: {},
  signed_at: null,
  created_at: SENT_AT,
  updated_at: SENT_AT,
  families: { name: `Family ${index}` },
});

const studentRow = (index: number): Row => ({
  id: `student-${pad(index)}`,
  organization_id: "org",
  first_name: "Kid",
  last_name: String(index),
});

/** The dotted key is how the query filters on the joined student. */
const enrollmentRow = (index: number, programId: string): Row => ({
  id: `enrollment-${pad(index)}`,
  organization_id: "org",
  status: "enrolled",
  program_id: programId,
  student_id: `student-${pad(index)}`,
  "students.family_id": `family-${pad(index)}`,
  students: { family_id: `family-${pad(index)}`, families: { name: `Family ${index}` } },
});

const expectedNames = times(TOTAL, (index) => `Kid ${index}`).sort();

describe("form lists past the row cap", () => {
  it("lists every form of a teacher once", async () => {
    const { client } = cappedClient({ teacher_parent_forms: times(TOTAL, formRow) });
    const forms = await listTeacherParentForms(client, "org", "staff");
    assert.equal(forms.length, TOTAL);
    assert.equal(new Set(forms.map((form) => form.id)).size, TOTAL);
  });

  it("lists every form of a school once, still by category", async () => {
    const rows = times(TOTAL + 50, (index) => ({
      ...formRow(index),
      form_category: index < TOTAL ? "tuition" : "general",
    }));
    const { client } = cappedClient({ teacher_parent_forms: rows });
    const forms = await listOrgParentForms(client, "org", { category: "tuition" });
    assert.equal(forms.length, TOTAL);
    assert.equal(new Set(forms.map((form) => form.id)).size, TOTAL);
  });

  it("lists every response to a form once, with the learners' names", async () => {
    const { client } = cappedClient({
      teacher_parent_form_responses: times(TOTAL, (index) => responseRow("form-a", index)),
      students: times(TOTAL, studentRow),
    });
    const rows = await listFormResponsesForForm(client, "org", "form-a", null);
    assert.equal(rows.length, TOTAL);
    assert.deepEqual(rows.flatMap((row) => row.studentNames ?? []).sort(), expectedNames);
  });

  it("groups every response under its form, asking for forms in groups", async () => {
    const formIds = times(450, (index) => String(formRow(index).id));
    const { client, requests } = cappedClient({
      teacher_parent_form_responses: [
        ...times(TOTAL, (index) => responseRow(formIds[0], index)),
        ...formIds.slice(1).map((formId) => responseRow(formId, 0)),
      ],
      students: times(TOTAL, studentRow),
    });
    const forms = formIds.map((id) => ({ id, dueDate: null }) as TeacherParentForm);

    const byForm = await listFormResponsesByFormIds(client, "org", forms);

    assert.deepEqual(Object.keys(byForm).sort(), formIds);
    assert.deepEqual(
      byForm[formIds[0]].flatMap((row) => row.studentNames ?? []).sort(),
      expectedNames,
    );
    assert.ok(formIds.slice(1).every((formId) => byForm[formId].length === 1));
    assert.ok(requests.every((request) => request.ids <= 200));
  });

  it("counts a limited teacher's signatures, asking for forms in groups", async () => {
    const formIds = times(450, (index) => String(formRow(index).id));
    const outsider = TOTAL;
    const { client, requests } = cappedClient({
      teacher_parent_form_responses: [
        ...times(TOTAL, (index) => responseRow(formIds[0], index)),
        ...formIds.slice(1).map((formId) => ({ ...responseRow(formId, 0), status: "signed" })),
        ...formIds.map((formId) => ({ ...responseRow(formId, outsider), status: "signed" })),
      ],
      enrollments: [
        ...times(TOTAL, (index) => enrollmentRow(index, "program-a")),
        enrollmentRow(outsider, "program-b"),
      ],
    });
    const familyIds = [`family-${pad(0)}`, `family-${pad(outsider)}`];
    const forms = formIds.map((id) => ({ id, familyIds }) as TeacherParentForm);

    const limited = await limitFormsToScope(
      client,
      "org",
      { mode: "selected", programIds: ["program-a"] },
      forms,
    );

    assert.deepEqual(
      limited.map((form) => [form.id, form.totalFamilies, form.signedFamilies]),
      formIds.map((id, index) => (index === 0 ? [id, TOTAL, 0] : [id, 1, 1])),
    );
    assert.ok(limited.every((form) => form.familyNames.join() === "Family 0"));
    assert.ok(requests.every((request) => request.ids <= 200));
  });
});
