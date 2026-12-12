"use client";

import { useParentTheme } from "@/components/school-parent/ParentThemeContext";
import { AdminGardenPage, AdminGardenPageSkeleton } from "@/components/school-admin/garden/kit";

/** Suspense fallback for How-to guides, in the page's shape. */
export default function AdminDocumentationSkeleton() {
  const { theme } = useParentTheme();
  return (
    <AdminGardenPage theme={theme}>
      <AdminGardenPageSkeleton label="Loading how-to guides" layout="split" />
    </AdminGardenPage>
  );
}
