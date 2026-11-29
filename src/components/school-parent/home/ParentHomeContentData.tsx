"use client";

import { useLayoutEffect } from "react";
import type { ParentHomeContentData } from "@/lib/parent-portal/load-parent-home-content-data";
import type { ResolvedParentFeatureAnnouncement } from "@/lib/parent-portal/parent-feature-announcements";
import type { BulletinPost } from "@/lib/school-bulletin/types";
import type { ParentNewForYou } from "@/lib/parent-portal/parent-new-for-you";
import { useParentHomePageContext } from "./parent-home-page-context";

type ParentHomeContentDataProps = {
  contentData?: ParentHomeContentData | null;
  bulletinPosts?: BulletinPost[];
  featureAnnouncements?: ResolvedParentFeatureAnnouncement[];
  newForYou?: ParentNewForYou;
};

export default function ParentHomeContentData({
  contentData,
  bulletinPosts,
  featureAnnouncements,
  newForYou,
}: ParentHomeContentDataProps) {
  const { hydrateHomeContent } = useParentHomePageContext();

  useLayoutEffect(() => {
    hydrateHomeContent({
      contentData,
      bulletinPosts,
      featureAnnouncements,
      newForYou,
    });
  }, [bulletinPosts, contentData, featureAnnouncements, hydrateHomeContent, newForYou]);

  return null;
}
