import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLlmsTxt } from "../llms-txt";
import { HOME_FAQ } from "../faq";
import {
  PRICING_BANDS,
  PRICING_COMPARE_COPY,
  PRICING_COMPARE_GROUPS,
  PRICING_FAQ,
  PRICING_HIGH_PRICE,
  PRICING_LOW_PRICE,
  PRICING_MARKET_COPY,
  PRICING_PATH,
  PRICING_PLANS,
  PRICING_RULES,
  PRICING_SHORT_SUMMARY,
  PRICING_SUMMARY,
  PRICING_TERMS_VENDORS,
  bandForStudents,
  dayOneCommitment,
  firstYearCost,
  FOUNDING_OFFER_OPEN,
  fromPriceToday,
  priceToday,
  setupFeeToday,
  showsFoundingPrice,
  fromPrice,
  getPlan,
  pricingTermsRows,
  schoolcuesMonthly,
  gradelinkAdmissionsYearly,
  gradelinkMonthly,
  gradelinkSetup,
  vendorReceipt,
} from "./pricing";

describe("pricing", () => {
  it("prices banded plans for at least three sizes, rising with school size", () => {
    for (const plan of PRICING_PLANS) {
      const listed = PRICING_BANDS.map((b) => plan.prices[b.id]).filter((p): p is number => p !== null);
      assert.ok(listed.length >= 3, `${plan.id} lists at least three bands`);
      for (let i = 1; i < listed.length; i += 1) assert.ok(listed[i] >= listed[i - 1], `${plan.id} never gets cheaper as a school grows`);
    }
  });

  it("keeps Starter one flat price at every size", () => {
    const starter = getPlan("starter");
    assert.equal(starter.flat, true);
    assert.equal(new Set(Object.values(starter.prices)).size, 1);
  });

  it("orders the plans Starter < Plus < Premium at every size", () => {
    const [starter, plus, premium] = (["starter", "plus", "premium"] as const).map(getPlan);
    for (const band of PRICING_BANDS) {
      const w = plus.prices[band.id];
      const c = premium.prices[band.id];
      assert.equal(w === null, c === null, `${band.id}: both banded plans are priced or both are custom`);
      if (w === null || c === null) continue;
      assert.ok(w > (starter.prices[band.id] as number));
      assert.ok(c > w);
    }
  });

  it("features Plus only, with the Most popular badge", () => {
    assert.deepEqual(
      PRICING_PLANS.filter((p) => p.featured).map((p) => p.id),
      ["plus"],
    );
    assert.deepEqual(
      PRICING_PLANS.filter((p) => p.badge).map((p) => [p.id, p.badge]),
      [["plus", "Most popular"]],
    );
  });

  it("makes the founding price 25% off the standard price, landing on whole dollars", () => {
    const plus = getPlan("plus");
    const premium = getPlan("premium");
    assert.deepEqual(plus.prices, { small: 159, medium: 239, large: 359, xl: null });
    assert.deepEqual(premium.prices, { small: 345, medium: 479, large: 665, xl: null });
    assert.deepEqual(
      PRICING_BANDS.map((b) => priceToday(plus, b.id)),
      [119, 179, 269, null],
    );
    assert.deepEqual(
      PRICING_BANDS.map((b) => priceToday(premium, b.id)),
      [259, 359, 499, null],
    );
  });

  it("charges setup once on Plus and Premium only, half off for founding schools", () => {
    assert.equal(getPlan("starter").setupFee, 0);
    assert.equal(getPlan("plus").setupFee, 799);
    assert.equal(getPlan("premium").setupFee, 1599);
    assert.equal(setupFeeToday(getPlan("plus")), 399);
    assert.equal(setupFeeToday(getPlan("premium")), 799);
    assert.equal(setupFeeToday(getPlan("starter")), 0);
  });

  it("gives Starter no founding price", () => {
    const starter = getPlan("starter");
    assert.equal(showsFoundingPrice(starter), false);
    assert.equal(priceToday(starter, "small"), 19);
  });

  it("states the published range at today's prices", () => {
    assert.equal(FOUNDING_OFFER_OPEN, true);
    assert.equal(PRICING_LOW_PRICE, 19);
    assert.equal(PRICING_HIGH_PRICE, 499);
    assert.equal(fromPrice(getPlan("plus")), 159);
    assert.equal(fromPriceToday(getPlan("plus")), 119);
    assert.equal(fromPriceToday(getPlan("premium")), 259);
  });

  it("names the founding offer, both prices and its limit in the FAQ and summary", () => {
    assert.match(PRICING_SUMMARY, /founding schools/);
    assert.match(PRICING_SUMMARY, /\$159 a month/);
    assert.match(PRICING_SUMMARY, /\$119 a month/);
    const faq = PRICING_FAQ.find((f) => /founding/.test(f.question));
    assert.ok(faq);
    assert.match(faq.answer, /\$119 a month instead of \$159/);
    assert.match(faq.answer, /standard price/);
  });

  it("marks every plan in every comparison row", () => {
    for (const group of PRICING_COMPARE_GROUPS) {
      for (const row of group.rows) {
        for (const plan of PRICING_PLANS) assert.notEqual(row.marks[plan.id], undefined, `${row.label} / ${plan.id}`);
      }
    }
  });

  it("appears in llms.txt and the home FAQ, with no Free plan left", () => {
    const txt = buildLlmsTxt();
    assert.match(txt, /## Pricing/);
    assert.ok(txt.includes(PRICING_SUMMARY));
    assert.ok(txt.includes(PRICING_PATH));
    assert.ok(HOME_FAQ.some((f) => f.answer.includes(PRICING_SHORT_SUMMARY)));
    assert.ok(PRICING_SHORT_SUMMARY.split(" ").length < 60, "the visible pricing answer stays short");
    assert.match(PRICING_SHORT_SUMMARY, /\$19 a month.*\$159 a month.*\$345.*\$119.*\$399/);
    assert.match(PRICING_SUMMARY, /Starter/);
    for (const text of [PRICING_SUMMARY, ...PRICING_FAQ.map((f) => `${f.question} ${f.answer}`)]) {
      assert.doesNotMatch(text, /Free plan|Enrollment & Billing|free trial|days free|free setup/i);
    }
  });

  it("uses the new plan names everywhere, with no Brightwheel", () => {
    const texts = [
      PRICING_SUMMARY,
      PRICING_COMPARE_COPY.body,
      JSON.stringify(PRICING_MARKET_COPY),
      JSON.stringify(PRICING_PLANS),
      ...PRICING_RULES.map((r) => `${r.title} ${r.body}`),
      ...PRICING_FAQ.map((f) => `${f.question} ${f.answer}`),
    ];
    for (const text of texts) assert.doesNotMatch(text, /Whole School|Concierge|Brightwheel/);
  });

  it("maps a student count to its size band", () => {
    assert.equal(bandForStudents(10), "small");
    assert.equal(bandForStudents(25), "small");
    assert.equal(bandForStudents(50), "medium");
    assert.equal(bandForStudents(100), "large");
    assert.equal(bandForStudents(121), "xl");
  });

  it("works out the first year against Sycamore at 25 students and $10,000 tuition", () => {
    assert.deepEqual(firstYearCost("mudkitchen", 25, 10000), { setup: 399, subscription: 1428, extraPaymentFees: 0, total: 1827 });
    assert.deepEqual(firstYearCost("sycamore", 25, 10000), { setup: 2500, subscription: 1200, extraPaymentFees: 2500, total: 6200 });
  });

  it("works out what you've signed up for before you can leave", () => {
    assert.equal(dayOneCommitment("mudkitchen", 25)?.total, 518);
    assert.equal(dayOneCommitment("sycamore", 25)?.total, 4300);
  });

  it("is cheaper than Sycamore at every calculator size, even with no tuition", () => {
    for (const n of [10, 25, 50, 100]) {
      for (const tuition of [0, 10000]) {
        const ours = firstYearCost("mudkitchen", n, tuition)?.total as number;
        const theirs = firstYearCost("sycamore", n, tuition)?.total as number;
        assert.ok(ours < theirs, `${n} students, $${tuition}`);
      }
    }
  });

  it("prices SchoolCues Unify from its own page, a year upfront", () => {
    assert.deepEqual(firstYearCost("schoolcues", 10, 10000), { setup: 0, subscription: 1788, extraPaymentFees: 0, total: 1788 });
    assert.equal(firstYearCost("schoolcues", 25, 10000)?.total, 2508);
    assert.equal(dayOneCommitment("schoolcues", 25)?.total, 2508);
    assert.equal(firstYearCost("schoolcues", 25, 10000)?.atLeast, undefined);
    assert.deepEqual(schoolcuesMonthly(50), { price: 239, atLeast: true });
    assert.equal(firstYearCost("schoolcues", 100, 10000)?.atLeast, true);
  });

  it("fills every cell of the side-by-side grid", () => {
    for (const n of [10, 25, 50, 100]) {
      for (const row of pricingTermsRows(n)) {
        for (const v of PRICING_TERMS_VENDORS) {
          const cell = row.cells[v.id];
          assert.ok(cell === true || (typeof cell === "string" && cell.length > 0), `${n} / ${row.label} / ${v.id}`);
        }
      }
    }
  });
});

describe("gradelink pricing", () => {
  it("follows Gradelink's own price calculator", () => {
    assert.deepEqual([10, 25, 50, 100].map(gradelinkMonthly), [99, 99, 121, 164]);
    assert.equal(gradelinkSetup(25), 299);
    assert.equal(gradelinkSetup(100), 300);
    assert.equal(gradelinkAdmissionsYearly(25), 249);
    assert.equal(gradelinkAdmissionsYearly(100), 500);
  });
});

describe("comparison receipts", () => {
  it("lists each company's first year and contract at 25 students and $10,000 tuition", () => {
    const pick = (r: ReturnType<typeof vendorReceipt>) =>
      r && [r.monthly, r.setup, r.extraPaymentFees, r.firstYear, r.term, r.owedBeforeLeaving, r.atLeast];
    assert.deepEqual(pick(vendorReceipt("mudkitchen", 25, 10000)), [119, 399, 0, 1827, "Month to month", 518, false]);
    assert.deepEqual(pick(vendorReceipt("schoolcues", 25, 10000)), [209, 0, 0, 2508, "12 months, paid upfront", 2508, false]);
    assert.deepEqual(pick(vendorReceipt("sycamore", 25, 10000)), [100, 2500, 2500, 6200, "18-month minimum", 4300, false]);
  });

  it("marks SchoolCues as a starting price above 30 students", () => {
    assert.equal(vendorReceipt("schoolcues", 50, 10000)?.atLeast, true);
  });
});
