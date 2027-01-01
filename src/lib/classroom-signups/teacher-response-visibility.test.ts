import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  maskSignupResponsesForTeacher,
  OTHER_PROGRAM_FAMILY_LABEL,
} from "./teacher-response-visibility";
import type { ClassroomSignupResponse } from "./types";
import { getSlotFillCount } from "./utils";

const response = (values: Partial<ClassroomSignupResponse>): ClassroomSignupResponse => ({
  id: "response-1",
  signupId: "signup-1",
  familyId: "shared",
  familyName: "Shared",
  guardianName: "Shay",
  guardianEmail: "shay@example.test",
  studentId: "cora",
  studentName: "Cora",
  selectedSlotIds: ["slot-1"],
  selectedRoleIds: [],
  note: "See you there",
  status: "confirmed",
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  ...values,
});

const learners = {
  studentIds: new Set(["cora"]),
  familyNameById: new Map([["shared", "Shared"]]),
};

describe("maskSignupResponsesForTeacher", () => {
  it("changes nothing for a teacher who isn't limited", () => {
    const responses = [response({}), response({ familyId: "other", studentId: "gia" })];
    assert.equal(maskSignupResponsesForTeacher(responses, null), responses);
  });

  it("keeps a learner in scope as is", () => {
    assert.deepEqual(maskSignupResponsesForTeacher([response({})], learners), [response({})]);
  });

  it("hides only the child when the family is in scope", () => {
    assert.deepEqual(
      maskSignupResponsesForTeacher([response({ studentId: "gus", studentName: "Gus" })], learners),
      [response({ studentId: "", studentName: "" })],
    );
  });

  it("hides a family from another program but keeps its spot", () => {
    const masked = maskSignupResponsesForTeacher(
      [response({ familyId: "grades", familyName: "Grades", studentId: "gia", studentName: "Gia" })],
      learners,
    );
    assert.deepEqual(masked, [
      response({
        familyId: "grades",
        familyName: OTHER_PROGRAM_FAMILY_LABEL,
        guardianName: "",
        guardianEmail: "",
        studentId: "",
        studentName: "",
        note: null,
      }),
    ]);
    assert.equal(getSlotFillCount("slot-1", masked), 1);
  });
});
