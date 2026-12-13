import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  classifySchoolAdminApiPath,
  isPlanApiPathOpen,
  planFeatureDeniedMessage,
} from "./free-plan-api-guard";

function walk(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...walk(full));
    } else if (entry === "route.ts") {
      found.push(full);
    }
  }
  return found;
}

function routeUrl(file: string): string {
  const rel = path.relative(
    path.join(process.cwd(), "src/app"),
    file,
  );
  return `/${rel.replace(/\/route\.ts$/, "").split(path.sep).join("/")}`;
}

describe("school admin API plan gates", () => {
  it("classifies every school-admin route as open or a feature", () => {
    const root = path.join(process.cwd(), "src/app/api/school-admin");
    const urls = walk(root).map(routeUrl);
    assert.ok(urls.length > 0);

    for (const url of urls) {
      const gate = classifySchoolAdminApiPath(url);
      assert.notEqual(gate, null, `${url} is not classified`);
    }
  });

  it("classifies every slug-scoped school admin route as open or a feature", () => {
    const root = path.join(process.cwd(), "src/app/api/school");
    const urls = walk(root).map(routeUrl);
    assert.ok(urls.length > 0);

    for (const url of urls) {
      const gate = classifySchoolAdminApiPath(url);
      assert.notEqual(gate, null, `${url} is not classified`);
    }
  });

  it("keeps dashboard chrome open and gates paid prefixes", () => {
    assert.equal(
      classifySchoolAdminApiPath("/api/school-admin/dashboard-summary"),
      "open",
    );
    assert.equal(
      classifySchoolAdminApiPath("/api/school-admin/support-requests"),
      "open",
    );
    assert.equal(
      classifySchoolAdminApiPath("/api/school-admin/nav-counts"),
      "open",
    );
    assert.deepEqual(
      classifySchoolAdminApiPath(
        "/api/school-admin/friday-branch/classes/[classId]/send-roster",
      ),
      { feature: "my_school", subtab: "friday_branch" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school-admin/messages/broadcast"),
      { feature: "messages" },
    );
    assert.equal(classifySchoolAdminApiPath("/api/admissions/applications"), null);
  });

  it("maps slug-scoped my_school, photos, bulletin, and open newsletters paths", () => {
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/staff"),
      { feature: "my_school", subtab: "staff" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/staff/[staffMemberId]"),
      { feature: "my_school", subtab: "staff" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/classrooms"),
      { feature: "my_school", subtab: "classrooms" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/students/[studentId]/health"),
      { feature: "my_school", subtab: "students" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/gallery"),
      { feature: "photos" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/gallery/[photoId]"),
      { feature: "photos" },
    );
    assert.deepEqual(
      classifySchoolAdminApiPath("/api/school/demo/bulletin"),
      { feature: "bulletin" },
    );
    assert.equal(
      classifySchoolAdminApiPath("/api/school/demo/newsletters/template"),
      "open",
    );
    assert.equal(
      classifySchoolAdminApiPath("/api/school/demo/newsletters/editions/[editionId]/publish"),
      "open",
    );
  });
});

describe("plan-level API gates", () => {
  function gate(pathname: string) {
    const result = classifySchoolAdminApiPath(pathname);
    assert.ok(result && result !== "open", `${pathname} should be a feature gate`);
    return result;
  }

  function open(plan: "free" | "custom", pathname: string, method = "GET") {
    return isPlanApiPathOpen(plan, gate(pathname), pathname, method);
  }

  it("names every My School route's page so a capped plan can gate it", () => {
    const roots = [
      path.join(process.cwd(), "src/app/api/school-admin"),
      path.join(process.cwd(), "src/app/api/school"),
    ];
    for (const root of roots) {
      for (const url of walk(root).map(routeUrl)) {
        const result = classifySchoolAdminApiPath(url);
        if (!result || result === "open" || result.feature !== "my_school") continue;
        assert.ok(result.subtab, `${url} has no My School page`);
      }
    }
  });

  it("keeps Starter out of every My School route", () => {
    assert.equal(open("free", "/api/school-admin/students"), false);
    assert.equal(open("free", "/api/school-admin/tuition/families"), false);
    assert.equal(open("free", "/api/school/demo/classrooms"), false);
    assert.equal(open("free", "/api/school-admin/admissions/x"), true);
  });

  it("leaves Plus alone and names the plan in the denial", () => {
    assert.equal(open("custom", "/api/school-admin/attendance"), true);
    assert.equal(planFeatureDeniedMessage("free"), "This isn't included on the Starter plan.");
  });
});
