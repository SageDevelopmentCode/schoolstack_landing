import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INVOICE_EMAIL_FAILED,
  INVOICE_EMAIL_NO_ADDRESS,
  buildTuitionBillingDeepLink,
  deliverInvoiceEmails,
} from "./send-invoice";

describe("buildTuitionBillingDeepLink", () => {
  it("builds a parent billing deep link for a charge", () => {
    const url = buildTuitionBillingDeepLink(
      "rooted-meadows-demo",
      "charge-123",
      "https://schoolstack.test",
    );

    assert.equal(
      url,
      "https://schoolstack.test/school/rooted-meadows-demo/parent/billing?charge=charge-123",
    );
  });
});

describe("buildTuitionBillingDeepLink default site", () => {
  it("never links to localhost, even when the dev site URL is localhost", () => {
    const previous = process.env.NEXT_PUBLIC_SITE_URL;
    const previousOverride = process.env.EMAIL_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    delete process.env.EMAIL_SITE_URL;
    try {
      const url = buildTuitionBillingDeepLink("demo", "c-1");
      assert.equal(url.includes("localhost"), false);
      assert.match(url, /^https:\/\/.+\/school\/demo\/parent\/billing\?charge=c-1$/);
    } finally {
      if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previous;
      if (previousOverride !== undefined) process.env.EMAIL_SITE_URL = previousOverride;
    }
  });
});

describe("deliverInvoiceEmails", () => {
  it("says the family has no address when there is none, without sending", async () => {
    let sends = 0;
    const result = await deliverInvoiceEmails([], async () => {
      sends += 1;
      return { ok: true };
    });
    assert.deepEqual(result, {
      emailed: false,
      emailError: INVOICE_EMAIL_NO_ADDRESS,
      failures: [],
    });
    assert.equal(sends, 0);
  });

  it("keeps the thrown reason instead of losing it", async () => {
    const result = await deliverInvoiceEmails(["a@x.test"], async () => {
      throw new Error("Outbound email HTML contains localhost — fix site URL before sending");
    });
    assert.equal(result.emailed, false);
    assert.match(result.emailError ?? "", /localhost/);
    assert.deepEqual(result.failures, [result.emailError]);
  });

  it("tries every address and counts as emailed when any one goes out", async () => {
    const tried: string[] = [];
    const result = await deliverInvoiceEmails(["a@x.test", "b@x.test"], async (email) => {
      tried.push(email);
      if (email === "a@x.test") throw new Error("mailbox full");
      return { ok: true };
    });
    assert.deepEqual(tried, ["a@x.test", "b@x.test"]);
    assert.deepEqual(result, {
      emailed: true,
      emailError: null,
      failures: ["mailbox full"],
    });
  });

  it("uses a plain reason when the mail service just says no", async () => {
    const result = await deliverInvoiceEmails(["a@x.test"], async () => ({ ok: false }));
    assert.deepEqual(result, {
      emailed: false,
      emailError: INVOICE_EMAIL_FAILED,
      failures: [INVOICE_EMAIL_FAILED],
    });
  });
});
