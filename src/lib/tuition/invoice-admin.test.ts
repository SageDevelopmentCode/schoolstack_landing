import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CustomInvoiceError } from "./custom-invoices";
import { createCustomInvoiceBatch, parseInvoiceBatchInput } from "./invoice-admin";
import {
  groupInvoiceRecipients,
  invoiceStatusesForFilter,
  parseInvoiceStatusFilter,
  summarizeInvoices,
} from "./invoice-list";
import { invoiceStatusChip } from "./invoice-kind";
import type { TuitionCharge } from "./types";

const body = {
  kind: "incidental",
  title: "  Field trip  ",
  description: "Bus and tickets",
  amountCents: 2500,
  dueDate: "2026-12-20",
  sendNow: true,
  recipients: [
    { familyId: "fam-a", assignmentId: "as-1", guardianId: null, studentName: "Ava" },
    { familyId: "fam-b", assignmentId: "as-2", guardianId: "g-2", studentName: "Ben" },
  ],
};

function rejects(override: Record<string, unknown>, code: string) {
  assert.throws(
    () => parseInvoiceBatchInput({ ...body, ...override }),
    (error: unknown) => error instanceof CustomInvoiceError && error.code === code,
    code,
  );
}

describe("parseInvoiceBatchInput", () => {
  it("parses the shared fields once and keeps every child", () => {
    const input = parseInvoiceBatchInput(body);
    assert.equal(input.title, "Field trip");
    assert.equal(input.amountCents, 2500);
    assert.equal(input.sendNow, true);
    assert.deepEqual(
      input.recipients.map((recipient) => [recipient.assignmentId, recipient.guardianId]),
      [
        ["as-1", null],
        ["as-2", "g-2"],
      ],
    );
  });

  it("rejects an empty list, a missing id and the same child twice", () => {
    rejects({ recipients: [] }, "missing_child");
    rejects({ recipients: [{ familyId: "fam-a", assignmentId: "" }] }, "missing_child");
    rejects(
      {
        recipients: [
          { familyId: "fam-a", assignmentId: "as-1" },
          { familyId: "fam-a", assignmentId: "as-1" },
        ],
      },
      "duplicate_recipient",
    );
  });

  it("caps the batch at 200 children", () => {
    const recipients = Array.from({ length: 201 }, (_, index) => ({
      familyId: "fam",
      assignmentId: `as-${index}`,
    }));
    rejects({ recipients }, "too_many_recipients");
  });

  it("keeps a tuition prepayment to one child", () => {
    rejects({ kind: "tuition_prepayment" }, "prepayment_single_child");
    const single = parseInvoiceBatchInput({
      ...body,
      kind: "tuition_prepayment",
      recipients: [body.recipients[1]],
    });
    assert.equal(single.recipients.length, 1);
  });

  it("applies the single-invoice field rules", () => {
    rejects({ amountCents: 10 }, "invalid_amount");
    rejects({ title: " " }, "missing_title");
  });
});

function fakeCharge(id: string, assignmentId: string, status: TuitionCharge["status"] = "scheduled") {
  return { id, assignmentId, status } as TuitionCharge;
}

