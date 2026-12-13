import { escapeHtml } from "@/lib/email-layout";
import { getRuntimeSiteUrl, MUDKITCHEN_CONTACT, SITE_NAME } from "@/lib/site";

/**
 * The MudKitchen "Garden" look for email (cream paper, ink borders, clay buttons, a mint
 * ticket and one butter note), built only from what every mail app draws: tables, inline
 * styles, bgcolor, solid and dashed borders, and system font fallbacks. No web fonts, no
 * box-shadow (the toy depth is a thick bottom border) and no images but the logo.
 * Used by the demo booking emails; everything else still uses `composeEmail`.
 */
export const GARDEN_EMAIL_COLORS = {
  cream: "#F7F1E7",
  paper: "#FFFAF4",
  ink: "#2B241D",
  soft: "#6D6257",
  clay: "#A05C45",
  clayDeep: "#7E4533",
  forest: "#2E4A3C",
  mint: "#DDEBD5",
  butter: "#FFE58A",
  /** Dashed perforations: ink at ~25% on mint. */
  perforation: "#AEB8A4",
} as const;

const C = GARDEN_EMAIL_COLORS;

const FONT_HEAD = "'Bricolage Grotesque','Trebuchet MS',Arial,Helvetica,sans-serif";
const FONT_BODY = "Nunito,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

/** Phones: tighter card padding and a smaller headline (where mail apps honour media queries). */
const GARDEN_EMAIL_CSS = `<style>
  @media only screen and (max-width: 520px) {
    .g-card-pad { padding: 28px 20px 24px !important; }
    .g-h1 { font-size: 26px !important; }
    .g-when { font-size: 19px !important; }
  }
</style>`;

