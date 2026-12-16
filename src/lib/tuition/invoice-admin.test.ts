import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CustomInvoiceError } from "./custom-invoices";
import { createCustomInvoiceBatch, parseInvoiceBatchInput } from "./invoice-admin";
import { INVOICE_EMAIL_FAILED } from "./send-invoice";
import {
  groupInvoiceRecipients,
  invoiceStatusesForFilter,
  parseInvoiceStatusFilter,
  summarizeInvoices,
} from "./invoice-list";
import { invoiceStatusChip } from "./invoice-kind";
import type { TuitionCharge } from "./types";

const REQUEST_KEY = "3f2b8c1e-6a4d-4e2f-9b1a-7c5d2e8f0a13";

const body = {
  requestKey: REQUEST_KEY,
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

  it("requires a request key, so a retry can't bill twice", () => {
    rejects({ requestKey: undefined }, "missing_request_key");
    rejects({ requestKey: "not-a-uuid" }, "missing_request_key");
    assert.equal(
      parseInvoiceBatchInput({ ...body, requestKey: REQUEST_KEY.toUpperCase() }).requestKey,
      REQUEST_KEY,
    );
  });

  it("applies the single-invoice field rules", () => {
    rejects({ amountCents: 10 }, "invalid_amount");
    rejects({ title: " " }, "missing_title");
  });
});

function fakeCharge(id: string, assignmentId: string, status: TuitionCharge["status"] = "scheduled") {
  return { id, assignmentId, status } as TuitionCharge;
}

/** An invoice a lost attempt saved from `body`, for the child's payer in `body`. */
function savedCharge(
  id: string,
  assignmentId: string,
  status: TuitionCharge["status"] = "scheduled",
  overrides: Partial<TuitionCharge> = {},
): TuitionCharge {
  const recipient = body.recipients.find((item) => item.assignmentId === assignmentId);
  return {
    ...fakeCharge(id, assignmentId, status),
    guardianId: recipient?.guardianId ?? null,
    label: "Field trip",
    baseAmountCents: 2500,
    amountCents: 2500,
    dueDate: "2026-12-20",
    metadata: { invoiceKind: "incidental", description: "Bus and tickets" },
    ...overrides,
  };
}

type BatchDeps = NonNullable<Parameters<typeof createCustomInvoiceBatch>[3]>;

