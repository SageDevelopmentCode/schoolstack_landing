import Image from "next/image";
import type { SchoolWebsiteDemoConfig } from "@/data/school-demos/types";

/** What the snapshot needs from a school's demo config to draw its homepage in a phone frame. */
export type DemoPreviewData = {
  schoolName: string;
  theme: Pick<SchoolWebsiteDemoConfig["theme"], "primary" | "dark" | "lightBg" | "accentText">;
  logo: Pick<SchoolWebsiteDemoConfig["logo"], "src" | "alt" | "width" | "height" | "text" | "logoOnLightClassName">;
  hero: Pick<SchoolWebsiteDemoConfig["hero"], "eyebrow" | "headline" | "headlineAccentLine" | "subheadline" | "primaryCta" | "navCta" | "backgroundImage">;
};

export function demoPreviewData(config: SchoolWebsiteDemoConfig | undefined): DemoPreviewData | null {
  if (!config) return null;
  const { theme, logo, hero } = config;
  return {
    schoolName: config.schoolName,
    theme: { primary: theme.primary, dark: theme.dark, lightBg: theme.lightBg, accentText: theme.accentText },
    logo: {
      src: logo.src,
      alt: logo.alt,
      width: logo.width,
      height: logo.height,
      text: logo.text,
      logoOnLightClassName: logo.logoOnLightClassName,
    },
    hero: {
      eyebrow: hero.eyebrow,
      headline: hero.headline,
      headlineAccentLine: hero.headlineAccentLine,
      subheadline: hero.subheadline,
      primaryCta: hero.primaryCta,
      navCta: hero.navCta,
      backgroundImage: hero.backgroundImage,
    },
  };
}

/**
 * A small, static drawing of the school's demo homepage in a phone frame: their logo, colors and
 * headline. Not interactive on its own; the parent wraps it in the demo link.
 */
export default function DemoPreview({ data }: { data: DemoPreviewData }) {
  const { theme, logo, hero } = data;
  const accentLine = hero.headlineAccentLine ?? hero.headline.length - 1;
  return (
    <div
      className="relative mx-auto w-[230px] overflow-hidden rounded-[30px] border-[6px] border-[var(--sf-ink)] bg-white shadow-[0_18px_40px_-18px_rgba(43,36,29,0.55)]"
      aria-hidden
    >
      <div className="px-3 py-1.5 text-center text-[8.5px] font-bold uppercase tracking-[0.12em] text-white" style={{ background: theme.dark }}>
        <span className="line-clamp-1">{hero.eyebrow}</span>
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2.5" style={{ background: theme.lightBg }}>
        {logo.text ? (
          <span className="truncate text-[12px] font-extrabold" style={{ color: theme.dark }}>
            {logo.text}
          </span>
        ) : (
          <Image
            src={logo.src}
            alt=""
            width={logo.width ?? 180}
            height={logo.height ?? 52}
            className={`h-6 w-auto max-w-[110px] object-contain object-left ${logo.logoOnLightClassName ?? ""}`}
          />
        )}
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[9px] font-extrabold text-white" style={{ background: theme.dark }}>
          {hero.navCta}
        </span>
      </div>
      <div className="px-3.5 pb-4 pt-4" style={{ background: theme.lightBg }}>
        <p className="text-[19px] font-extrabold leading-[1.05] tracking-tight text-[#1d1b19]">
          {hero.headline.map((line, i) => (
            <span key={i} className="block" style={i === accentLine ? { color: theme.accentText } : undefined}>
              {line}
            </span>
          ))}
        </p>
        <p className="mt-2 line-clamp-3 text-[10px] leading-snug text-[#4b4744]">{hero.subheadline}</p>
        <span className="mt-3 inline-flex rounded-full px-3 py-1.5 text-[10px] font-extrabold text-white" style={{ background: theme.dark }}>
          {hero.primaryCta} →
        </span>
      </div>
      <div className="relative h-[88px]">
        <Image src={hero.backgroundImage} alt="" fill sizes="230px" className="object-cover" />
        <div className="absolute inset-x-0 top-0 h-6" style={{ background: `linear-gradient(${theme.lightBg}, transparent)` }} />
      </div>
    </div>
  );
}
