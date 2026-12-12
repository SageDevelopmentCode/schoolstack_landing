/**
 * LOCAL ONLY: captures the admin help center's web screenshots from the fictional "Your School" org.
 *
 * Needs: local Supabase seeded with scripts/seed-your-school-marketing-local.ts, then
 * scripts/seed-your-school-features-local.ts, then scripts/help-center-shots/seed-help-center-local.ts,
 * and a Next server on local Supabase (default http://localhost:3100; next dev blocks its dev assets on 127.0.0.1). Refuses any non-local base URL.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/help-center-shots/capture-web.ts [--only id1,id2] [--base http://127.0.0.1:3100]
 *
 * Writes public/images/help/web/<name>.webp (1600 wide) and merges entries into public/images/help/manifest.json.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { ALL_SHOT_SPECS } from "./specs";
import type { HelpShotAction, HelpShotSpec } from "./types";
import { mergeManifest, shotFile } from "./manifest";
import { WEB_CAPTURE_ACTIONS } from "./web-capture-actions";

const SLUG = "your-school";
const ADMIN_EMAIL = "morgan@your-school.test";

const args = process.argv.slice(2);
const argValue = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (argValue("--base") ?? "http://localhost:3100").replace(/\/$/, "");
const only = argValue("--only")?.split(",").map((s) => s.trim()).filter(Boolean);

if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) {
  throw new Error(`Refusing to capture from ${base}: local servers only.`);
}

/** The seed's local test password (read from the seed file, never hard-coded twice). */
function localSeedPassword(): string {
  const seed = fs.readFileSync("scripts/seed-your-school-marketing-local.ts", "utf8");
  const match = /const PASSWORD = "([^"]+)"/.exec(seed);
  if (!match) throw new Error("Couldn't find the local seed password in the base seed.");
  return match[1];
}

async function signIn(page: Page) {
  await page.goto(`${base}/login?school=${SLUG}&auth=password`, { timeout: 120_000 });
  // Essential cookies only, so the consent banner stays out of the shots.
  await page.getByRole("button", { name: "Essential", exact: true }).click({ timeout: 15_000 }).catch(() => {});
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(localSeedPassword());
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 60_000 });
  await page.goto(`${base}/school/${SLUG}/admin/dashboard`, { timeout: 120_000 });
  if (page.url().includes("/login")) throw new Error("Sign-in didn't stick: still on a login page.");
}

