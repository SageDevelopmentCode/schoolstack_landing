import { getRuntimeSiteUrl, MUDKITCHEN_CONTACT, SITE_NAME } from "@/lib/site";

/**
 * The MudKitchen "Garden" look for email (cream paper, ink borders, clay buttons, a mint
 * ticket and one butter note), built only from what every mail app draws: tables, inline
 * styles, bgcolor, solid and dashed borders, and system font fallbacks. No web fonts, no
 * box-shadow (the toy depth is a thick bottom border) and no images but the logo.
 * Every email uses it: the demo booking emails call it directly, and the rest go through
 * the `email*` helpers in `email-layout.ts`, which draw with the pieces below.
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
  sky: "#E3EDFB",
  skyInk: "#24507A",
  lav: "#ECE2F3",
  lavInk: "#5E3A78",
  peach: "#F8DDCF",
  /** Dashed perforations: ink at ~25% on mint. */
  perforation: "#AEB8A4",
} as const;

const C = GARDEN_EMAIL_COLORS;

/** Lives here (re-exported by `email-layout.ts`) so the two files don't import each other. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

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

/**
 * "contact" adds MudKitchen's inbox and phone: only for MudKitchen's own emails to
 * prospects. School emails (families, staff, school admins) use "minimal", so nobody
 * calls MudKitchen thinking they've reached their school.
 */
export type GardenEmailFooter = "contact" | "minimal";

