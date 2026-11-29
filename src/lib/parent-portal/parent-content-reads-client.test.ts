import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  markParentContentRead,
  selectUnreadNewForYou,
} from "./parent-content-reads-client";
import type { NewForYouItem, ParentNewForYou } from "./parent-new-for-you";

const ORG = "org-1";

function feed(...items: NewForYouItem[]): ParentNewForYou {
  return { items };
}

function item(id: string, kind: NewForYouItem["kind"] = "bulletin"): NewForYouItem {
  return {
    kind,
    id,
    title: id,
    excerpt: null,
    publishedAt: "2026-11-27T10:00:00Z",
  };
}

function unreadIds(newForYou: ParentNewForYou, userId?: string | null): string[] {
  return selectUnreadNewForYou(newForYou, userId).map((entry) => entry.id);
}

describe("parent content read marks", { concurrency: 1 }, () => {
  const originalFetch = globalThis.fetch;
  let calls: Array<{ contentId?: string; contentType?: string }> = [];

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function installFetch() {
    calls = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(init?.body ? (JSON.parse(String(init.body)) as { contentId?: string; contentType?: string }) : {});
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
  }

  it("hides an opened item and posts the read once for that user", () => {
    installFetch();
    const newForYou = feed(item("once-b"), item("once-n", "newsletter"));

    markParentContentRead(ORG, "bulletin_post", "once-b", "user-once");
    markParentContentRead(ORG, "bulletin_post", "once-b", "user-once");

    assert.deepEqual(unreadIds(newForYou, "user-once"), ["once-n"]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.contentType, "bulletin_post");
    assert.equal(calls[0]?.contentId, "once-b");
  });

  it("keeps the item unread for a second user and posts their own read", () => {
    installFetch();
    const newForYou = feed(item("cross-b"), item("cross-n", "newsletter"));

    markParentContentRead(ORG, "bulletin_post", "cross-b", "user-a");

    assert.deepEqual(unreadIds(newForYou, "user-b"), ["cross-b", "cross-n"]);

    markParentContentRead(ORG, "bulletin_post", "cross-b", "user-b");

    assert.deepEqual(unreadIds(newForYou, "user-a"), ["cross-n"]);
    assert.deepEqual(unreadIds(newForYou, "user-b"), ["cross-n"]);
    assert.deepEqual(
      calls.map((call) => call.contentId),
      ["cross-b", "cross-b"],
    );
  });

  it("does not hide another user's items when no user id is given", () => {
    installFetch();
    const newForYou = feed(item("anon-b"), item("anon-n", "newsletter"));

    markParentContentRead(ORG, "bulletin_post", "anon-b", "user-scoped");
    markParentContentRead(ORG, "newsletter_edition", "anon-n");

    assert.deepEqual(unreadIds(newForYou, "user-other"), ["anon-b", "anon-n"]);
    assert.deepEqual(unreadIds(newForYou), ["anon-b", "anon-n"]);
    assert.deepEqual(unreadIds(newForYou, "user-scoped"), ["anon-n"]);
  });
});
