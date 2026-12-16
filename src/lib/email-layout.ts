import {
  composeGardenEmail,
  escapeHtml,
  GARDEN_EMAIL_COLORS,
  gardenBulletList,
  gardenButton,
  gardenContactCard,
  gardenDigestCard,
  gardenDigestSection,
  gardenEyebrow,
  gardenHeading,
  gardenMuted,
  gardenNumberedSteps,
  gardenOtpCode,
  gardenParagraph,
  gardenSignOff,
  gardenTicket,
  type GardenEmailFooter,
} from "@/lib/email-garden-layout";
import {
  buildAppleMapsAddressUrl,
  buildGoogleMapsSearchUrl,
} from "@/lib/maps/navigation-links";
import { getRuntimeSiteUrl } from "@/lib/site";

/**
 * The building blocks every transactional email is written with. They all draw in the
 * MudKitchen Garden look from `email-garden-layout.ts` (cream page, ink-bordered paper
 * card, mint ticket, clay button), light only. The names predate Garden and stay so the
 * email builders in `emails.ts` don't change.
 */

export { escapeHtml };

export function emailBadge(text: string): string {
  return gardenEyebrow(text);
}

/** `text` is escaped here; `accentPhrase` (e.g. a first name) is set in clay after it. */
export function emailHeading(text: string, accentPhrase?: string): string {
  return accentPhrase ? gardenHeading(`${text} `, accentPhrase) : gardenHeading(text);
}

/** `text` must already be escaped. */
export function emailParagraph(text: string): string {
  return gardenParagraph(text);
}

/** `text` must already be escaped. */
export function emailMutedParagraph(text: string): string {
  return gardenMuted(text);
}

/** tokenHtml is inserted raw — use `{{ .Token }}` for Supabase or a sample code for preview. */
export function emailOtpCode(tokenHtml: string): string {
  return gardenOtpCode(tokenHtml);
}

export type EmailDetailRow = {
  label: string;
  value: string;
  /** Server-generated HTML only — never pass user content. */
  valueHtml?: string;
};

const MAPS_LINK_STYLE = `color:${GARDEN_EMAIL_COLORS.forest};font-weight:800;text-decoration:underline;`;

/** Mailing address plus Google Maps / Apple Maps text links for visit emails. */
export function emailLocationWithMapsLinks(address: string): string {
  const trimmed = address.trim();
  const googleUrl = buildGoogleMapsSearchUrl(trimmed);
  const appleUrl = buildAppleMapsAddressUrl(trimmed);
  return `${escapeHtml(trimmed)}<br><span style="margin-top:6px;display:inline-block;font-size:14px;"><a href="${googleUrl}" style="${MAPS_LINK_STYLE}">${escapeHtml("Google Maps")}</a> · <a href="${appleUrl}" style="${MAPS_LINK_STYLE}">${escapeHtml("Apple Maps")}</a></span>`;
}

/** The key facts (amount, date, where) as a mint ticket. */
export function emailDetailCard(rows: EmailDetailRow[]): string {
  return gardenTicket(
    rows.map((row) => ({
      label: row.label,
      valueHtml: row.valueHtml ?? escapeHtml(row.value),
    })),
  );
}

export function emailDigestSectionHeader(category: string): string {
  return gardenDigestSection(category);
}

export function emailDigestActivityCard(item: {
  title: string;
  actionLabel: string;
  details: string[];
  actorName?: string | null;
  occurredAtLabel: string;
}): string {
  return gardenDigestCard(item);
}

/** Items are escaped here. */
export function emailBulletList(items: string[]): string {
  return gardenBulletList(items.map(escapeHtml));
}

/** Numbered "what happens next" steps. `bodyHtml` is inserted raw; escape it first. */
export function emailNumberedSteps(steps: { title: string; bodyHtml: string }[]): string {
  return gardenNumberedSteps(steps);
}

/**
 * MudKitchen's own contact details and socials, for prospect emails only. School-branded
 * emails must not use this: it is MudKitchen's phone and inbox, not the school's.
 */
export function emailContactCard(siteUrl?: string): string {
  return gardenContactCard(siteUrl ?? getRuntimeSiteUrl());
}

export function emailCta(opts: { label: string; href: string }): string {
  return gardenButton(opts);
}

export function emailSignOff(): string {
  return gardenSignOff();
}

/**
 * Header, card and footer around `contentHtml`. The footer defaults to "minimal" (site
 * link and ©): most of these emails come from a school, so MudKitchen's phone and inbox
 * stay out. MudKitchen's own prospect emails pass `footer: "contact"`.
 */
export function composeEmail(opts: {
  preheader: string;
  contentHtml: string;
  siteUrl?: string;
  footer?: GardenEmailFooter;
}): string {
  return composeGardenEmail({ ...opts, footer: opts.footer ?? "minimal" });
}

const EMAIL_ADMIN_PREVIEW_LIGHT_CSS = `<style>
  :root, html { color-scheme: light only; }
</style>`;

/** Keeps admin iframe previews in light mode, like the sent email; doesn't change sent HTML. */
export function wrapEmailHtmlForAdminPreview(html: string): string {
  const withLightMeta = html
    .replace(/content="light dark"/g, 'content="light"')
    .replace(/content='light dark'/g, "content='light'");

  if (withLightMeta.includes("</head>")) {
    return withLightMeta.replace("</head>", `${EMAIL_ADMIN_PREVIEW_LIGHT_CSS}</head>`);
  }

  return `${EMAIL_ADMIN_PREVIEW_LIGHT_CSS}${withLightMeta}`;
}
