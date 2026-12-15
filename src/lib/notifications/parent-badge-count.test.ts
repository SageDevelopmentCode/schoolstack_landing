import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrganizationWithSettings } from "@/lib/organization-settings/fetch";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { createFakeSupabase } from "@/test/fake-supabase";
import {
  sendExpoPushToUsers,
  shouldResolveParentBadge,
  type ExpoPushPayload,
} from "./expo-push";
import { countParentUnreadContent, getParentBadgeCountForPush } from "./parent-badge-count";

const NOW = new Date("2026-12-10T15:00:00Z");
const ORG = "00000000-0000-4000-8000-000000000001";
const USER = "00000000-0000-4000-8000-0000000000aa";
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

function features(input: { bulletin: boolean; newsletters: boolean }): OrganizationFeatures {
  return {
    admin: { bulletin: input.bulletin },
    parent: { newsletters: input.newsletters },
  } as unknown as OrganizationFeatures;
}

function bulletinRow(id: string, publishedDaysAgo: number, audiences: string[]) {
  return {
    id,
    organization_id: ORG,
    status: "published",
    title: `Post ${id}`,
    body: "Body",
    audiences,
    program_ids: [],
    published_at: daysAgo(publishedDaysAgo),
    expires_at: null,
    created_at: daysAgo(publishedDaysAgo),
    updated_at: daysAgo(publishedDaysAgo),
    author_kind: "staff",
  };
}

function contentTables() {
  return {
    school_bulletin_posts: [
      bulletinRow("b1", 1, ["school_wide"]),
      bulletinRow("b2", 2, ["parents"]),
      bulletinRow("b3", 3, ["school_wide"]),
    ],
    school_bulletin_attachments: [],
    school_newsletter_editions: [
      { id: "n1", organization_id: ORG, status: "published", title: "Week", week: "2026-12-07", week_end: null, published_at: daysAgo(2) },
      { id: "n2", organization_id: ORG, status: "published", title: "Old", week: "2026-11-02", week_end: null, published_at: daysAgo(30) },
    ],
    parent_content_reads: [
      { user_id: USER, organization_id: ORG, content_type: "bulletin_post", content_id: "b2" },
    ],
  };
}

describe("countParentUnreadContent", () => {
  it("counts unopened posts and recent newsletters, not read or old ones", async () => {
    const count = await countParentUnreadContent(createFakeSupabase(contentTables()).client, {
      userId: USER,
      organizationId: ORG,
      features: features({ bulletin: true, newsletters: true }),
      now: NOW,
    });
    // b1 + b3 unread (b2 read), n1 recent (n2 older than 14 days).
    assert.equal(count, 3);
  });

  it("skips features the school has turned off", async () => {
    const client = createFakeSupabase(contentTables()).client;
    assert.equal(
      await countParentUnreadContent(client, {
        userId: USER,
        organizationId: ORG,
        features: features({ bulletin: false, newsletters: true }),
        now: NOW,
      }),
      1,
    );
    assert.equal(
      await countParentUnreadContent(client, {
        userId: USER,
        organizationId: ORG,
        features: features({ bulletin: false, newsletters: false }),
        now: NOW,
      }),
      0,
    );
  });
});

const org = {
  id: ORG,
  slug: "rooted",
  name: "Rooted",
  features: features({ bulletin: true, newsletters: true }),
} as unknown as OrganizationWithSettings;

describe("getParentBadgeCountForPush", () => {
  const admin = {} as SupabaseClient;
  const input = { userId: USER, organizationId: ORG, organizationSlug: "rooted" };

  it("adds unread messages and unopened content", async () => {
    const count = await getParentBadgeCountForPush(admin, input, {
      loadOrganization: async () => org,
      countMessages: async () => 2,
      countContent: async () => 3,
    });
    assert.equal(count, 5);
  });

  it("returns null when anything fails or the slug is another school", async () => {
    assert.equal(
      await getParentBadgeCountForPush(admin, input, {
        loadOrganization: async () => org,
        countMessages: async () => {
          throw new Error("boom");
        },
        countContent: async () => 1,
      }),
      null,
    );
    assert.equal(
      await getParentBadgeCountForPush(admin, input, {
        loadOrganization: async () => ({ ...org, id: "other" }),
        countMessages: async () => 1,
        countContent: async () => 1,
      }),
      null,
    );
  });
});

function pushPayload(overrides: Partial<ExpoPushPayload> = {}): ExpoPushPayload {
  return {
    organizationId: ORG,
    organizationName: "Rooted",
    userIds: [USER],
    title: "Rooted — Newsletter",
    body: "This week",
    notificationKind: "newsletter.published",
    data: { kind: "newsletter", portal: "parent", organizationSlug: "rooted", editionId: "n1" },
    ...overrides,
  };
}

function pushAdmin() {
  return {
    from(table: string) {
      const builder = {
        select: () => builder,
        in: () =>
          Promise.resolve({
            data: table === "expo_push_tokens" ? [{ user_id: USER, push_token: "ExponentPushToken[x]" }] : [],
            error: null,
          }),
        insert: () => Promise.resolve({ error: null }),
        delete: () => builder,
        eq: () => Promise.resolve({ error: null }),
      };
      return builder;
    },
  } as unknown as SupabaseClient;
}

async function sentMessages(payload: ExpoPushPayload, badge: number | null) {
  const bodies: unknown[] = [];
  await sendExpoPushToUsers(pushAdmin(), payload, {
    resolveParentBadge: async () => badge,
    fetch: (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ data: [{ status: "ok", id: "t1" }] }), { status: 200 });
    }) as typeof fetch,
  });
  return bodies[0] as Array<Record<string, unknown>>;
}

describe("sendExpoPushToUsers badge", () => {
  it("only resolves a badge for a push to one parent", () => {
    assert.equal(shouldResolveParentBadge(pushPayload()), true);
    assert.equal(shouldResolveParentBadge(pushPayload({ userIds: [USER, "u2"] })), false);
    assert.equal(shouldResolveParentBadge(pushPayload({ recipientPortal: "teacher" })), false);
    assert.equal(shouldResolveParentBadge(pushPayload({ badge: 4 })), false);
  });

  it("sends the parent's badge count with the push", async () => {
    const [message] = await sentMessages(pushPayload(), 7);
    assert.equal(message?.badge, 7);
  });

  it("sends no badge when the count can't be worked out", async () => {
    const [message] = await sentMessages(pushPayload(), null);
    assert.equal("badge" in (message ?? {}), false);
  });

  it("sends no badge to staff", async () => {
    const [message] = await sentMessages(pushPayload({ recipientPortal: "admin" }), 7);
    assert.equal("badge" in (message ?? {}), false);
  });
});