const HIDE_DEV_CHROME = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
`;

async function runAction(page: Page, action: HelpShotAction) {
  // Responsive pages render a hidden phone-card copy of each row; only act on what's on screen.
  const visible = (selector: string) => page.locator(selector).filter({ visible: true });
  if ("click" in action) {
    const loc = visible(action.click);
    await (action.nth != null ? loc.nth(action.nth) : loc.first()).click({ timeout: 20_000 });
  } else if ("hover" in action) await visible(action.hover).first().hover({ timeout: 20_000 });
  else if ("fill" in action) await visible(action.fill).first().fill(action.value, { timeout: 20_000 });
  else if ("press" in action) await page.keyboard.press(action.press);
  else if ("scrollTo" in action) await visible(action.scrollTo).first().scrollIntoViewIfNeeded({ timeout: 20_000 });
  else if ("wait" in action) await page.waitForTimeout(action.wait);
  else if ("waitFor" in action) await visible(action.waitFor).first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(500);
}

async function highlight(page: Page, selector: string | undefined) {
  if (!selector) return;
  await page
    .locator(selector)
    .filter({ visible: true })
    .first()
    .evaluate((el) => {
      const node = el as HTMLElement;
      const box = node.getBoundingClientRect();
      // Ring small targets only; outlining a whole panel or dialog adds noise.
      if (box.width * box.height > window.innerWidth * window.innerHeight * 0.25) return;
      node.style.outline = "3px solid var(--sf-clay, #d0643f)";
      node.style.outlineOffset = "4px";
      node.style.borderRadius ||= "12px";
    }, undefined, { timeout: 10_000 })
    .catch(() => console.warn(`  highlight not found: ${selector}`));
}

async function capture(page: Page, spec: HelpShotSpec) {
  const cap = { ...WEB_CAPTURE_ACTIONS[spec.id], ...spec.capture };
  await page.setViewportSize({ width: 1440, height: cap.height ?? 900 });
  const target = `${base}/school/${SLUG}/admin/${spec.path.replace(/^\//, "")}`;
  await page.goto(target, { waitUntil: "networkidle", timeout: 120_000 });
  // Refuse to save a build error or a blank page: the dev chrome is hidden below,
  // so a broken page would otherwise be written out as an empty white shot.
  await page.locator("main, [data-garden-page], h1").first().waitFor({ timeout: 30_000 });
  const health = await page.evaluate(() => ({
    // Dev hydration warnings also open a dialog; only build and runtime errors mean a broken page.
    overlay: /Build Error|Runtime Error|Module not found/.test(
      document.querySelector("nextjs-portal")?.shadowRoot?.textContent ?? "",
    ),
    text: document.body.innerText.trim().length,
    login: location.pathname.includes("/login"),
  }));
  if (health.overlay) throw new Error("Next shows an error overlay on this page.");
  if (health.login) throw new Error("Redirected to a login page.");
  if (health.text < 80) throw new Error(`Page looks empty (${health.text} characters of text).`);
  await page.addStyleTag({ content: HIDE_DEV_CHROME });
  await page.waitForTimeout(1200);
  for (const action of cap.actions ?? []) {
    try {
      await runAction(page, action);
    } catch (error) {
      throw new Error(`${JSON.stringify(action)}: ${(error as Error).message.split("\n")[0]}`);
    }
  }
  await highlight(page, spec.highlight);
  // Links built from the local server's SITE_URL (sign-in links, apply links) would show
  // http://localhost:3100 in the shot; show the production origin a school would see.
  // A plain string, so tsx's __name helper (absent in the page) never ends up in the code.
  await page.evaluate(`(() => {
    const local = /(https?:\\/\\/)?(?:localhost|127\\.0\\.0\\.1):\\d+/g;
    const prod = (m, scheme) => (scheme ? "https://trymudkitchen.com" : "trymudkitchen.com");
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeValue) n.nodeValue = n.nodeValue.replace(local, prod);
    }
    for (const el of document.querySelectorAll("input, textarea")) el.value = el.value.replace(local, prod);
  })()`);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(900);

  const png = cap.clip
    ? await page.locator(cap.clip).first().screenshot({ timeout: 20_000 })
    : await page.screenshot();
  const { abs, publicPath } = shotFile(spec.id);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const out = await sharp(png).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(abs, out.data);
  return { publicPath, width: out.info.width, height: out.info.height };
}

async function main() {
  const specs = ALL_SHOT_SPECS.filter((s) => s.platform === "web" && !s.capture?.manual).filter(
    (s) => !only || only.includes(s.id),
  );
  console.log(`Capturing ${specs.length} web shots from ${base}`);
  const browser = await chromium.launch();
  const context = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await signIn(page);

  const done: Parameters<typeof mergeManifest>[0] = [];
  const failed: string[] = [];
  for (const spec of specs) {
    try {
      const shot = await capture(page, spec);
      done.push({ id: spec.id, file: shot.publicPath, platform: "web", alt: spec.alt, caption: spec.caption, width: shot.width, height: shot.height });
      console.log(`  ✓ ${spec.id}`);
    } catch (error) {
      failed.push(spec.id);
      console.warn(`  ✗ ${spec.id}: ${(error as Error).message.split("\n")[0]}`);
    }
  }
  await browser.close();
  mergeManifest(done);
  console.log(`Done: ${done.length} captured, ${failed.length} failed${failed.length ? ` (${failed.join(", ")})` : ""}.`);
}

void main();
