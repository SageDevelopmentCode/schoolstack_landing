import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chargeRemainingCents } from "./billing-splits";
import {
  billingPeriodFromDueDate,
  previewInstallmentRedistribution,
  previewTuitionPaymentRedistribution,
  redistributeOpenInstallments,
  revertTuitionPaymentAfterAchSettlementFailure,
  settleTuitionPayment,
} from "./payment-settlement";

describe("chargeRemainingCents", () => {
  it("returns unpaid balance", () => {
    assert.equal(
      chargeRemainingCents({ amountCents: 36000, paidCents: 10000 }),
      26000,
    );
  });

  it("never returns negative", () => {
    assert.equal(
      chargeRemainingCents({ amountCents: 36000, paidCents: 40000 }),
      0,
    );
  });
});

describe("previewInstallmentRedistribution", () => {
  it("projects reduced future installments after surplus", () => {
    const preview = previewInstallmentRedistribution({
      openCharges: [
        { amountCents: 36000, paidCents: 0 },
        { amountCents: 36000, paidCents: 0 },
      ],
      surplusCents: 4000,
    });

    assert.equal(preview.futureInstallmentCount, 2);
    assert.equal(preview.newTotalRemainingCents, 68000);
    assert.equal(
      preview.projectedAmountsCents.reduce((sum, value) => sum + value, 0),
      68000,
    );
    assert.equal(preview.fullyPaid, false);
    assert.equal(preview.creditBalanceCents, 0);
  });

  it("marks year fully paid when surplus covers all remaining", () => {
    const preview = previewInstallmentRedistribution({
      openCharges: [
        { amountCents: 36000, paidCents: 0 },
        { amountCents: 36000, paidCents: 0 },
      ],
      surplusCents: 72000,
    });

    assert.equal(preview.fullyPaid, true);
    assert.equal(preview.newTotalRemainingCents, 0);
    assert.equal(preview.creditBalanceCents, 0);
  });

  it("returns credit balance when surplus exceeds remaining", () => {
    const preview = previewInstallmentRedistribution({
      openCharges: [{ amountCents: 36000, paidCents: 0 }],
      surplusCents: 50000,
    });

    assert.equal(preview.fullyPaid, true);
    assert.equal(preview.creditBalanceCents, 14000);
  });
});

describe("previewTuitionPaymentRedistribution", () => {
  it("projects reduced installments after an extra payment on the first charge", () => {
    const preview = previewTuitionPaymentRedistribution({
      currentChargeRemainingCents: 72000,
      paymentAmountCents: 360000,
      futureOpenCharges: Array.from({ length: 9 }, () => ({
        amountCents: 72000,
        paidCents: 0,
      })),
    });

    assert.equal(preview.surplusCents, 288000);
    assert.equal(preview.futureInstallmentCount, 9);
    assert.equal(preview.newTotalRemainingCents, 360000);
    assert.equal(preview.fullyPaid, false);
    assert.equal(preview.creditBalanceCents, 0);
    assert.deepEqual(preview.projectedAmountsCents, Array(9).fill(40000));
  });
});

describe("redistributeOpenInstallments", () => {
  it("reduces future installment amounts after surplus payment", async () => {
    const updates: Array<{ id: string; amount_cents: number }> = [];
    const neqFilters: string[] = [];
    const openCharges = [
      {
        id: "charge-2",
        amount_cents: 36000,
        paid_cents: 0,
        due_date: "2026-09-01",
        guardian_id: "guardian-1",
        status: "scheduled",
      },
      {
        id: "charge-3",
        amount_cents: 36000,
        paid_cents: 0,
        due_date: "2026-10-01",
        guardian_id: "guardian-1",
        status: "scheduled",
      },
    ];

    const supabase = {
      from(table: string) {
        assert.equal(table, "tuition_charges");
        const builder = {
          select() {
            return builder;
          },
          eq() {
            return builder;
          },
          in() {
            return builder;
          },
          neq(column: string, value: unknown) {
            neqFilters.push(`${column}=${String(value)}`);
            return builder;
          },
          is() {
            return builder;
          },
          order() {
            return Promise.resolve({ data: openCharges, error: null });
          },
          update(patch: { amount_cents: number }) {
            return {
              eq(_column: string, id: string) {
                updates.push({ id, amount_cents: patch.amount_cents });
                return Promise.resolve({ error: null });
              },
            };
          },
        };
        return builder;
      },
    };

    const redistributed = await redistributeOpenInstallments(
      supabase as never,
      {
        assignmentId: "assignment-1",
        guardianId: "guardian-1",
        surplusCents: 4000,
        organizationId: "org-1",
        familyId: "family-1",
      },
    );

    assert.equal(redistributed, true);
    assert.equal(updates.length, 2);
    const totalRemaining = updates.reduce((sum, row) => sum + row.amount_cents, 0);
    assert.equal(totalRemaining, 68000);
    assert.deepEqual(neqFilters, ["charge_type=invoice"]);
  });
});

