import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TeacherParentForm } from "./types";
import { computeFormMetrics } from "./utils";

function form(overrides: Partial<TeacherParentForm>): TeacherParentForm {
  const now = new Date().toISOString();
  return {
    id: "form-1",
    title: "Field trip",
    description: "",
    formType: "builder",
    formCategory: "general",
    status: "active",
    audienceType: "classrooms",
    classroomIds: [],
    classroomNames: [],
    familyIds: [],
    familyNames: [],
    dueDate: null,
    requireSignature: true,
    totalFamilies: 0,
    signedFamilies: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("computeFormMetrics", () => {
  it("adds up the signatures still missing from active forms", () => {
    const metrics = computeFormMetrics([
      form({ totalFamilies: 3, signedFamilies: 1 }),
      form({ totalFamilies: 1, signedFamilies: 1 }),
      form({ status: "draft" }),
    ]);
    assert.equal(metrics.activeCount, 2);
    assert.equal(metrics.pendingSignatures, 2);
  });

  it("counts an archived form as completed only when it had families and all signed", () => {
    const completed = (totalFamilies: number, signedFamilies: number) =>
      computeFormMetrics([form({ status: "archived", totalFamilies, signedFamilies })]).completedThisMonth;
    assert.equal(completed(2, 2), 1);
    assert.equal(completed(2, 1), 0);
    assert.equal(completed(0, 0), 0);
  });
});
