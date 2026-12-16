import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTuitionInvoiceHtml, buildTuitionPaymentReceiptHtml } from "@/lib/emails";
import { formatParentChargeAmountLabel } from "./charge-status-display";
import { validateChargeCanBeWaived } from "./charge-waive-validation";
import {
  CustomInvoiceError,
  assertReusableInvoice,
  createCustomInvoice,
  parseCustomInvoiceInput,
} from "./custom-invoices";
import { getAssignmentPaymentContext } from "./family-checklist-responses";
import { redistributedCreditCents, settleTuitionPayment } from "./payment-settlement";
import { invoiceReceiptDetail } from "./payment-receipt-notifications";
import { rowToCharge } from "./row-mappers";

type Row = Record<string, unknown>;

/**
 * In-memory stand-in for the few supabase-js chains settlement uses:
 * select/eq/neq/in/is/order then await, maybeSingle, update(...).eq(...), insert.
 */
function fakeSupabase(tables: Record<string, Row[]>) {
  return {
    from(table: string) {
      const rows = (tables[table] ??= []);
      const filters: Array<(row: Row) => boolean> = [];
      const matching = () => rows.filter((row) => filters.every((filter) => filter(row)));
      let patch: Row | null = null;

      const builder = {
        select: () => builder,
        order: () => builder,
        eq(column: string, value: unknown) {
          filters.push((row) => row[column] === value);
          return builder;
        },
        neq(column: string, value: unknown) {
          filters.push((row) => row[column] !== value);
          return builder;
        },
        in(column: string, values: unknown[]) {
          filters.push((row) => values.includes(row[column]));
          return builder;
        },
        is(column: string, value: unknown) {
          filters.push((row) => (row[column] ?? null) === value);
          return builder;
        },
        update(next: Row) {
          patch = next;
          return builder;
        },
        insert(next: Row) {
          rows.push({ ...next });
          return Promise.resolve({ error: null });
        },
        async maybeSingle() {
          const found = matching()[0] ?? null;
          if (found && patch) Object.assign(found, patch);
          return { data: found, error: null };
        },
        then(resolve: (value: { data: Row[]; error: null }) => void) {
          const found = matching();
          if (patch) for (const row of found) Object.assign(row, patch);
          resolve({ data: found, error: null });
        },
      };
      return builder;
    },
  };
}

function chargeRow(overrides: Row): Row {
  return {
    organization_id: "org-1",
    assignment_id: "assign-1",
    family_id: "family-1",
    guardian_id: null,
    base_amount_cents: 60000,
    amount_cents: 60000,
    paid_cents: 0,
    status: "scheduled",
    charge_type: "tuition",
    installment_number: null,
    metadata: {},
    paid_at: null,
    sent_at: null,
    created_at: "",
    updated_at: "",
    ...overrides,
  };
}

function scheduleWithInvoice(invoiceKind: "incidental" | "tuition_prepayment") {
  return {
    tuition_charges: [
      chargeRow({ id: "jan", label: "Jan Tuition", due_date: "2027-01-01", installment_number: 5 }),
      chargeRow({ id: "feb", label: "Feb Tuition", due_date: "2027-02-01", installment_number: 6 }),
      chargeRow({
        id: "field-trip",
        label: "Field trip",
        due_date: "2026-12-20",
        charge_type: "invoice",
        base_amount_cents: 1250,
        amount_cents: 1250,
        metadata: { invoiceKind: "incidental" },
      }),
      chargeRow({
        id: "invoice",
        label: invoiceKind === "tuition_prepayment" ? "Tuition prepayment" : "Art supplies",
        due_date: "2026-12-31",
        status: "sent",
        charge_type: "invoice",
        base_amount_cents: 30000,
        amount_cents: 30000,
        metadata: { invoiceKind, description: "Paid with the tax credit" },
      }),
    ],
    tuition_billing_accounts: [] as Row[],
  };
}

const validBody = {
  familyId: "family-1",
  assignmentId: "assign-1",
  kind: "incidental",
  title: "  Field trip  ",
  description: "Bus and tickets",
  amountCents: 1250,
  dueDate: "2026-12-20",
  sendNow: true,
};

