import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as demo from "./demo-tuition-preview";
import {
  buildHoneycombTuitionDashboardData,
  buildHoneycombTuitionFamilies,
  honeycombInstallmentCents,
} from "./honeycomb-tuition-fixtures";
import {
  buildMicahsTuitionDashboardData,
  buildMicahsTuitionFamilies,
  micahsSemesterCharges,
} from "./micahs-mission-tuition-fixtures";

function honeycomb() {
  const dashboard = buildHoneycombTuitionDashboardData();
  return {
    dashboard,
    state: demo.createDemoTuitionState(buildHoneycombTuitionFamilies(), dashboard.ratePlans, {
      installmentCents: honeycombInstallmentCents,
    }),
  };
}

const family = (state: demo.DemoTuitionState, id: string) => {
  const row = state.families.find((f) => f.familyId === id);
  assert.ok(row, id);
  return row;
};

describe("demo tuition preview (Honeycomb)", () => {
  it("builds charges and payments that match the fixture's numbers", () => {
    const { dashboard, state } = honeycomb();
    const paid = state.charges.reduce((sum, c) => sum + c.paidCents, 0);
    assert.equal(paid, dashboard.pageMeta.kpis.collectedYtdCents);
    assert.equal(state.payments.length, state.charges.filter((c) => c.status === "paid").length);
    // Nine payments September to May; Walsh starts in January (five).
    assert.equal(demo.chargesForFamily(state, "family-mitchell").length, 9);
    assert.equal(demo.chargesForFamily(state, "family-walsh").length, 5);
    // Wren pays the sibling rate.
    assert.ok(demo.chargesForFamily(state, "family-kimball").some((c) => c.amountCents === 29000));
  });

  it("leaves untouched families exactly as the fixture has them", () => {
    const fixtures = buildHoneycombTuitionFamilies();
    const { state } = honeycomb();
    const next = demo.unassign(state, "honeycomb-assignment-emma");
    for (const original of fixtures.filter((f) => f.familyId !== "family-mitchell")) {
      assert.deepEqual(family(next, original.familyId), original);
    }
  });

  it("unassigns and re-assigns a student", () => {
    const { state } = honeycomb();
    const off = demo.unassign(state, "honeycomb-assignment-emma");
    const mitchell = family(off, "family-mitchell");
    assert.equal(mitchell.assignments.length, 0);
    assert.equal(mitchell.unassignedEnrollments.length, 1);
    assert.equal(mitchell.readiness, "needs_assignment");
    // Paid months stay; future unpaid ones go.
    assert.ok(demo.chargesForFamily(off, "family-mitchell").every((c) => c.status === "paid"));

    const on = demo.assign(off, mitchell.unassignedEnrollments[0], mitchell.assignments[0]?.ratePlanId ?? state.ratePlans[0].id);
    assert.equal(family(on, "family-mitchell").assignments.length, 1);
    assert.equal(family(on, "family-mitchell").unassignedEnrollments.length, 0);
  });

  it("applies an adjustment to future payments only", () => {
    const { state } = honeycomb();
    const next = demo.saveAdjustment(state, {
      assignmentId: "honeycomb-assignment-emma",
      adjustmentType: "percent_discount",
      valuePercent: 10,
      valueCents: null,
      reason: "Financial aid",
      adjustedInstallmentCents: 28800,
    });
    const charges = demo.chargesForFamily(next, "family-mitchell");
    assert.ok(charges.filter((c) => c.status === "paid").every((c) => c.amountCents === 32000));
    assert.ok(charges.filter((c) => c.status !== "paid").every((c) => c.amountCents === 28800));
    const summary = family(next, "family-mitchell").assignments[0];
    assert.equal(summary.adjustmentSummaryLabel, "Financial aid");
    assert.equal(summary.rateCatalogDetailLabel, "$288/mo");
    assert.equal(demo.adjustSnapshot(next, "honeycomb-assignment-emma").existing.length, 1);
  });

  it("switches a tier from the Edit dialog", () => {
    const { state } = honeycomb();
    const current = demo.getAssignment(state, "honeycomb-assignment-rose");
    assert.ok(current);
    const next = demo.saveAssignment(state, {
      assignmentId: "honeycomb-assignment-rose",
      ratePlanId: current.assignment.ratePlanId,
      rateTierId: "honeycomb-tier-sibling",
      paymentPlanId: current.assignment.paymentPlanId,
      billingStart: current.assignment.effectiveStart,
    });
    const rose = family(next, "family-kimball").assignments.find((a) => a.assignmentId === "honeycomb-assignment-rose");
    assert.equal(rose?.tierLabel, "Sibling rate");
    assert.equal(rose?.rateCatalogDetailLabel, "$290/mo");
  });

  it("waives the overdue payment and clears the family's balance", () => {
    const { state } = honeycomb();
    const overdue = demo.chargesForFamily(state, "family-foster").find((c) => c.status === "overdue");
    assert.ok(overdue);
    const next = demo.waiveCharge(state, overdue.id);
    assert.equal(family(next, "family-foster").balanceDueCents, 0);
    assert.equal(family(next, "family-foster").status, "current");
    assert.equal(demo.kpiBreakdown(next, "at_risk", {}).familyCount, 0);
  });

  it("splits billing between two guardians", () => {
    const { state } = honeycomb();
    const { guardians } = demo.billingSplit(state, "family-chen");
    assert.equal(guardians.length, 2);
    const next = demo.saveBillingSplit(
      state,
      "family-chen",
      guardians.map((g) => ({ guardianId: g.id, guardianName: `${g.firstName} ${g.lastName}`, shareBps: 5000 })),
    );
    assert.equal(family(next, "family-chen").hasBillingSplit, true);
    assert.match(family(next, "family-chen").billingSplitSummary ?? "", /^50% Lily Chen \/ 50% /);
  });
});