function gardenFooter(siteUrl: string, footer: GardenEmailFooter): string {
  const host = siteUrl.replace(/^https?:\/\//, "");
  const link = `color:${C.soft};text-decoration:underline;`;
  const contact =
    footer === "contact"
      ? `
    &nbsp;&middot;&nbsp;
    <a href="mailto:${MUDKITCHEN_CONTACT.email}" style="${link}">${escapeHtml(MUDKITCHEN_CONTACT.email)}</a>
    &nbsp;&middot;&nbsp;
    <a href="${MUDKITCHEN_CONTACT.phoneHref}" style="${link}">${escapeHtml(MUDKITCHEN_CONTACT.phoneDisplay)}</a>`
      : "";
  return `<tr>
  <td align="center" style="padding:22px 12px 0;font-family:${FONT_BODY};font-size:13px;line-height:1.6;color:${C.soft};">
    <a href="${siteUrl}" style="${link}">${escapeHtml(host)}</a>${contact}
    <br>
    <span style="font-size:12px;">&copy; ${new Date().getFullYear()} ${escapeHtml(SITE_NAME)}</span>
  </td>
</tr>`;
}

export function composeGardenEmail(opts: {
  preheader: string;
  contentHtml: string;
  siteUrl?: string;
  /** Defaults to "contact"; see `GardenEmailFooter`. */
  footer?: GardenEmailFooter;
}): string {
  const siteUrl = opts.siteUrl ?? getRuntimeSiteUrl();
  return gardenEmailShell({
    preheader: opts.preheader,
    bodyHtml: `${gardenHeader(siteUrl)}${gardenCard(opts.contentHtml)}${gardenFooter(siteUrl, opts.footer ?? "contact")}`,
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

/** Smaller soft text for asides ("If you didn't request this code…"). `html` must already be escaped. */
export function gardenMuted(html: string): string {
  return `<p style="margin:0 0 18px;font-family:${FONT_BODY};font-size:14px;line-height:1.6;color:${C.soft};">${html}</p>`;
}

/**
 * A list as table rows (Outlook drops `<ul>` padding), each with a small clay bullet.
 * `itemsHtml` must already be escaped.
 */
export function gardenBulletList(itemsHtml: string[]): string {
  const rows = itemsHtml
    .map(
      (item) => `<tr>
    <td valign="top" width="18" style="width:18px;padding:0 0 8px;font-family:${FONT_BODY};font-size:18px;line-height:1.4;color:${C.clay};">&bull;</td>
    <td valign="top" style="padding:1px 0 8px;font-family:${FONT_BODY};font-size:16px;line-height:1.55;color:${C.ink};">${item}</td>
  </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">${rows}</table>`;
}

/** Numbered "what happens next" steps in forest circles. `bodyHtml` must already be escaped. */
export function gardenNumberedSteps(steps: { title: string; bodyHtml: string }[]): string {
  const rows = steps
    .map(
      (step, index) => `<tr>
    <td valign="top" width="44" style="width:44px;padding:${index === 0 ? "0" : "16px"} 14px 0 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="center" valign="middle" width="30" height="30" bgcolor="${C.forest}" style="width:30px;height:30px;background-color:${C.forest};border-radius:15px;font-family:${FONT_HEAD};font-size:15px;font-weight:800;line-height:30px;color:${C.cream};">${index + 1}</td>
        </tr>
      </table>
    </td>
    <td valign="top" style="padding:${index === 0 ? "4px" : "20px"} 0 0;font-family:${FONT_BODY};font-size:16px;line-height:1.55;color:${C.ink};">
      <strong style="font-weight:800;">${escapeHtml(step.title)}</strong><br>
      <span style="color:${C.soft};">${step.bodyHtml}</span>
    </td>
  </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;">${rows}</table>`;
}

/** The sign-in code on a butter ticket. `tokenHtml` is inserted raw (`{{ .Token }}` for Supabase). */
export function gardenOtpCode(tokenHtml: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.butter}" style="background-color:${C.butter};border:2px solid ${C.ink};border-bottom-width:5px;border-radius:18px;margin:4px 0 22px;">
  <tr>
    <td align="center" style="padding:20px 16px 18px;">
      <p style="margin:0 0 8px;font-family:${FONT_BODY};font-size:11px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.ink};">Your verification code</p>
      <p style="margin:0;font-family:${FONT_HEAD};font-size:36px;font-weight:800;letter-spacing:0.22em;line-height:1.15;color:${C.ink};">${tokenHtml}</p>
      <p style="margin:10px 0 0;font-family:${FONT_BODY};font-size:13px;line-height:1.5;color:${C.ink};">This code expires in one hour.</p>
    </td>
  </tr>
</table>`;
}

/**
 * MudKitchen's inbox, phone and socials on a sky card. Prospect emails only: it is
 * MudKitchen's phone and inbox, not a school's.
 */
export function gardenContactCard(siteUrl: string): string {
  const c = MUDKITCHEN_CONTACT;
  const label = `margin:0;font-family:${FONT_BODY};font-size:11px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${C.skyInk};`;
  const value = `margin:3px 0 14px;font-family:${FONT_BODY};font-size:16px;line-height:1.5;color:${C.ink};`;
  const link = `color:${C.ink};font-weight:800;text-decoration:underline;`;
  const social = (href: string, icon: string, name: string) =>
    `<a href="${href}" style="${link}display:inline-block;margin:0 18px 0 0;"><img src="${siteUrl}/images/email/${icon}" alt="" width="22" height="22" style="display:inline-block;vertical-align:middle;border:0;width:22px;height:22px;margin:0 6px 0 0;">${escapeHtml(name)}</a>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.sky}" style="background-color:${C.sky};border:2px solid ${C.ink};border-radius:18px;margin:4px 0 24px;">
  <tr>
    <td style="padding:18px 20px 6px;">
      <p style="margin:0 0 14px;font-family:${FONT_HEAD};font-size:20px;font-weight:800;line-height:1.2;color:${C.ink};">Questions? Talk to a real person.</p>
      <p style="${label}">Email</p>
      <p style="${value}"><a href="mailto:${c.email}" style="${link}">${escapeHtml(c.email)}</a></p>
      <p style="${label}">Call or text</p>
      <p style="${value}"><a href="${c.phoneHref}" style="${link}">${escapeHtml(c.phoneDisplay)}</a>&nbsp;&middot;&nbsp;<a href="${c.smsHref}" style="color:${C.ink};text-decoration:underline;font-size:14px;">Send a text</a></p>
      <p style="${label}">Follow along</p>
      <p style="${value}">${social(c.instagram, "instagram.png", "Instagram")}${social(c.facebook, "facebook.png", "Facebook")}</p>
    </td>
  </tr>
</table>`;
}

/** Pastel wash and the text colour that passes AA on it, per digest section. */
const DIGEST_TINTS = {
  mint: { background: C.mint, label: C.forest },
  peach: { background: C.peach, label: C.clayDeep },
  sky: { background: C.sky, label: C.skyInk },
  lav: { background: C.lav, label: C.lavInk },
  butter: { background: C.butter, label: C.ink },
} as const;

const DIGEST_SECTION_TINT: Record<string, keyof typeof DIGEST_TINTS> = {
  Members: "mint",
  Tasks: "peach",
  Resources: "sky",
  Calendar: "butter",
  Messages: "lav",
};

/** A pastel label strip that opens a digest section ("Tasks", a staff member's name). */
export function gardenDigestSection(category: string): string {
  const tint = DIGEST_TINTS[DIGEST_SECTION_TINT[category] ?? "mint"];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 10px;">
  <tr>
    <td bgcolor="${tint.background}" style="padding:9px 14px;background-color:${tint.background};border-radius:12px;">
      <p style="margin:0;font-family:${FONT_BODY};font-size:12px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${tint.label};">${escapeHtml(category)}</p>
    </td>
  </tr>
</table>`;
}

/** One white index card in a digest: action chip, title, detail lines, who and when. */
export function gardenDigestCard(item: {
  title: string;
  actionLabel: string;
  details: string[];
  actorName?: string | null;
  occurredAtLabel: string;
}): string {
  const detailLines = item.details
    .map(
      (detail) =>
        `<p style="margin:0 0 4px;font-family:${FONT_BODY};font-size:14px;line-height:1.55;color:${C.soft};">${escapeHtml(detail)}</p>`,
    )
    .join("");
  const footerParts = [
    item.actorName ? `By ${item.actorName}` : null,
    item.occurredAtLabel,
  ].filter(Boolean);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border:2px solid ${C.ink};border-bottom-width:4px;border-radius:16px;margin:0 0 12px;">
  <tr>
    <td style="padding:14px 16px;">
      <p style="margin:0 0 8px;font-family:${FONT_BODY};font-size:15px;font-weight:800;line-height:1.45;color:${C.ink};">
        <span style="display:inline-block;margin:0 8px 2px 0;padding:3px 9px;border-radius:999px;background-color:${C.peach};font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${C.clayDeep};">${escapeHtml(item.actionLabel)}</span>${escapeHtml(item.title)}
      </p>
      ${detailLines ? `<div style="margin:0 0 8px;">${detailLines}</div>` : ""}
      <p style="margin:0;font-family:${FONT_BODY};font-size:12px;line-height:1.5;color:${C.soft};">${escapeHtml(footerParts.join(" · "))}</p>
    </td>
  </tr>
</table>`;
}
