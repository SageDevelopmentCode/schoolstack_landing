import { loadParentHomePreviewContentData } from "@/lib/parent-portal/load-parent-home-content-data";
import type { OrganizationFeatures } from "@/lib/organization-settings/types";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import ParentHomeContentData from "./ParentHomeContentData";
import { createAdminClient } from "@/utils/supabase/admin";
import { loadHomeBulletinPosts } from "@/lib/school-bulletin/posts-home";
import { resolveParentPortalHomeBulletinLimit } from "@/lib/parent-portal/load-parent-portal-home-api-payload";
import { loadPreviewGuardianNewForYou } from "@/lib/parent-portal/load-parent-portal-home-preview-api-payload";
import { isParentFeatureEnabled } from "@/lib/organization-settings/parent-routes";

type ParentHomePreviewContentLoaderProps = {
  organizationId: string;
  familyId: string;
  slug: string;
  features: OrganizationFeatures;
  previewBasePath?: string;
  programId?: string;
  coopModeEnabled?: boolean;
  /** Loads "New for you" as the previewed guardian sees it (read-only). */
  bulletinEnabled?: boolean;
  fridayBranchSettings?: import("@/lib/school-admin/friday-branch/friday-branch-org-settings").OrganizationFridayBranchSettings | null;
  /** Guardian selected in the preview shell (`?guardianId=`). */
  previewGuardianId?: string | null;
};

export default async function ParentHomePreviewContentLoader({
  organizationId,
  familyId,
  slug,
  features,
  previewBasePath,
  programId,
  coopModeEnabled,
  bulletinEnabled = false,
  fridayBranchSettings,
  previewGuardianId,
}: ParentHomePreviewContentLoaderProps) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const admin = createAdminClient();
  // Same posts the parent's own Home loads (newest few), so the strip matches their view.
  const parentBulletinPosts = loadHomeBulletinPosts({
    supabase: admin,
    signedUrlClient: admin,
    organizationId,
    bulletinEnabled,
    viewer: "parent",
    programId,
    limit: resolveParentPortalHomeBulletinLimit(Boolean(coopModeEnabled)),
  });
  const newForYouPromise = loadPreviewGuardianNewForYou({
    admin,
    organizationId,
    familyId,
    bulletinPosts: parentBulletinPosts,
    newslettersEnabled: isParentFeatureEnabled(features, "newsletters"),
  });
  const contentData = await loadParentHomePreviewContentData({
    organizationId,
    familyId,
    slug,
    features,
    previewBasePath,
    programId,
    coopModeEnabled,
    fridayBranchSettings,
    supabase,
    previewGuardianId,
  });

  const newForYou = await newForYouPromise;

  return <ParentHomeContentData contentData={contentData} newForYou={newForYou} />;
}
