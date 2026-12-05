import { useLocalSearchParams } from "expo-router";

import { SchoolAdminBulletinScreen } from "@/components/school-admin/bulletin/garden/bulletin-screen";
import { useAuth } from "@/contexts/auth-context";

/** `?tab=posts|pending|settings`, `?post=<id>` opens that post's review (push / activity deep link). */
export default function SchoolAdminBulletinPage() {
  const { slug, tab, post } = useLocalSearchParams<{
    slug: string;
    tab?: string;
    post?: string;
  }>();
  const { selectedSchool } = useAuth();

  if (!selectedSchool || selectedSchool.slug !== slug) {
    return null;
  }

  return (
    <SchoolAdminBulletinScreen
      organizationId={selectedSchool.id}
      slug={selectedSchool.slug}
      tabParam={tab}
      postParam={post}
    />
  );
}
