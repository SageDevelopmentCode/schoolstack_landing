import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createTestAdminClient, integrationTestsEnabled } from "@/test/integration/helpers";
import { TEST_ORG_SLUG } from "../../../e2e/helpers/constants";

/**
 * update_student_document_atomic (20261198): a document's fields and its
 * named-staff list save together under a row lock. A failed save keeps the old
 * access, concurrent saves never merge lists, and the first family share is
 * reported once.
 */

const describeIntegration = integrationTestsEnabled() ? describe : describe.skip;

async function mustId(
  result: PromiseLike<{ data: { id: unknown } | null; error: { message: string } | null }>,
): Promise<string> {
  const { data, error } = await result;
  if (error || !data) throw new Error(error?.message ?? "empty result");
  return String(data.id);
}

describeIntegration("student document access save", () => {
  let admin: SupabaseClient;
  let organizationId: string;
  let otherOrganizationId: string;
  let familyId: string;
  let studentId: string;
  const staff: Record<"a" | "b" | "c" | "outside", string> = { a: "", b: "", c: "", outside: "" };
  const documentIds: string[] = [];

  async function addStaff(orgId: string, label: string): Promise<string> {
    return mustId(
      admin
        .from("staff_members")
        .insert({
          organization_id: orgId,
          first_name: "Save",
          last_name: label,
          email: `doc-save-${label}-${randomUUID()}@example.test`,
        })
        .select("id")
        .single(),
    );
  }

  /** A fresh selected-staff document, not shared with the family, listing `staffIds`. */
  async function addDocument(staffIds: string[]): Promise<string> {
    const id = randomUUID();
    const { error } = await admin.from("student_documents").insert({
      id,
      organization_id: organizationId,
      student_id: studentId,
      title: "Access save",
      storage_path: `${organizationId}/students/${studentId}/${id}/x_save.pdf`,
      file_name: "save.pdf",
      family_visible: false,
      staff_access: "selected_staff",
    });
    if (error) throw new Error(error.message);
    documentIds.push(id);
    if (staffIds.length) {
      const { error: accessError } = await admin.from("student_document_staff_access").insert(
        staffIds.map((staffMemberId) => ({
          organization_id: organizationId,
          document_id: id,
          staff_member_id: staffMemberId,
        })),
      );
      if (accessError) throw new Error(accessError.message);
    }
    return id;
  }

  async function staffListFor(documentId: string): Promise<string[]> {
    const { data, error } = await admin
      .from("student_document_staff_access")
      .select("staff_member_id")
      .eq("document_id", documentId);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => String(row.staff_member_id)).sort();
  }

  function save(documentId: string, patch: Record<string, unknown>, staffIds: string[] | null) {
    return admin.rpc("update_student_document_atomic", {
      p_organization_id: organizationId,
      p_document_id: documentId,
      p_patch: patch,
      p_selected_staff_ids: staffIds,
    });
  }

  before(async () => {
    admin = createTestAdminClient();
    organizationId = await mustId(admin.from("organizations").select("id").eq("slug", TEST_ORG_SLUG).maybeSingle());
    otherOrganizationId = await mustId(
      admin
        .from("organizations")
        .insert({ slug: `doc-save-${randomUUID().slice(0, 8)}`, name: "Doc Save Other School" })
        .select("id")
        .single(),
    );
    familyId = await mustId(
      admin.from("families").insert({ organization_id: organizationId, name: "Doc Save Family" }).select("id").single(),
    );
    studentId = await mustId(
      admin
        .from("students")
        .insert({ organization_id: organizationId, family_id: familyId, first_name: "Dee", last_name: "SaveTest" })
        .select("id")
        .single(),
    );
    staff.a = await addStaff(organizationId, "A");
    staff.b = await addStaff(organizationId, "B");
    staff.c = await addStaff(organizationId, "C");
    staff.outside = await addStaff(otherOrganizationId, "Outside");
  });

  after(async () => {
    if (documentIds.length) {
      await admin.from("student_document_staff_access").delete().in("document_id", documentIds);
      await admin.from("student_documents").delete().in("id", documentIds);
    }
    await admin.from("staff_members").delete().in("id", Object.values(staff).filter(Boolean));
    if (studentId) await admin.from("students").delete().eq("id", studentId);
    if (familyId) await admin.from("families").delete().eq("id", familyId);
    if (otherOrganizationId) await admin.from("organizations").delete().eq("id", otherOrganizationId);
  });

  it("saves the fields and replaces the staff list", async () => {
    const documentId = await addDocument([staff.a]);
    const { data, error } = await save(documentId, { title: "Renamed", staff_access: "selected_staff" }, [
      staff.b,
      staff.c,
      staff.b,
    ]);
    assert.equal(error, null, error?.message);
    assert.deepEqual(data, { first_shared_with_family: false });
    const { data: row } = await admin.from("student_documents").select("title").eq("id", documentId).single();
    assert.equal(row?.title, "Renamed");
    assert.deepEqual(await staffListFor(documentId), [staff.b, staff.c].sort());
  });

  it("a staff member from another school rejects the whole save", async () => {
    const documentId = await addDocument([staff.a]);
    const { error } = await save(documentId, { staff_access: "all_staff", title: "Changed" }, [staff.b, staff.outside]);
    assert.match(error?.message ?? "", /student_document:invalid_staff/);
    const { data } = await admin.from("student_documents").select("title, staff_access").eq("id", documentId).single();
    assert.deepEqual(data, { title: "Access save", staff_access: "selected_staff" });
    assert.deepEqual(await staffListFor(documentId), [staff.a]);
  });

  it("a failed field update keeps the old staff list", async () => {
    const documentId = await addDocument([staff.a]);
    // Over the 200-character title check.
    const { error } = await save(documentId, { title: "x".repeat(201) }, [staff.b]);
    assert.ok(error, "expected the title check to reject the save");
    assert.deepEqual(await staffListFor(documentId), [staff.a]);
  });

  it("another school's document is not found", async () => {
    const documentId = await addDocument([staff.a]);
    const { error } = await admin.rpc("update_student_document_atomic", {
      p_organization_id: otherOrganizationId,
      p_document_id: documentId,
      p_patch: { title: "Hijack" },
      p_selected_staff_ids: [],
    });
    assert.match(error?.message ?? "", /student_document:not_found/);
    assert.deepEqual(await staffListFor(documentId), [staff.a]);
  });

  it("concurrent saves end with one list, never both", async () => {
    const documentId = await addDocument([staff.a]);
    const listOne = [staff.a];
    const listTwo = [staff.b, staff.c].sort();
    for (let round = 0; round < 5; round += 1) {
      const results = await Promise.all([
        save(documentId, { staff_access: "selected_staff" }, listOne),
        save(documentId, { staff_access: "selected_staff" }, listTwo),
      ]);
      for (const result of results) assert.equal(result.error, null, result.error?.message);
      const saved = JSON.stringify(await staffListFor(documentId));
      assert.ok(
        saved === JSON.stringify(listOne) || saved === JSON.stringify(listTwo),
        `round ${round}: merged list ${saved}`,
      );
    }
  });

  it("concurrent shares report the first family share once", async () => {
    const documentId = await addDocument([staff.a]);
    const results = await Promise.all([0, 1, 2].map(() => save(documentId, { family_visible: true }, null)));
    for (const result of results) assert.equal(result.error, null, result.error?.message);
    const firsts = results.filter(
      (result) => (result.data as { first_shared_with_family?: boolean } | null)?.first_shared_with_family === true,
    );
    assert.equal(firsts.length, 1);
    assert.deepEqual(await staffListFor(documentId), [staff.a]);
  });
});