describe("parseCustomInvoiceInput", () => {
  it("trims and accepts a valid invoice", () => {
    const input = parseCustomInvoiceInput(validBody);
    assert.equal(input.title, "Field trip");
    assert.equal(input.kind, "incidental");
    assert.equal(input.amountCents, 1250);
    assert.equal(input.guardianId, null);
    assert.equal(input.sendNow, true);
  });

  it("rejects missing child, kind, title, bad amount and bad date", () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ assignmentId: "" }, "missing_child"],
      [{ kind: "donation" }, "invalid_kind"],
      [{ title: "   " }, "missing_title"],
      [{ title: "x".repeat(121) }, "title_too_long"],
      [{ amountCents: 49 }, "invalid_amount"],
      [{ amountCents: 12.5 }, "invalid_amount"],
      [{ amountCents: 10_000_001 }, "invalid_amount"],
      [{ dueDate: "2026-02-30" }, "invalid_due_date"],
      [{ dueDate: "Dec 20" }, "invalid_due_date"],
    ];
    for (const [override, code] of cases) {
      assert.throws(
        () => parseCustomInvoiceInput({ ...validBody, ...override }),
        (error: unknown) => error instanceof CustomInvoiceError && error.code === code,
        code,
      );
    }
  });
});

describe("reusing an invoice saved under the same request key", () => {
  const input = parseCustomInvoiceInput(validBody);
  const saved = rowToCharge(
    chargeRow({
      id: "invoice-1",
      label: "Field trip",
      due_date: "2026-12-20",
      charge_type: "invoice",
      base_amount_cents: 1250,
      amount_cents: 1250,
      metadata: { invoiceKind: "incidental", description: "Bus and tickets" },
      request_key: "key-1",
    }),
  );
  const isChanged = (error: unknown) =>
    error instanceof CustomInvoiceError && error.code === "invoice_request_changed" && error.status === 409;

  it("reuses an invoice saved with the same details", () => {
    assert.doesNotThrow(() => assertReusableInvoice(saved, input));
    // A later adjustment changes amount_cents, not what was asked for.
    assert.doesNotThrow(() => assertReusableInvoice({ ...saved, amountCents: 900 }, input));
  });

  it("matches an empty description to one that was never stored", () => {
    const blank = { ...saved, metadata: { invoiceKind: "incidental" as const } };
    assert.doesNotThrow(() => assertReusableInvoice(blank, { ...input, description: "" }));
  });

  it("rejects a retry that changed any of the invoice's details", () => {
    const changes: Array<Partial<typeof input>> = [
      { amountCents: 4000 },
      { title: "Museum trip" },
      { dueDate: "2027-01-05" },
      { guardianId: "guardian-2" },
      { kind: "tuition_prepayment" },
      { description: "Bus only" },
    ];
    for (const change of changes) {
      assert.throws(() => assertReusableInvoice(saved, { ...input, ...change }), isChanged, JSON.stringify(change));
    }
  });

  it("rejects a changed retry that races the first attempt into the unique index", async () => {
    const existing = chargeRow({
      id: "invoice-1",
      label: "Field trip",
      due_date: "2026-12-20",
      charge_type: "invoice",
      base_amount_cents: 1250,
      amount_cents: 1250,
      metadata: { invoiceKind: "incidental", description: "Bus and tickets" },
      request_key: "key-1",
    });
    const client = {
      from(table: string) {
        const builder = {
          select: () => builder,
          order: () => builder,
          eq: () => builder,
          insert: () => builder,
          async single() {
            return { data: null, error: { code: "23505", message: "duplicate key" } };
          },
          async maybeSingle() {
            if (table === "tuition_enrollment_assignments") {
              return {
                data: { id: "assign-1", organization_id: "org-1", family_id: "family-1", status: "active" },
                error: null,
              };
            }
            return { data: existing, error: null };
          },
          then(resolve: (value: { data: Row[]; error: null }) => void) {
            resolve({ data: [], error: null });
          },
        };
        return builder;
      },
    };
    const request = { ...input, organizationId: "org-1", createdByUserId: null, requestKey: "key-1" };

    const same = await createCustomInvoice(client as never, request, { skip: true });
    assert.equal(same.reused, true);
    assert.equal(same.charge.id, "invoice-1");

    await assert.rejects(
      createCustomInvoice(client as never, { ...request, amountCents: 4000 }, { skip: true }),
      isChanged,
    );
  });
});

