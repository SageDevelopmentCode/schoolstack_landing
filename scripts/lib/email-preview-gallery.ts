import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Writes `.email-previews/index.html`: every preview email on one page, grouped by who
 * receives it, each shown at desktop (600px) and phone (375px) width. The emails are
 * inlined as `srcdoc` so the page can size each frame to its email, even from file://.
 */

const GROUPS: { title: string; note: string; match: RegExp }[] = [
  {
    title: "Sign-in",
    note: "Supabase auth codes. Paste supabase/email-templates/*.html into the Supabase dashboard after changes.",
    match: /^supabase-/,
  },
  {
    title: "MudKitchen → prospects",
    note: "Demo bookings, previews, free tools and public support.",
    match: /^(demo-|custom-demo-|homepage-question|free-tool-|public-support-)/,
  },
  {
    title: "MudKitchen → school admins",
    note: "Support and account emails from MudKitchen to the school.",
    match: /^admin-(support-|stripe-)/,
  },
  {
    title: "School admins",
    note: "Sent to a school's admins about their school.",
    match: /^(admin-|scheduled-visit-admin-|committee-daily-digest-admin|ach-bank-verification-admin-)/,
  },
  {
    title: "Families: admissions",
    note: "Applications, enrollment and visits.",
    match:
      /^(application-|draft-application-|incomplete-admissions-|post-submit-|enrollment-|public-campus-tour-|scheduled-visit-day-)/,
  },
  {
    title: "Families: billing",
    note: "Tuition, invoices, receipts and bank verification.",
    match: /^(tuition-|payment-receipt|late-fee|ach-bank-verification-)/,
  },
  {
    title: "Staff",
    note: "Sent to teachers and staff.",
    match: /^(staff-hours-|teacher-parent-form-response)/,
  },
  {
    title: "Families & staff: school life",
    note: "Messages, bulletin, newsletters, photos, forms, signups and committees.",
    match: /./,
  },
];

