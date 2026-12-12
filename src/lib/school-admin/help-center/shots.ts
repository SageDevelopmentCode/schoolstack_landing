import manifest from "../../../../public/images/help/manifest.json";
import type { HelpPlatform } from "./types";

/** One help-center screenshot (public/images/help/manifest.json). */
export type HelpShot = {
  id: string;
  src: string;
  platform: HelpPlatform;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

type ManifestEntry = {
  id: string;
  file: string;
  platform: HelpPlatform;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export const HELP_SHOTS: ReadonlyMap<string, HelpShot> = new Map(
  (manifest as ManifestEntry[]).map((entry) => [
    entry.id,
    {
      id: entry.id,
      src: entry.file,
      platform: entry.platform,
      alt: entry.alt,
      caption: entry.caption,
      width: entry.width,
      height: entry.height,
    },
  ]),
);

export function getHelpShot(id: string | undefined): HelpShot | undefined {
  return id ? HELP_SHOTS.get(id) : undefined;
}
