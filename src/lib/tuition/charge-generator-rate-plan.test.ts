import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  regenerateFutureCharges,
  regenerateFutureChargesForRatePlan,
} from "./charge-generator";

type AssignmentRow = {
  id: string;
  organization_id: string;
  family_id: string;
  enrollment_id?: string;
  payment_plan_id: string;
  rate_plan_id: string;
  rate_tier_id: string | null;
  effective_start: string | null;
  metadata: Record<string, unknown>;
  status: string;
};

type ChargeRow = {
  id: string;
  assignment_id: string;
  organization_id: string;
  family_id: string;
  guardian_id?: string | null;
  label: string;
  base_amount_cents: number;
  amount_cents: number;
  due_date: string;
  status: string;
  charge_type: string;
  installment_number: number | null;
  paid_cents?: number;
  metadata?: Record<string, unknown>;
};

type BillingSplitRow = {
  id: string;
  organization_id: string;
  family_id: string;
  guardian_id: string;
  share_bps: number;
  created_at: string;
  updated_at: string;
};

type GuardianRow = {
  id: string;
  first_name: string;
  last_name: string;
};

/** PostgREST list literal "(a,b)" → ["a", "b"]. */
function parseInList(value: unknown): string[] {
  return String(value)
    .replace(/^\(|\)$/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function chargeMatchesFilters(
  charge: ChargeRow,
  filters: Record<string, unknown>,
): boolean {
  if (filters.assignment_id && charge.assignment_id !== filters.assignment_id) {
    return false;
  }
  if (filters.charge_type && charge.charge_type !== filters.charge_type) {
    return false;
  }
  if (
    typeof filters.guardian_id === "string" &&
    charge.guardian_id !== filters.guardian_id
  ) {
    return false;
  }
  if (
    "guardian_id__is" in filters &&
    filters.guardian_id__is === null &&
    (charge.guardian_id ?? null) !== null
  ) {
    return false;
  }
  if (
    typeof filters.charge_type__neq === "string" &&
    charge.charge_type === filters.charge_type__neq
  ) {
    return false;
  }
  if (
    Array.isArray(filters.charge_type__notin) &&
    filters.charge_type__notin.includes(charge.charge_type)
  ) {
    return false;
  }
  if (
    Array.isArray(filters.status__in) &&
    !filters.status__in.includes(charge.status)
  ) {
    return false;
  }
  if (filters.status__not && charge.status === filters.status__not) {
    return false;
  }
  if (filters.status__neq && charge.status === filters.status__neq) {
    return false;
  }
  if (
    Array.isArray(filters.id__in) &&
    !filters.id__in.includes(charge.id)
  ) {
    return false;
  }
  return true;
}

function createRegenerationMockSupabase(options: {
  assignments: AssignmentRow[];
  enrollments?: Array<{ id: string; status: string }>;
  paymentPlan?: {
    id: string;
    organization_id: string;
    rate_plan_id: string;
    installment_count: number;
    installment_amount_cents: number;
    billing_day_of_month: number;
    name: string;
    is_default: boolean;
    created_at: string;
    updated_at: string;
  };
  tier?: { id: string; amount_cents: number } | null;
  existingCharges?: ChargeRow[];
  feeComponents?: unknown[];
  adjustments?: unknown[];
  billingSplits?: BillingSplitRow[];
  guardians?: GuardianRow[];
}) {
  const {
    assignments,
    enrollments = [{ id: "enrollment-1", status: "enrolled" }],
    billingSplits = [],
    guardians = [],
    paymentPlan = {
      id: "plan-1",
      organization_id: "org-1",
      rate_plan_id: "rate-1",
      installment_count: 10,
      installment_amount_cents: 72000,
      billing_day_of_month: 1,
      name: "10 payments",
      is_default: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    tier = { id: "tier-1", amount_cents: 720000 },
    existingCharges = [],
    feeComponents = [],
    adjustments = [],
  } = options;

  const charges = [...existingCharges];
  const voidedChargeIds: string[] = [];
  const insertedCharges: Array<Record<string, unknown>> = [];
  const billingAccounts: Array<Record<string, unknown>> = [];

  function createFilterBuilder(table: string, filters: Record<string, unknown> = {}) {
    const nextFilters = { ...filters };

    const filterBuilder = {
      select(_columns?: string) {
        return filterBuilder;
      },
      eq(column: string, value: unknown) {
        nextFilters[column] = value;
        return filterBuilder;
      },
      in(column: string, values: unknown[]) {
        nextFilters[`${column}__in`] = values;
        return filterBuilder;
      },
      neq(column: string, value: unknown) {
        nextFilters[`${column}__neq`] = value;
        return filterBuilder;
      },
      is(column: string, value: unknown) {
        nextFilters[`${column}__is`] = value;
        return filterBuilder;
      },
      not(column: string, op: string, value: unknown) {
        if (op === "in") {
          nextFilters[`${column}__notin`] = parseInList(value);
        } else {
          nextFilters[`${column}__not`] = value;
        }
        return filterBuilder;
      },
      lt(_column: string, _value: unknown) {
        return filterBuilder;
      },
      order(_column: string, _options?: { ascending: boolean }) {
        return filterBuilder;
      },
      maybeSingle: async () => {
        if (table === "tuition_enrollment_assignments" && nextFilters.id) {
          const assignment = assignments.find((row) => row.id === nextFilters.id);
          return {
            data: assignment
              ? {
                  ...assignment,
                  enrollment_id: assignment.enrollment_id ?? "enrollment-1",
                }
              : null,
            error: null,
          };
        }

        if (table === "enrollments" && nextFilters.id) {
          const enrollment = enrollments.find((row) => row.id === nextFilters.id);
          return {
            data: enrollment ? { status: enrollment.status } : null,
            error: null,
          };
        }

        if (table === "tuition_payment_plans" && nextFilters.id) {
          return { data: paymentPlan, error: null };
        }

        if (table === "tuition_rate_tiers" && nextFilters.id) {
          return { data: tier, error: null };
        }

        return { data: null, error: null };
      },
      single: async () => filterBuilder.maybeSingle(),
      update(values: Record<string, unknown>) {
        const pendingUpdate = {
          values,
          filters: { ...nextFilters },
        };

        const updateBuilder = {
          eq(column: string, value: unknown) {
            pendingUpdate.filters[column] = value;
            return updateBuilder;
          },
          in(column: string, values: unknown[]) {
            pendingUpdate.filters[`${column}__in`] = values;
            return updateBuilder;
          },
          neq(column: string, value: unknown) {
            pendingUpdate.filters[`${column}__neq`] = value;
            return updateBuilder;
          },
          not(column: string, op: string, value: unknown) {
            if (op === "in") {
              pendingUpdate.filters[`${column}__notin`] = parseInList(value);
            }
            return updateBuilder;
          },
          select() {
            return updateBuilder;
          },
          then(
            resolve: (value: { data: ChargeRow[] | null; error: null }) => void,
          ) {
            if (table === "tuition_charges") {
              const targetId = pendingUpdate.filters.id as string | undefined;
              if (targetId) {
                const charge = charges.find((row) => row.id === targetId);
                if (charge) {
                  Object.assign(charge, pendingUpdate.values);
                }
                resolve({ data: null, error: null });
                return;
              }

              const targetStatus = pendingUpdate.filters.status__in as
                | string[]
                | undefined;
              const excludedChargeType = pendingUpdate.filters.charge_type__neq as
                | string
                | undefined;
              const excludedChargeTypes = pendingUpdate.filters.charge_type__notin as
                | string[]
                | undefined;
              const targetIds = pendingUpdate.filters.id__in as string[] | undefined;

              for (const charge of charges) {
                if (targetIds) {
                  if (targetIds.includes(charge.id)) {
                    Object.assign(charge, pendingUpdate.values);
                    if (pendingUpdate.values.status === "void") {
                      voidedChargeIds.push(charge.id);
                    }
                  }
                  continue;
                }

                if (
                  charge.assignment_id === pendingUpdate.filters.assignment_id &&
                  (!targetStatus || targetStatus.includes(charge.status)) &&
                  (excludedChargeType == null ||
                    charge.charge_type !== excludedChargeType) &&
                  (excludedChargeTypes == null ||
                    !excludedChargeTypes.includes(charge.charge_type))
                ) {
                  Object.assign(charge, pendingUpdate.values);
                  if (pendingUpdate.values.status === "void") {
                    voidedChargeIds.push(charge.id);
                  }
                }
              }
            }
            resolve({ data: null, error: null });
          },
        };

        return updateBuilder;
      },
      insert(rows: Array<Record<string, unknown>> | Record<string, unknown>) {
        const payload = Array.isArray(rows) ? rows : [rows];
        if (table === "tuition_billing_accounts") {
          billingAccounts.push(...payload);
          return Promise.resolve({ data: null, error: null });
        }
        insertedCharges.push(...payload);
        for (const row of payload) {
          charges.push({
            id: `charge-${charges.length + 1}`,
            assignment_id: String(row.assignment_id),
            organization_id: String(row.organization_id),
            family_id: String(row.family_id),
            label: String(row.label),
            base_amount_cents: Number(row.base_amount_cents),
            amount_cents: Number(row.amount_cents),
            due_date: String(row.due_date),
            status: String(row.status),
            charge_type: String(row.charge_type),
            installment_number:
              typeof row.installment_number === "number"
                ? row.installment_number
                : null,
            guardian_id:
              typeof row.guardian_id === "string" ? row.guardian_id : null,
          });
        }
        return {
          select: () => ({
            async then(resolve: (value: { data: ChargeRow[]; error: null }) => void) {
              resolve({ data: charges.slice(-payload.length), error: null });
            },
          }),
        };
      },
      then(
        resolve: (value: { data: AssignmentRow[] | ChargeRow[] | unknown[]; error: null }) => void,
      ) {
        if (table === "tuition_enrollment_assignments") {
          let rows = assignments;
          if (nextFilters.rate_plan_id) {
            rows = rows.filter((row) => row.rate_plan_id === nextFilters.rate_plan_id);
          }
          if (nextFilters.status) {
            rows = rows.filter((row) => row.status === nextFilters.status);
          }
          resolve({ data: rows, error: null });
          return;
        }

        if (table === "tuition_fee_components") {
          resolve({ data: feeComponents, error: null });
          return;
        }

        if (table === "tuition_adjustments") {
          resolve({ data: adjustments, error: null });
          return;
        }

        if (table === "tuition_charges") {
          const rows = charges.filter((charge) => chargeMatchesFilters(charge, nextFilters));
          resolve({ data: rows, error: null });
          return;
        }

        if (table === "tuition_billing_splits") {
          const rows = billingSplits.filter(
            (split) => split.family_id === nextFilters.family_id,
          );
          resolve({ data: rows, error: null });
          return;
        }

        if (table === "guardians") {
          const targetIds = nextFilters.id__in as string[] | undefined;
          const rows = targetIds
            ? guardians.filter((guardian) => targetIds.includes(guardian.id))
            : guardians;
          resolve({ data: rows, error: null });
          return;
        }

        resolve({ data: [], error: null });
      },
    };

    return filterBuilder;
  }

  const supabase = {
    from(table: string) {
      return createFilterBuilder(table);
    },
  } as unknown as SupabaseClient;

  return {
    supabase,
    voidedChargeIds,
    insertedCharges,
    billingAccounts,
    getCharges: () => charges,
  };
}

describe("regenerateFutureChargesForRatePlan", () => {
  it("regenerates charges for active assignments and skips pending plan selection", async () => {
    const { supabase } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-ready",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
        {
          id: "assign-pending",
          organization_id: "org-1",
          family_id: "family-2",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: { pendingPaymentPlanSelection: true },
          status: "active",
        },
      ],
    });

    const result = await regenerateFutureChargesForRatePlan(supabase, "rate-1");

    assert.equal(result.processed, 1);
    assert.equal(result.skipped, 1);
  });
});

