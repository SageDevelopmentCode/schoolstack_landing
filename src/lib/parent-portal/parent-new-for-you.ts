import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * "New for you" on the parent Home (web and mobile): bulletin posts and newsletter editions the
 * parent has not opened yet. An item stays until the parent opens it (a `parent_content_reads`
 * row) or it is older than {@link NEW_FOR_YOU_WINDOW_DAYS}. Unread messages are added by each
 * client from its existing unread count.
 */

export const NEW_FOR_YOU_WINDOW_DAYS = 14;
export const NEW_FOR_YOU_MAX_ITEMS = 6;
const EXCERPT_MAX = 120;

export const PARENT_CONTENT_TYPES = [
  "bulletin_post",
  "newsletter_edition",
] as const;
export type ParentContentType = (typeof PARENT_CONTENT_TYPES)[number];

export function isParentContentType(
  value: unknown,
): value is ParentContentType {
  return (
    typeof value === "string" &&
    (PARENT_CONTENT_TYPES as readonly string[]).includes(value)
  );
}

export type NewForYouItem = {
  kind: "bulletin" | "newsletter";
  id: string;
  title: string;
  /** Bulletin: a short plain-text excerpt. Newsletter: null (clients show the week). */
  excerpt: string | null;
  /** Newsletter week label inputs. */
  week?: string;
  weekEnd?: string;
  publishedAt: string;
};

export type ParentNewForYou = {
  items: NewForYouItem[];
};

export const EMPTY_PARENT_NEW_FOR_YOU: ParentNewForYou = { items: [] };

type BulletinInput = {
  id: string;
  title: string;
  body: string;
  publishedAt?: string | null;
  createdAt: string;
};

type NewsletterInput = {
  id: string;
  title: string;
  week: string;
  weekEnd?: string | null;
  publishedAt: string | null;
};

export function readKey(
  contentType: ParentContentType,
  contentId: string,
): string {
  return `${contentType}:${contentId}`;
}

function plainExcerpt(body: string): string | null {
  const text = body.replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length <= EXCERPT_MAX
    ? text
    : `${text.slice(0, EXCERPT_MAX - 1).trimEnd()}…`;
}

/** Pure: keep unread items from the last two weeks, newest first, capped. */
export function buildNewForYouItems(input: {
  bulletinPosts: BulletinInput[];
  newsletters: NewsletterInput[];
  readKeys: ReadonlySet<string>;
  now: Date;
  windowDays?: number;
  limit?: number;
}): NewForYouItem[] {
  const windowDays = input.windowDays ?? NEW_FOR_YOU_WINDOW_DAYS;
  const cutoff = input.now.getTime() - windowDays * 24 * 60 * 60 * 1000;
  const nowMs = input.now.getTime();

  const inWindow = (iso: string | null | undefined): iso is string => {
    if (!iso) return false;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) && ms >= cutoff && ms <= nowMs;
  };

  const items: NewForYouItem[] = [];

  for (const post of input.bulletinPosts) {
    const at = post.publishedAt || post.createdAt;
    if (!inWindow(at)) continue;
    if (input.readKeys.has(readKey("bulletin_post", post.id))) continue;
    items.push({
      kind: "bulletin",
      id: post.id,
      title: post.title.trim() || "School bulletin",
      excerpt: plainExcerpt(post.body),
      publishedAt: at,
    });
  }

  for (const edition of input.newsletters) {
    if (!inWindow(edition.publishedAt)) continue;
    if (input.readKeys.has(readKey("newsletter_edition", edition.id))) continue;
    items.push({
      kind: "newsletter",
      id: edition.id,
      title: edition.title.trim() || "School newsletter",
      excerpt: null,
      week: edition.week,
      ...(edition.weekEnd ? { weekEnd: edition.weekEnd } : {}),
      publishedAt: edition.publishedAt,
    });
  }

  items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return items.slice(0, input.limit ?? NEW_FOR_YOU_MAX_ITEMS);
}

async function listRecentPublishedNewsletters(
  admin: SupabaseClient,
  organizationId: string,
  cutoffIso: string,
): Promise<NewsletterInput[]> {
  const { data, error } = await admin
    .from("school_newsletter_editions")
    .select("id, title, week, week_end, published_at")
    .eq("organization_id", organizationId)
    .eq("status", "published")
    .gte("published_at", cutoffIso)
    .order("published_at", { ascending: false })
    .limit(10);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: (row.title as string) ?? "",
    week: (row.week as string) ?? "",
    weekEnd: (row.week_end as string | null) ?? null,
    publishedAt: (row.published_at as string | null) ?? null,
  }));
}

