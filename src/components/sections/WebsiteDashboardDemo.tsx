"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { defaultWebsiteDemoConfig } from "@/data/school-demos/default";
import type { SchoolWebsiteDemoConfig } from "@/data/school-demos/types";
import SignatureSection from "@/components/sections/website-demo/SignatureSection";
import DemoWebsiteButton from "@/components/sections/website-demo/DemoWebsiteButton";
import {
  SITE_CONTAINER,
  SITE_SCOPE_CLASS,
  resolveSiteMood,
  siteGardenScopeStyle,
} from "@/components/sections/website-demo/site-garden-theme";
import SiteNavBar from "@/components/sections/website-demo/sections/SiteNavBar";
import SiteHero from "@/components/sections/website-demo/sections/SiteHero";
import SiteStats from "@/components/sections/website-demo/sections/SiteStats";
import SiteWelcomeBento from "@/components/sections/website-demo/sections/SiteWelcomeBento";
import SiteMarquee from "@/components/sections/website-demo/sections/SiteMarquee";
import SitePrograms from "@/components/sections/website-demo/sections/SitePrograms";
import SiteGallery from "@/components/sections/website-demo/sections/SiteGallery";
import SiteDayTimeline from "@/components/sections/website-demo/sections/SiteDayTimeline";
import SiteQuote from "@/components/sections/website-demo/sections/SiteQuote";
import SiteStory from "@/components/sections/website-demo/sections/SiteStory";
import SiteFounder from "@/components/sections/website-demo/sections/SiteFounder";
import SitePillars from "@/components/sections/website-demo/sections/SitePillars";
import SitePhotoBand from "@/components/sections/website-demo/sections/SitePhotoBand";
import SitePhotoStrip from "@/components/sections/website-demo/sections/SitePhotoStrip";
import SiteEnroll from "@/components/sections/website-demo/sections/SiteEnroll";
import SiteFaq from "@/components/sections/website-demo/sections/SiteFaq";
import SiteClosing from "@/components/sections/website-demo/sections/SiteClosing";
import SiteFooter from "@/components/sections/website-demo/sections/SiteFooter";

const STICKY_NAV_HEIGHT = 88;
/** Nav link `i` scrolls to `NAV_SECTION_TARGETS[i]`. */
const NAV_SECTION_TARGETS = ["programs", "welcome", "form", "faq"] as const;
const WIDE_FRAME_PX = 1024;

/** What a school's bespoke `renderMain` gets to drive the shared shell. */
export interface WebsiteMainApi {
  config: SchoolWebsiteDemoConfig;
  /** Attach to the hero section: the sticky nav and floating CTA appear once it scrolls away. */
  heroRef: RefObject<HTMLElement | null>;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  /** Smooth-scrolls the site to `#sectionId`, below the sticky nav. */
  scrollToSection: (sectionId: string, offset?: number) => boolean;
  scrollToForm: () => boolean;
  scrollToTop: () => boolean;
  /** True when the site frame is at least 1024px wide. */
  isWide: boolean;
  /** For a hero that renders its own `SiteNavBar`. */
  activeNav: number;
  onNavLinkClick: (index: number) => void;
  /** The primary CTA (the inquiry form, or the booking call when the tour overrides it). */
  onCtaClick: () => void;
  /** True when the nav links open pages (`siteNav`): pass to a hero's own `SiteNavBar` as `pageMenu`. */
  pageNav: boolean;
}

/** A site whose nav links open pages instead of scrolling to sections. */
export interface WebsiteSiteNav {
  /** The open page's index in `hero.navLinks`. */
  activeIndex: number;
  /** Opens page `index` (index 0 is home). The shell then jumps to the top. */
  onSelect: (index: number) => void;
}

/** What a school's own nav, form, FAQ, footer or floating CTA gets from the shell. */
export interface WebsiteChromeApi {
  config: SchoolWebsiteDemoConfig;
  /** Attach to the enroll section: the tour's "form" requests and the floating CTA use it. */
  formRef: RefObject<HTMLElement | null>;
  activeNav: number;
  /** True when the nav links open pages (`siteNav`). */
  pageNav: boolean;
  onNavLinkClick: (index: number) => void;
  onCtaClick: () => void;
  onSecondaryCtaClick: () => void;
  scrollToTop: () => boolean;
  onExplorePrograms: () => void;
  isWide: boolean;
}

