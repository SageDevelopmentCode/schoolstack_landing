"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import SchoolDemoWordmark from "@/components/demo/SchoolDemoWordmark";
import type { SchoolWebsiteDemoConfig } from "@/data/school-demos/types";
import DemoWebsiteButton from "../DemoWebsiteButton";

type Props = {
  config: SchoolWebsiteDemoConfig;
  activeNav: number;
  onNavLinkClick: (index: number) => void;
  onCtaClick: () => void;
  onScrollToTop: () => void;
  elevated?: boolean;
  /**
   * The links open pages (a school with several pages), not sections. Their full menu
   * only fits wide frames, so narrower ones get a Menu button with the links in a dropdown.
   */
  pageMenu?: boolean;
};

const FOCUS = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30";

/** Floating paper pill (like GardenNavbar), shared by the hero and the sticky header. */
export default function SiteNavBar({
  config,
  activeNav,
  onNavLinkClick,
  onCtaClick,
  onScrollToTop,
  elevated = false,
  pageMenu = false,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const links = config.hero.navLinks;

  return (
    <div
      ref={rootRef}
      className={`relative flex items-center justify-between gap-3 rounded-full border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] py-2 pl-4 pr-2 @3xl/site:pl-6 ${
        elevated ? "shadow-[0_5px_0_0_var(--sf-ink)]" : "shadow-[0_3px_0_0_var(--sf-ink)]"
      }`}
    >
      <button
        type="button"
        onClick={onScrollToTop}
        className="min-w-0 shrink cursor-pointer overflow-hidden rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--sf-clay)]/30"
        aria-label={`${config.schoolName} home`}
      >
        <SchoolDemoWordmark logo={config.logo} className="h-9 w-auto max-w-full object-contain" />
      </button>
      <nav
        className={`hidden items-center ${pageMenu ? "gap-0.5 @4xl/site:flex" : "gap-1 @3xl/site:flex"}`}
        aria-label="Site"
      >
        {links.map((item, i) => {
          const isActive = activeNav === i;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onNavLinkClick(i)}
              aria-current={isActive ? "true" : undefined}
              className={`relative cursor-pointer rounded-full ${pageMenu ? "px-3" : "px-4"} py-2 text-[14px] font-extrabold transition-colors duration-200 ${FOCUS} ${
                isActive
                  ? "bg-[var(--sf-butter)] text-[var(--sf-ink)]"
                  : "text-[var(--sf-soft)] hover:bg-[var(--sf-accent-wash)] hover:text-[var(--sf-ink)]"
              }`}
            >
              {item}
            </button>
          );
        })}
      </nav>
      <div className="flex shrink-0 items-center gap-2">
      {pageMenu ? (
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Menu"}
          className={`grid h-10 w-10 cursor-pointer place-items-center rounded-full border-2 border-[var(--sf-ink)] bg-white text-[var(--sf-ink)] shadow-[0_3px_0_0_var(--sf-ink)] transition-transform active:translate-y-0.5 active:shadow-none @4xl/site:hidden ${FOCUS}`}
        >
          {menuOpen ? <X className="h-4 w-4" strokeWidth={2.6} aria-hidden /> : <Menu className="h-4 w-4" strokeWidth={2.6} aria-hidden />}
        </button>
      ) : null}
      <DemoWebsiteButton variant="primary" className="shrink-0 whitespace-nowrap !h-10 !px-4 !text-[13px] !shadow-[0_3px_0_0_var(--sf-ink)] @2xl/site:!px-5 @2xl/site:!text-[14px]" onClick={onCtaClick}>
        {config.hero.navCta}
        <ArrowRight className="hidden h-4 w-4 @2xl/site:block" strokeWidth={2.6} aria-hidden />
      </DemoWebsiteButton>
      </div>
      {pageMenu && menuOpen ? (
        <nav
          aria-label="Site menu"
          className="absolute right-2 top-[calc(100%+10px)] z-50 w-[min(260px,calc(100%-16px))] rounded-[22px] border-2 border-[var(--sf-ink)] bg-[var(--sf-paper)] p-2 shadow-[0_5px_0_0_var(--sf-ink)] @4xl/site:hidden"
        >
          <ul>
            {links.map((item, i) => {
              const isActive = activeNav === i;
              return (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavLinkClick(i);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-2.5 text-left text-[15px] font-extrabold transition-colors ${FOCUS} ${
                      isActive
                        ? "bg-[var(--sf-butter)] text-[var(--sf-ink)]"
                        : "text-[var(--sf-soft)] hover:bg-[var(--sf-accent-wash)] hover:text-[var(--sf-ink)]"
                    }`}
                  >
                    {item}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