async function loadReadKeys(
  admin: SupabaseClient,
  userId: string,
  organizationId: string,
  contentIds: string[],
): Promise<Set<string>> {
  if (contentIds.length === 0) return new Set();
  const { data, error } = await admin
    .from("parent_content_reads")
    .select("content_type, content_id")
    .eq("user_id", userId)
    .eq("organization_id", organizationId)
    .in("content_id", contentIds);

  if (error) throw error;
  return new Set(
    (data ?? []).map((row) =>
      readKey(row.content_type as ParentContentType, row.content_id as string),
    ),
  );
}

/**
 * Loads the parent's unread bulletin posts and newsletters. Bulletin posts are the ones the Home
 * already loaded for this viewer (same audience/program scoping, and every one can be opened from
 * the Home), passed in as a promise so the newsletter read runs alongside. Newsletters and read
 * marks use the service role, filtered to this user.
 */
export async function loadParentNewForYou(input: {
  admin: SupabaseClient;
  userId: string;
  organizationId: string;
  bulletinPosts: Promise<BulletinInput[]> | BulletinInput[];
  newslettersEnabled: boolean;
  now?: Date;
  /** Max items returned (default {@link NEW_FOR_YOU_MAX_ITEMS}); the app badge counts them all. */
  limit?: number;
}): Promise<ParentNewForYou> {
  const now = input.now ?? new Date();
  const cutoffIso = new Date(
    now.getTime() - NEW_FOR_YOU_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const [bulletinPosts, newsletters] = await Promise.all([
    input.bulletinPosts,
    input.newslettersEnabled
      ? listRecentPublishedNewsletters(
          input.admin,
          input.organizationId,
          cutoffIso,
        )
      : Promise.resolve([]),
  ]);

  const readKeys = await loadReadKeys(
    input.admin,
    input.userId,
    input.organizationId,
    [
      ...bulletinPosts.map((post) => post.id),
      ...newsletters.map((edition) => edition.id),
    ],
  );

  return {
    items: buildNewForYouItems({
      bulletinPosts,
      newsletters,
      readKeys,
      now,
      limit: input.limit,
    }),
  };
}

/**
 * Newsletters page: ids of editions from the last two weeks this parent has not opened (red
 * "New" tag). `editions` is the list the page already loaded.
 */
export async function loadUnreadNewsletterEditionIds(
  admin: SupabaseClient,
  input: {
    userId: string;
    organizationId: string;
    editions: { id: string; title: string; week: string; weekEnd?: string | null; publishedAt?: string | null }[];
    now?: Date;
  },
): Promise<string[]> {
  const now = input.now ?? new Date();
  const newsletters: NewsletterInput[] = input.editions.map((edition) => ({
    id: edition.id,
    title: edition.title,
    week: edition.week,
    weekEnd: edition.weekEnd ?? null,
    publishedAt: edition.publishedAt ?? null,
  }));
  const recent = buildNewForYouItems({
    bulletinPosts: [],
    newsletters,
    readKeys: new Set(),
    now,
    limit: Number.MAX_SAFE_INTEGER,
  });
  if (recent.length === 0) return [];
  const readKeys = await loadReadKeys(
    admin,
    input.userId,
    input.organizationId,
    recent.map((item) => item.id),
  );
  return recent
    .filter((item) => !readKeys.has(readKey("newsletter_edition", item.id)))
    .map((item) => item.id);
}

/**
 * Records that the parent opened a bulletin post or newsletter edition. Checks the item belongs
 * to the organization so a parent cannot write marks for another school's content. Idempotent.
 * Returns false when the item does not exist in this organization.
 */
export async function markParentContentRead(
  admin: SupabaseClient,
  input: {
    userId: string;
    organizationId: string;
    contentType: ParentContentType;
    contentId: string;
  },
): Promise<boolean> {
  const table =
    input.contentType === "bulletin_post"
      ? "school_bulletin_posts"
      : "school_newsletter_editions";

  let lookup = admin
    .from(table)
    .select("id")
    .eq("id", input.contentId)
    .eq("organization_id", input.organizationId);
  // Pending / declined community posts were never shown to families.
  if (input.contentType === "bulletin_post") lookup = lookup.eq("status", "published");
  const { data: existing, error: lookupError } = await lookup.maybeSingle();

  if (lookupError) throw lookupError;
  if (!existing) return false;

  const { error } = await admin.from("parent_content_reads").upsert(
    {
      user_id: input.userId,
      organization_id: input.organizationId,
      content_type: input.contentType,
      content_id: input.contentId,
    },
    { onConflict: "user_id,content_type,content_id", ignoreDuplicates: true },
  );

  if (error) throw error;
  return true;
}
