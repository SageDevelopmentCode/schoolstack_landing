import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createFakeSupabase } from "@/test/fake-supabase";
import {
  buildParentHomeFixtureTables,
  HOME_FIXTURE_FAMILY_ID,
  HOME_FIXTURE_FEATURES,
  HOME_FIXTURE_ORG_ID,
  HOME_FIXTURE_USER_ID,
} from "./__fixtures__/parent-home-content-fixture";
import expected from "./__fixtures__/parent-home-content.expected.json";
import {
  loadParentHomeContentDataForAuthUser,
  loadParentHomePreviewContentData,
} from "./load-parent-home-content-data";

// The service-role client is built (when the loader runs, not on import) but
// never queried with this fixture: forms, Friday Branch and co-op are off.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://127.0.0.1:1";
process.env.SUPABASE_SERVICE_ROLE_KEY ??= "test-service-role";

/** What the API sends: undefined fields drop out. */
function asJson(value: unknown) {
  return JSON.parse(JSON.stringify(value));
}

const CHECKLIST_TABLES = [
  "enrollment_checklists",
  "enrollment_checklist_items",
  "enrollment_checklist_templates",
  "enrollment_checklist_template_items",
] as const;

function checklistQueryCounts(counts: Record<string, number>) {
  return Object.fromEntries(CHECKLIST_TABLES.map((table) => [table, counts[table] ?? 0]));
}

/** One read of the checklist chain; the fixture uses two templates. */
const ONE_CHECKLIST_READ = {
  enrollment_checklists: 1,
  enrollment_checklist_items: 1,
  enrollment_checklist_templates: 2,
  enrollment_checklist_template_items: 2,
};

describe("loadParentHomeContentDataForAuthUser", () => {
  for (const programId of [undefined, "prog-1"] as const) {
    const label = programId ? "program portal" : "main portal";

    it(`returns the same payload as before the shared checklist read (${label})`, async () => {
      const fake = createFakeSupabase(buildParentHomeFixtureTables());
      const data = await loadParentHomeContentDataForAuthUser({
        supabase: fake.client,
        userId: HOME_FIXTURE_USER_ID,
        organizationId: HOME_FIXTURE_ORG_ID,
        familyId: HOME_FIXTURE_FAMILY_ID,
        slug: "school",
        features: HOME_FIXTURE_FEATURES,
        familyIds: [HOME_FIXTURE_FAMILY_ID],
        programId,
        programAccessVerified: programId ? true : undefined,
      });

      const key = programId ? "auth_prog-1" : "auth_main";
      assert.deepEqual(asJson(data), expected[key]);
    });

    it(`reads the checklist chain once for progress and both banners (${label})`, async () => {
      const fake = createFakeSupabase(buildParentHomeFixtureTables());
      await loadParentHomeContentDataForAuthUser({
        supabase: fake.client,
        userId: HOME_FIXTURE_USER_ID,
        organizationId: HOME_FIXTURE_ORG_ID,
        familyId: HOME_FIXTURE_FAMILY_ID,
        slug: "school",
        features: HOME_FIXTURE_FEATURES,
        familyIds: [HOME_FIXTURE_FAMILY_ID],
        programId,
        programAccessVerified: programId ? true : undefined,
      });

      // Before: 3 checklist reads, templates and their items read one by one.
      assert.deepEqual(checklistQueryCounts(fake.countByTable()), ONE_CHECKLIST_READ);
      // Before: 12 (main) / 10 (program) sequential round trips.
      assert.ok(fake.waveCount <= 5, `expected ≤ 5 round trips, got ${fake.waveCount}`);
    });
  }
});

function openInvoice(input: {
  id: string;
  guardianId: string | null;
  label: string;
  dueDate: string;
  familyId?: string;
  chargeType?: string;
  status?: string;
}) {
  return {
    id: input.id,
    organization_id: HOME_FIXTURE_ORG_ID,
    assignment_id: "as-1",
    family_id: input.familyId ?? HOME_FIXTURE_FAMILY_ID,
    guardian_id: input.guardianId,
    label: input.label,
    base_amount_cents: 2500,
    amount_cents: 2500,
    paid_cents: 0,
    currency: "USD",
    due_date: input.dueDate,
    status: input.status ?? "sent",
    charge_type: input.chargeType ?? "invoice",
    installment_number: null,
    metadata: { invoiceKind: "incidental" },
    sent_at: null,
    paid_at: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };
}

