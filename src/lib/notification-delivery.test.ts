import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deliverZohoEmail, ensureZohoConfigured } from "@/lib/notification-delivery";
import { sendApplicationSubmittedConfirmation, sendTuitionInvoiceEmail } from "@/lib/emails";

describe("notification-delivery", () => {
  it("ensureZohoConfigured throws when outbound email is disabled", async () => {
    const previous = process.env.DISABLE_OUTBOUND_EMAIL;
    process.env.DISABLE_OUTBOUND_EMAIL = "1";

    try {
      await assert.rejects(
        () => ensureZohoConfigured("Test channel"),
        /Zoho outbound email is not configured/,
      );
    } finally {
      if (previous === undefined) {
        delete process.env.DISABLE_OUTBOUND_EMAIL;
      } else {
        process.env.DISABLE_OUTBOUND_EMAIL = previous;
      }
    }
  });

  it("deliverZohoEmail skips without throwing when outbound email is disabled", async () => {
    const previous = process.env.DISABLE_OUTBOUND_EMAIL;
    process.env.DISABLE_OUTBOUND_EMAIL = "true";

    try {
      await assert.doesNotReject(
        () =>
          deliverZohoEmail({
            channel: "Test email",
            toAddress: "test@example.com",
            subject: "Subject",
            content: "<p>Hi</p>",
            discord: {
              channel: "test_email",
              audience: "prospect",
            },
          }),
      );
    } finally {
      if (previous === undefined) {
        delete process.env.DISABLE_OUTBOUND_EMAIL;
      } else {
        process.env.DISABLE_OUTBOUND_EMAIL = previous;
      }
    }
  });

  it("sendApplicationSubmittedConfirmation skips without throwing when outbound email is disabled", async () => {
    const previous = process.env.DISABLE_OUTBOUND_EMAIL;
    process.env.DISABLE_OUTBOUND_EMAIL = "1";

    try {
      await assert.doesNotReject(
        () =>
          sendApplicationSubmittedConfirmation({
            name: "Emily Bramwell",
            email: "parent@example.com",
            schoolName: "Rooted Meadows Waldorf School",
            formTitle: "Kindergarten Co-op Application",
            applyDashboardUrl: "https://example.com/apply",
          }),
      );
    } finally {
      if (previous === undefined) {
        delete process.env.DISABLE_OUTBOUND_EMAIL;
      } else {
        process.env.DISABLE_OUTBOUND_EMAIL = previous;
      }
    }
  });

  it("sendTuitionInvoiceEmail reports a skipped send as ok when outbound email is disabled", async () => {
    const previous = process.env.DISABLE_OUTBOUND_EMAIL;
    process.env.DISABLE_OUTBOUND_EMAIL = "1";

    try {
      const result = await sendTuitionInvoiceEmail({
        to: "parent@example.com",
        schoolName: "Rooted Meadows Waldorf School",
        html: "<p>Invoice</p>",
      });
      assert.deepEqual(result, { ok: true });
    } finally {
      if (previous === undefined) {
        delete process.env.DISABLE_OUTBOUND_EMAIL;
      } else {
        process.env.DISABLE_OUTBOUND_EMAIL = previous;
      }
    }
  });
});
