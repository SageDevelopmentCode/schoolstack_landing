/**
 * Exports each meeting recap (the last step of a tour for a school we've met) to a US Letter
 * PDF in public/demo/recaps/<config.slug>.pdf, which the tour's Download PDF button serves.
 * Re-run it after changing a recap's copy or prices.
 *
 *   npm run export:recap-pdf                      # every recap, from http://localhost:3000
 *   npm run export:recap-pdf -- micahs-mission-tour
 *   BASE_URL=http://localhost:3100 npm run export:recap-pdf
 *
 * Needs a running dev server and Playwright's chromium (`npm run test:e2e:install`).
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { DEMO_ROUTES } from "../src/data/school-demos/demo-routes";
import { RECAP_PDFS } from "../src/components/demo/recaps/registry";

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const only = process.argv.slice(2);

const HIDE_DEV_CHROME = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
`;

async function main() {
  const routes = Object.entries(DEMO_ROUTES).filter(
    ([route, demo]) =>
      demo.steps.some((step) => step.preview === "recap") &&
      RECAP_PDFS[demo.config.slug] &&
      (only.length === 0 || only.includes(route)),
  );
  if (routes.length === 0) throw new Error(`No recap tours match ${only.join(", ") || "(all)"}.`);

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    for (const [route, demo] of routes) {
      const url = `${base}/demo/${route}/recap`;
      console.log(`→ ${url}`);
      const response = await page.goto(url, { waitUntil: "networkidle", timeout: 300_000 });
      if (!response || !response.ok()) {
        throw new Error(`Recap page ${url} returned ${response?.status() ?? "no response"}`);
      }
      await page.locator(".recap-print-area").waitFor({ state: "visible", timeout: 30_000 });
      await page.addStyleTag({ content: HIDE_DEV_CHROME });
      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => document.fonts.ready);
      const out = path.join(process.cwd(), "public", RECAP_PDFS[demo.config.slug].href);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
      console.log(`  wrote ${path.relative(process.cwd(), out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