const ORDER = [
  "Sign-in",
  "MudKitchen → prospects",
  "MudKitchen → school admins",
  "Families: admissions",
  "Families: billing",
  "Families & staff: school life",
  "Staff",
  "School admins",
];

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function titleFor(filename: string): string {
  const words = filename.replace(/\.html$/, "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function preheaderOf(html: string): string {
  const match = html.match(/<div style="display:none;[^"]*">\s*([\s\S]*?)\s*<\/div>/);
  return match ? match[1].trim() : "";
}

export function writeEmailPreviewGallery(outDir: string, filenames: string[]): void {
  const grouped = new Map<string, string[]>();
  for (const filename of filenames) {
    const group = GROUPS.find((g) => g.match.test(filename))!;
    grouped.set(group.title, [...(grouped.get(group.title) ?? []), filename]);
  }

  const sections = ORDER.filter((title) => grouped.has(title)).map((title) => {
    const group = GROUPS.find((g) => g.title === title)!;
    const files = grouped.get(title)!;
    const id = title.toLowerCase().replace(/[^a-z]+/g, "-");
    const cards = files
      .map((filename) => {
        const html = readFileSync(join(outDir, filename), "utf8");
        const srcdoc = escapeAttr(html);
        const preheader = preheaderOf(html);
        return `<article class="mail" data-search="${escapeAttr(`${filename} ${title} ${preheader}`.toLowerCase())}">
  <header>
    <h3>${escapeAttr(titleFor(filename))}</h3>
    <p class="meta"><code>${escapeAttr(filename)}</code> · <a href="./${encodeURI(filename)}" target="_blank">open full size ↗</a></p>
    ${preheader ? `<p class="pre">Inbox preview: ${preheader}</p>` : ""}
  </header>
  <div class="frames">
    <figure class="desk"><figcaption>Desktop · 600px</figcaption><iframe loading="lazy" title="${escapeAttr(filename)} desktop" srcdoc="${srcdoc}"></iframe></figure>
    <figure class="phone"><figcaption>Phone · 375px</figcaption><iframe loading="lazy" title="${escapeAttr(filename)} phone" srcdoc="${srcdoc}"></iframe></figure>
  </div>
</article>`;
      })
      .join("\n");
    return {
      nav: `<a href="#${id}">${escapeAttr(title)} <span>${files.length}</span></a>`,
      html: `<section id="${id}">
  <h2>${escapeAttr(title)} <span>${files.length}</span></h2>
  <p class="note">${escapeAttr(group.note)}</p>
  ${cards}
</section>`,
    };
  });

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MudKitchen emails · ${filenames.length} previews</title>
<style>
  :root { color-scheme: light; --cream:#F7F1E7; --paper:#FFFAF4; --ink:#2B241D; --soft:#6D6257; --clay:#A05C45; --forest:#2E4A3C; --mint:#DDEBD5; --butter:#FFE58A; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--cream); color:var(--ink); font-family:Nunito,-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif; }
  .top { position:sticky; top:0; z-index:5; background:var(--paper); border-bottom:2px solid var(--ink); padding:14px 24px; display:flex; flex-wrap:wrap; gap:10px 18px; align-items:center; }
  .top h1 { margin:0; font:800 22px/1.1 "Bricolage Grotesque","Trebuchet MS",Arial,sans-serif; letter-spacing:-0.02em; }
  .top h1 em { font-style:normal; color:var(--clay); }
  .top nav { display:flex; flex-wrap:wrap; gap:6px; }
  .top nav a { font-size:13px; font-weight:800; color:var(--ink); text-decoration:none; border:2px solid var(--ink); border-radius:999px; padding:4px 10px; background:#fff; }
  .top nav a span { color:var(--soft); }
  .top input { margin-left:auto; font:inherit; font-size:14px; padding:7px 12px; border:2px solid var(--ink); border-radius:999px; min-width:220px; background:#fff; }
  main { padding:8px 24px 80px; max-width:1180px; margin:0 auto; }
  section h2 { margin:40px 0 4px; font:800 34px/1 "Bricolage Grotesque","Trebuchet MS",Arial,sans-serif; letter-spacing:-0.03em; }
  section h2 span, .top nav a span { font-size:.6em; color:var(--soft); }
  .note { margin:0 0 18px; color:var(--soft); }
  .mail { background:var(--paper); border:2px solid var(--ink); border-radius:24px; box-shadow:0 6px 0 0 var(--ink); padding:18px 20px 20px; margin:0 0 26px; }
  .mail h3 { margin:0; font:800 20px/1.15 "Bricolage Grotesque","Trebuchet MS",Arial,sans-serif; }
  .meta { margin:4px 0 0; font-size:13px; color:var(--soft); }
  .meta a { color:var(--forest); font-weight:800; }
  .pre { margin:8px 0 0; display:inline-block; font-size:13px; background:var(--butter); padding:4px 10px; border-radius:6px; }
  .frames { display:flex; gap:20px; align-items:flex-start; margin-top:14px; overflow-x:auto; }
  figure { margin:0; flex:none; }
  figcaption { font-size:11px; font-weight:800; letter-spacing:.16em; text-transform:uppercase; color:var(--forest); margin:0 0 6px; }
  iframe { display:block; border:2px solid var(--ink); border-radius:14px; background:var(--cream); height:640px; }
  .desk iframe { width:640px; }
  .phone iframe { width:375px; }
  .hidden { display:none; }
</style>
</head>
<body>
<div class="top">
  <h1>MudKitchen <em>emails</em> · ${filenames.length}</h1>
  <nav>${sections.map((s) => s.nav).join("")}</nav>
  <input type="search" placeholder="Filter emails…" aria-label="Filter emails">
</div>
<main>
${sections.map((s) => s.html).join("\n")}
</main>
<script>
  // Size each frame to its email (srcdoc frames are same-origin, so we can measure them).
  function fit(frame) {
    try {
      var doc = frame.contentDocument;
      if (doc && doc.body) frame.style.height = Math.max(200, doc.documentElement.scrollHeight) + "px";
    } catch (e) {}
  }
  document.querySelectorAll("iframe").forEach(function (frame) {
    frame.addEventListener("load", function () { fit(frame); setTimeout(function () { fit(frame); }, 400); });
  });
  document.querySelector(".top input").addEventListener("input", function (event) {
    var q = event.target.value.trim().toLowerCase();
    document.querySelectorAll(".mail").forEach(function (card) {
      card.classList.toggle("hidden", q !== "" && card.dataset.search.indexOf(q) === -1);
    });
  });
</script>
</body>
</html>`;

  writeFileSync(join(outDir, "index.html"), page, "utf8");
}
