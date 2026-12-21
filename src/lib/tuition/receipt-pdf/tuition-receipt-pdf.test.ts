import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ParentTuitionPaymentRecord } from "../payments";
import { renderTuitionReceiptPdf } from "./render-tuition-receipt-pdf";
import {
  buildTuitionReceiptPdfInput,
  tuitionReceiptNumber,
  tuitionReceiptPdfFileName,
} from "./tuition-receipt-pdf";

function payment(overrides: Partial<ParentTuitionPaymentRecord>): ParentTuitionPaymentRecord {
  return {
    id: "9f1c2b3a-0000-4000-8000-000000000001",
    organizationId: "org-1",
    applicationId: null,
    familyId: "family-a",
    tuitionChargeId: "charge-1",
    paymentType: "tuition",
    enrollmentChecklistItemId: null,
    label: "January Tuition",
    payerUserId: null,
    stripeCheckoutSessionId: "cs_1",
    stripePaymentIntentId: null,
    amountCents: 85000,
    amountAppliedCents: 85000,
    chargedAmountCents: 87500,
    processingFeeCents: 2500,
    paymentMethodType: "card",
    currency: "usd",
    status: "succeeded",
    stripeProviderStatus: null,
    paidAt: "2026-12-18T21:42:00Z",
    createdAt: "2026-12-18T21:41:00Z",
    studentFirstName: "Ava",
    enrollmentId: "enr-1",
    ...overrides,
  };
}

const organization = {
  name: "Willow Creek Microschool",
  slug: "willow-creek",
  timeZone: "America/Chicago",
  logo: null,
};
const payer = { name: "José Martínez", email: "parent@example.com" };

describe("tuitionReceiptNumber", () => {
  it("is the same for every payment of a combined checkout, whatever the order", () => {
    assert.equal(tuitionReceiptNumber(["b-id", "a1b2c3d4-ffff"]), "R-A1B2C3D4");
    assert.equal(tuitionReceiptNumber(["a1b2c3d4-ffff", "b-id"]), "R-A1B2C3D4");
  });
});

describe("tuitionReceiptPdfFileName", () => {
  it("uses the paid date in the school's timezone", () => {
    // 03:00 UTC on Dec 19 is still Dec 18 in Chicago.
    assert.equal(
      tuitionReceiptPdfFileName("willow-creek", "2026-12-19T03:00:00Z", "America/Chicago"),
      "receipt-willow-creek-2026-12-18.pdf",
    );
  });
});

describe("buildTuitionReceiptPdfInput", () => {
  it("builds a combined receipt with full student names, invoice tags and totals", () => {
    const built = buildTuitionReceiptPdfInput({
      payments: [
        payment({}),
        payment({
          id: "9f1c2b3a-0000-4000-8000-000000000002",
          tuitionChargeId: "charge-2",
          label: "Field trip",
          amountCents: 1250,
          amountAppliedCents: 1250,
          chargedAmountCents: 1290,
          processingFeeCents: 40,
          invoiceKind: "incidental",
          studentFirstName: "Leo",
        }),
      ],
      studentNameByChargeId: new Map([["charge-1", "Ava Martínez"]]),
      organization,
      payer,
      now: new Date("2026-12-21T15:00:00Z"),
    });

    assert.ok(built);
    assert.equal(built.fileName, "receipt-willow-creek-2026-12-18.pdf");
    assert.equal(built.pdf.receiptNumber, "R-9F1C2B3A");
    assert.deepEqual(
      built.pdf.lineItems.map((item) => [item.studentName, item.chargeLabel, item.tagLabel]),
      [
        ["Ava Martínez", "January Tuition", null],
        ["Leo", "Field trip", "Invoice"],
      ],
    );
    assert.equal(built.pdf.schoolAmountCents, 86250);
    assert.equal(built.pdf.processingFeeCents, 2540);
    assert.equal(built.pdf.totalPaidCents, 88790);
    assert.equal(built.pdf.paymentMethodLabel, "Card");
    assert.equal(built.pdf.issuedAtLabel, "Dec 21, 2026");
    assert.deepEqual(built.pdf.notes, []);
  });

  it("notes a lump-sum split and a bank payment that is still clearing", () => {
    const built = buildTuitionReceiptPdfInput({
      payments: [
        payment({
          stripeCheckoutSessionId: null,
          amountCents: 120000,
          amountAppliedCents: 85000,
          chargedAmountCents: 120000,
          processingFeeCents: null,
          paymentMethodType: "us_bank_account",
          stripeProviderStatus: "processing",
        }),
      ],
      studentNameByChargeId: new Map(),
      organization,
      payer,
    });

    assert.ok(built);
    assert.equal(built.pdf.paymentMethodLabel, "Bank account");
    assert.equal(built.pdf.notes.length, 2);
    assert.match(built.pdf.notes[0]!, /\$850\.00 applied to this installment and \$350\.00/);
    assert.match(built.pdf.notes[1]!, /few business days/);
  });

  it("returns null when no payment succeeded", () => {
    assert.equal(
      buildTuitionReceiptPdfInput({
        payments: [payment({ status: "pending" })],
        studentNameByChargeId: new Map(),
        organization,
        payer,
      }),
      null,
    );
  });
});

describe("renderTuitionReceiptPdf", () => {
  it("renders a PDF whose text has the school, payer, lines and total", async () => {
    const built = buildTuitionReceiptPdfInput({
      payments: [payment({})],
      studentNameByChargeId: new Map([["charge-1", "Ava Martínez"]]),
      organization,
      payer,
    });
    assert.ok(built);

    const bytes = await renderTuitionReceiptPdf(built.pdf);
    assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");

    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
    assert.equal(doc.numPages, 1);
    const page = await doc.getPage(1);
    const text = (await page.getTextContent()).items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    for (const expected of [
      "Willow Creek Microschool",
      "Payment receipt",
      "José Martínez",
      "Ava Martínez",
      "January Tuition",
      "$875.00",
      "Card",
    ]) {
      assert.ok(text.includes(expected), `missing "${expected}" in: ${text}`);
    }
  });
});
