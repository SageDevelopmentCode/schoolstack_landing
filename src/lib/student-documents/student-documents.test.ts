import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canViewStudentDocument, type StudentDocumentAccessFields } from "./access";
import { parentStudentDocumentsHref, adminStudentDocumentsHref } from "./links";
import {
  groupParentStudentDocuments,
  mapStudentDocumentRow,
  toParentStudentDocument,
  toTeacherStudentDocument,
  type StudentDocumentRow,
} from "./queries";
import { studentDocumentStaffAccessLabel } from "./types";
import {
  parseStudentDocumentInput,
  parseStudentDocumentPatch,
  readNotifyFamily,
  resolveStudentDocumentMimeType,
  StudentDocumentValidationError,
  validateStudentDocumentFile,
} from "./validate";

function doc(overrides: Partial<StudentDocumentAccessFields> = {}): StudentDocumentAccessFields {
  return {
    familyVisible: false,
    archivedAt: null,
    staffAccess: "assigned_teachers",
    selectedStaffIds: [],
    ...overrides,
  };
}

const teacher = { kind: "staff" as const, staffMemberId: "staff-1", isStudentTeacher: true };
const otherStaff = { kind: "staff" as const, staffMemberId: "staff-2", isStudentTeacher: false };

describe("canViewStudentDocument", () => {
  it("lets admins see everything, archived included", () => {
    assert.equal(canViewStudentDocument({ kind: "admin" }, doc({ staffAccess: "admins_only", archivedAt: "2026-12-01" })), true);
  });

  it("shows families only documents shared with them, never archived ones", () => {
    assert.equal(canViewStudentDocument({ kind: "guardian" }, doc()), false);
    assert.equal(canViewStudentDocument({ kind: "guardian" }, doc({ familyVisible: true })), true);
    assert.equal(
      canViewStudentDocument({ kind: "guardian" }, doc({ familyVisible: true, archivedAt: "2026-12-01" })),
      false,
    );
  });

  it("keeps admins-only documents from every staff member", () => {
    assert.equal(canViewStudentDocument(teacher, doc({ staffAccess: "admins_only" })), false);
  });

  it("shows assigned-teacher documents only to the student's teachers", () => {
    assert.equal(canViewStudentDocument(teacher, doc()), true);
    assert.equal(canViewStudentDocument(otherStaff, doc()), false);
  });

  it("shows all-staff documents to any staff member", () => {
    assert.equal(canViewStudentDocument(otherStaff, doc({ staffAccess: "all_staff" })), true);
  });

  it("shows specific-staff documents only to the listed staff", () => {
    const picked = doc({ staffAccess: "selected_staff", selectedStaffIds: ["staff-2"] });
    assert.equal(canViewStudentDocument(otherStaff, picked), true);
    assert.equal(canViewStudentDocument(teacher, picked), false);
    assert.equal(canViewStudentDocument({ kind: "staff", staffMemberId: null, isStudentTeacher: false }, picked), false);
  });

  it("hides archived documents from staff", () => {
    assert.equal(canViewStudentDocument(teacher, doc({ staffAccess: "all_staff", archivedAt: "2026-12-01" })), false);
  });
});

