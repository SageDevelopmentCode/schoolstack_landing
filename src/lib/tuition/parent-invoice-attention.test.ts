import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPortalAttentionItems } from "@/lib/parent-portal/parent-home-attention";
import { invoiceBadgeLabel, listOpenInvoices } from "./invoice-kind";
import {
  buildParentInvoiceAttentionItems,
  parentBillingChargeHref,
} from "./parent-invoice-attention";
import type { TuitionCharge } from "./types";

function charge(overrides: Partial<TuitionCharge>): TuitionCharge {
  return {
    id: "c",
    organizationId: "org",
    assignmentId: "as-1",
    familyId: "fam",
    guardianId: null,
    label: "Field trip",
    baseAmountCents: 1250,
    amountCents: 1250,
    paidCents: 0,
    dueDate: "2026-12-21",
    status: "sent",
    chargeType: "invoice",
    installmentNumber: null,
    metadata: { invoiceKind: "incidental" },
    sentAt: null,
    paidAt: null,
    createdAt: "2026-12-15T00:00:00Z",
    updatedAt: "2026-12-15T00:00:00Z",
    ...overrides,
  } as TuitionCharge;
}

describe("listOpenInvoices", () => {
  it("keeps only unpaid custom invoices, overdue first, then by due date", () => {
    const open = listOpenInvoices([
      charge({ id: "tuition", chargeType: "tuition" }),
      charge({ id: "paid", status: "paid", paidCents: 1250 }),
      charge({ id: "waived", status: "waived" }),
      charge({ id: "later", dueDate: "2027-01-10" }),
      charge({ id: "soon", dueDate: "2026-12-20", status: "scheduled" }),
      charge({ id: "late", dueDate: "2027-02-01", status: "overdue" }),
      charge({ id: "fully-paid-but-open", paidCents: 1250 }),
    ]);
    assert.deepEqual(
      open.map((row) => row.id),
      ["late", "soon", "later"],
    );
  });
});

describe("invoiceBadgeLabel", () => {
  it("names prepayments and calls everything else an invoice", () => {
    assert.equal(invoiceBadgeLabel("tuition_prepayment"), "Tuition prepayment");
    assert.equal(invoiceBadgeLabel("incidental"), "Invoice");
    assert.equal(invoiceBadgeLabel(null), "Invoice");
  });
});

describe("buildParentInvoiceAttentionItems", () => {
  it("writes a pay to-do with the kind, exact amount and due date, linking to the invoice", () => {
    const [item] = buildParentInvoiceAttentionItems(
      [charge({ id: "trip", label: "Discovery Center", amountCents: 1250, paidCents: 0 })],
      "rooted-meadows",
    );
    assert.equal(item?.title, "Pay Discovery Center");
    assert.match(item?.subtitle ?? "", /^Invoice · \$12\.50 · due /);
    assert.equal(item?.overdue, false);
    assert.equal(item?.href, "/school/rooted-meadows/parent/billing?charge=trip");
  });

  it("says when an invoice is overdue and links inside the admin preview", () => {
    const [item] = buildParentInvoiceAttentionItems(
      [charge({ id: "pre", status: "overdue", metadata: { invoiceKind: "tuition_prepayment" } })],
      "rooted-meadows",
      "/admin/preview/rooted-meadows/family/fam",
    );
    assert.match(item?.subtitle ?? "", /^Tuition prepayment · .* · overdue since /);
    assert.equal(item?.overdue, true);
    assert.equal(
      item?.href,
      parentBillingChargeHref("rooted-meadows", "pre", "/admin/preview/rooted-meadows/family/fam"),
    );
  });
});

describe("buildPortalAttentionItems with invoices", () => {
  it("adds one to-do per invoice, urgent only when overdue", () => {
    const items = buildPortalAttentionItems({
      enrollmentAmendmentBannerItems: [],
      enrollmentIncompleteBannerItems: [],
      formAttentionItems: [],
      classroomSignupAttentionItems: [],
      schoolSlug: "rooted-meadows",
      invoiceAttentionItems: buildParentInvoiceAttentionItems(
        [charge({ id: "a" }), charge({ id: "b", status: "overdue", dueDate: "2026-11-01" })],
        "rooted-meadows",
      ),
    });
    assert.deepEqual(
      items.map((item) => [item.key, item.iconKind, Boolean(item.urgent)]),
      [
        ["invoice-b", "invoice", true],
        ["invoice-a", "invoice", false],
      ],
    );
  });
});
