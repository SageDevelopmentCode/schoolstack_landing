import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bulletinSubmissionsEnabledInFeatures,
  bulletinViewerAudienceOrFilter,
  formatBulletinByline,
  resolveBulletinSubmissionAudiences,
  filterBulletinPostsForViewer,
  formatBulletinAudiencesLabel,
  isBulletinPostActive,
  parentMainPortalBulletinScope,
  parentProgramPortalBulletinScope,
  postVisibleToViewer,
  resolveBulletinDisplayStatus,
  teacherBulletinScope,
} from "./bulletin-audience";
import type { BulletinPost } from "./types";

function samplePost(overrides: Partial<BulletinPost> = {}): BulletinPost {
  return {
    id: "post-1",
    organizationId: "org-1",
    title: "Welcome back",
    body: "School starts Monday.",
    status: "published",
    audiences: ["school_wide"],
    programIds: [],
    createdAt: "2026-09-01T12:00:00.000Z",
    updatedAt: "2026-09-01T12:00:00.000Z",
    attachments: [],
    ...overrides,
  };
}

describe("bulletin audience helpers", () => {
  it("detects active posts using publish and expiry windows", () => {
    const now = new Date("2026-09-05T12:00:00.000Z");

    assert.equal(isBulletinPostActive(samplePost(), now), true);
    assert.equal(
      isBulletinPostActive(
        samplePost({ publishedAt: "2026-09-06T12:00:00.000Z" }),
        now,
      ),
      false,
    );
    assert.equal(
      isBulletinPostActive(
        samplePost({ expiresAt: "2026-09-05T11:00:00.000Z" }),
        now,
      ),
      false,
    );
    assert.equal(isBulletinPostActive(samplePost({ status: "draft" }), now), false);
  });

  it("filters parent main portal posts", () => {
    const posts = [
      samplePost({ id: "school-wide", audiences: ["school_wide"] }),
      samplePost({ id: "parents-all", audiences: ["parents"] }),
      samplePost({
        id: "parents-program",
        audiences: ["parents"],
        programIds: ["program-a"],
      }),
      samplePost({ id: "teachers", audiences: ["teachers"] }),
      samplePost({
        id: "program-only",
        audiences: ["program"],
        programIds: ["program-a"],
      }),
    ];

    const visible = filterBulletinPostsForViewer(
      posts,
      parentMainPortalBulletinScope(),
    ).map((post) => post.id);

    assert.deepEqual(visible, ["school-wide", "parents-all"]);
  });

  it("filters parent program portal posts", () => {
    const posts = [
      samplePost({ id: "school-wide", audiences: ["school_wide"] }),
      samplePost({ id: "parents-all", audiences: ["parents"] }),
      samplePost({
        id: "parents-program-a",
        audiences: ["parents"],
        programIds: ["program-a"],
      }),
      samplePost({
        id: "parents-program-b",
        audiences: ["parents"],
        programIds: ["program-b"],
      }),
      samplePost({
        id: "program-a",
        audiences: ["program"],
        programIds: ["program-a"],
      }),
      samplePost({
        id: "multi-program",
        audiences: ["parents", "program"],
        programIds: ["program-a", "program-b"],
      }),
    ];

    const visible = filterBulletinPostsForViewer(
      posts,
      parentProgramPortalBulletinScope("program-a"),
    ).map((post) => post.id);

    assert.deepEqual(visible, [
      "school-wide",
      "parents-program-a",
      "program-a",
      "multi-program",
    ]);
  });

  it("builds PostgREST audience filters per viewer scope", () => {
    assert.equal(
      bulletinViewerAudienceOrFilter(teacherBulletinScope()),
      "audiences.cs.{school_wide},audiences.cs.{teachers}",
    );
    assert.equal(
      bulletinViewerAudienceOrFilter(parentMainPortalBulletinScope()),
      "audiences.cs.{school_wide},and(audiences.cs.{parents},program_ids.eq.{})",
    );
    assert.equal(
      bulletinViewerAudienceOrFilter(
        parentProgramPortalBulletinScope("11111111-1111-4111-8111-111111111111"),
      ),
      "audiences.cs.{school_wide},and(audiences.cs.{parents},program_ids.cs.{11111111-1111-4111-8111-111111111111}),and(audiences.cs.{program},program_ids.cs.{11111111-1111-4111-8111-111111111111})",
    );
  });

  it("filters teacher posts with multi-audience posts", () => {
    assert.equal(
      postVisibleToViewer(samplePost({ audiences: ["school_wide"] }), teacherBulletinScope()),
      true,
    );
    assert.equal(
      postVisibleToViewer(samplePost({ audiences: ["teachers"] }), teacherBulletinScope()),
      true,
    );
    assert.equal(
      postVisibleToViewer(
        samplePost({ audiences: ["parents", "teachers"] }),
        teacherBulletinScope(),
      ),
      true,
    );
    assert.equal(
      postVisibleToViewer(samplePost({ audiences: ["parents"] }), teacherBulletinScope()),
      false,
    );
  });

  it("formats audience labels for multi-select audiences and programs", () => {
    const programNames = new Map([["program-a", "Kindergarten Co-op"]]);

    assert.match(
      formatBulletinAudiencesLabel(["school_wide", "teachers"], programNames),
      /School-wide · Teachers only/,
    );
    assert.equal(
      formatBulletinAudiencesLabel(["parents"], programNames, ["program-a"]),
      "Kindergarten Co-op families",
    );
    assert.equal(
      formatBulletinAudiencesLabel(["parents", "teachers"], programNames),
      "All families · Teachers only",
    );
  });

  it("resolves display status", () => {
    const now = new Date("2026-09-05T12:00:00.000Z");

    assert.equal(resolveBulletinDisplayStatus(samplePost(), now), "active");
    assert.equal(
      resolveBulletinDisplayStatus(
        samplePost({ publishedAt: "2026-09-06T12:00:00.000Z" }),
        now,
      ),
      "scheduled",
    );
    assert.equal(
      resolveBulletinDisplayStatus(samplePost({ status: "archived" }), now),
      "archived",
    );
  });
});

