import type { SupabaseClient } from "@supabase/supabase-js";
import { listBillingSplitsWithGuardians } from "./billing-splits";
import {
  CustomInvoiceError,
  assertReusableInvoice,
  createCustomInvoice,
  parseCustomInvoiceInput,
  type CreateCustomInvoiceResult,
  type CustomInvoiceInput,
} from "./custom-invoices";
import { rowToCharge } from "./row-mappers";
import { messageFromCause } from "@/lib/api/error-serialization";
import { reportOperationalError } from "@/lib/operational-errors";
import {
  INVOICE_EMAIL_FAILED,
  findInvoiceEmailOutcomes,
  sendTuitionInvoice,
  type InvoiceEmailOutcome,
  type SendTuitionInvoiceResult,
} from "./send-invoice";
import type { TuitionActivityOptions } from "./tuition-activity";
import {
  INVOICE_BATCH_MAX_RECIPIENTS,
  groupInvoiceRecipients,
  invoiceStatusesForFilter,
  summarizeInvoices,
  type AdminInvoiceRecord,
  type InvoiceListSummary,
  type InvoiceRecipientFamily,
  type InvoiceStatusFilter,
  type InvoiceBatchFailure,
  type InvoiceNotEmailed,
} from "./invoice-list";
import type { ChargeStatus, TuitionCharge } from "./types";

/*
 * School-wide custom invoices for the admin Tuition → Invoices tab:
 * the list, the children an invoice can go to, and creating one invoice per
 * child in a single request (a field trip for the whole class).
 */

export {
  INVOICE_BATCH_MAX_RECIPIENTS,
  groupInvoiceRecipients,
  invoiceStatusesForFilter,
  parseInvoiceStatusFilter,
  summarizeInvoices,
  type AdminInvoiceRecord,
  type InvoiceListSummary,
  type InvoiceRecipientChild,
  type InvoiceRecipientFamily,
  type InvoiceStatusFilter,
  type InvoiceBatchFailure,
  type InvoiceNotEmailed,
} from "./invoice-list";

function fullName(row: { first_name?: unknown; last_name?: unknown } | null | undefined): string {
  if (!row) return "";
  return [row.first_name, row.last_name]
    .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
    .join(" ")
    .trim();
}

