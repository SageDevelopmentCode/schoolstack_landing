import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeAcceptedEnrollment } from "./accepted-enrollment-copy";

describe("describeAcceptedEnrollment", () => {
  it("names the checklist and program before enrollment starts", () => {
    assert.equal(
      describeAcceptedEnrollment({
        showStartEnrollment: true,
        hasEnrollmentChecklist: false,
        programName: "Lower Elementary",
        enrollmentChecklistName: "Fall enrollment",
      }),
      "Uses Fall enrollment for Lower Elementary. Choose the enrollment agreement and send the checklist to the family.",
    );
  });

  it("describes the in-progress checklist once enrollment has started", () => {
    const copy = describeAcceptedEnrollment({
      showStartEnrollment: false,
      hasEnrollmentChecklist: true,
      programName: "Lower Elementary",
      enrollmentChecklistName: "Fall enrollment",
    });
    assert.equal(
      copy,
      "Checklist sent to the family. Mark enrolled once they finish, or now if you handled the rest offline.",
    );
    assert.doesNotMatch(copy, /no enrollment checklist/);
  });

  it("only says there is no checklist when there really is none", () => {
    assert.equal(
      describeAcceptedEnrollment({
        showStartEnrollment: false,
        hasEnrollmentChecklist: false,
        programName: "Lower Elementary",
      }),
      "Lower Elementary has no enrollment checklist — mark enrolled when paperwork and fees were handled offline.",
    );
    assert.equal(
      describeAcceptedEnrollment({
        showStartEnrollment: false,
        hasEnrollmentChecklist: false,
      }),
      "Complete enrollment on the family's behalf when paperwork and fees were handled offline.",
    );
  });
});