describe("regenerateFutureCharges", () => {
  it("voids scheduled charges and inserts repriced future installments", async () => {
    const { supabase, voidedChargeIds, insertedCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      existingCharges: [
        {
          id: "charge-scheduled",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Aug Tuition",
          base_amount_cents: 70000,
          amount_cents: 70000,
          due_date: "2026-08-01",
          status: "scheduled",
          charge_type: "tuition",
          installment_number: 1,
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.ok(voidedChargeIds.includes("charge-scheduled"));
    assert.ok(insertedCharges.length >= 10);
    assert.ok(
      insertedCharges.some(
        (charge) =>
          charge.charge_type === "tuition" && charge.base_amount_cents === 72000,
      ),
    );
  });

  it("preserves paid charges when regenerating", async () => {
    const { supabase, voidedChargeIds, getCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      existingCharges: [
        {
          id: "charge-paid",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Aug Tuition",
          base_amount_cents: 72000,
          amount_cents: 72000,
          due_date: "2026-08-01",
          status: "paid",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "charge-scheduled",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Sep Tuition",
          base_amount_cents: 72000,
          amount_cents: 72000,
          due_date: "2026-09-01",
          status: "scheduled",
          charge_type: "tuition",
          installment_number: 2,
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.equal(voidedChargeIds.includes("charge-paid"), false);
    assert.equal(getCharges().find((charge) => charge.id === "charge-paid")?.status, "paid");
    assert.ok(voidedChargeIds.includes("charge-scheduled"));
  });

  it("preserves scheduled late fee charges when regenerating", async () => {
    const { supabase, voidedChargeIds, getCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      existingCharges: [
        {
          id: "charge-tuition",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Aug Tuition",
          base_amount_cents: 72000,
          amount_cents: 72000,
          due_date: "2026-08-01",
          status: "scheduled",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "charge-late-fee",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Late Fee",
          base_amount_cents: 2500,
          amount_cents: 2500,
          due_date: "2026-08-15",
          status: "scheduled",
          charge_type: "late_fee",
          installment_number: null,
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.equal(voidedChargeIds.includes("charge-late-fee"), false);
    assert.equal(
      getCharges().find((charge) => charge.id === "charge-late-fee")?.status,
      "scheduled",
    );
    assert.ok(voidedChargeIds.includes("charge-tuition"));
  });

  it("preserves open custom invoices when regenerating", async () => {
    const { supabase, voidedChargeIds, getCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      existingCharges: [
        {
          id: "charge-tuition",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Aug Tuition",
          base_amount_cents: 72000,
          amount_cents: 72000,
          due_date: "2026-08-01",
          status: "scheduled",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "charge-invoice",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Tuition prepayment",
          base_amount_cents: 500000,
          amount_cents: 500000,
          due_date: "2026-08-15",
          status: "sent",
          charge_type: "invoice",
          installment_number: null,
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.equal(voidedChargeIds.includes("charge-invoice"), false);
    assert.equal(
      getCharges().find((charge) => charge.id === "charge-invoice")?.status,
      "sent",
    );
    assert.ok(voidedChargeIds.includes("charge-tuition"));
  });

  it("voids late fees tied to voided tuition charges when regenerating", async () => {
    const { supabase, voidedChargeIds, getCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      existingCharges: [
        {
          id: "charge-tuition",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Aug Tuition",
          base_amount_cents: 72000,
          amount_cents: 72000,
          due_date: "2026-08-01",
          status: "scheduled",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "charge-late-fee-linked",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Late fee — August 2026",
          base_amount_cents: 5000,
          amount_cents: 5000,
          due_date: "2026-08-15",
          status: "sent",
          charge_type: "late_fee",
          installment_number: null,
          metadata: {
            sourceChargeId: "charge-tuition",
            periodYear: 2026,
            periodMonth: 8,
          },
        },
        {
          id: "charge-late-fee-unlinked",
          assignment_id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          label: "Late fee — July 2026",
          base_amount_cents: 5000,
          amount_cents: 5000,
          due_date: "2026-07-15",
          status: "sent",
          charge_type: "late_fee",
          installment_number: null,
          metadata: {
            sourceChargeId: "old-tuition",
            periodYear: 2026,
            periodMonth: 7,
          },
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.ok(voidedChargeIds.includes("charge-tuition"));
    assert.ok(voidedChargeIds.includes("charge-late-fee-linked"));
    assert.equal(voidedChargeIds.includes("charge-late-fee-unlinked"), false);
    assert.equal(
      getCharges().find((charge) => charge.id === "charge-late-fee-unlinked")?.status,
      "sent",
    );
  });

  it("does not duplicate September when billing start shifts for split billing", async () => {
    const guardianFrancesca = "guardian-francesca";
    const guardianZachary = "guardian-zachary";
    const { supabase, getCharges, insertedCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-ritchie",
          organization_id: "org-1",
          family_id: "family-ritchie",
          payment_plan_id: "plan-12",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-09-01",
          metadata: {},
          status: "active",
        },
      ],
      paymentPlan: {
        id: "plan-12",
        organization_id: "org-1",
        rate_plan_id: "rate-1",
        installment_count: 12,
        installment_amount_cents: 60000,
        billing_day_of_month: 1,
        name: "12 payments",
        is_default: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      tier: { id: "tier-1", amount_cents: 720000 },
      billingSplits: [
        {
          id: "split-1",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianFrancesca,
          share_bps: 5000,
          created_at: "",
          updated_at: "",
        },
        {
          id: "split-2",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianZachary,
          share_bps: 5000,
          created_at: "",
          updated_at: "",
        },
      ],
      guardians: [
        { id: guardianFrancesca, first_name: "Francesca", last_name: "Ritchie" },
        { id: guardianZachary, first_name: "Zachary", last_name: "Ritchie" },
      ],
      existingCharges: [
        {
          id: "zachary-paid-aug",
          assignment_id: "assign-ritchie",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianZachary,
          label: "Aug Tuition (Zachary)",
          base_amount_cents: 30000,
          amount_cents: 30000,
          due_date: "2026-08-01",
          status: "paid",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "francesca-paid-sep",
          assignment_id: "assign-ritchie",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianFrancesca,
          label: "Sep Tuition (Francesca)",
          base_amount_cents: 30000,
          amount_cents: 30000,
          due_date: "2026-09-01",
          status: "paid",
          charge_type: "tuition",
          installment_number: 2,
        },
        {
          id: "francesca-overdue-aug",
          assignment_id: "assign-ritchie",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianFrancesca,
          label: "Aug Tuition (Francesca)",
          base_amount_cents: 30000,
          amount_cents: 30000,
          due_date: "2026-08-01",
          status: "overdue",
          charge_type: "tuition",
          installment_number: 1,
        },
        {
          id: "zachary-overdue-sep",
          assignment_id: "assign-ritchie",
          organization_id: "org-1",
          family_id: "family-ritchie",
          guardian_id: guardianZachary,
          label: "Sep Tuition (Zachary)",
          base_amount_cents: 30000,
          amount_cents: 30000,
          due_date: "2026-09-01",
          status: "overdue",
          charge_type: "tuition",
          installment_number: 2,
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-ritchie");

    const activeCharges = getCharges().filter((charge) => charge.status !== "void");
    const tuitionCharges = activeCharges.filter(
      (charge) => charge.charge_type === "tuition",
    );

    for (const guardianId of [guardianFrancesca, guardianZachary]) {
      const guardianCharges = tuitionCharges.filter(
        (charge) => charge.guardian_id === guardianId,
      );
      assert.equal(guardianCharges.length, 12);

      const septemberCharges = guardianCharges.filter(
        (charge) => charge.due_date === "2026-09-01",
      );
      assert.equal(septemberCharges.length, 1);
      assert.equal(septemberCharges[0]?.status, "paid");
      assert.equal(septemberCharges[0]?.installment_number, 1);
    }

    const insertedSeptember = insertedCharges.filter(
      (charge) =>
        charge.charge_type === "tuition" && charge.due_date === "2026-09-01",
    );
    assert.equal(insertedSeptember.length, 0);

    const zacharyPaid = tuitionCharges.find(
      (charge) => charge.id === "zachary-paid-aug",
    );
    assert.equal(zacharyPaid?.due_date, "2026-09-01");
    assert.equal(zacharyPaid?.installment_number, 1);
  });

  it("skips charge generation while enrollment is still pending", async () => {
    const { supabase, voidedChargeIds, insertedCharges } = createRegenerationMockSupabase({
      assignments: [
        {
          id: "assign-1",
          organization_id: "org-1",
          family_id: "family-1",
          enrollment_id: "enrollment-pending",
          payment_plan_id: "plan-1",
          rate_plan_id: "rate-1",
          rate_tier_id: "tier-1",
          effective_start: "2026-08-01",
          metadata: {},
          status: "active",
        },
      ],
      enrollments: [{ id: "enrollment-pending", status: "pending" }],
    });

    const result = await regenerateFutureCharges(supabase, "assign-1");

    assert.deepEqual(result, []);
    assert.equal(voidedChargeIds.length, 0);
    assert.equal(insertedCharges.length, 0);
  });

  const prepaidAssignment: AssignmentRow = {
    id: "assign-1",
    organization_id: "org-1",
    family_id: "family-1",
    payment_plan_id: "plan-1",
    rate_plan_id: "rate-1",
    rate_tier_id: "tier-1",
    effective_start: "2026-08-01",
    metadata: {},
    status: "active",
  };

  function tuitionRow(
    overrides: Partial<ChargeRow> & Pick<ChargeRow, "id" | "due_date">,
  ): ChargeRow {
    return {
      assignment_id: "assign-1",
      organization_id: "org-1",
      family_id: "family-1",
      label: "Tuition",
      base_amount_cents: 72000,
      amount_cents: 72000,
      status: "scheduled",
      charge_type: "tuition",
      installment_number: null,
      ...overrides,
    };
  }

  function creditStillOnOpenTuition(charges: ChargeRow[]) {
    const open = charges.filter(
      (charge) =>
        charge.charge_type === "tuition" &&
        ["scheduled", "sent", "overdue"].includes(charge.status),
    );
    const lowered = open.reduce(
      (sum, charge) => sum + charge.base_amount_cents - charge.amount_cents,
      0,
    );
    const recorded = open.reduce(
      (sum, charge) =>
        sum + Number(charge.metadata?.redistributedCreditCents ?? 0),
      0,
    );
    return { lowered, recorded, openCount: open.length };
  }

  it("keeps a paid tuition prepayment off the regenerated installments", async () => {
    const { supabase, getCharges, voidedChargeIds } = createRegenerationMockSupabase({
      assignments: [prepaidAssignment],
      existingCharges: [
        tuitionRow({
          id: "aug",
          due_date: "2026-08-01",
          amount_cents: 42000,
          metadata: { redistributedCreditCents: 30000 },
        }),
        {
          ...tuitionRow({ id: "prepayment", due_date: "2026-07-15" }),
          charge_type: "invoice",
          label: "Tuition prepayment",
          base_amount_cents: 30000,
          amount_cents: 30000,
          paid_cents: 30000,
          status: "paid",
          metadata: { invoiceKind: "tuition_prepayment" },
        },
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.ok(voidedChargeIds.includes("aug"));
    assert.equal(getCharges().find((c) => c.id === "prepayment")?.status, "paid");
    const first = creditStillOnOpenTuition(getCharges());
    assert.ok(first.openCount > 1);
    assert.equal(first.lowered, 30000);
    assert.equal(first.recorded, 30000);

    // A second regeneration (another adjustment) still keeps it.
    await regenerateFutureCharges(supabase, "assign-1");
    const second = creditStillOnOpenTuition(getCharges());
    assert.equal(second.lowered, 30000);
    assert.equal(second.recorded, 30000);
  });

  it("does not carry credit already used by a paid installment", async () => {
    const { supabase, getCharges } = createRegenerationMockSupabase({
      assignments: [prepaidAssignment],
      existingCharges: [
        tuitionRow({
          id: "aug-paid",
          due_date: "2026-08-01",
          installment_number: 1,
          amount_cents: 57000,
          paid_cents: 57000,
          status: "paid",
          metadata: { redistributedCreditCents: 15000 },
        }),
        tuitionRow({
          id: "sep-open",
          due_date: "2026-09-01",
          installment_number: 2,
          amount_cents: 57000,
          metadata: { redistributedCreditCents: 15000 },
        }),
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.equal(getCharges().find((c) => c.id === "aug-paid")?.amount_cents, 57000);
    assert.equal(creditStillOnOpenTuition(getCharges()).lowered, 15000);
  });

  it("carries partial payments on voided installments onto the new ones", async () => {
    const { supabase, getCharges, voidedChargeIds } = createRegenerationMockSupabase({
      assignments: [prepaidAssignment],
      existingCharges: [
        tuitionRow({
          id: "aug-partial",
          due_date: "2026-08-01",
          installment_number: 1,
          status: "overdue",
          paid_cents: 20000,
        }),
        tuitionRow({
          id: "sep-lowered",
          due_date: "2026-09-01",
          installment_number: 2,
          amount_cents: 62000,
          metadata: { redistributedCreditCents: 10000 },
        }),
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.ok(voidedChargeIds.includes("aug-partial"));
    const carried = creditStillOnOpenTuition(getCharges());
    assert.equal(carried.lowered, 30000);
    assert.equal(carried.recorded, 30000);
  });

  it("stores carried credit on the account when no installments stay open", async () => {
    const first = createRegenerationMockSupabase({ assignments: [prepaidAssignment] });
    await regenerateFutureCharges(first.supabase, "assign-1");
    const paidSchedule = first
      .getCharges()
      .filter((charge) => charge.status !== "void")
      .map((charge) => ({
        ...charge,
        status: "paid",
        paid_cents: charge.amount_cents,
      }));

    const { supabase, getCharges, billingAccounts } = createRegenerationMockSupabase({
      assignments: [prepaidAssignment],
      existingCharges: [
        ...paidSchedule,
        tuitionRow({
          id: "off-schedule",
          due_date: "2027-12-01",
          amount_cents: 67000,
          metadata: { redistributedCreditCents: 5000 },
        }),
      ],
    });

    await regenerateFutureCharges(supabase, "assign-1");

    assert.equal(getCharges().find((c) => c.id === "off-schedule")?.status, "void");
    assert.equal(creditStillOnOpenTuition(getCharges()).openCount, 0);
    assert.equal(billingAccounts.length, 1);
    const metadata = billingAccounts[0]?.metadata as Record<string, unknown>;
    assert.equal(metadata.creditBalanceCents, 5000);
    assert.deepEqual(metadata.creditByGuardian, { family: 5000 });
  });
});