/** Child names by assignment id (assignment → enrollment → student). */
async function studentNamesByAssignmentId(
  supabase: SupabaseClient,
  assignments: Array<{ id: string; enrollmentId: string | null }>,
): Promise<Map<string, string>> {
  const enrollmentIds = [
    ...new Set(assignments.map((a) => a.enrollmentId).filter((id): id is string => Boolean(id))),
  ];
  if (enrollmentIds.length === 0) return new Map();

  const { data: enrollments, error: enrollmentsError } = await supabase
    .from("enrollments")
    .select("id, student_id")
    .in("id", enrollmentIds);
  if (enrollmentsError) throw enrollmentsError;

  const studentIds = [
    ...new Set(
      (enrollments ?? [])
        .map((row) => (row.student_id ? String(row.student_id) : null))
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const studentNameById = new Map<string, string>();
  if (studentIds.length > 0) {
    const { data: students, error: studentsError } = await supabase
      .from("students")
      .select("id, first_name, last_name")
      .in("id", studentIds);
    if (studentsError) throw studentsError;
    for (const student of students ?? []) {
      studentNameById.set(String(student.id), fullName(student) || "Student");
    }
  }

  const studentIdByEnrollment = new Map(
    (enrollments ?? []).map((row) => [String(row.id), row.student_id ? String(row.student_id) : null]),
  );
  const result = new Map<string, string>();
  for (const assignment of assignments) {
    const studentId = assignment.enrollmentId
      ? studentIdByEnrollment.get(assignment.enrollmentId)
      : null;
    const name = studentId ? studentNameById.get(studentId) : undefined;
    if (name) result.set(assignment.id, name);
  }
  return result;
}

export async function listOrganizationInvoices(
  supabase: SupabaseClient,
  organizationId: string,
  options: { status?: InvoiceStatusFilter; limit?: number; offset?: number } = {},
): Promise<{ invoices: AdminInvoiceRecord[]; summary: InvoiceListSummary; filteredCount: number }> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);
  const offset = Math.max(options.offset ?? 0, 0);
  const statuses = invoiceStatusesForFilter(options.status ?? "all");

  // Every invoice's status and amount, for the tiles (invoices are few per school).
  const { data: summaryRows, error: summaryError } = await supabase
    .from("tuition_charges")
    .select("status, amount_cents, paid_cents")
    .eq("organization_id", organizationId)
    .eq("charge_type", "invoice")
    .neq("status", "void");
  if (summaryError) throw summaryError;
  const summary = summarizeInvoices(
    (summaryRows ?? []).map((row) => ({
      status: row.status as ChargeStatus,
      amountCents: Number(row.amount_cents ?? 0),
      paidCents: Number(row.paid_cents ?? 0),
    })),
  );
  const filteredCount = (summaryRows ?? []).filter((row) =>
    statuses.includes(row.status as ChargeStatus),
  ).length;

  const { data, error } = await supabase
    .from("tuition_charges")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("charge_type", "invoice")
    .in("status", statuses)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;

  const charges = (data ?? []).map((row) => rowToCharge(row));
  if (charges.length === 0) return { invoices: [], summary, filteredCount };

  const familyIds = [...new Set(charges.map((charge) => charge.familyId))];
  const assignmentIds = [...new Set(charges.map((charge) => charge.assignmentId))];
  const guardianIds = [
    ...new Set(charges.map((charge) => charge.guardianId).filter((id): id is string => Boolean(id))),
  ];

  const [familiesResult, assignmentsResult, guardiansResult] = await Promise.all([
    supabase.from("families").select("id, name").in("id", familyIds),
    supabase.from("tuition_enrollment_assignments").select("id, enrollment_id").in("id", assignmentIds),
    guardianIds.length > 0
      ? supabase.from("guardians").select("id, first_name, last_name").in("id", guardianIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>>, error: null }),
  ]);
  if (familiesResult.error) throw familiesResult.error;
  if (assignmentsResult.error) throw assignmentsResult.error;
  if (guardiansResult.error) throw guardiansResult.error;

  const familyNameById = new Map(
    (familiesResult.data ?? []).map((row) => [
      String(row.id),
      typeof row.name === "string" && row.name.trim() ? row.name : "Family",
    ]),
  );
  const guardianNameById = new Map(
    (guardiansResult.data ?? []).map((row) => [String(row.id), fullName(row) || "Guardian"]),
  );
  const studentNames = await studentNamesByAssignmentId(
    supabase,
    (assignmentsResult.data ?? []).map((row) => ({
      id: String(row.id),
      enrollmentId: row.enrollment_id ? String(row.enrollment_id) : null,
    })),
  );

  return {
    invoices: charges.map((charge) => ({
      ...charge,
      familyName: familyNameById.get(charge.familyId) ?? "Family",
      studentName: studentNames.get(charge.assignmentId) ?? null,
      payerName: charge.guardianId ? (guardianNameById.get(charge.guardianId) ?? null) : null,
    })),
    summary,
    filteredCount,
  };
}