describe("billingPeriodFromDueDate", () => {
  it("derives year and month from due date", () => {
    assert.deepEqual(billingPeriodFromDueDate("2026-08-01"), {
      year: 2026,
      month: 8,
    });
  });
});

describe("settleTuitionPayment", () => {
  it("voids open late fees for the same billing period when tuition is fully paid", async () => {
    const voidedLateFeeIds: string[] = [];
    const charges = [
      {
        id: "tuition-aug",
        organization_id: "org-1",
        assignment_id: "assign-1",
        family_id: "family-1",
        guardian_id: null,
        label: "Aug Tuition",
        base_amount_cents: 60000,
        amount_cents: 60000,
        paid_cents: 0,
        due_date: "2026-08-01",
        status: "sent",
        charge_type: "tuition",
        installment_number: 1,
        paid_at: null,
        sent_at: null,
        metadata: {},
        created_at: "",
        updated_at: "",
      },
      {
        id: "late-fee-aug",
        organization_id: "org-1",
        assignment_id: "assign-1",
        family_id: "family-1",
        guardian_id: null,
        label: "Late fee — August 2026",
        base_amount_cents: 5000,
        amount_cents: 5000,
        paid_cents: 0,
        due_date: "2026-08-15",
        status: "sent",
        charge_type: "late_fee",
        installment_number: null,
        paid_at: null,
        sent_at: null,
        metadata: {
          periodYear: 2026,
          periodMonth: 8,
        },
        created_at: "",
        updated_at: "",
      },
      {
        id: "late-fee-sep",
        organization_id: "org-1",
        assignment_id: "assign-1",
        family_id: "family-1",
        guardian_id: null,
        label: "Late fee — September 2026",
        base_amount_cents: 5000,
        amount_cents: 5000,
        paid_cents: 0,
        due_date: "2026-09-10",
        status: "sent",
        charge_type: "late_fee",
        installment_number: null,
        paid_at: null,
        sent_at: null,
        metadata: {
          periodYear: 2026,
          periodMonth: 9,
        },
        created_at: "",
        updated_at: "",
      },
    ];

    const supabase = {
      from(table: string) {
        const filters: Record<string, unknown> = {};
        const builder = {
          select() {
            return builder;
          },
          eq(column: string, value: unknown) {
            filters[column] = value;
            return builder;
          },
          in(column: string, values: unknown[]) {
            filters[`${column}__in`] = values;
            return builder;
          },
          update(patch: Record<string, unknown>) {
            const updateFilters: Record<string, unknown> = {};
            const updateBuilder = {
              eq(column: string, value: unknown) {
                updateFilters[column] = value;
                return updateBuilder;
              },
              in(column: string, values: unknown[]) {
                updateFilters[`${column}__in`] = values;
                return updateBuilder;
              },
              select() {
                return updateBuilder;
              },
              async maybeSingle() {
                if (table !== "tuition_charges" || !updateFilters.id) {
                  return { data: null, error: null };
                }
                const charge = charges.find((row) => row.id === updateFilters.id);
                if (!charge) {
                  return { data: null, error: null };
                }
                const statusIn = updateFilters.status__in;
                if (
                  Array.isArray(statusIn) &&
                  !statusIn.includes(charge.status)
                ) {
                  return { data: null, error: null };
                }
                Object.assign(charge, patch);
                return { data: charge, error: null };
              },
              async single() {
                const result = await updateBuilder.maybeSingle();
                return result;
              },
              then(
                resolve: (value: { error: null }) => void,
                reject?: (reason?: unknown) => void,
              ) {
                if (table === "tuition_charges" && Array.isArray(updateFilters.id__in)) {
                  for (const id of updateFilters.id__in as unknown[]) {
                    const charge = charges.find((row) => row.id === id);
                    if (charge) {
                      Object.assign(charge, patch);
                      voidedLateFeeIds.push(String(id));
                    }
                  }
                  resolve({ error: null });
                  return;
                }
                void updateBuilder.maybeSingle().then(resolve, reject);
              },
            };
            return updateBuilder;
          },
          maybeSingle: async () => {
            if (table === "tuition_charges" && filters.id) {
              return {
                data: charges.find((row) => row.id === filters.id) ?? null,
                error: null,
              };
            }
            return { data: null, error: null };
          },
          then(resolve: (value: { data: typeof charges; error: null }) => void) {
            if (table === "tuition_charges") {
              let rows = charges;
              if (filters.assignment_id) {
                rows = rows.filter((row) => row.assignment_id === filters.assignment_id);
              }
              if (filters.charge_type) {
                rows = rows.filter((row) => row.charge_type === filters.charge_type);
              }
              const statusIn = filters.status__in;
              if (Array.isArray(statusIn)) {
                rows = rows.filter((row) => statusIn.includes(row.status));
              }
              resolve({ data: rows, error: null });
              return;
            }
            resolve({ data: [], error: null });
          },
        };
        return builder;
      },
    };

    const result = await settleTuitionPayment(supabase as never, {
      chargeId: "tuition-aug",
      amountCents: 60000,
    });

    assert.equal(result.charge.status, "paid");
    assert.deepEqual(voidedLateFeeIds, ["late-fee-aug"]);
    assert.equal(
      charges.find((row) => row.id === "late-fee-sep")?.status,
      "sent",
    );
  });
});

