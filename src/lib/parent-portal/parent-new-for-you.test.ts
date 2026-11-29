import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createFakeSupabase } from "@/test/fake-supabase";
import {
  buildNewForYouItems,
  isParentContentType,
  loadParentNewForYou,
  loadUnreadNewsletterEditionIds,
  markParentContentRead,
  readKey,
} from "./parent-new-for-you";

const NOW = new Date("2026-11-28T15:00:00Z");
const ORG = "00000000-0000-4000-8000-000000000001";
const OTHER_ORG = "00000000-0000-4000-8000-000000000002";
const USER = "00000000-0000-4000-8000-0000000000aa";

const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

function post(id: string, publishedDaysAgo: number, extra: Partial<{ title: string; body: string }> = {}) {
  return {
    id,
    title: extra.title ?? `Post ${id}`,
    body: extra.body ?? "Body text",
    publishedAt: daysAgo(publishedDaysAgo),
    createdAt: daysAgo(publishedDaysAgo + 1),
  };
}

function edition(id: string, publishedDaysAgo: number | null) {
  return {
    id,
    title: `Edition ${id}`,
    week: "2026-11-23",
    weekEnd: "2026-11-27",
    publishedAt: publishedDaysAgo == null ? null : daysAgo(publishedDaysAgo),
  };
}

describe("buildNewForYouItems", () => {
  it("keeps unread items from the last 14 days, newest first", () => {
    const items = buildNewForYouItems({
      bulletinPosts: [post("b1", 1), post("b2", 20), post("b3", 5)],
      newsletters: [edition("n1", 3), edition("n2", 15), edition("n3", null)],
      readKeys: new Set([readKey("bulletin_post", "b3")]),
      now: NOW,
    });

    assert.deepEqual(
      items.map((item) => `${item.kind}:${item.id}`),
      ["bulletin:b1", "newsletter:n1"],
    );
    assert.equal(items[1]?.week, "2026-11-23");
    assert.equal(items[1]?.weekEnd, "2026-11-27");
  });

  it("ignores scheduled posts dated in the future", () => {
    const items = buildNewForYouItems({
      bulletinPosts: [post("future", -2)],
      newsletters: [],
      readKeys: new Set(),
      now: NOW,
    });
    assert.equal(items.length, 0);
  });

  it("falls back to createdAt and builds a plain one-line excerpt", () => {
    const long = `Line one\n\n${"word ".repeat(60)}`;
    const items = buildNewForYouItems({
      bulletinPosts: [{ id: "b", title: "  ", body: long, publishedAt: null, createdAt: daysAgo(2) }],
      newsletters: [],
      readKeys: new Set(),
      now: NOW,
    });
    assert.equal(items[0]?.title, "School bulletin");
    assert.equal(items[0]?.publishedAt, daysAgo(2));
    assert.ok(items[0]?.excerpt?.startsWith("Line one word"));
    assert.ok((items[0]?.excerpt?.length ?? 0) <= 120);
    assert.ok(items[0]?.excerpt?.endsWith("…"));
  });

  it("caps the list", () => {
    const items = buildNewForYouItems({
      bulletinPosts: Array.from({ length: 10 }, (_, i) => post(`b${i}`, i)),
      newsletters: [],
      readKeys: new Set(),
      now: NOW,
    });
    assert.equal(items.length, 6);
  });
});

describe("loadParentNewForYou", () => {
  it("drops read items and skips newsletters when the feature is off", async () => {
    const tables = {
      school_newsletter_editions: [
        { id: "n1", organization_id: ORG, status: "published", title: "Nov news", week: "2026-11-23", week_end: null, published_at: daysAgo(2) },
      ],
      parent_content_reads: [
        { user_id: USER, organization_id: ORG, content_type: "bulletin_post", content_id: "b1" },
        { user_id: "someone-else", organization_id: ORG, content_type: "bulletin_post", content_id: "b2" },
      ],
    };

    const on = await loadParentNewForYou({
      admin: createFakeSupabase(tables).client,
      userId: USER,
      organizationId: ORG,
      bulletinPosts: Promise.resolve([post("b1", 1), post("b2", 2)]),
      newslettersEnabled: true,
      now: NOW,
    });
    assert.deepEqual(
      on.items.map((item) => `${item.kind}:${item.id}`),
      ["bulletin:b2", "newsletter:n1"],
    );

    const off = await loadParentNewForYou({
      admin: createFakeSupabase(tables).client,
      userId: USER,
      organizationId: ORG,
      bulletinPosts: [],
      newslettersEnabled: false,
      now: NOW,
    });
    assert.deepEqual(off.items, []);
  });
});

describe("loadUnreadNewsletterEditionIds", () => {
  it("returns recent editions this parent has not opened", async () => {
    const fake = createFakeSupabase({
      parent_content_reads: [
        { user_id: USER, organization_id: ORG, content_type: "newsletter_edition", content_id: "n1" },
      ],
    });
    const ids = await loadUnreadNewsletterEditionIds(fake.client, {
      userId: USER,
      organizationId: ORG,
      editions: [edition("n1", 1), edition("n2", 4), edition("old", 30)],
      now: NOW,
    });
    assert.deepEqual(ids, ["n2"]);
  });
});

describe("markParentContentRead", () => {
  function fakeAdmin(rows: Record<string, Array<{ id: string; organization_id: string }>>) {
    const upserts: unknown[] = [];
    const client = {
      from(table: string) {
        const filters: Record<string, unknown> = {};
        const builder = {
          select: () => builder,
          eq(column: string, value: unknown) {
            filters[column] = value;
            return builder;
          },
          maybeSingle: async () => ({
            data:
              (rows[table] ?? []).find(
                (row) => row.id === filters.id && row.organization_id === filters.organization_id,
              ) ?? null,
            error: null,
          }),
          upsert: async (value: unknown, options: unknown) => {
            upserts.push({ table, value, options });
            return { error: null };
          },
        };
        return builder;
      },
    } as unknown as SupabaseClient;
    return { client, upserts };
  }

  it("records a read for content in the organization", async () => {
    const { client, upserts } = fakeAdmin({
      school_newsletter_editions: [{ id: "n1", organization_id: ORG }],
    });
    const ok = await markParentContentRead(client, {
      userId: USER,
      organizationId: ORG,
      contentType: "newsletter_edition",
      contentId: "n1",
    });
    assert.equal(ok, true);
    assert.deepEqual(upserts, [
      {
        table: "parent_content_reads",
        value: {
          user_id: USER,
          organization_id: ORG,
          content_type: "newsletter_edition",
          content_id: "n1",
        },
        options: { onConflict: "user_id,content_type,content_id", ignoreDuplicates: true },
      },
    ]);
  });

  it("refuses content from another organization", async () => {
    const { client, upserts } = fakeAdmin({
      school_bulletin_posts: [{ id: "b1", organization_id: OTHER_ORG }],
    });
    const ok = await markParentContentRead(client, {
      userId: USER,
      organizationId: ORG,
      contentType: "bulletin_post",
      contentId: "b1",
    });
    assert.equal(ok, false);
    assert.equal(upserts.length, 0);
  });
});

describe("isParentContentType", () => {
  it("accepts only the two content types", () => {
    assert.equal(isParentContentType("bulletin_post"), true);
    assert.equal(isParentContentType("newsletter_edition"), true);
    assert.equal(isParentContentType("message"), false);
    assert.equal(isParentContentType(undefined), false);
  });
});
