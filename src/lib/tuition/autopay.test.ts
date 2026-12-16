import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { setStripeClientForTests } from "@/lib/stripe/client";
import {
  processAutopayForOrganization,
  refundTuitionPayment,
  TuitionRefundBlockedError,
} from "./autopay";
import { tuitionRefundBlockReason } from "./refund-eligibility";

function applicationPaymentsListMock(extra?: Record<string, unknown>) {
  const emptyList: Record<string, unknown> = {};
  const chain = () => emptyList;
  emptyList.eq = chain;
  emptyList.in = chain;
  emptyList.order = async () => ({ data: [], error: null });

  return {
    select: () => emptyList,
    ...extra,
  };
}

describe("processAutopayForOrganization", () => {
  after(() => {
    setStripeClientForTests(null);
  });

  it("skips due charges with stale payment methods", async () => {
    setStripeClientForTests({
      paymentMethods: {
        retrieve: async () => {
          const error = new Error("No such payment_method") as Error & {
            code?: string;
          };
          error.code = "resource_missing";
          throw error;
        },
      },
    } as never);

    const removedPaymentMethods: string[] = [];
    const supabase = {
      from(table: string) {
        if (table === "organization_payment_accounts") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    organization_id: "org-1",
                    stripe_connect_account_id: "acct_test",
                    onboarding_status: "complete",
                    charges_enabled: true,
                    payouts_enabled: true,
                  },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "organizations") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { slug: "rooted-meadows-demo" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_accounts") {
          return {
            select: (columns?: string) => ({
              eq: (column: string, value?: string) => {
                if (
                  columns === "default_payment_method_id" &&
                  column === "id"
                ) {
                  return {
                    maybeSingle: async () => ({
                      data: { default_payment_method_id: "pm_stale" },
                      error: null,
                    }),
                  };
                }

                if (column === "organization_id" && value === "org-1") {
                  return Promise.resolve({
                    data: [
                      {
                        id: "billing-1",
                        family_id: "family-1",
                        default_payment_method_id: "pm_stale",
                        autopay_enabled: true,
                        metadata: {},
                      },
                    ],
                    error: null,
                  });
                }

                return {
                  maybeSingle: async () => ({ data: null, error: null }),
                };
              },
            }),
            update: () => ({
              eq: async () => ({ error: null }),
            }),
          };
        }

        if (table === "guardians") {
          return {
            select: () => ({
              in: () => ({
                order: async () => ({
                  data: [{ family_id: "family-1", last_name: "Cecilia" }],
                  error: null,
                }),
              }),
              eq: () => ({
                not: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: async () => ({
                        data: { user_id: "user-1" },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_splits") {
          return {
            select: () => ({
              in: async () => ({
                data: [],
                error: null,
              }),
            }),
          };
        }

        if (table === "tuition_charges") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  in: () => ({
                    is: async () => ({
                      data: [
                        {
                          id: "charge-1",
                          amount_cents: 36000,
                          paid_cents: 0,
                          label: "Aug Tuition (Julius)",
                          currency: "USD",
                          guardian_id: null,
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "user_stripe_customers") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { stripe_customer_id: "cus_test" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "family_payment_methods") {
          return {
            delete: () => ({
              eq: () => ({
                eq: () => {
                  removedPaymentMethods.push("pm_stale");
                  return { error: null };
                },
              }),
            }),
          };
        }

        if (table === "application_payments") {
          return applicationPaymentsListMock();
        }

        if (table === "activity_events") {
          return {
            insert: async () => ({ error: null }),
          };
        }

        if (table === "families" || table === "organizations" || table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { name: "Cecilia Family", email: "test@example.com", slug: "demo" },
                  error: null,
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${table}`);
      },
    };

    const result = await processAutopayForOrganization(supabase as never, "org-1");

    assert.equal(result.processed, 0);
    assert.equal(result.failed, 0);
    assert.equal(result.skipped, 1);
    assert.equal(result.lines[0]?.skipReason, "stale_payment_method");
    assert.equal(removedPaymentMethods.length, 1);
  });

  it("skips fully paid due charges without attempting Stripe", async () => {
    const supabase = {
      from(table: string) {
        if (table === "organization_payment_accounts") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    organization_id: "org-1",
                    stripe_connect_account_id: "acct_test",
                    onboarding_status: "complete",
                    charges_enabled: true,
                    payouts_enabled: true,
                  },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "organizations") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { slug: "rooted-meadows" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_accounts") {
          return {
            select: () => ({
              eq: async () => ({
                data: [
                  {
                    id: "billing-1",
                    family_id: "family-1",
                    default_payment_method_id: "pm_test",
                    autopay_enabled: true,
                    metadata: {},
                  },
                ],
                error: null,
              }),
            }),
          };
        }

        if (table === "guardians") {
          return {
            select: () => ({
              in: () => ({
                order: async () => ({
                  data: [{ family_id: "family-1", last_name: "Cecilia" }],
                  error: null,
                }),
              }),
              eq: () => ({
                not: () => ({
                  order: () => ({
                    limit: () => ({
                      maybeSingle: async () => ({
                        data: { user_id: "user-1" },
                        error: null,
                      }),
                    }),
                  }),
                }),
                maybeSingle: async () => ({
                  data: { user_id: "user-1" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_splits") {
          return {
            select: () => ({
              in: async () => ({
                data: [],
                error: null,
              }),
            }),
          };
        }

        if (table === "tuition_charges") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  in: () => ({
                    is: async () => ({
                      data: [
                        {
                          id: "charge-1",
                          amount_cents: 72000,
                          paid_cents: 72000,
                          label: "August tuition",
                          currency: "USD",
                          guardian_id: null,
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "user_stripe_customers") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { stripe_customer_id: "cus_test" },
                  error: null,
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${table}`);
      },
    };

    const result = await processAutopayForOrganization(supabase as never, "org-1");

    assert.equal(result.processed, 0);
    assert.equal(result.failed, 0);
    assert.equal(result.skipped, 1);
    assert.equal(result.dueCandidates, 0);
    assert.equal(result.lines.length, 1);
    assert.equal(result.lines[0]?.outcome, "skipped");
    assert.equal(result.lines[0]?.skipReason, "zero_balance");
    assert.equal(result.lines[0]?.chargeLabel, "August tuition");
    assert.equal(result.lines[0]?.familyLabel, "Cecilia family");
  });

  it("charges family-level due tuition when autopay is stored per guardian without billing split", async () => {
    setStripeClientForTests({
      paymentMethods: {
        retrieve: async () => ({ id: "pm_guardian" }),
        update: async () => ({}),
      },
      paymentIntents: {
        create: async () => ({ id: "pi_test", status: "succeeded" }),
      },
    } as never);

    const supabase = {
      from(table: string) {
        if (table === "organization_payment_accounts") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    organization_id: "org-1",
                    stripe_connect_account_id: "acct_test",
                    onboarding_status: "complete",
                    charges_enabled: true,
                    payouts_enabled: true,
                  },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "organizations") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { slug: "rooted-meadows" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_accounts") {
          return {
            select: () => ({
              eq: async () => ({
                data: [
                  {
                    id: "billing-1",
                    family_id: "family-thompson",
                    default_payment_method_id: "pm_default",
                    autopay_enabled: false,
                    metadata: {
                      autopayByGuardian: {
                        "guardian-amy": true,
                      },
                    },
                  },
                ],
                error: null,
              }),
            }),
          };
        }

        if (table === "guardians") {
          return {
            select: () => ({
              in: () => ({
                order: async () => ({
                  data: [{ family_id: "family-thompson", last_name: "Thompson" }],
                  error: null,
                }),
              }),
              eq: () => ({
                maybeSingle: async () => ({
                  data: { user_id: "user-amy" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "tuition_billing_splits") {
          return {
            select: () => ({
              in: async () => ({
                data: [],
                error: null,
              }),
            }),
          };
        }

        if (table === "tuition_charges") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  in: () => ({
                    is: async () => ({
                      data: [
                        {
                          id: "charge-sep",
                          amount_cents: 72000,
                          paid_cents: 0,
                          label: "Sep Tuition",
                          currency: "USD",
                          guardian_id: null,
                        },
                      ],
                      error: null,
                    }),
                    eq: async () => ({
                      data: [],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
            update: () => ({
              eq: async () => ({ error: null }),
            }),
          };
        }

        if (table === "family_payment_methods") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: { stripe_payment_method_id: "pm_guardian" },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "user_stripe_customers") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { stripe_customer_id: "cus_amy" },
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "application_payments") {
          return applicationPaymentsListMock({
            insert: () => ({
              select: () => ({
                single: async () => ({
                  data: {
                    id: "payment-1",
                    status: "pending",
                  },
                  error: null,
                }),
              }),
            }),
            update: () => ({
              eq: async () => ({ error: null }),
            }),
          });
        }

        if (table === "activity_events") {
          return {
            insert: async () => ({ error: null }),
          };
        }

        if (table === "families" || table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { name: "Thompson Family", email: "amy@example.com" },
                  error: null,
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${table}`);
      },
    };

    const result = await processAutopayForOrganization(supabase as never, "org-1");

    assert.equal(result.dueCandidates, 1);
    assert.ok(
      result.processed === 1 || result.failed === 1,
      "expected autopay to attempt the family-level charge",
    );
    assert.equal(result.lines[0]?.chargeLabel, "Sep Tuition");
  });
});

describe("tuitionRefundBlockReason", () => {
  it("allows an ordinary fully applied payment", () => {
    assert.equal(
      tuitionRefundBlockReason({ amountCents: 50000, amountAppliedCents: 50000, isPrepayment: false }),
      null,
    );
  });

  it("treats a payment with no applied amount as fully applied", () => {
    assert.equal(
      tuitionRefundBlockReason({ amountCents: 50000, amountAppliedCents: null, isPrepayment: false }),
      null,
    );
  });

  it("blocks a tuition prepayment, which lowered the installments", () => {
    assert.equal(
      tuitionRefundBlockReason({ amountCents: 30000, amountAppliedCents: 30000, isPrepayment: true }),
      "prepayment",
    );
  });

  it("blocks an overpayment whose surplus went to later installments", () => {
    assert.equal(
      tuitionRefundBlockReason({ amountCents: 60000, amountAppliedCents: 50000, isPrepayment: false }),
      "surplus",
    );
  });
  it("blocks a payment whose charge was voided after it was paid", () => {
    assert.equal(
      tuitionRefundBlockReason({
        amountCents: 20000,
        amountAppliedCents: 20000,
        isPrepayment: false,
        chargeVoided: true,
      }),
      "voided",
    );
  });
});

describe("refundTuitionPayment", () => {
  after(() => {
    setStripeClientForTests(null);
  });

  function refundFixture(input: {
    amountCents: number;
    amountAppliedCents: number | null;
    charge: Record<string, unknown>;
  }) {
    const updates: Array<{ table: string; patch: Record<string, unknown> }> = [];
    const rows: Record<string, Record<string, unknown>> = {
      application_payments: {
        id: "pay-1",
        organization_id: "org-1",
        family_id: "fam-1",
        tuition_charge_id: "charge-1",
        status: "succeeded",
        stripe_payment_intent_id: "pi_1",
        amount_cents: input.amountCents,
        amount_applied_cents: input.amountAppliedCents,
        label: "Charge",
      },
      tuition_charges: {
        id: "charge-1",
        organization_id: "org-1",
        family_id: "fam-1",
        assignment_id: "asg-1",
        guardian_id: null,
        label: "Charge",
        status: "paid",
        amount_cents: input.amountCents,
        paid_cents: input.amountCents,
        due_date: "2026-09-01",
        metadata: {},
        ...input.charge,
      },
    };
    const supabase = {
      from(table: string) {
        const chain = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: async () => ({ data: rows[table] ?? null, error: null }),
          update(patch: Record<string, unknown>) {
            updates.push({ table, patch });
            return { eq: async () => ({ error: null }) };
          },
        };
        return chain;
      },
    };
    let stripeRefunds = 0;
    setStripeClientForTests({
      refunds: {
        create: async () => {
          stripeRefunds++;
          return {};
        },
      },
    } as never);
    return { supabase, updates, stripeRefunds: () => stripeRefunds };
  }

  it("refuses a prepayment refund before Stripe is called", async () => {
    const fixture = refundFixture({
      amountCents: 30000,
      amountAppliedCents: 30000,
      charge: { charge_type: "invoice", metadata: { invoiceKind: "tuition_prepayment" } },
    });

    await assert.rejects(
      refundTuitionPayment(fixture.supabase as never, "pay-1", { skip: true }),
      (error: unknown) =>
        error instanceof TuitionRefundBlockedError &&
        error.status === 409 &&
        error.code === "prepayment_refund_blocked",
    );
    assert.equal(fixture.stripeRefunds(), 0);
    assert.deepEqual(fixture.updates, []);
  });

  it("refuses an overpayment refund before Stripe is called", async () => {
    const fixture = refundFixture({
      amountCents: 60000,
      amountAppliedCents: 50000,
      charge: { charge_type: "tuition" },
    });

    await assert.rejects(
      refundTuitionPayment(fixture.supabase as never, "pay-1", { skip: true }),
      (error: unknown) =>
        error instanceof TuitionRefundBlockedError && error.code === "surplus_refund_blocked",
    );
    assert.equal(fixture.stripeRefunds(), 0);
    assert.deepEqual(fixture.updates, []);
  });

  it("refuses a refund on a voided charge before Stripe is called", async () => {
    const fixture = refundFixture({
      amountCents: 20000,
      amountAppliedCents: 20000,
      charge: { charge_type: "tuition", status: "void", amount_cents: 72000 },
    });

    await assert.rejects(
      refundTuitionPayment(fixture.supabase as never, "pay-1", { skip: true }),
      (error: unknown) =>
        error instanceof TuitionRefundBlockedError && error.code === "voided_refund_blocked",
    );
    assert.equal(fixture.stripeRefunds(), 0);
    assert.deepEqual(fixture.updates, []);
  });

  it("still refunds an ordinary payment and reopens its charge", async () => {
    const fixture = refundFixture({
      amountCents: 50000,
      amountAppliedCents: 50000,
      charge: { charge_type: "tuition" },
    });

    await refundTuitionPayment(fixture.supabase as never, "pay-1", { skip: true });

    assert.equal(fixture.stripeRefunds(), 1);
    assert.deepEqual(
      fixture.updates.map((update) => update.table),
      ["application_payments", "tuition_charges"],
    );
  });
});