describe("loadParentHomePreviewContentData", () => {
  it("returns the same payload and reads the checklist chain once", async () => {
    const fake = createFakeSupabase(buildParentHomeFixtureTables());
    const data = await loadParentHomePreviewContentData({
      supabase: fake.client,
      organizationId: HOME_FIXTURE_ORG_ID,
      familyId: HOME_FIXTURE_FAMILY_ID,
      slug: "school",
      features: HOME_FIXTURE_FEATURES,
      previewBasePath: "/admin/preview/school/family/fam-1",
    });

    assert.deepEqual(asJson(data), expected.preview);
    assert.deepEqual(checklistQueryCounts(fake.countByTable()), ONE_CHECKLIST_READ);
    // Before: 15.
    assert.ok(fake.waveCount <= 7, `expected ≤ 7 round trips, got ${fake.waveCount}`);
  });

  it("shows only the previewed payer's invoices when the family splits billing", async () => {
    const tables = buildParentHomeFixtureTables();
    const stamp = { created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-02T00:00:00Z" };
    const fake = createFakeSupabase({
      ...tables,
      guardians: [
        {
          id: "g-1",
          organization_id: HOME_FIXTURE_ORG_ID,
          family_id: HOME_FIXTURE_FAMILY_ID,
          user_id: "user-1",
          created_at: "2026-01-01T00:00:00Z",
        },
        {
          id: "g-2",
          organization_id: HOME_FIXTURE_ORG_ID,
          family_id: HOME_FIXTURE_FAMILY_ID,
          user_id: "user-2",
          created_at: "2026-01-02T00:00:00Z",
        },
      ],
      tuition_billing_splits: [
        {
          id: "split-1",
          organization_id: HOME_FIXTURE_ORG_ID,
          family_id: HOME_FIXTURE_FAMILY_ID,
          guardian_id: "g-1",
          share_bps: 5000,
          ...stamp,
        },
        {
          id: "split-2",
          organization_id: HOME_FIXTURE_ORG_ID,
          family_id: HOME_FIXTURE_FAMILY_ID,
          guardian_id: "g-2",
          share_bps: 5000,
          ...stamp,
        },
      ],
      tuition_charges: [
        openInvoice({ id: "shared", guardianId: null, label: "Field trip", dueDate: "2026-12-01" }),
        openInvoice({ id: "payer-1", guardianId: "g-1", label: "Music", dueDate: "2026-12-10" }),
        openInvoice({ id: "payer-2", guardianId: "g-2", label: "Art", dueDate: "2026-12-20" }),
        openInvoice({
          id: "paid",
          guardianId: "g-1",
          label: "Settled",
          dueDate: "2026-11-01",
          status: "paid",
        }),
        openInvoice({
          id: "tuition",
          guardianId: "g-1",
          label: "Tuition",
          dueDate: "2026-12-05",
          chargeType: "tuition",
        }),
        openInvoice({
          id: "other-family",
          guardianId: null,
          label: "Other family",
          dueDate: "2026-12-01",
          familyId: "fam-2",
        }),
      ],
    });
    const features = {
      parent: { forms_documents: false, billing: true },
      parent_home: {},
    } as typeof HOME_FIXTURE_FEATURES;

    const asPayer = (previewGuardianId: string) =>
      loadParentHomePreviewContentData({
        supabase: fake.client,
        organizationId: HOME_FIXTURE_ORG_ID,
        familyId: HOME_FIXTURE_FAMILY_ID,
        slug: "school",
        features,
        previewBasePath: "/admin/preview/school/family/fam-1",
        previewGuardianId,
      });

    const firstPayer = await asPayer("g-1");
    const secondPayer = await asPayer("g-2");

    assert.deepEqual(
      firstPayer.invoiceAttentionItems.map((item) => item.chargeId),
      ["shared", "payer-1"],
    );
    assert.deepEqual(
      secondPayer.invoiceAttentionItems.map((item) => item.chargeId),
      ["shared", "payer-2"],
    );
  });
});
