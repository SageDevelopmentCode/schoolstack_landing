import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { shouldMarkThreadReadOnLoad } from "./thread-read-on-load";

describe("shouldMarkThreadReadOnLoad", () => {
  it("marks read by default (web, older app versions)", () => {
    assert.equal(shouldMarkThreadReadOnLoad(new URLSearchParams("organizationId=org-1")), true);
  });

  it("skips the read stamp for a pre-load (markRead=0)", () => {
    assert.equal(shouldMarkThreadReadOnLoad(new URLSearchParams("markRead=0")), false);
  });

  it("marks read for any other value", () => {
    assert.equal(shouldMarkThreadReadOnLoad(new URLSearchParams("markRead=1")), true);
    assert.equal(shouldMarkThreadReadOnLoad(new URLSearchParams("markRead=")), true);
  });
});