describe("settleTuitionPayment with custom invoices", () => {
  it("lowers the child's open installments by a paid tuition prepayment", async () => {
    const tables = scheduleWithInvoice("tuition_prepayment");
    const result = await settleTuitionPayment(fakeSupabase(tables) as never, {
      chargeId: "invoice",
      amountCents: 30000,
    });

    const byId = new Map(tables.tuition_charges.map((row) => [row.id, row]));
    assert.equal(result.charge.status, "paid");
    assert.equal(result.prepaymentAppliedCents, 30000);
    assert.equal(result.redistributed, true);
    // 120,000 of tuition left minus 30,000 prepaid, spread over the two installments.
    assert.equal(byId.get("jan")?.amount_cents, 45000);
    assert.equal(byId.get("feb")?.amount_cents, 45000);
    // Another open invoice keeps its amount.
    assert.equal(byId.get("field-trip")?.amount_cents, 1250);
    // Each lowered row records its share, so regenerating the schedule keeps it.
    const recorded = ["jan", "feb"].map((id) =>
      redistributedCreditCents(byId.get(id)?.metadata),
    );
    assert.equal(recorded[0]! + recorded[1]!, 30000);
  });

  it("applies a payer-less prepayment to installments that still carry a payer", async () => {
    const tables = scheduleWithInvoice("tuition_prepayment");
    for (const row of tables.tuition_charges) {
      if (row.charge_type === "tuition") row.guardian_id = "guardian-1";
    }
    const result = await settleTuitionPayment(fakeSupabase(tables) as never, {
      chargeId: "invoice",
      amountCents: 30000,
    });

    const byId = new Map(tables.tuition_charges.map((row) => [row.id, row]));
    assert.equal(result.redistributed, true);
    assert.equal(byId.get("jan")?.amount_cents, 45000);
    assert.equal(byId.get("feb")?.amount_cents, 45000);
  });

  it("leaves tuition alone when an incidental invoice is paid", async () => {
    const tables = scheduleWithInvoice("incidental");
    const result = await settleTuitionPayment(fakeSupabase(tables) as never, {
      chargeId: "invoice",
      amountCents: 30000,
    });

    const byId = new Map(tables.tuition_charges.map((row) => [row.id, row]));
    assert.equal(result.charge.status, "paid");
    assert.equal(result.prepaymentAppliedCents, undefined);
    assert.equal(result.redistributed, false);
    assert.equal(byId.get("jan")?.amount_cents, 60000);
    assert.equal(byId.get("feb")?.amount_cents, 60000);
  });

  it("keeps an open invoice out of an ordinary lump sum on tuition", async () => {
    const tables = scheduleWithInvoice("incidental");
    await settleTuitionPayment(fakeSupabase(tables) as never, {
      chargeId: "jan",
      amountCents: 70000,
    });

    const byId = new Map(tables.tuition_charges.map((row) => [row.id, row]));
    assert.equal(byId.get("jan")?.status, "paid");
    assert.equal(byId.get("feb")?.amount_cents, 50000);
    assert.equal(byId.get("invoice")?.amount_cents, 30000);
    assert.equal(byId.get("field-trip")?.amount_cents, 1250);
  });

  it("stores a prepayment as credit when no installments are left", async () => {
    const tables = scheduleWithInvoice("tuition_prepayment");
    tables.tuition_charges = tables.tuition_charges.filter(
      (row) => row.charge_type === "invoice",
    );
    const result = await settleTuitionPayment(fakeSupabase(tables) as never, {
      chargeId: "invoice",
      amountCents: 30000,
    });

    assert.equal(result.redistributed, false);
    const metadata = tables.tuition_billing_accounts[0]?.metadata as Row | undefined;
    assert.equal(metadata?.creditBalanceCents, 30000);
  });
});

