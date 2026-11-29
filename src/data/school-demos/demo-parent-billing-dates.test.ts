import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDemoParentBillingDates,
  buildDemoParentBillingInitialData,
  buildDemoParentBillingPageMeta,
  buildDemoWalkthroughBillingData,
  buildDemoWalkthroughBillingMeta,
} from "@/data/school-demos/demo-parent-portal-fixtures";
import { demoLeads as athenaLeads } from "@/data/school-demos/admin-content/athena-microacademy";
import { athenaMicroacademyConfig } from "@/data/school-demos/athena-microacademy";
import {
  resolveDemoWalkthroughFamily,
  resolveDemoWalkthroughTuition,
  splitIntoPayments,
} from "@/data/school-demos/walkthrough-story";
import { daysUntilDue, formatDueCountdown } from "@/lib/tuition/due-date-display";

describe("demo parent billing dates", () => {
  it("counts from the given day", () => {
    const dates = buildDemoParentBillingDates(new Date("2026-11-27T23:30:00.000Z"));
    assert.equal(dates.tuitionDueDate, "2026-12-15");
    assert.equal(dates.feeDueDate, "2027-01-01");
    assert.equal(dates.sentAt, "2026-11-17T12:00:00.000Z");
  });

  it("never shows the demo's next payment as overdue", () => {
    const data = buildDemoParentBillingInitialData();
    const next = data.familySummary.nextCharge;
    assert.ok(next);
    assert.ok(daysUntilDue(next.dueDate) > 0);
    assert.notEqual(formatDueCountdown(next.dueDate).urgency, "overdue");
    for (const charge of data.charges) assert.ok(daysUntilDue(charge.dueDate) > 0, charge.id);
    assert.equal(buildDemoParentBillingPageMeta().nextDueDate, next.dueDate);
  });
});

describe("demo walkthrough tuition (step 6)", () => {
  const family = resolveDemoWalkthroughFamily(
    athenaLeads as unknown as Parameters<typeof resolveDemoWalkthroughFamily>[0],
  );

  it("follows the admin's new lead", () => {
    assert.equal(family?.guardianName, "Jennifer Walsh");
    assert.equal(family?.studentName, "Ethan Walsh");
  });

  it("bills Athena's $17,000 with TEFA's $10,474 off, in payments that add up", () => {
    assert.ok(family);
    const tuition = resolveDemoWalkthroughTuition(athenaMicroacademyConfig);
    assert.equal(tuition.annualCents, 1_700_000);
    assert.equal(tuition.funding?.amountCents, 1_047_400);
    const data = buildDemoWalkthroughBillingData({ family, tuition });
    const owed = data.charges.reduce((sum, charge) => sum + charge.amountCents, 0);
    assert.equal(owed, 1_700_000 - 1_047_400);
    assert.equal(data.familySummary.totalRemainingCents, owed);
    assert.equal(data.charges.length, 12);
    // Whole dollars, as the portal shows them: 11 × $544 + $542.
    for (const charge of data.charges) assert.equal(charge.amountCents % 100, 0);
    assert.equal(data.familySummary.nextCharge?.amountCents, data.charges[0].amountCents);
    assert.equal(buildDemoWalkthroughBillingMeta(data).openChargeCount, 12);
  });

  it("never applies TEFA to the made-up default price", () => {
    const unpriced = {
      ...athenaMicroacademyConfig,
      tuition: undefined,
      programs: { ...athenaMicroacademyConfig.programs, items: [] },
    };
    const tuition = resolveDemoWalkthroughTuition(unpriced);
    assert.equal(tuition.funding, null);
    assert.equal(tuition.programName, null);
  });

  it("reads a yearly price off the website's programs", () => {
    const tuition = resolveDemoWalkthroughTuition(
      { ...athenaMicroacademyConfig, tuition: undefined },
      "Part-Time · 5 Days",
    );
    assert.equal(tuition.annualCents, 1_020_000);
    assert.ok(tuition.funding === null || tuition.funding.amountCents < tuition.annualCents);
  });

  it("splits into whole-dollar payments that add up", () => {
    assert.deepEqual(splitIntoPayments(652_600, 12).slice(-2), [54_400, 54_200]);
    assert.equal(splitIntoPayments(652_600, 12).reduce((a, b) => a + b, 0), 652_600);
    assert.deepEqual(splitIntoPayments(1_250_000, 10), Array(10).fill(125_000));
  });
});