/**
 * Optional replacements for the shared Garden chrome, for a school whose bespoke site has its
 * own look. Anything left out keeps the shared default, so other demos are unchanged.
 */
export interface WebsiteChrome {
  /** Classes and styles on the scroll root (fonts, the site's own CSS variables). */
  scopeClassName?: string;
  scopeStyle?: CSSProperties;
  /** The nav that slides in once the hero scrolls away. */
  stickyNav?: (api: WebsiteChromeApi) => ReactNode;
  /** Must attach `api.formRef` and give the form card `id="form-card"` (or the section `id="form"`). */
  enroll?: (api: WebsiteChromeApi) => ReactNode;
  faq?: (api: WebsiteChromeApi) => ReactNode;
  /** Replaces the closing CTA band; return null to drop it. */
  closing?: (api: WebsiteChromeApi) => ReactNode;
  footer?: (api: WebsiteChromeApi) => ReactNode;
  floatingCta?: (api: WebsiteChromeApi) => ReactNode;
}

/** Renders one chrome slot (a component, so the refs are only handed over, never read in render). */
function ChromeSlot({ render, ...api }: WebsiteChromeApi & { render: (api: WebsiteChromeApi) => ReactNode }) {
  return <>{render(api)}</>;
}

/** Renders a school's `renderMain` (a component, so the refs are only handed over, never read in render). */
function MainSlot({ render, ...api }: WebsiteMainApi & { render: (api: WebsiteMainApi) => ReactNode }) {
  return <>{render(api)}</>;
}

interface Props {
  disableTour?: boolean;
  standalone?: boolean;
  externalScroll?: boolean;
  config?: SchoolWebsiteDemoConfig;
  scrollRequest?: { target: "top" | "form"; nonce: number } | null;
  onDiscoveryCallClick?: () => void;
  /**
   * Replaces the hero-to-photo-strip sections with a school's own layout. The scroll
   * container, sticky nav, floating CTA, enroll form, FAQ and footer stay shared.
   */
  renderMain?: (api: WebsiteMainApi) => ReactNode;
  /** Section ids for the nav links, in order, when `renderMain` uses its own sections. */
  navSectionTargets?: readonly string[];
  /** Nav and footer links open pages (with `renderMain` swapping the page) instead of scrolling. */
  siteNav?: WebsiteSiteNav;
  /** A bespoke site's own nav, form, FAQ, footer and floating CTA (see `WebsiteChrome`). */
  chrome?: WebsiteChrome;
}

