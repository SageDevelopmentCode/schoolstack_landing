import fs from "node:fs";
import path from "node:path";

export const MANIFEST_PATH = "public/images/help/manifest.json";

export type ManifestEntry = {
  id: string;
  file: string;
  platform: "web" | "mobile";
  alt: string;
  caption: string;
  width: number;
  height: number;
};

/** "web/pin-program-flows-1" → public/images/help/web/pin-program-flows-1.webp */
export function shotFile(id: string) {
  const publicPath = `/images/help/${id}.webp`;
  return { publicPath, abs: path.join("public", publicPath) };
}

/** Upserts entries by id, keeps the rest, sorts by id. */
export function mergeManifest(entries: ManifestEntry[]) {
  const existing: ManifestEntry[] = fs.existsSync(MANIFEST_PATH)
    ? (JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as ManifestEntry[])
    : [];
  const byId = new Map(existing.map((e) => [e.id, e]));
  for (const entry of entries) byId.set(entry.id, entry);
  const next = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(next, null, 2)}\n`);
}