describe("validate", () => {
  it("accepts PDFs, Word files and images, by type or extension", () => {
    assert.equal(resolveStudentDocumentMimeType({ name: "plan.pdf", type: "application/pdf" }), "application/pdf");
    assert.equal(resolveStudentDocumentMimeType({ name: "plan.PDF", type: "application/octet-stream" }), "application/pdf");
    assert.equal(
      resolveStudentDocumentMimeType({ name: "plan.docx", type: "" }),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    assert.equal(resolveStudentDocumentMimeType({ name: "scan.jpg", type: "image/jpg" }), "image/jpeg");
    assert.equal(resolveStudentDocumentMimeType({ name: "notes.txt", type: "text/plain" }), null);
  });

  it("rejects empty, oversized and unsupported files", () => {
    assert.equal(validateStudentDocumentFile({ name: "a.pdf", type: "application/pdf", size: 0 }), "That file is empty.");
    assert.match(
      validateStudentDocumentFile({ name: "a.pdf", type: "application/pdf", size: 21 * 1024 * 1024 }) ?? "",
      /20 MB/,
    );
    assert.match(validateStudentDocumentFile({ name: "a.exe", type: "", size: 10 }) ?? "", /PDF/);
    assert.equal(validateStudentDocumentFile({ name: "a.pdf", type: "application/pdf", size: 10 }), null);
  });

  it("parses the upload form with safe defaults", () => {
    const input = parseStudentDocumentInput({ title: "  Fall IEP ", category: "education_plan" });
    assert.deepEqual(input, {
      title: "Fall IEP",
      description: "",
      category: "education_plan",
      familyVisible: false,
      staffAccess: "assigned_teachers",
      selectedStaffIds: [],
    });
  });

  it("reads multipart booleans and a JSON staff list", () => {
    const input = parseStudentDocumentInput({
      title: "Plan",
      category: "nonsense",
      familyVisible: "true",
      staffAccess: "selected_staff",
      selectedStaffIds: '["a","b","a"]',
    });
    assert.equal(input.category, "other");
    assert.equal(input.familyVisible, true);
    assert.deepEqual(input.selectedStaffIds, ["a", "b"]);
  });

  it("requires a title and at least one staff member for specific staff", () => {
    assert.throws(() => parseStudentDocumentInput({ title: " " }), StudentDocumentValidationError);
    assert.throws(
      () => parseStudentDocumentInput({ title: "Plan", staffAccess: "selected_staff", selectedStaffIds: [] }),
      /at least one staff member/,
    );
  });

  it("drops the staff list when access isn't specific staff", () => {
    const input = parseStudentDocumentInput({ title: "Plan", staffAccess: "all_staff", selectedStaffIds: ["a"] });
    assert.deepEqual(input.selectedStaffIds, []);
  });

  it("only patches keys that were sent", () => {
    assert.deepEqual(parseStudentDocumentPatch({ archived: true }), { archived: true });
    assert.deepEqual(parseStudentDocumentPatch({ familyVisible: false, title: "New" }), {
      familyVisible: false,
      title: "New",
    });
    assert.throws(() => parseStudentDocumentPatch({ staffAccess: "everyone" }), StudentDocumentValidationError);
  });

  it("notifies the family unless the admin unticks it", () => {
    assert.equal(readNotifyFamily(undefined), true);
    assert.equal(readNotifyFamily("true"), true);
    assert.equal(readNotifyFamily(false), false);
    assert.equal(readNotifyFamily("false"), false);
  });
});

describe("mapping", () => {
  const row: StudentDocumentRow = {
    id: "doc-1",
    organization_id: "org-1",
    student_id: "stu-1",
    title: "Fall IEP",
    description: null,
    category: "education_plan",
    storage_path: "org-1/students/stu-1/doc-1/x_plan.pdf",
    file_name: "plan.pdf",
    mime_type: "application/pdf",
    size_bytes: "2048",
    family_visible: true,
    staff_access: "selected_staff",
    uploaded_by_name: " Ms. Rivera ",
    shared_with_family_at: "2026-12-02T10:00:00Z",
    archived_at: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-02T10:00:00Z",
    student_document_staff_access: [{ staff_member_id: "staff-9" }],
    student_document_acknowledgements: [
      { user_id: "u-other-family", acknowledged_by_name: "Someone", acknowledged_at: "2026-12-03T10:00:00Z" },
      { user_id: "u-mom", acknowledged_by_name: "Hayley", acknowledged_at: "2026-12-02T12:00:00Z" },
    ],
  };

  it("maps a row and sorts read receipts oldest first", () => {
    const record = mapStudentDocumentRow(row);
    assert.equal(record.sizeBytes, 2048);
    assert.equal(record.description, "");
    assert.equal(record.uploadedByName, "Ms. Rivera");
    assert.deepEqual(record.selectedStaffIds, ["staff-9"]);
    assert.deepEqual(record.acknowledgements.map((ack) => ack.userId), ["u-mom", "u-other-family"]);
  });

  it("gives families only their own family's read receipts and no storage path", () => {
    const parentDoc = toParentStudentDocument(mapStudentDocumentRow(row), new Set(["u-mom", "u-dad"]), "u-dad");
    assert.equal(parentDoc.myAcknowledgedAt, null);
    assert.deepEqual(parentDoc.acknowledgements.map((ack) => ack.name), ["Hayley"]);
    assert.equal(parentDoc.sharedAt, "2026-12-02T10:00:00Z");
    assert.equal("storagePath" in parentDoc, false);
  });

  it("groups family-visible documents for the previewed guardian", () => {
    const visible = mapStudentDocumentRow(row);
    const hidden = mapStudentDocumentRow({
      ...row,
      id: "doc-hidden",
      family_visible: false,
      shared_with_family_at: null,
    });
    const archived = mapStudentDocumentRow({
      ...row,
      id: "doc-archived",
      archived_at: "2026-12-04T10:00:00Z",
      shared_with_family_at: "2026-12-05T10:00:00Z",
    });
    const newer = mapStudentDocumentRow({
      ...row,
      id: "doc-newer",
      title: "Winter report",
      shared_with_family_at: "2026-12-10T10:00:00Z",
      student_document_acknowledgements: [
        { user_id: "u-dad", acknowledged_by_name: "Dad", acknowledged_at: "2026-12-11T10:00:00Z" },
      ],
    });

    const grouped = groupParentStudentDocuments(
      [visible, hidden, archived, newer],
      new Set(["u-mom", "u-dad"]),
      "u-dad",
      ["stu-1", "stu-2"],
    );

    assert.deepEqual(Object.keys(grouped).sort(), ["stu-1", "stu-2"]);
    assert.deepEqual(grouped["stu-2"], []);
    assert.deepEqual(
      grouped["stu-1"].map((doc) => doc.id),
      ["doc-newer", "doc-1"],
    );
    assert.equal(grouped["stu-1"][0]?.myAcknowledgedAt, "2026-12-11T10:00:00Z");
    assert.equal(grouped["stu-1"][1]?.myAcknowledgedAt, null);
    assert.deepEqual(
      grouped["stu-1"][1]?.acknowledgements.map((ack) => ack.name),
      ["Hayley"],
    );

    const unlinkedViewer = groupParentStudentDocuments([newer], new Set(["u-dad"]), "", ["stu-1"]);
    assert.equal(unlinkedViewer["stu-1"][0]?.myAcknowledgedAt, null);
    assert.equal(unlinkedViewer["stu-1"][0]?.acknowledgements[0]?.userId, "u-dad");
  });

  it("gives teachers no access settings or read receipts", () => {
    const teacherDoc = toTeacherStudentDocument(mapStudentDocumentRow(row));
    assert.equal("acknowledgements" in teacherDoc, false);
    assert.equal("selectedStaffIds" in teacherDoc, false);
  });

  it("labels specific staff with a count", () => {
    assert.equal(studentDocumentStaffAccessLabel("selected_staff", 1), "1 staff member");
    assert.equal(studentDocumentStaffAccessLabel("selected_staff", 3), "3 staff members");
    assert.equal(studentDocumentStaffAccessLabel("assigned_teachers"), "Student's teachers");
  });
});

describe("links", () => {
  it("builds the family and admin deep links", () => {
    assert.equal(
      parentStudentDocumentsHref("/school/rm/parent", "stu-1", "doc-1"),
      "/school/rm/parent/children?student=stu-1&section=documents&document=doc-1",
    );
    assert.equal(
      adminStudentDocumentsHref("/school/rm/admin/my_school/students", "stu-1"),
      "/school/rm/admin/my_school/students?student=stu-1&tab=documents",
    );
  });
});