export default function WebsiteDashboardDemo({
  standalone,
  externalScroll = false,
  config = defaultWebsiteDemoConfig,
  scrollRequest,
  onDiscoveryCallClick,
  renderMain,
  navSectionTargets = NAV_SECTION_TARGETS,
  siteNav,
  chrome,
}: Props) {
  const [showStickyNav, setShowStickyNav] = useState(false);
  const [showFloatingCta, setShowFloatingCta] = useState(false);
  const [activeNav, setActiveNav] = useState(-1);
  const [isWide, setIsWide] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const formSectionRef = useRef<HTMLElement>(null);
  const navTargetsRef = useRef(navSectionTargets);
  useEffect(() => {
    navTargetsRef.current = navSectionTargets;
  }, [navSectionTargets]);

  const { hero } = config;
  const sections = {
    showMosaic: config.sections?.showMosaic ?? true,
    showStrip: config.sections?.showStrip ?? true,
    showParallax: config.sections?.showParallax ?? true,
    showFounder: config.sections?.showFounder ?? true,
    showClosingCta: config.sections?.showClosingCta ?? true,
  };

  const scrollToSection = useCallback((sectionId: string, offset = STICKY_NAV_HEIGHT) => {
    const container = scrollContainerRef.current;
    const el = container?.querySelector<HTMLElement>(`#${sectionId}`);
    if (!container || !el) return false;
    const containerRect = container.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const visualScale = container.clientHeight > 0 ? containerRect.height / container.clientHeight : 1;
    const visualDelta = elRect.top - containerRect.top;
    const scrollTop = container.scrollTop + visualDelta / visualScale - offset;
    container.scrollTo({ top: Math.max(0, scrollTop), behavior: "smooth" });
    return true;
  }, []);

  const scrollToTop = useCallback(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    return true;
  }, []);

  // The form card, not the section: on narrow sites the photo and "What happens next" stack above it.
  const scrollToForm = useCallback(
    () => scrollToSection("form-card") || scrollToSection("form"),
    [scrollToSection],
  );

  const runScrollRequest = useCallback(
    (target: "top" | "form") => (target === "top" ? scrollToTop() : scrollToForm()),
    [scrollToForm, scrollToTop],
  );

  const handleDiscoveryCallClick = () => {
    if (onDiscoveryCallClick) onDiscoveryCallClick();
    else scrollToForm();
  };

  // With pages, a section another page holds is on the home page: go there, then scroll.
  const pendingSectionRef = useRef<string | null>(null);
  const siteNavPage = siteNav?.activeIndex;
  useEffect(() => {
    const id = pendingSectionRef.current;
    if (!id) return;
    pendingSectionRef.current = null;
    const frame = requestAnimationFrame(() => scrollToSection(id));
    return () => cancelAnimationFrame(frame);
  }, [siteNavPage, scrollToSection]);

  const scrollToSectionAnyPage = (sectionId: string) => {
    if (scrollToSection(sectionId) || !siteNav || siteNav.activeIndex === 0) return;
    pendingSectionRef.current = sectionId;
    siteNav.onSelect(0);
  };

  const handleSecondaryCtaClick = () => {
    scrollToSectionAnyPage(hero.secondaryCtaTarget ?? (config.signatureSection ? "signature" : "programs"));
  };

  const handleNavLinkClick = (index: number) => {
    if (siteNav) {
      const samePage = index === siteNav.activeIndex;
      siteNav.onSelect(index);
      // A new page starts at its top; the same page glides back up.
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: samePage ? "smooth" : "instant" });
      return;
    }
    scrollToSection(navSectionTargets[index] ?? "programs");
  };
  // With pages, the logo goes home.
  const handleLogoClick = siteNav
    ? () => {
        handleNavLinkClick(0);
        return true;
      }
    : scrollToTop;
  const navActive = siteNav ? siteNav.activeIndex : activeNav;

  useEffect(() => {
    if (!scrollRequest) return;
    let cancelled = false;
    let frameId = 0;
    const scroll = () => {
      if (!cancelled) runScrollRequest(scrollRequest.target);
    };
    scroll();
    frameId = requestAnimationFrame(() => {
      scroll();
      if (!cancelled) frameId = requestAnimationFrame(scroll);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [scrollRequest, runScrollRequest]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const update = () => setIsWide(el.clientWidth >= WIDE_FRAME_PX);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const heroBottom = heroSectionRef.current?.offsetHeight ?? 600;
      const formTop = formSectionRef.current?.offsetTop ?? Number.MAX_SAFE_INTEGER;
      const scrollTop = container.scrollTop;

      setShowStickyNav(scrollTop > heroBottom - STICKY_NAV_HEIGHT);
      setShowFloatingCta(scrollTop > heroBottom && scrollTop < formTop - container.clientHeight * 0.5);

      let current = -1;
      let currentTop = -1;
      navTargetsRef.current.forEach((id, i) => {
        const section = container.querySelector<HTMLElement>(`#${id}`);
        if (!section) return;
        const top = section.offsetTop;
        if (top <= scrollTop + STICKY_NAV_HEIGHT * 2 && top > currentTop) {
          current = i;
          currentTop = top;
        }
      });
      setActiveNav(current);
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const mood = resolveSiteMood(config);
  const themeStyle: CSSProperties = { ...siteGardenScopeStyle(config.theme, mood), ...chrome?.scopeStyle };
  const chromeApi: WebsiteChromeApi = {
    config,
    formRef: formSectionRef,
    activeNav: navActive,
    pageNav: siteNav != null,
    onNavLinkClick: handleNavLinkClick,
    onCtaClick: handleDiscoveryCallClick,
    onSecondaryCtaClick: handleSecondaryCtaClick,
    scrollToTop: siteNav ? handleLogoClick : scrollToTop,
    onExplorePrograms: () => scrollToSectionAnyPage("programs"),
    isWide,
  };

  return (
    <div
      ref={scrollContainerRef}
      className={`${SITE_SCOPE_CLASS} ${chrome?.scopeClassName ?? ""} ${standalone ? "min-h-screen w-full" : externalScroll ? "w-full" : "h-full overflow-y-auto overflow-x-hidden"}`}
      style={themeStyle}
      data-site-mood={mood}
    >
      <div className="@container/site relative overflow-x-clip">
        <div className="sticky top-0 z-40 h-0">
          <AnimatePresence>
            {showStickyNav ? (
              <motion.header
                className={`${SITE_CONTAINER} pt-3`}
                initial={{ y: -24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -24, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {chrome?.stickyNav ? (
                  <ChromeSlot render={chrome.stickyNav} {...chromeApi} />
                ) : (
                  <SiteNavBar
                    config={config}
                    activeNav={navActive}
                    onNavLinkClick={handleNavLinkClick}
                    onCtaClick={handleDiscoveryCallClick}
                    onScrollToTop={handleLogoClick}
                    elevated
                    pageMenu={siteNav != null}
                  />
                )}
              </motion.header>
            ) : null}
          </AnimatePresence>
        </div>

        {renderMain ? (
          <MainSlot
            render={renderMain}
            config={config}
            heroRef={heroSectionRef}
            scrollContainerRef={scrollContainerRef}
            scrollToSection={scrollToSection}
            scrollToForm={scrollToForm}
            scrollToTop={handleLogoClick}
            isWide={isWide}
            activeNav={navActive}
            onNavLinkClick={handleNavLinkClick}
            onCtaClick={handleDiscoveryCallClick}
            pageNav={siteNav != null}
          />
        ) : (
          <>
            <SiteHero
              config={config}
              heroRef={heroSectionRef}
              scrollContainerRef={scrollContainerRef}
              isWide={isWide}
              activeNav={activeNav}
              onNavLinkClick={handleNavLinkClick}
              onCtaClick={handleDiscoveryCallClick}
              onSecondaryCtaClick={handleSecondaryCtaClick}
              onScrollToTop={scrollToTop}
            />
            <SiteStats stats={config.stats} />
            <SiteWelcomeBento welcome={config.welcome} />
            <SiteMarquee items={config.marquee} />
            {config.signatureSection ? (
              <SignatureSection section={config.signatureSection} onCtaClick={handleDiscoveryCallClick} />
            ) : null}
            <SitePrograms programs={config.programs} onCtaClick={handleDiscoveryCallClick} />
            {sections.showMosaic ? <SiteGallery images={config.mosaicImages} /> : null}
            <SiteDayTimeline timeline={config.timeline} />
            <SiteQuote quote={config.quote} />
            <SiteStory socialProof={config.socialProof} />
            {sections.showFounder ? <SiteFounder founder={config.founder} /> : null}
            <SitePillars pillars={config.pillars} />
            {sections.showParallax ? (
              <SitePhotoBand
                parallax={config.parallax}
                onCtaClick={handleDiscoveryCallClick}
                onSecondaryCtaClick={handleSecondaryCtaClick}
              />
            ) : null}
            {sections.showStrip ? <SitePhotoStrip images={config.stripImages} /> : null}
          </>
        )}
        {chrome?.enroll ? (
          <ChromeSlot render={chrome.enroll} {...chromeApi} />
        ) : (
          <SiteEnroll form={config.form} formRef={formSectionRef} onExplorePrograms={() => scrollToSectionAnyPage("programs")} />
        )}
        {chrome?.faq ? (
          <ChromeSlot render={chrome.faq} {...chromeApi} />
        ) : (
          <SiteFaq faq={config.faq} ctaLabel={hero.navCta} onCtaClick={handleDiscoveryCallClick} />
        )}
        {chrome?.closing ? (
          <ChromeSlot render={chrome.closing} {...chromeApi} />
        ) : sections.showClosingCta ? (
          <SiteClosing
            closingCta={config.closingCta}
            onCtaClick={handleDiscoveryCallClick}
            onSecondaryCtaClick={handleSecondaryCtaClick}
          />
        ) : null}
        {chrome?.footer ? (
          <ChromeSlot render={chrome.footer} {...chromeApi} />
        ) : (
          <SiteFooter
            config={config}
            onNavLinkClick={handleNavLinkClick}
            onCtaClick={handleDiscoveryCallClick}
            onSecondaryCtaClick={handleSecondaryCtaClick}
            onScrollToTop={scrollToTop}
          />
        )}

        <AnimatePresence>
          {showFloatingCta ? (
            <motion.div
              className="sticky bottom-0 z-40 px-3 pb-3 @3xl/site:hidden"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {chrome?.floatingCta ? (
                <ChromeSlot render={chrome.floatingCta} {...chromeApi} />
              ) : (
                <DemoWebsiteButton variant="primary" className="w-full" onClick={handleDiscoveryCallClick}>
                  {hero.primaryCta}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </DemoWebsiteButton>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