function micahs() {
  const dashboard = buildMicahsTuitionDashboardData();
  const families = buildMicahsTuitionFamilies();
  return {
    dashboard,
    families,
    state: demo.createDemoTuitionState(families, dashboard.ratePlans, {
      chargesForAssignment: micahsSemesterCharges,
    }),
  };
}

describe("demo tuition preview (Micah's Mission)", () => {
  it("uses Fall and Spring charges that match the family cards", () => {
    const { dashboard, families, state } = micahs();
    const paid = state.charges.reduce((sum, charge) => sum + charge.paidCents, 0);
    assert.equal(paid, dashboard.pageMeta.kpis.collectedYtdCents);
    assert.ok(state.charges.every((charge) => charge.dueDate !== "2026-10-04"));
    for (const original of families) {
      assert.deepEqual(family(state, original.familyId), original);
    }

    const lewis = demo.chargesForFamily(state, "family-lewis");
    assert.equal(lewis.length, 2);
    assert.equal(lewis[0].dueDate, "2026-08-04");
    assert.equal(lewis[0].label, "Fall semester");
    assert.equal(lewis[0].amountCents, 500_000);
    assert.equal(lewis[0].paidCents, 500_000);
    assert.equal(lewis[0].status, "paid");
    assert.equal(lewis[1].dueDate, "2027-01-04");
    assert.equal(lewis[1].label, "Spring semester");
    assert.equal(lewis[1].amountCents, 500_000);
    assert.equal(lewis[1].paidCents, 0);
    assert.equal(family(state, "family-lewis").nextDue?.date, "2027-01-04");
    assert.equal(family(state, "family-lewis").nextDue?.amountCents, 500_000);
    assert.equal(family(state, "family-lewis").nextDue?.label, "Spring semester");

    const carter = demo.chargesForFamily(state, "family-carter");
    assert.equal(carter.length, 2);
    assert.equal(carter[0].amountCents, 500_000);
    assert.equal(carter[0].paidCents, 500_000);
    assert.equal(carter[0].status, "paid");
    assert.equal(carter[1].dueDate, "2027-01-04");
    assert.equal(carter[1].label, "Spring semester");
    assert.equal(carter[1].baseAmountCents, 500_000);
    assert.equal(carter[1].amountCents, 200_000);
    assert.equal(carter[1].paidCents, 0);

    const whitfield = demo.chargesForFamily(state, "family-whitfield");
    assert.equal(whitfield[0].dueDate, "2026-08-04");
    assert.equal(whitfield[0].amountCents, 500_000);
    assert.equal(whitfield[0].paidCents, 350_000);
    assert.equal(whitfield[0].status, "overdue");
    assert.equal(whitfield[1].dueDate, "2027-01-04");
    assert.equal(whitfield[1].amountCents, 500_000);
    assert.equal(whitfield[1].paidCents, 0);
    assert.equal(
      state.payments.find((payment) => payment.tuitionChargeId === whitfield[0].id)?.amountCents,
      350_000,
    );

    const brooks = demo.chargesForFamily(state, "family-brooks");
    assert.equal(brooks.length, 1);
    assert.equal(brooks[0].dueDate, "2027-01-04");
    assert.equal(brooks[0].label, "Spring semester");
    assert.equal(brooks[0].amountCents, 500_000);
    assert.equal(brooks[0].paidCents, 0);
  });

  it("keeps semester dates when a future Spring charge is adjusted", () => {
    const { state } = micahs();
    const next = demo.saveAdjustment(state, {
      assignmentId: "micahs-assignment-josiah",
      adjustmentType: "fixed_discount",
      valuePercent: null,
      valueCents: 50_000,
      reason: "Financial aid",
      adjustedInstallmentCents: 150_000,
    });
    const charges = demo.chargesForFamily(next, "family-carter");
    assert.deepEqual(
      charges.map((charge) => charge.dueDate),
      ["2026-08-04", "2027-01-04"],
    );
    assert.equal(charges[0].amountCents, 500_000);
    assert.equal(charges[0].status, "paid");
    assert.equal(charges[1].label, "Spring semester");
    assert.equal(charges[1].amountCents, 150_000);
    assert.equal(charges[1].paidCents, 0);
  });
});