/** No invoices saved under the key yet, unless a test says otherwise. */
function runBatch(
  input: Parameters<typeof createCustomInvoiceBatch>[1],
  options: Parameters<typeof createCustomInvoiceBatch>[2],
  deps: BatchDeps,
) {
  return createCustomInvoiceBatch({} as never, input, options, {
    findExisting: async () => new Map(),
    ...deps,
  });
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
    const result = await runBatch(base, undefined, {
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
    const result = await runBatch(base, undefined, {
      create: async (_client, invoice) => {
        if (invoice.assignmentId === "as-1") {
          throw new CustomInvoiceError("That child isn't in this family.", 404, "assignment_not_found");
        }
        return { charge: fakeCharge("c-2", invoice.assignmentId) } as never;
      },
      send: async (_client, chargeId) =>
        ({ charge: fakeCharge(chargeId, "as-2", "sent"), emailed: false }) as never,
      report: async () => assert.fail("a missing child is not an outage"),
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

  it("hides unexpected errors behind a generic message and reports them", async () => {
    const reported: string[] = [];
    const result = await runBatch({ ...base, sendNow: false }, undefined, {
      create: async () => {
        throw new Error("connection reset by peer");
      },
      report: async (input) => {
        reported.push(`${input.operation}:${input.entityId}:${input.error}`);
      },
    });
    assert.equal(result.failed.length, 2);
    assert.equal(result.failed[0].error, "Something went wrong creating this invoice.");
    assert.deepEqual(reported, [
      "tuition.invoice.create:as-1:connection reset by peer",
      "tuition.invoice.create:as-2:connection reset by peer",
    ]);
  });

  it("reports a created invoice whose send threw as created, never as failed, and keeps the reason", async () => {
    const reported: string[] = [];
    const result = await runBatch(base, undefined, {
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
    const result = await runBatch(base, undefined, {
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
    const result = await runBatch({ ...base, sendNow: false }, undefined, {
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

  it("hands back a child's invoice saved by a lost attempt instead of billing again", async () => {
    const created: string[] = [];
    const sent: string[] = [];
    let lookedUp: [string, string] | null = null;
    const result = await createCustomInvoiceBatch({} as never, base, undefined, {
      findExisting: async (_client, organizationId, requestKey) => {
        lookedUp = [organizationId, requestKey];
        return new Map([["as-1", savedCharge("c-earlier", "as-1", "sent")]]);
      },
      findEmailOutcomes: async () =>
        new Map([["c-earlier", { emailed: true, emailError: null }]]),
      create: async (_client, invoice) => {
        created.push(invoice.assignmentId);
        assert.equal(invoice.requestKey, REQUEST_KEY);
        return { charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) } as never;
      },
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "as-2", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(lookedUp, ["org", REQUEST_KEY]);
    assert.deepEqual(created, ["as-2"]);
    // The first attempt already sent Ava's, so the family isn't emailed again.
    assert.deepEqual(sent, ["c-as-2"]);
    assert.deepEqual(
      result.created.map((charge) => charge.id),
      ["c-earlier", "c-as-2"],
    );
    assert.equal(result.reused, 1);
    assert.equal(result.emailed, 2);
    assert.deepEqual(result.failed, []);
  });

  it("still sends a reused invoice the lost attempt saved but never sent", async () => {
    const sent: string[] = [];
    const result = await runBatch(base, undefined, {
      findExisting: async () =>
        new Map([
          ["as-1", savedCharge("c-1", "as-1")],
          ["as-2", savedCharge("c-2", "as-2")],
        ]),
      create: async () => assert.fail("nothing is created twice"),
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(sent, ["c-1", "c-2"]);
    assert.equal(result.reused, 2);
    assert.equal(result.created.length, 2);
  });

  it("sends a reused invoice again when the saved outcome says the email failed", async () => {
    const sent: string[] = [];
    const result = await runBatch(base, undefined, {
      findExisting: async () => new Map([["as-1", savedCharge("c-1", "as-1", "sent")]]),
      findEmailOutcomes: async () =>
        new Map([["c-1", { emailed: false, emailError: INVOICE_EMAIL_FAILED }]]),
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        if (chargeId === "c-1") {
          return {
            charge: fakeCharge(chargeId, "as-1", "sent"),
            emailed: false,
            emailError: INVOICE_EMAIL_FAILED,
          } as never;
        }
        return { charge: fakeCharge(chargeId, "as-2", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(sent, ["c-1", "c-as-2"]);
    assert.equal(result.emailed, 1);
    assert.equal(result.reused, 1);
    assert.deepEqual(
      result.notEmailed.map((entry) => [entry.chargeId, entry.error]),
      [["c-1", INVOICE_EMAIL_FAILED]],
    );
  });

  it("leaves a reused invoice that was paid since the lost attempt unsent", async () => {
    const sent: string[] = [];
    const result = await runBatch(base, undefined, {
      findExisting: async () => new Map([["as-1", savedCharge("c-1", "as-1", "paid")]]),
      findEmailOutcomes: async () => assert.fail("a settled invoice is not looked up"),
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "as-2", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(sent, ["c-as-2"]);
    assert.equal(result.emailed, 2);
    assert.equal(result.reused, 1);
    assert.deepEqual(result.notEmailed, []);
  });

  it("sends a reused sent invoice again when no email outcome was saved", async () => {
    const sent: string[] = [];
    const lookedUp: string[][] = [];
    const result = await runBatch(base, undefined, {
      findExisting: async () => new Map([["as-1", savedCharge("c-1", "as-1", "sent")]]),
      findEmailOutcomes: async (_client, chargeIds) => {
        lookedUp.push(chargeIds);
        return new Map();
      },
      create: async (_client, invoice) =>
        ({ charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) }) as never,
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "", "sent"), emailed: true } as never;
      },
    });
    assert.deepEqual(lookedUp, [["c-1"]]);
    assert.deepEqual(sent, ["c-1", "c-as-2"]);
    assert.equal(result.emailed, 2);
    assert.deepEqual(result.notEmailed, []);
  });

  it("fails a child whose saved invoice no longer matches the retry instead of reporting it", async () => {
    const created: string[] = [];
    const sent: string[] = [];
    // The lost attempt billed $20; the admin went Back and changed it to $25.
    const result = await runBatch(base, undefined, {
      findExisting: async () =>
        new Map([["as-1", savedCharge("c-earlier", "as-1", "sent", { baseAmountCents: 2000, amountCents: 2000 })]]),
      findEmailOutcomes: async () => new Map(),
      create: async (_client, invoice) => {
        created.push(invoice.assignmentId);
        return { charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId) } as never;
      },
      send: async (_client, chargeId) => {
        sent.push(chargeId);
        return { charge: fakeCharge(chargeId, "as-2", "sent"), emailed: true } as never;
      },
      report: async () => assert.fail("a changed retry is the admin's to fix, not an operational error"),
    });
    assert.deepEqual(created, ["as-2"]);
    assert.deepEqual(sent, ["c-as-2"]);
    assert.deepEqual(
      result.created.map((charge) => charge.id),
      ["c-as-2"],
    );
    assert.equal(result.reused, 0);
    assert.equal(result.emailed, 1);
    assert.equal(result.failed.length, 1);
    assert.equal(result.failed[0].assignmentId, "as-1");
    assert.match(result.failed[0].error, /already saved as “Field trip” for \$20\.00/);
  });

  it("fails a reused child whose payer changed since the lost attempt", async () => {
    const result = await runBatch({ ...base, sendNow: false }, undefined, {
      findExisting: async () =>
        new Map([
          ["as-1", savedCharge("c-1", "as-1")],
          ["as-2", savedCharge("c-2", "as-2", "scheduled", { guardianId: "g-other" })],
        ]),
      create: async () => assert.fail("nothing is created twice"),
    });
    assert.deepEqual(
      result.created.map((charge) => charge.id),
      ["c-1"],
    );
    assert.equal(result.reused, 1);
    assert.deepEqual(
      result.failed.map((failure) => failure.assignmentId),
      ["as-2"],
    );
  });

  it("counts an invoice the unique key returned mid-race as reused", async () => {
    const result = await runBatch({ ...base, sendNow: false }, undefined, {
      create: async (_client, invoice) =>
        ({
          charge: fakeCharge(`c-${invoice.assignmentId}`, invoice.assignmentId),
          emailed: false,
          reused: invoice.assignmentId === "as-2",
        }) as never,
    });
    assert.equal(result.created.length, 2);
    assert.equal(result.reused, 1);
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
