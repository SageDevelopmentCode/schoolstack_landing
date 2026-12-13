/**
 * Saves what an iOS simulator shows right now as a 720-wide WebP, for demo walkthrough phone steps
 * (e.g. public/images/demo/honeycombcottageschool/app/). Drive the app to the screen first.
 *
 *   npx tsx scripts/demo-shots/snap-simulator.ts <simulator udid> <out.webp>
 *
 * Set the status bar first: xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

async function main() {
  const [udid, out] = process.argv.slice(2);
  if (!udid || !out) throw new Error("usage: snap-simulator.ts <udid> <out.webp>");
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "snap-")), "shot.png");
  execFileSync("xcrun", ["simctl", "io", udid, "screenshot", "--type=png", tmp], { stdio: "ignore" });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const info = await sharp(tmp).resize({ width: 720 }).webp({ quality: 82 }).toFile(out);
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  console.log(`${out} ${info.width}x${info.height} ${Math.round(info.size / 1024)}KB`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