describe("community bulletin posts", () => {
  const now = new Date("2026-12-05T15:00:00.000Z");

  it("shows pending and declined before any date logic", () => {
    assert.equal(
      resolveBulletinDisplayStatus(
        { status: "pending", publishedAt: "2026-12-01T00:00:00.000Z" } as BulletinPost,
        now,
      ),
      "pending",
    );
    assert.equal(
      resolveBulletinDisplayStatus({ status: "declined" } as BulletinPost, now),
      "declined",
    );
  });

  it("formats the byline only when there is an author", () => {
    assert.equal(
      formatBulletinByline({ kind: "family", name: "Sarah M.", roleLabel: "Parent" }),
      "By Sarah M. · Parent",
    );
    assert.equal(formatBulletinByline(undefined), "");
  });

  it("maps what submitters choose onto stored audiences", () => {
    assert.deepEqual(resolveBulletinSubmissionAudiences({ kind: "staff", audience: "staff" }), {
      audiences: ["teachers"],
      programIds: [],
    });
    assert.deepEqual(resolveBulletinSubmissionAudiences({ kind: "staff", audience: "everyone" }), {
      audiences: ["school_wide"],
      programIds: [],
    });
    assert.deepEqual(resolveBulletinSubmissionAudiences({ kind: "family", audience: "families" }), {
      audiences: ["parents"],
      programIds: [],
    });
    assert.deepEqual(
      resolveBulletinSubmissionAudiences({ kind: "family", audience: "families", programId: "p-1" }),
      { audiences: ["parents"], programIds: ["p-1"] },
    );
    const everyoneFromProgram = resolveBulletinSubmissionAudiences({
      kind: "family",
      audience: "everyone",
      programId: "p-1",
    });
    assert.deepEqual(everyoneFromProgram.programIds, ["p-1"]);
    assert.ok(everyoneFromProgram.audiences.includes("teachers"));
  });

  it("only opens submissions when the bulletin itself is on", () => {
    const on = { admin: { bulletin: true }, bulletin_family_submissions: true };
    assert.equal(bulletinSubmissionsEnabledInFeatures(on, "family"), true);
    assert.equal(bulletinSubmissionsEnabledInFeatures(on, "staff"), false);
    assert.equal(
      bulletinSubmissionsEnabledInFeatures({ ...on, admin: { bulletin: false } }, "family"),
      false,
    );
    assert.equal(
      bulletinSubmissionsEnabledInFeatures({ ...on, bulletin_family_submissions: "true" }, "family"),
      false,
    );
  });
});