/** Every child with active tuition billing, grouped by family, for the New invoice picker. */
export async function listInvoiceRecipients(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<InvoiceRecipientFamily[]> {
  const { data: assignments, error } = await supabase
    .from("tuition_enrollment_assignments")
    .select("id, family_id, enrollment_id")
    .eq("organization_id", organizationId)
    .eq("status", "active");
  if (error) throw error;
  if (!assignments?.length) return [];

  const familyIds = [...new Set(assignments.map((row) => String(row.family_id)))];
  const enrollmentIds = [
    ...new Set(
      assignments
        .map((row) => (row.enrollment_id ? String(row.enrollment_id) : null))
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [familiesResult, enrollmentsResult, splitsResult] = await Promise.all([
    supabase.from("families").select("id, name").in("id", familyIds),
    enrollmentIds.length > 0
      ? supabase.from("enrollments").select("id, program_id").in("id", enrollmentIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>>, error: null }),
    supabase.from("tuition_billing_splits").select("family_id").in("family_id", familyIds),
  ]);
  if (familiesResult.error) throw familiesResult.error;
  if (enrollmentsResult.error) throw enrollmentsResult.error;
  if (splitsResult.error) throw splitsResult.error;

  const programIds = [
    ...new Set(
      (enrollmentsResult.data ?? [])
        .map((row) => (row.program_id ? String(row.program_id) : null))
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const programsResult =
    programIds.length > 0
      ? await supabase.from("programs").select("id, name").in("id", programIds)
      : { data: [] as Array<Record<string, unknown>>, error: null };
  if (programsResult.error) throw programsResult.error;

  const programNameById = new Map(
    (programsResult.data ?? []).map((row) => [String(row.id), typeof row.name === "string" ? row.name : null]),
  );
  const programIdByEnrollment = new Map(
    (enrollmentsResult.data ?? []).map((row) => [String(row.id), row.program_id ? String(row.program_id) : null]),
  );
  const familyNameById = new Map(
    (familiesResult.data ?? []).map((row) => [
      String(row.id),
      typeof row.name === "string" && row.name.trim() ? row.name : "Family",
    ]),
  );
  const studentNames = await studentNamesByAssignmentId(
    supabase,
    assignments.map((row) => ({
      id: String(row.id),
      enrollmentId: row.enrollment_id ? String(row.enrollment_id) : null,
    })),
  );

  const splitFamilyIds = [...new Set((splitsResult.data ?? []).map((row) => String(row.family_id)))];
  const payersByFamily = new Map<string, Array<{ guardianId: string; guardianName: string }>>();
  await Promise.all(
    splitFamilyIds.map(async (familyId) => {
      const splits = await listBillingSplitsWithGuardians(supabase, familyId);
      payersByFamily.set(
        familyId,
        splits.map((split) => ({ guardianId: split.guardianId, guardianName: split.guardianName })),
      );
    }),
  );

  return groupInvoiceRecipients(
    assignments.map((row) => {
      const enrollmentId = row.enrollment_id ? String(row.enrollment_id) : null;
      const programId = enrollmentId ? programIdByEnrollment.get(enrollmentId) : null;
      return {
        familyId: String(row.family_id),
        familyName: familyNameById.get(String(row.family_id)) ?? "Family",
        assignmentId: String(row.id),
        studentName: studentNames.get(String(row.id)) ?? "Student",
        programName: programId ? (programNameById.get(programId) ?? null) : null,
      };
    }),
    payersByFamily,
  );
}

export type InvoiceBatchRecipient = {
  familyId: string;
  assignmentId: string;
  guardianId: string | null;
  /** Echoed back in failures so the admin sees who didn't get one. */
  studentName?: string;
};

export type InvoiceBatchInput = Omit<CustomInvoiceInput, "familyId" | "assignmentId" | "guardianId"> & {
  recipients: InvoiceBatchRecipient[];
  /**
   * One key per new-invoice dialog, sent again on every retry. A child who
   * already has an invoice under it gets that one back, never a second bill.
   */
  requestKey: string;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Parses a batch body: the shared invoice fields plus 1–200 children. */
export function parseInvoiceBatchInput(body: unknown): InvoiceBatchInput {
  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  const requestKey = typeof record.requestKey === "string" ? record.requestKey.trim().toLowerCase() : "";
  if (!UUID_PATTERN.test(requestKey)) {
    throw new CustomInvoiceError("Reload the page and try again.", 400, "missing_request_key");
  }
  const rawRecipients = Array.isArray(record.recipients) ? record.recipients : [];
  if (rawRecipients.length === 0) {
    throw new CustomInvoiceError("Choose at least one child.", 400, "missing_child");
  }
  if (rawRecipients.length > INVOICE_BATCH_MAX_RECIPIENTS) {
    throw new CustomInvoiceError(
      `Send to at most ${INVOICE_BATCH_MAX_RECIPIENTS} children at a time.`,
      400,
      "too_many_recipients",
    );
  }

  const recipients: InvoiceBatchRecipient[] = [];
  const seen = new Set<string>();
  for (const raw of rawRecipients) {
    const item = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const familyId = typeof item.familyId === "string" ? item.familyId : "";
    const assignmentId = typeof item.assignmentId === "string" ? item.assignmentId : "";
    if (!familyId || !assignmentId) {
      throw new CustomInvoiceError("Choose which children this invoice is for.", 400, "missing_child");
    }
    if (seen.has(assignmentId)) {
      throw new CustomInvoiceError("A child is listed twice.", 400, "duplicate_recipient");
    }
    seen.add(assignmentId);
    recipients.push({
      familyId,
      assignmentId,
      guardianId: typeof item.guardianId === "string" && item.guardianId ? item.guardianId : null,
      studentName:
        typeof item.studentName === "string" && item.studentName.trim()
          ? item.studentName.trim().slice(0, 120)
          : undefined,
    });
  }

  // Reuse the single-invoice rules for the shared fields.
  const details = parseCustomInvoiceInput({ ...record, ...recipients[0] });
  if (details.kind === "tuition_prepayment" && recipients.length > 1) {
    throw new CustomInvoiceError(
      "A tuition prepayment is for one child. Send each family its own.",
      400,
      "prepayment_single_child",
    );
  }

  return {
    kind: details.kind,
    title: details.title,
    description: details.description,
    amountCents: details.amountCents,
    dueDate: details.dueDate,
    sendNow: details.sendNow,
    recipients,
    requestKey,
  };
}


export type InvoiceBatchResult = {
  created: TuitionCharge[];
  emailed: number;
  /** Created, but no email went out. They're in Billing; send again from the list. */
  notEmailed: InvoiceNotEmailed[];
  failed: InvoiceBatchFailure[];
  /** Of `created`, how many were already saved by an earlier attempt with this request key. */
  reused: number;
};

type CreateInvoiceFn = (
  client: SupabaseClient,
  invoice: CustomInvoiceInput & {
    organizationId: string;
    createdByUserId: string | null;
    requestKey?: string | null;
  },
  activity?: TuitionActivityOptions,
) => Promise<CreateCustomInvoiceResult>;

/** Invoices already saved under this request key, by assignment. */
type FindExistingFn = (
  client: SupabaseClient,
  organizationId: string,
  requestKey: string,
) => Promise<Map<string, TuitionCharge>>;

async function findInvoicesByRequestKey(
  supabase: SupabaseClient,
  organizationId: string,
  requestKey: string,
): Promise<Map<string, TuitionCharge>> {
  const { data, error } = await supabase
    .from("tuition_charges")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("request_key", requestKey);
  if (error) throw error;
  const byAssignment = new Map<string, TuitionCharge>();
  for (const row of data ?? []) {
    const charge = rowToCharge(row);
    if (charge.assignmentId) byAssignment.set(charge.assignmentId, charge);
  }
  return byAssignment;
}

type SendInvoiceFn = (
  client: SupabaseClient,
  chargeId: string,
  activity?: TuitionActivityOptions,
) => Promise<SendTuitionInvoiceResult>;

/** Saved delivery for charges a lost attempt already marked sent or overdue. */
type FindEmailOutcomesFn = (
  client: SupabaseClient,
  chargeIds: string[],
) => Promise<Map<string, InvoiceEmailOutcome>>;

function invoiceIsSettled(status: ChargeStatus): boolean {
  return status === "paid" || status === "void" || status === "waived";
}

/**
 * One invoice per child, in order. A failure for one child doesn't stop the
 * rest. Creating and sending are separate steps, so a send failure never
 * reports an invoice that exists as "not created".
 *
 * Safe to retry: a child who already has an invoice under `requestKey` (the
 * first response was lost) gets that one back instead of a second bill, and
 * the unique (assignment_id, request_key) index covers a retry that runs
 * while the first request is still going. The saved invoice is reused only if
 * the retry asks for the same one; if the admin changed the amount, payer or
 * details in between, that child fails with a message instead.
 */
export async function createCustomInvoiceBatch(
  supabase: SupabaseClient,
  input: InvoiceBatchInput & { organizationId: string; createdByUserId: string | null },
  options?: TuitionActivityOptions,
  deps: {
    create?: CreateInvoiceFn;
    send?: SendInvoiceFn;
    findExisting?: FindExistingFn;
    findEmailOutcomes?: FindEmailOutcomesFn;
    report?: typeof reportOperationalError;
  } = {},
): Promise<InvoiceBatchResult> {
  const create = deps.create ?? createCustomInvoice;
  const send = deps.send ?? sendTuitionInvoice;
  const findExisting = deps.findExisting ?? findInvoicesByRequestKey;
  const findEmailOutcomes = deps.findEmailOutcomes ?? findInvoiceEmailOutcomes;
  const report = deps.report ?? reportOperationalError;
  const reportFailure = (failure: {
    operation: string;
    error: string;
    entityType: string;
    entityId: string;
    cause: unknown;
    metadata?: Record<string, unknown>;
  }) => {
    void report({
      supabase,
      surface: options?.context?.surface ?? "school_admin",
      organizationId: input.organizationId,
      actor: {
        type: options?.context?.actorType ?? "system",
        userId: options?.context?.actorUserId ?? null,
        email: options?.context?.actorEmail ?? null,
      },
      ...failure,
    }).catch(() => undefined);
  };
  const result: InvoiceBatchResult = { created: [], emailed: 0, notEmailed: [], failed: [], reused: 0 };
  // Saved by an earlier attempt whose response never arrived.
  const saved = await findExisting(supabase, input.organizationId, input.requestKey);
  // "sent" is written before the email is attempted, so only a saved outcome
  // proves the family was emailed. Settled invoices are not mailed again.
  const proofChargeIds = input.sendNow
    ? [...saved.values()]
        .filter((charge) => charge.status === "sent" || charge.status === "overdue")
        .map((charge) => charge.id)
    : [];
  const emailOutcomes =
    proofChargeIds.length > 0
      ? await findEmailOutcomes(supabase, proofChargeIds)
      : new Map<string, InvoiceEmailOutcome>();
  for (const recipient of input.recipients) {
    let charge: TuitionCharge;
    let reused = false;
    try {
      const invoice = {
        organizationId: input.organizationId,
        createdByUserId: input.createdByUserId,
        familyId: recipient.familyId,
        assignmentId: recipient.assignmentId,
        guardianId: recipient.guardianId,
        kind: input.kind,
        title: input.title,
        description: input.description,
        amountCents: input.amountCents,
        dueDate: input.dueDate,
        sendNow: false,
        requestKey: input.requestKey,
      };
      const earlier = saved.get(recipient.assignmentId);
      if (earlier) {
        // Throws if the admin changed the invoice since the lost attempt.
        assertReusableInvoice(earlier, invoice);
        charge = earlier;
        reused = true;
      } else {
        ({ charge, reused = false } = await create(supabase, invoice, options));
      }
    } catch (err) {
      const expected = err instanceof CustomInvoiceError && err.status < 500;
      if (!expected) {
        reportFailure({
          operation: "tuition.invoice.create",
          error: messageFromCause(err) ?? "Something went wrong creating this invoice.",
          entityType: "tuition_enrollment_assignment",
          entityId: recipient.assignmentId,
          metadata: { familyId: recipient.familyId },
          cause: err,
        });
      }
      result.failed.push({
        assignmentId: recipient.assignmentId,
        familyId: recipient.familyId,
        studentName: recipient.studentName ?? null,
        error:
          err instanceof CustomInvoiceError && err.status < 500
            ? err.message
            : "Something went wrong creating this invoice.",
      });
      continue;
    }

    if (reused) result.reused += 1;

    // Skip only when delivery was recorded, or the invoice is already settled.
    // A sent charge whose email failed (or was never recorded) still goes out.
    const alreadyDelivered =
      input.sendNow &&
      reused &&
      (invoiceIsSettled(charge.status) || emailOutcomes.get(charge.id)?.emailed === true);
    if (alreadyDelivered) {
      result.emailed += 1;
    } else if (input.sendNow) {
      let emailError: string | null;
      try {
        const sent = await send(supabase, charge.id, options);
        charge = sent.charge;
        emailError = sent.emailed ? null : (sent.emailError ?? INVOICE_EMAIL_FAILED);
      } catch (err) {
        emailError = messageFromCause(err) ?? INVOICE_EMAIL_FAILED;
        reportFailure({
          operation: "tuition.invoice.send",
          error: emailError,
          entityType: "tuition_charge",
          entityId: charge.id,
          cause: err,
        });
      }
      if (emailError) {
        result.notEmailed.push({
          chargeId: charge.id,
          studentName: recipient.studentName ?? null,
          error: emailError,
        });
      } else {
        result.emailed += 1;
      }
    }
    result.created.push(charge);
  }
  return result;
}