describe("revertTuitionPaymentAfterAchSettlementFailure", () => {
  type Row = Record<string, unknown>;

  /** Minimal chainable table store: eq filters, update, maybeSingle, insert, rpc. */
  function fakeSupabase(tables: Record<string, Row[]>) {
    const rpcCalls: string[] = [];
    function builder(table: string) {
      const filters: Array<[string, unknown]> = [];
      let patch: Row | null = null;
      const rows = () =>
        (tables[table] ??= []).filter((row) =>
          filters.every(([column, value]) => row[column] === value),
        );
      const run = () => {
        const matched = rows();
        if (patch) for (const row of matched) Object.assign(row, patch);
        return matched;
      };
      const chain = {
        select: () => chain,
        eq(column: string, value: unknown) {
          filters.push([column, value]);
          return chain;
        },
        update(values: Row) {
          patch = values;
          return chain;
        },
        insert: async (row: Row) => {
          (tables[table] ??= []).push(row);
          return { data: null, error: null };
        },
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then(resolve: (value: { data: Row[]; error: null }) => void) {
          resolve({ data: run(), error: null });
        },
      };
      return chain;
    }
    const supabase = {
      from: (table: string) => builder(table),
      rpc: async (name: string) => {
        rpcCalls.push(name);
        return { data: null, error: new Error(`unexpected rpc ${name}`) };
      },
    };
    return { supabase: supabase as never, rpcCalls };
  }

  it("leaves a charge voided by schedule regeneration voided", async () => {
    const payment = {
      id: "pay-1",
      organization_id: "org-1",
      family_id: "family-1",
      tuition_charge_id: "aug-old",
      payment_type: "tuition",
      status: "succeeded",
      amount_cents: 20000,
      amount_applied_cents: 20000,
    };
    const charge = {
      id: "aug-old",
      organization_id: "org-1",
      assignment_id: "assign-1",
      family_id: "family-1",
      label: "Aug Tuition",
      base_amount_cents: 72000,
      amount_cents: 72000,
      paid_cents: 20000,
      due_date: "2026-08-01",
      status: "void",
      charge_type: "tuition",
      installment_number: 1,
      metadata: {},
    };
    const { supabase, rpcCalls } = fakeSupabase({
      application_payments: [payment],
      tuition_charges: [charge],
    });

    const result = await revertTuitionPaymentAfterAchSettlementFailure(supabase, {
      id: "pay-1",
      organizationId: "org-1",
      paymentType: "tuition",
      tuitionChargeId: "aug-old",
      status: "succeeded",
      amountCents: 20000,
    } as never);

    assert.deepEqual(rpcCalls, []);
    assert.equal(result.chargeReopened, false);
    assert.equal(payment.status, "failed");
    assert.equal(charge.status, "void");
    assert.equal(charge.paid_cents, 20000);
  });
});