function gardenEmailShell(opts: { preheader: string; bodyHtml: string }): string {
  // Light only: Apple Mail and Outlook then keep the cream design instead of half-inverting
  // it; apps that force dark mode still get readable pairs, since every block sets both.
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${escapeHtml(SITE_NAME)}</title>
  ${GARDEN_EMAIL_CSS}
</head>
<body style="margin:0;padding:0;background-color:${C.cream};-webkit-font-smoothing:antialiased;" bgcolor="${C.cream}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(opts.preheader)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.cream}" style="background-color:${C.cream};">
    <tr>
      <td align="center" style="padding:28px 14px 36px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">
          ${opts.bodyHtml}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function gardenHeader(siteUrl: string): string {
  return `<tr>
  <td align="center" style="padding:0 0 20px;">
    <a href="${siteUrl}" style="text-decoration:none;color:${C.ink};display:inline-block;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle" style="padding:0 8px 0 0;">
            <img src="${siteUrl}/images/Logo.png" alt="" width="40" height="40" style="display:block;border:0;width:40px;height:40px;">
          </td>
          <td valign="middle" style="font-family:${FONT_HEAD};font-size:22px;font-weight:800;letter-spacing:-0.02em;color:${C.ink};">
            ${escapeHtml(SITE_NAME)}
          </td>
        </tr>
      </table>
    </a>
  </td>
</tr>`;
}

function gardenCard(innerHtml: string): string {
  return `<tr>
  <td>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.paper}" style="background-color:${C.paper};border:2px solid ${C.ink};border-bottom-width:6px;border-radius:24px;">
      <tr>
        <td class="g-card-pad" style="padding:36px 36px 30px;font-family:${FONT_BODY};color:${C.ink};">
          ${innerHtml}
        </td>
      </tr>
    </table>
  </td>
</tr>`;
}

function gardenFooter(siteUrl: string): string {
  const host = siteUrl.replace(/^https?:\/\//, "");
  const link = `color:${C.soft};text-decoration:underline;`;
  return `<tr>
  <td align="center" style="padding:22px 12px 0;font-family:${FONT_BODY};font-size:13px;line-height:1.6;color:${C.soft};">
    <a href="${siteUrl}" style="${link}">${escapeHtml(host)}</a>
    &nbsp;&middot;&nbsp;
    <a href="mailto:${MUDKITCHEN_CONTACT.email}" style="${link}">${escapeHtml(MUDKITCHEN_CONTACT.email)}</a>
    &nbsp;&middot;&nbsp;
    <a href="${MUDKITCHEN_CONTACT.phoneHref}" style="${link}">${escapeHtml(MUDKITCHEN_CONTACT.phoneDisplay)}</a>
    <br>
    <span style="font-size:12px;">&copy; ${new Date().getFullYear()} ${escapeHtml(SITE_NAME)}</span>
  </td>
</tr>`;
}

export function composeGardenEmail(opts: {
  preheader: string;
  contentHtml: string;
  siteUrl?: string;
}): string {
  const siteUrl = opts.siteUrl ?? getRuntimeSiteUrl();
  return gardenEmailShell({
    preheader: opts.preheader,
    bodyHtml: `${gardenHeader(siteUrl)}${gardenCard(opts.contentHtml)}${gardenFooter(siteUrl)}`,
  });
}

/** Small forest label above the headline ("DEMO CONFIRMED"). */
export function gardenEyebrow(text: string): string {
  return `<p style="margin:0 0 10px;font-family:${FONT_BODY};font-size:12px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:${C.forest};">${escapeHtml(text)}</p>`;
}

/** The headline; `accent` (e.g. the first name) is set in clay, the Garden accent phrase. */
export function gardenHeading(lead: string, accent?: string, tail = ""): string {
  const accentHtml = accent
    ? `<span style="color:${C.clay};">${escapeHtml(accent)}</span>`
    : "";
  return `<h1 class="g-h1" style="margin:0 0 14px;font-family:${FONT_HEAD};font-size:30px;font-weight:800;line-height:1.1;letter-spacing:-0.02em;color:${C.ink};">${escapeHtml(lead)}${accentHtml}${escapeHtml(tail)}</h1>`;
}

/** Body copy. `html` must already be escaped. */
export function gardenParagraph(html: string): string {
  return `<p style="margin:0 0 20px;font-family:${FONT_BODY};font-size:16px;line-height:1.6;color:${C.soft};">${html}</p>`;
}

export type GardenTicketRow = {
  label: string;
  /** Escaped HTML. */
  valueHtml: string;
  /** Escaped HTML, in small soft type under the value (e.g. the time in Central). */
  noteHtml?: string;
  /** The "When" row: the one big line on the ticket. */
  large?: boolean;
};

/** The mint "Your demo" ticket, with dashed perforations between rows. */
export function gardenTicket(rows: GardenTicketRow[]): string {
  const body = rows
    .map((row, index) => {
      const divider = index === 0 ? "" : `border-top:2px dashed ${C.perforation};`;
      const value = row.large
        ? `<p class="g-when" style="margin:4px 0 0;font-family:${FONT_HEAD};font-size:22px;font-weight:800;line-height:1.2;color:${C.ink};">${row.valueHtml}</p>`
        : `<p style="margin:3px 0 0;font-family:${FONT_BODY};font-size:16px;font-weight:700;line-height:1.45;color:${C.ink};word-break:break-word;">${row.valueHtml}</p>`;
      const note = row.noteHtml
        ? `<p style="margin:3px 0 0;font-family:${FONT_BODY};font-size:13px;line-height:1.5;color:${C.ink};">${row.noteHtml}</p>`
        : "";
      return `<tr>
      <td style="padding:14px 20px;${divider}">
        <p style="margin:0;font-family:${FONT_BODY};font-size:11px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.forest};">${escapeHtml(row.label)}</p>
        ${value}${note}
      </td>
    </tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.mint}" style="background-color:${C.mint};border:2px solid ${C.ink};border-radius:18px;margin:0 0 24px;">
    ${body}
  </table>`;
}

/** The one clay button: a table cell with bgcolor so Outlook draws it too. */
export function gardenButton(opts: { label: string; href: string }): string {
  const href = escapeHtml(opts.href);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;">
  <tr>
    <td align="center" bgcolor="${C.clay}" style="background-color:${C.clay};border-radius:999px;border-bottom:4px solid ${C.clayDeep};">
      <a href="${href}" style="display:inline-block;padding:14px 30px;font-family:${FONT_BODY};font-size:16px;font-weight:800;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(opts.label)}</a>
    </td>
  </tr>
</table>`;
}

/** A butter sticky note for the one thing to remember. `html` must already be escaped. */
export function gardenNote(html: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.butter}" style="background-color:${C.butter};border-radius:8px;margin:0 0 24px;">
  <tr>
    <td style="padding:14px 18px;font-family:${FONT_BODY};font-size:15px;line-height:1.55;color:${C.ink};">${html}</td>
  </tr>
</table>`;
}

/** "Add to Google Calendar" / "Add to Outlook" pills, plus a line for everyone else. */
export function gardenCalendarLinks(opts: {
  google: string;
  outlook: string;
  otherNote: string;
}): string {
  const pill = `display:inline-block;margin:0 8px 8px 0;padding:9px 16px;border:2px solid ${C.ink};border-radius:999px;background-color:#FFFFFF;font-family:${FONT_BODY};font-size:14px;font-weight:800;line-height:1.2;color:${C.ink};text-decoration:none;`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;border-top:2px dashed ${C.perforation};">
  <tr>
    <td style="padding:20px 0 0;">
      <p style="margin:0 0 12px;font-family:${FONT_BODY};font-size:11px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.forest};">Add it to your calendar</p>
      <a href="${escapeHtml(opts.google)}" style="${pill}">Add to Google Calendar</a><a href="${escapeHtml(opts.outlook)}" style="${pill}">Add to Outlook</a>
      <p style="margin:4px 0 0;font-family:${FONT_BODY};font-size:13px;line-height:1.5;color:${C.soft};">${escapeHtml(opts.otherNote)}</p>
    </td>
  </tr>
</table>`;
}

export function gardenSignOff(): string {
  return `<p style="margin:0;font-family:${FONT_BODY};font-size:15px;line-height:1.6;color:${C.soft};">&mdash; The ${escapeHtml(SITE_NAME)} team</p>`;
}
