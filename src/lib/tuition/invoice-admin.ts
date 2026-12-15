import type { SupabaseClient } from "@supabase/supabase-js";
import { listBillingSplitsWithGuardians } from "./billing-splits";
import {
  CustomInvoiceError,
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
  sendTuitionInvoice,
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
};

/** Parses a batch body: the shared invoice fields plus 1–200 children. */
export function parseInvoiceBatchInput(body: unknown): InvoiceBatchInput {
  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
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
  };
}


export type InvoiceBatchResult = {
  created: TuitionCharge[];
  emailed: number;
  /** Created, but no email went out. They're in Billing; send again from the list. */
  notEmailed: InvoiceNotEmailed[];
  failed: InvoiceBatchFailure[];
};

type CreateInvoiceFn = (
  client: SupabaseClient,
  invoice: CustomInvoiceInput & { organizationId: string; createdByUserId: string | null },
  activity?: TuitionActivityOptions,
) => Promise<CreateCustomInvoiceResult>;

type SendInvoiceFn = (
  client: SupabaseClient,
  chargeId: string,
  activity?: TuitionActivityOptions,
) => Promise<SendTuitionInvoiceResult>;

/**
 * One invoice per child, in order. A failure for one child doesn't stop the
 * rest. Creating and sending are separate steps, so a send failure never
 * reports an invoice that exists as "not created" (a retry would duplicate it).
 */
export async function createCustomInvoiceBatch(
  supabase: SupabaseClient,
  input: InvoiceBatchInput & { organizationId: string; createdByUserId: string | null },
  options?: TuitionActivityOptions,
  deps: {
    create?: CreateInvoiceFn;
    send?: SendInvoiceFn;
    report?: typeof reportOperationalError;
  } = {},
): Promise<InvoiceBatchResult> {
  const create = deps.create ?? createCustomInvoice;
  const send = deps.send ?? sendTuitionInvoice;
  const report = deps.report ?? reportOperationalError;
  const result: InvoiceBatchResult = { created: [], emailed: 0, notEmailed: [], failed: [] };
  for (const recipient of input.recipients) {
    let charge: TuitionCharge;
    try {
      ({ charge } = await create(
        supabase,
        {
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
        },
        options,
      ));
    } catch (err) {
      result.failed.push({
        assignmentId: recipient.assignmentId,
        familyId: recipient.familyId,
        studentName: recipient.studentName ?? null,
        error:
          err instanceof CustomInvoiceError
            ? err.message
            : "Something went wrong creating this invoice.",
      });
      continue;
    }

    if (input.sendNow) {
      let emailError: string | null;
      try {
        const sent = await send(supabase, charge.id, options);
        charge = sent.charge;
        emailError = sent.emailed ? null : (sent.emailError ?? INVOICE_EMAIL_FAILED);
      } catch (err) {
        emailError = messageFromCause(err) ?? INVOICE_EMAIL_FAILED;
        void report({
          supabase,
          surface: options?.context?.surface ?? "school_admin",
          organizationId: input.organizationId,
          operation: "tuition.invoice.send",
          error: emailError,
          entityType: "tuition_charge",
          entityId: charge.id,
          actor: {
            type: options?.context?.actorType ?? "system",
            userId: options?.context?.actorUserId ?? null,
            email: options?.context?.actorEmail ?? null,
          },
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
