import { dateToDateTimeLocalValue } from "@/lib/school-bulletin/bulletin-audience";
import {
  bulletinStatusLine,
  COMMUNITY_POST_DEFAULT_EXPIRY_DAYS,
  evaluateReviewDraft,
  initialReviewDraft,
  toggleReviewAudience,
} from "@/lib/school-bulletin/bulletin-review-draft";
import type { AdminBulletinPost } from "@/lib/school-bulletin/types";

const NOW = new Date("2026-12-05T15:00:00Z").getTime();
const DAY = 24 * 60 * 60 * 1000;

function post(overrides: Partial<AdminBulletinPost> = {}): AdminBulletinPost {
  return {
    id: "post-1",
    organizationId: "org-1",
    title: "Bake sale Friday",
    body: "Bring cookies!",
    status: "pending",
    audiences: ["parents"],
    programIds: [],
    createdAt: "2026-12-04T10:00:00Z",
    updatedAt: "2026-12-04T10:00:00Z",
    attachments: [],
    author: { kind: "family", name: "Sarah M.", roleLabel: "Parent" },
    submission: { submittedAt: "2026-12-04T10:00:00Z" },
    ...overrides,
  } as AdminBulletinPost;
}

describe("evaluateReviewDraft", () => {
  it("approves as is with no edits and the 14-day default expiry", () => {
    const source = post();
    const result = evaluateReviewDraft(source, initialReviewDraft(source), NOW);
    expect(result.formError).toBeNull();
    expect(result.dirty).toBe(false);
    expect(result.edits).toEqual({});
    expect(result.usesDefaultExpiry).toBe(true);
    expect(result.expiryDate?.getTime()).toBe(
      NOW + COMMUNITY_POST_DEFAULT_EXPIRY_DAYS * DAY,
    );
    expect(result.approveLabel).toBe("Approve & publish");
  });

  it("sends only the fields that changed, trimmed", () => {
    const source = post();
    const draft = {
      ...initialReviewDraft(source),
      title: "  Bake sale Saturday ",
      body: "Bring cookies!  ",
    };
    const result = evaluateReviewDraft(source, draft, NOW);
    expect(result.edits).toEqual({ title: "Bake sale Saturday" });
    expect(result.contentChanged).toBe(true);
    expect(result.dirty).toBe(true);
  });

  it("schedules: future time required, label and default expiry follow it", () => {
    const source = post();
    const later = new Date(NOW + 2 * DAY);
    const draft = {
      ...initialReviewDraft(source),
      scheduleOn: true,
      publishAt: dateToDateTimeLocalValue(later),
    };
    const result = evaluateReviewDraft(source, draft, NOW);
    expect(result.formError).toBeNull();
    expect(result.approveLabel).toBe("Approve & schedule");
    expect(result.edits.publishedAt).toBeDefined();
    expect(result.expiryDate!.getTime() - result.publishDate!.getTime()).toBe(
      COMMUNITY_POST_DEFAULT_EXPIRY_DAYS * DAY,
    );

    const missing = evaluateReviewDraft(
      source,
      { ...draft, publishAt: "" },
      NOW,
    );
    expect(missing.errors.schedule).toBe("Pick when it should go out.");

    const past = evaluateReviewDraft(
      source,
      { ...draft, publishAt: dateToDateTimeLocalValue(new Date(NOW - DAY)) },
      NOW,
    );
    expect(past.errors.schedule).toBe("Pick a time in the future.");
  });

  it("expiry: off sends null, a picked date must be after it goes out", () => {
    const source = post();
    const off = evaluateReviewDraft(
      source,
      { ...initialReviewDraft(source), expiryOn: false },
      NOW,
    );
    expect(off.edits.expiresAt).toBeNull();
    expect(off.expiryDate).toBeNull();
    expect(off.dirty).toBe(true);

    const early = evaluateReviewDraft(
      source,
      {
        ...initialReviewDraft(source),
        expiresAt: dateToDateTimeLocalValue(new Date(NOW - DAY)),
      },
      NOW,
    );
    expect(early.errors.expiry).toBe("The expiry has to be after it goes out.");
  });

  it("needs a title and a program for program audiences", () => {
    const source = post();
    const result = evaluateReviewDraft(
      source,
      {
        ...initialReviewDraft(source),
        title: "  ",
        audiences: ["program"],
        programIds: [],
      },
      NOW,
    );
    expect(result.errors.title).toBe("Add a title.");
    expect(result.errors.programs).toBe("Choose at least one program.");
    expect(result.formError).toBe("Add a title.");
  });

  it("counts a decline note as unsaved work", () => {
    const source = post();
    expect(
      evaluateReviewDraft(source, initialReviewDraft(source), NOW, "Thanks!")
        .dirty,
    ).toBe(true);
  });
});

describe("toggleReviewAudience", () => {
  it("never leaves no audience and drops programs nothing targets", () => {
    const draft = {
      ...initialReviewDraft(
        post({ audiences: ["program"], programIds: ["p1"] }),
      ),
    };
    expect(toggleReviewAudience(draft, "program")).toBe(draft);
    const withTeachers = toggleReviewAudience(draft, "teachers");
    expect(withTeachers.audiences).toEqual(["program", "teachers"]);
    expect(withTeachers.programIds).toEqual(["p1"]);
    const teachersOnly = toggleReviewAudience(withTeachers, "program");
    expect(teachersOnly.audiences).toEqual(["teachers"]);
    expect(teachersOnly.programIds).toEqual([]);
  });
});

describe("bulletinStatusLine", () => {
  it("is built from counts only", () => {
    expect(bulletinStatusLine(0, 0)).toBe("0 posts live");
    expect(bulletinStatusLine(1, 0)).toBe("1 post live");
    expect(bulletinStatusLine(3, 2)).toBe(
      "3 posts live · 2 waiting for review",
    );
  });
});
