"use client";

import type { WebsiteMainApi } from "@/components/sections/WebsiteDashboardDemo";
import { SECTION_IDS } from "./content";
import { PAGES, type PageKey } from "./pages-content";
import MicahHero from "./MicahHero";
import MicahNumbers from "./MicahNumbers";
import MicahAnchored from "./MicahAnchored";
import MicahLearn from "./MicahLearn";
import MicahFullCircle from "./MicahFullCircle";
import MicahPrograms from "./MicahPrograms";
import MicahYear from "./MicahYear";
import MicahResource from "./MicahResource";
import MicahFounder from "./MicahFounder";
import MicahSponsorBand from "./MicahSponsorBand";
import MicahSeenIn from "./MicahSeenIn";

/** Opens one of the site's pages by key. */
export const openPage = (api: WebsiteMainApi, page: PageKey) => api.onNavLinkClick(PAGES.indexOf(page));

/**
 * Micah's home page, laid out like their Impact Report: a cover, the year's numbers, their
 * core-values wheel and learning model, the whole child, programs, the year in photos, the
 * Resource Center, Dr. Em and Sponsor a Student. The application form, FAQ and footer come
 * from the shell's `chrome` slots (./chrome.tsx). The other pages are in ./pages.
 */
export default function MicahMain({ api }: { api: WebsiteMainApi }) {
  return (
    <>
      <MicahHero
        config={api.config}
        heroRef={api.heroRef}
        scrollContainerRef={api.scrollContainerRef}
        activeNav={api.activeNav}
        onNavLinkClick={api.onNavLinkClick}
        onCtaClick={api.onCtaClick}
        scrollToTop={api.scrollToTop}
        isWide={api.isWide}
        onOurStory={() => api.scrollToSection(SECTION_IDS.founder)}
      />
      <MicahNumbers onOpenImpact={() => openPage(api, "impact")} />
      <MicahAnchored />
      <MicahLearn />
      <MicahFullCircle />
      <MicahPrograms ctaLabel={api.config.programs.ctaLabel} onCtaClick={api.onCtaClick} />
      <MicahYear />
      <MicahResource />
      <MicahFounder onReadStory={() => openPage(api, "story")} />
      <MicahSponsorBand onGive={() => openPage(api, "give")} />
      <MicahSeenIn />
    </>
  );
}
