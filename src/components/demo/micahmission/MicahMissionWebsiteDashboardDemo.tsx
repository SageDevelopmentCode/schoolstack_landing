"use client";

import { useMemo, useState, type ComponentProps } from "react";
import WebsiteDashboardDemo, { type WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { micahsMissionSchoolConfig } from "@/data/school-demos/micahs-mission-school";
import MicahMain from "./site/MicahMain";
import { PAGES, type PageKey } from "./site/pages-content";
import MicahAboutPage from "./site/pages/MicahAboutPage";
import MicahProgramsPage from "./site/pages/MicahProgramsPage";
import MicahServicesPage from "./site/pages/MicahServicesPage";
import MicahStoryPage from "./site/pages/MicahStoryPage";
import MicahGivePage from "./site/pages/MicahGivePage";
import MicahContactPage from "./site/pages/MicahContactPage";
import MicahImpactPage from "./site/pages/MicahImpactPage";
import { MICAH_CHROME } from "./site/chrome";

type Props = Omit<ComponentProps<typeof WebsiteDashboardDemo>, "config" | "renderMain" | "navSectionTargets" | "siteNav">;

const PAGE_COMPONENTS: Record<PageKey, (props: { api: WebsiteMainApi }) => React.ReactNode> = {
  home: MicahMain,
  about: MicahAboutPage,
  programs: MicahProgramsPage,
  services: MicahServicesPage,
  impact: MicahImpactPage,
  story: MicahStoryPage,
  give: MicahGivePage,
  contact: MicahContactPage,
};

/**
 * Micah's Mission's bespoke website, in the look of their 2025-26 Impact Report. It runs on the
 * shared shell (page nav, the tour's scroll targets) with its own nav, application form, FAQ
 * and footer through the shell's `chrome` slots. Home, About, Programs, Services, Impact,
 * Our Story, Give and Contact each open a page; every page ends with the application form,
 * so Apply works anywhere.
 */
export default function MicahMissionWebsiteDashboardDemo({ disableTour = true, scrollRequest, ...props }: Props) {
  const [page, setPage] = useState<PageKey>("home");
  // The tour asking for the top of the site (back to step 1) means the home page.
  const [seenRequest, setSeenRequest] = useState(scrollRequest);
  if (scrollRequest !== seenRequest) {
    setSeenRequest(scrollRequest);
    if (scrollRequest?.target === "top" && page !== "home") setPage("home");
  }

  const siteNav = useMemo(
    () => ({ activeIndex: PAGES.indexOf(page), onSelect: (index: number) => setPage(PAGES[index] ?? "home") }),
    [page],
  );
  const Page = PAGE_COMPONENTS[page];

  return (
    <WebsiteDashboardDemo
      config={micahsMissionSchoolConfig}
      disableTour={disableTour}
      scrollRequest={scrollRequest}
      renderMain={(api) => <Page key={page} api={api} />}
      siteNav={siteNav}
      chrome={MICAH_CHROME}
      {...props}
    />
  );
}