describe("invoice display and validation", () => {
  const invoice = rowToCharge(
    chargeRow({
      id: "invoice",
      label: "Field trip",
      due_date: "2026-12-20",
      charge_type: "invoice",
      amount_cents: 1250,
      base_amount_cents: 1250,
      metadata: { invoiceKind: "tuition_prepayment", description: "Bus\nTickets" },
    }),
  );

  it("parses invoice metadata", () => {
    assert.equal(invoice.metadata.invoiceKind, "tuition_prepayment");
    assert.equal(invoice.metadata.description, "Bus\nTickets");
  });

  it("shows invoice amounts with cents", () => {
    assert.equal(formatParentChargeAmountLabel(invoice).text, "$12.50");
  });

  it("lets an open invoice be canceled", () => {
    assert.doesNotThrow(() => validateChargeCanBeWaived({ ...invoice, status: "sent" }));
  });

  it("leaves other open invoices out of the lump-sum context", () => {
    const tuition = rowToCharge(
      chargeRow({ id: "jan", label: "Jan", due_date: "2027-01-01" }),
    );
    const other = rowToCharge(
      chargeRow({ id: "feb", label: "Feb", due_date: "2027-02-01" }),
    );
    const context = getAssignmentPaymentContext([tuition, other, invoice], "assign-1", "jan");
    assert.equal(context.payRemainingYearCents, 120000);
    assert.equal(context.futureOpenCharges.length, 1);
  });

  it("builds the receipt detail for a prepayment", () => {
    assert.deepEqual(invoiceReceiptDetail(invoice), {
      kindLabel: "Tuition prepayment",
      description: "Bus\nTickets",
      appliedToTuition: true,
    });
    assert.equal(invoiceReceiptDetail({ ...invoice, chargeType: "tuition" }), null);
  });
});

describe("invoice emails", () => {
  it("puts the invoice details and escaped description in the invoice email", () => {
    const html = buildTuitionInvoiceHtml({
      familyName: "Cecilia",
      schoolName: "Rooted Meadows",
      chargeLabel: "Field trip",
      amountDue: "$12.50",
      dueDate: "2026-12-20",
      billingUrl: "https://example.com/billing",
      customInvoice: true,
      studentName: "Jon Cecilia",
      description: "Bus <b>and</b>\ntickets",
    });
    assert.match(html, />\s*Invoice\s*</);
    assert.doesNotMatch(html, /Tuition Invoice/);
    assert.match(html, /Jon Cecilia/);
    assert.match(html, /\$12\.50/);
    assert.match(html, /Bus &lt;b&gt;and&lt;\/b&gt;<br \/>tickets/);
  });

  it("says a prepayment receipt was applied toward tuition", () => {
    const html = buildTuitionPaymentReceiptHtml({
      name: "Jon Cecilia",
      schoolName: "Rooted Meadows",
      billingUrl: "https://example.com/billing",
      paidAtLabel: "December 14, 2026 at 2:30 PM",
      paymentMethodLabel: "Bank account (ACH)",
      amountCents: 500000,
      chargedAmountCents: 500000,
      studentName: "Jon Cecilia",
      chargeLabel: "Tuition prepayment",
      invoice: {
        kindLabel: "Tuition prepayment",
        description: "Idaho Parental Choice Tax Credit",
        appliedToTuition: true,
      },
    });
    assert.match(html, /Invoice/);
    assert.match(html, /Idaho Parental Choice Tax Credit/);
    assert.match(html, /applied toward Jon Cecilia&rsquo;s tuition/);
    assert.match(html, /\$5,000\.00/);
  });

  it("leaves the tuition receipt unchanged without invoice detail", () => {
    const html = buildTuitionPaymentReceiptHtml({
      name: "Jon",
      schoolName: "Rooted Meadows",
      billingUrl: "https://example.com/billing",
      paidAtLabel: "Aug 8",
      paymentMethodLabel: "Card",
      amountCents: 72000,
      chargedAmountCents: 72000,
      chargeLabel: "Aug Tuition",
    });
    assert.match(html, /Charge/);
    assert.doesNotMatch(html, /applied toward/);
  });
});
