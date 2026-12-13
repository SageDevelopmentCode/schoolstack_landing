"use client";

import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { SECTION_IDS, type Door } from "./content";
import { PAGES } from "./pages-content";
import HoneycombHero from "./HoneycombHero";
import HoneycombDoors from "./HoneycombDoors";
import HoneycombThreeFold from "./HoneycombThreeFold";
import HoneycombWeek from "./HoneycombWeek";
import HoneycombClasses from "./HoneycombClasses";
import HoneycombFestivals from "./HoneycombFestivals";
import HoneycombQuote from "./HoneycombQuote";

/**
 * Honeycomb's home page: everything between the shared sticky nav and the shared
 * questionnaire form, FAQ and footer. The other pages are in ./pages.
 */
export default function HoneycombMain({ api }: { api: WebsiteMainApi }) {
  const openDoor = (door: Door) => api.onNavLinkClick(PAGES.indexOf(door.page));

  return (
    <>
      <HoneycombHero
        config={api.config}
        heroRef={api.heroRef}
        scrollContainerRef={api.scrollContainerRef}
        activeNav={api.activeNav}
        onNavLinkClick={api.onNavLinkClick}
        onCtaClick={api.onCtaClick}
        onScrollToTop={api.scrollToTop}
        onSeeWeek={() => api.scrollToSection(SECTION_IDS.week)}
        pageMenu={api.pageNav}
      />
      <HoneycombDoors onOpen={openDoor} />
      <HoneycombThreeFold />
      <HoneycombWeek />
      <HoneycombClasses ctaLabel={api.config.programs.ctaLabel ?? api.config.hero.primaryCta} onCtaClick={api.onCtaClick} />
      <HoneycombFestivals />
      <HoneycombQuote />
    </>
  );
}
