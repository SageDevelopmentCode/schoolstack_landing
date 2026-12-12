"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  buildAdminDocumentationGuides,
  groupAdminDocumentationByCategory,
  type AdminDocGuide,
  type HelpPlatform,
} from "@/lib/school-admin/admin-documentation";
import { searchAdminDocumentationGuides } from "@/lib/school-admin/admin-documentation-search";
import type { OrganizationPlan } from "@/lib/organization-settings/plans";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";

export const ALL_TOPICS = "all";

function parsePlatform(value: string | null): HelpPlatform {
  return value === "mobile" ? "mobile" : "web";
}

/**
 * How-to guides page state: platform tab, search, topic and open guide, all
 * kept in the URL with history.replaceState (no server round trip).
 */
export function useAdminDocumentationModel({
  slug,
  features,
  plan,
}: {
  slug: string;
  features: OrganizationFeatures;
  plan: OrganizationPlan;
}) {
  const searchParams = useSearchParams();

  const allGuides = useMemo(
    () => buildAdminDocumentationGuides(slug, features, plan),
    [slug, features, plan],
  );
  const guidesByPlatform = useMemo(
    () => ({
      web: allGuides.filter((guide) => guide.platform === "web"),
      mobile: allGuides.filter((guide) => guide.platform === "mobile"),
    }),
    [allGuides],
  );

  // URL state is read once on mount; after that local state leads and is mirrored to the URL.
  const [platform, setPlatformState] = useState<HelpPlatform>(() => {
    const fromUrl = parsePlatform(searchParams.get("tab"));
    const guideId = searchParams.get("guide");
    const guide = guideId ? allGuides.find((g) => g.id === guideId) : undefined;
    return guide?.platform ?? fromUrl;
  });
  const [query, setQueryState] = useState(() => searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [topic, setTopicState] = useState(() => searchParams.get("topic") ?? ALL_TOPICS);
  const [activeGuideId, setActiveGuideId] = useState<string | null>(() => searchParams.get("guide"));

  const activeGuide = useMemo(
    () => (activeGuideId ? (allGuides.find((guide) => guide.id === activeGuideId) ?? null) : null),
    [allGuides, activeGuideId],
  );

  const writeUrl = useCallback(
    (patch: { tab?: HelpPlatform; q?: string; topic?: string; guide?: string | null }) => {
      const params = new URLSearchParams(window.location.search);
      const set = (key: string, value: string | null | undefined, empty: string) => {
        if (value === undefined) return;
        if (!value || value === empty) params.delete(key);
        else params.set(key, value);
      };
      set("tab", patch.tab, "web");
      set("q", patch.q?.trim(), "");
      set("topic", patch.topic, ALL_TOPICS);
      set("guide", patch.guide, "");
      const qs = params.toString();
      const path = window.location.pathname;
      window.history.replaceState(window.history.state, "", qs ? `${path}?${qs}` : path);
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  const setQuery = useCallback(
    (next: string) => {
      setQueryState(next);
      writeUrl({ q: next });
    },
    [writeUrl],
  );

  const setPlatform = useCallback(
    (next: HelpPlatform) => {
      setPlatformState(next);
      // Topics differ per platform, so a topic filter doesn't carry across.
      setTopicState(ALL_TOPICS);
      writeUrl({ tab: next, topic: ALL_TOPICS });
    },
    [writeUrl],
  );

  const setTopic = useCallback(
    (next: string) => {
      setTopicState(next);
      writeUrl({ topic: next });
    },
    [writeUrl],
  );

  const openGuide = useCallback(
    (guide: AdminDocGuide) => {
      setActiveGuideId(guide.id);
      writeUrl({ guide: guide.id });
    },
    [writeUrl],
  );

  const closeGuide = useCallback(() => {
    setActiveGuideId(null);
    writeUrl({ guide: null });
  }, [writeUrl]);

  const clearSearch = useCallback(() => {
    setQueryState("");
    setDebouncedQuery("");
    writeUrl({ q: "" });
  }, [writeUrl]);

  const platformGuides = guidesByPlatform[platform];
  const otherPlatform: HelpPlatform = platform === "web" ? "mobile" : "web";

  const searched = useMemo(
    () => searchAdminDocumentationGuides(platformGuides, debouncedQuery),
    [platformGuides, debouncedQuery],
  );
  const otherPlatformMatches = useMemo(
    () =>
      debouncedQuery.trim()
        ? searchAdminDocumentationGuides(guidesByPlatform[otherPlatform], debouncedQuery).length
        : 0,
    [guidesByPlatform, otherPlatform, debouncedQuery],
  );

  // Topic chips count what the search leaves, in the platform's topic order.
  const topicOptions = useMemo(() => {
    const groups = groupAdminDocumentationByCategory(searched);
    return [
      { key: ALL_TOPICS, label: "All", count: searched.length },
      ...groups.map((group) => ({ key: group.category as string, label: group.category as string, count: group.guides.length })),
    ];
  }, [searched]);

  const activeTopic = topicOptions.some((option) => option.key === topic) ? topic : ALL_TOPICS;
  const visibleGuides = useMemo(
    () => (activeTopic === ALL_TOPICS ? searched : searched.filter((guide) => guide.category === activeTopic)),
    [searched, activeTopic],
  );
  const groups = useMemo(() => groupAdminDocumentationByCategory(visibleGuides), [visibleGuides]);

  return {
    platform,
    setPlatform,
    otherPlatform,
    query,
    setQuery,
    clearSearch,
    searching: debouncedQuery.trim().length > 0,
    topic: activeTopic,
    setTopic,
    topicOptions,
    groups,
    visibleCount: visibleGuides.length,
    otherPlatformMatches,
    counts: { web: guidesByPlatform.web.length, mobile: guidesByPlatform.mobile.length },
    activeGuide,
    openGuide,
    closeGuide,
  };
}

export type AdminDocumentationModel = ReturnType<typeof useAdminDocumentationModel>;
