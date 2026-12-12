/**
 * LOCAL ONLY: saves the admin help center's mobile screenshots from a SPARE iOS simulator running the
 * app in Expo Go against local Supabase (signed in as the fictional morgan@your-school.test).
 *
 * Setup (see the plan in scripts/help-center-shots/README.md):
 *   Metro: from apps/mobile, EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local>
 *          EXPO_PUBLIC_SITE_URL=http://127.0.0.1:3100 EXPO_PUBLIC_SENTRY_DSN= CI=1 npx expo start --port 8082
 *   Status bar: xcrun simctl status_bar <udid> override --time 9:41 …; Expo Go "Tools button" off.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/help-center-shots/capture-mobile.ts --udid <udid> --id mobile/x-1 [--open] [--wait 4000]
 *
 * --open deep-links to the spec's path first (exp://127.0.0.1:8082/--/school-admin/your-school/<path>).
 * Without it, the shot is taken as the simulator stands (states reached by tapping).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { ALL_SHOT_SPECS } from "./specs";
import { mergeManifest, shotFile } from "./manifest";

const args = process.argv.slice(2);
const argValue = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const udid = argValue("--udid");
const id = argValue("--id");
const wait = Number(argValue("--wait") ?? 4000);
if (!udid || !id) throw new Error("Usage: --udid <spare simulator udid> --id mobile/<shot id> [--open]");

const spec = ALL_SHOT_SPECS.find((s) => s.id === id && s.platform === "mobile");
if (!spec) throw new Error(`No mobile shot spec with id ${id}`);

async function main() {
  if (args.includes("--open")) {
    const url = `exp://127.0.0.1:8082/--/school-admin/your-school/${spec!.path.replace(/^\//, "")}`;
    execFileSync("xcrun", ["simctl", "openurl", udid!, url]);
    await new Promise((r) => setTimeout(r, wait));
  }
  const tmp = path.join(os.tmpdir(), `help-shot-${Date.now()}.png`);
  execFileSync("xcrun", ["simctl", "io", udid!, "screenshot", "--type=png", tmp], { stdio: "ignore" });
  const { abs, publicPath } = shotFile(spec!.id);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const out = await sharp(tmp).resize({ width: 720 }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(abs, out.data);
  fs.rmSync(tmp);
  mergeManifest([
    { id: spec!.id, file: publicPath, platform: "mobile", alt: spec!.alt, caption: spec!.caption, width: out.info.width, height: out.info.height },
  ]);
  console.log(`✓ ${spec!.id} → ${abs} (${out.info.width}×${out.info.height})`);
}

void main();
