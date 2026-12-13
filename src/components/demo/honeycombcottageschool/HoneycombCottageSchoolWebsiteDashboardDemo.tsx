"use client";

import { useMemo, useState, type ComponentProps } from "react";
import WebsiteDashboardDemo, { type WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { honeycombCottageSchoolConfig } from "@/data/school-demos/honeycomb-cottage-school";
import HoneycombMain from "./site/HoneycombMain";
import { PAGES, type PageKey } from "./site/pages-content";
import HoneycombAboutPage from "./site/pages/HoneycombAboutPage";
import HoneycombPhilosophyPage from "./site/pages/HoneycombPhilosophyPage";
import HoneycombClassesPage from "./site/pages/HoneycombClassesPage";
import HoneycombEnrollmentPage from "./site/pages/HoneycombEnrollmentPage";
import HoneycombCalendarPage from "./site/pages/HoneycombCalendarPage";
import HoneycombContactPage from "./site/pages/HoneycombContactPage";

type Props = Omit<ComponentProps<typeof WebsiteDashboardDemo>, "config" | "renderMain" | "navSectionTargets" | "siteNav">;

const PAGE_COMPONENTS: Record<PageKey, (props: { api: WebsiteMainApi }) => React.ReactNode> = {
  home: HoneycombMain,
  about: HoneycombAboutPage,
  philosophy: HoneycombPhilosophyPage,
  classes: HoneycombClassesPage,
  enrollment: HoneycombEnrollmentPage,
  calendar: HoneycombCalendarPage,
  contact: HoneycombContactPage,
};

/**
 * Honeycomb's bespoke website on the shared shell (sticky nav, questionnaire, FAQ, footer),
 * with their real menu: Home, About, Philosophy, Classes, Enrollment, Calendar and Contact
 * each open a page. Every page ends with the questionnaire, so Enroll works from any of them.
 */
export default function HoneycombCottageSchoolWebsiteDashboardDemo({
  disableTour = true,
  scrollRequest,
  ...props
}: Props) {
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
      config={honeycombCottageSchoolConfig}
      disableTour={disableTour}
      scrollRequest={scrollRequest}
      renderMain={(api) => <Page key={page} api={api} />}
      siteNav={siteNav}
      {...props}
    />
  );
}
