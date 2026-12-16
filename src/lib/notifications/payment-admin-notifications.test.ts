import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPaymentReceivedAdminNotificationHtml } from "@/lib/emails";

describe("buildPaymentReceivedAdminNotificationHtml", () => {
  it("includes payment details and admin CTA", () => {
    const html = buildPaymentReceivedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentTypeLabel: "Tuition",
      payerLabel: "Sparhawk Family",
      amountCents: 42000,
      chargedAmountCents: 42339,
      processingFeeCents: 339,
      paymentMethodLabel: "ACH",
      paidAtLabel: "August 29, 2026 at 2:47 PM",
      studentName: "Olivia Sparhawk",
      chargeLabel: "Aug Tuition",
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/payments",
    });

    assert.match(html, /Payment Received/);
    assert.match(html, /Sparhawk Family/);
    assert.match(html, /Olivia Sparhawk/);
    assert.match(html, /View payments/);
    assert.match(html, /423\.39/);
  });

  it("renders combined line items when provided", () => {
    const html = buildPaymentReceivedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentTypeLabel: "Tuition",
      payerLabel: "Thompson Family",
      amountCents: 144000,
      chargedAmountCents: 145000,
      processingFeeCents: 1000,
      paymentMethodLabel: "ACH",
      paidAtLabel: "August 29, 2026 at 2:52 PM",
      lineItems: [
        {
          studentName: "Maggie Thompson",
          label: "Aug Tuition",
          amountCents: 72000,
        },
        {
          studentName: "Nina Thompson",
          label: "Aug Tuition",
          amountCents: 72000,
        },
      ],
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/admissions/payments",
    });

    assert.match(html, /Maggie Thompson/);
    assert.match(html, /Nina Thompson/);
    assert.match(html, /1,450\.00/);
  });
});

describe("invoice payment admin notifications", () => {
  // Imported lazily so the top-level emails import above stays unchanged.
  const load = () => import("@/lib/notifications/payment-admin-notifications");

  it("labels an invoice payment and links to Tuition → Invoices", async () => {
    const { invoiceAdminNotificationFields } = await load();
    const fields = invoiceAdminNotificationFields(
      { chargeType: "invoice", metadata: { invoiceKind: "incidental" } },
      "rooted-meadows",
      "https://trymudkitchen.com",
    );
    assert.deepEqual(fields, {
      paymentTypeLabel: "Invoice",
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/my_school/tuition?tab=invoices",
      ctaLabel: "View invoices",
    });

    const prepay = invoiceAdminNotificationFields(
      { chargeType: "invoice", metadata: { invoiceKind: "tuition_prepayment" } },
      "rooted-meadows",
      "https://trymudkitchen.com",
    );
    assert.equal(prepay?.paymentTypeLabel, "Tuition prepayment");
  });

  it("leaves tuition and missing charges alone", async () => {
    const { invoiceAdminNotificationFields } = await load();
    assert.equal(
      invoiceAdminNotificationFields({ chargeType: "tuition", metadata: {} }, "rooted-meadows"),
      null,
    );
    assert.equal(invoiceAdminNotificationFields(null, "rooted-meadows"), null);
  });

  it("renders the invoice label, article and button in the email", () => {
    const html = buildPaymentReceivedAdminNotificationHtml({
      schoolName: "Rooted Meadows Waldorf School",
      paymentTypeLabel: "Invoice",
      payerLabel: "Cecilia Family",
      amountCents: 1250,
      chargedAmountCents: 1250,
      paymentMethodLabel: "Card",
      paidAtLabel: "December 14, 2026 at 9:00 AM",
      studentName: "Caleb Cecilia",
      chargeLabel: "Field trip",
      paymentsAdminUrl:
        "https://trymudkitchen.com/school/rooted-meadows/admin/my_school/tuition?tab=invoices",
      ctaLabel: "View invoices",
    });
    assert.match(html, /completed an invoice payment/);
    assert.match(html, /View invoices/);
    assert.match(html, /tab=invoices/);
    assert.match(html, /12\.50/);
  });

  it("does not post to Discord for a non-invoice charge", async () => {
    const { notifyInvoicePaymentDiscord } = await load();
    const admin = new Proxy({}, {
      get() {
        throw new Error("should not query");
      },
    });
    const payment = { id: "p1", status: "succeeded" } as never;
    await notifyInvoicePaymentDiscord(admin as never, payment, null);
    await notifyInvoicePaymentDiscord(admin as never, payment, {
      id: "c1",
      chargeType: "tuition",
      metadata: {},
    } as never);
  });

  it("reports a Discord failure and still resolves when logging throws", async () => {
    const { notifyInvoicePaymentDiscord } = await load();
    const logged: string[] = [];
    const admin = {
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: async () => ({ data: null, error: { message: "db down" } }),
                };
              },
            };
          },
        };
      },
    };
    await notifyInvoicePaymentDiscord(
      admin as never,
      { id: "p1", status: "succeeded", organizationId: "org-1" } as never,
      {
        id: "c1",
        chargeType: "invoice",
        metadata: { invoiceKind: "incidental" },
        label: "Field trip",
      } as never,
      {
        logFailure: async (_client, input) => {
          logged.push(`${input.operation}:${input.entityId}`);
          throw new Error("activity log down");
        },
      },
    );
    assert.deepEqual(logged, ["invoice_payment_discord:p1"]);
  });
});