describe("createCustomInvoiceBatch", () => {
  const base = {
    ...parseInvoiceBatchInput(body),
    organizationId: "org",
    createdByUserId: "admin",
  };

  it("creates one invoice per child without emailing in the create step, then sends each", async () => {
    const created: Array<{ assignmentId: string; sendNow: boolean; guardianId: string | null }> = [];
    const sent: string[] = [];
    const result = await createCustomInvoiceBatch({} as never, base, undefined, {
      create: async (_client, invoice) => {
        created.push({
          assignmentId: invoice.assignmentId,
          sendNow: invoice.sendNow,
          guardianId: invoice.guardianId,
        });
        return { charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) } as never;
      },
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(created, [
      { assignmentId: "as-1", sendNow: false, guardianId: null },
      { assignmentId: "as-2", sendNow: false, guardianId: "g-2" },
    ]);
    assert.deepEqual(sent, ["c-as-1", "c-as-2"]);
    assert.equal(result.created.length, 2);
    assert.equal(result.emailed, 2);
    assert.deepEqual(result.failed, []);
    assert.ok(result.created.every((charge) => charge.status === "sent"));
  });

  it("keeps going when one child fails and says why", async () => {
    const result = await createCustomInvoiceBatch({} as never, base, undefined, {
      create: async (_client, invoice) => {
        if (invoice.assignmentId === "as-1") {
          throw new CustomInvoiceError("That child isn't in this family.", 404, "assignment_not_found");
        }
        return { charge: fakeCharge("c-2", invoice.assignmentId) } as never;
      },
      send: async (_client, chargeId) =>
        ({ charge: fakeCharge(chargeId, "as-2", "sent"), emailed: false }) as never,
    });
    assert.equal(result.created.length, 1);
    assert.equal(result.emailed, 0);
    assert.deepEqual(result.failed, [
      {
        assignmentId: "as-1",
        familyId: "fam-a",
        studentName: "Ava",
        error: "That child isn't in this family.",
      },
    ]);
  });

  it("hides unexpected errors behind a generic message", async () => {
    const result = await createCustomInvoiceBatch({} as never, { ...base, sendNow: false }, undefined, {
      create: async () => {
        throw new Error("connection reset by peer");
      },
    });
    assert.equal(result.failed.length, 2);
    assert.equal(result.failed[0].error, "Something went wrong creating this invoice.");
  });

  it("reports a created invoice whose send threw as created, never as failed, and keeps the reason", async () => {
    const reported: string[] = [];
    const result = await createCustomInvoiceBatch({} as never, base, undefined, {
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async (_client, chargeId) => {
        if (chargeId === "c-as-2") throw new Error("smtp down");
        return { charge: fakeCharge(chargeId, "as-1", "sent"), emailed: true, emailError: null };
      },
      report: async (input) => {
        reported.push(`${input.operation}:${input.entityId}:${input.error}`);
      },
    });
    assert.equal(result.created.length, 2);
    assert.deepEqual(result.failed, []);
    assert.deepEqual(result.notEmailed, [
      { chargeId: "c-as-2", studentName: "Ben", error: "smtp down" },
    ]);
    assert.deepEqual(reported, ["tuition.invoice.send:c-as-2:smtp down"]);
    assert.equal(result.emailed, 1);
  });

  it("lists an invoice that was sent but not emailed with the email's reason", async () => {
    const result = await createCustomInvoiceBatch({} as never, base, undefined, {
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async (_client, chargeId) => ({
        charge: fakeCharge(chargeId, "as-1", "sent"),
        emailed: false,
        emailError: "This family has no email address on file.",
      }),
      report: async () => assert.fail("a returned reason is reported by the send itself"),
    });
    assert.equal(result.emailed, 0);
    assert.deepEqual(
      result.notEmailed.map((entry) => [entry.chargeId, entry.error]),
      [
        ["c-as-1", "This family has no email address on file."],
        ["c-as-2", "This family has no email address on file."],
      ],
    );
    // Still sent: they're in each family's Billing tab.
    assert.deepEqual(
      result.created.map((charge) => charge.status),
      ["sent", "sent"],
    );
  });

  it("skips sending when sendNow is off", async () => {
    let sends = 0;
    const result = await createCustomInvoiceBatch({} as never, { ...base, sendNow: false }, undefined, {
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async () => {
        sends += 1;
        return {} as never;
      },
    });
    assert.equal(sends, 0);
    assert.equal(result.created.length, 2);
  });
});

describe("invoice list helpers", () => {
  it("maps filters to statuses and falls back to all", () => {
    assert.deepEqual(invoiceStatusesForFilter("open"), ["scheduled", "sent", "overdue"]);
    assert.deepEqual(invoiceStatusesForFilter("overdue"), ["overdue"]);
    assert.deepEqual(invoiceStatusesForFilter("canceled"), ["waived"]);
    assert.equal(parseInvoiceStatusFilter("paid"), "paid");
    assert.equal(parseInvoiceStatusFilter("void"), "all");
    assert.equal(parseInvoiceStatusFilter(null), "all");
  });

  it("summarizes what's still owed, overdue and paid, ignoring void rows", () => {
    const summary = summarizeInvoices([
      { status: "sent", amountCents: 5000, paidCents: 2000 },
      { status: "overdue", amountCents: 1000, paidCents: 0 },
      { status: "scheduled", amountCents: 700, paidCents: 0 },
      { status: "paid", amountCents: 3000, paidCents: 3000 },
      { status: "waived", amountCents: 900, paidCents: 0 },
      { status: "void", amountCents: 999, paidCents: 0 },
    ]);
    assert.deepEqual(summary, {
      openCount: 3,
      openCents: 3000 + 1000 + 700,
      overdueCount: 1,
      paidCount: 1,
      paidCents: 3000,
      totalCount: 5,
    });
  });

  it("groups children by family with each family's payers, sorted by name", () => {
    const families = groupInvoiceRecipients(
      [
        { familyId: "f2", familyName: "Young", assignmentId: "a3", studentName: "Zoe", programName: null },
        { familyId: "f1", familyName: "Adams", assignmentId: "a2", studentName: "Max", programName: "K" },
        { familyId: "f1", familyName: "Adams", assignmentId: "a1", studentName: "Lia", programName: "1st" },
      ],
      new Map([["f1", [{ guardianId: "g1", guardianName: "Pat Adams" }]]]),
    );
    assert.deepEqual(
      families.map((family) => [family.familyName, family.children.map((child) => child.studentName), family.payers.length]),
      [
        ["Adams", ["Lia", "Max"], 1],
        ["Young", ["Zoe"], 0],
      ],
    );
  });

  it("labels invoice statuses for admins", () => {
    assert.equal(invoiceStatusChip({ status: "scheduled", amountCents: 100, paidCents: 0 }).label, "Not sent");
    assert.equal(invoiceStatusChip({ status: "sent", amountCents: 100, paidCents: 40 }).label, "Partly paid");
    assert.equal(invoiceStatusChip({ status: "waived", amountCents: 100, paidCents: 0 }).label, "Canceled");
    assert.equal(invoiceStatusChip({ status: "overdue", amountCents: 100, paidCents: 0 }).tone, "alert");
  });
});
