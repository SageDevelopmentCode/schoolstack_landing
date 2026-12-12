/**
 * Screenshot plan for the admin help center (public/images/help/). Each guide-area file under
 * ./specs lists the shots its guides reference by id. Captured from the fictional "Your School"
 * org on LOCAL Supabase only (slug "your-school", admin morgan@your-school.test).
 */
export type HelpShotSpec = {
  /** "web/<guide-id>-<step number>" or "mobile/<guide-id>-<step number>". Must match the guide step's `shot`. */
  id: string;
  platform: "web" | "mobile";
  /**
   * Web: path after /school/your-school/admin/ (e.g. "admissions/flows", "schedule?tab=shadow").
   * Mobile: expo-router path after /school-admin/your-school/ (e.g. "more/attendance").
   */
  path: string;
  /** Plain-English clicks/taps to reach the state, using exact visible labels. Empty when the page itself is the shot. */
  setup: string[];
  /** Optional CSS selector (prefer [data-testid=…]) to ring with the accent outline. */
  highlight?: string;
  /** Data the seed must provide for this shot (so the capture seed can add it). */
  needs?: string;
  /** Short caption under the shot, e.g. "Admissions · Enrollment flows". */
  caption: string;
  /** Alt text: what the screenshot shows, one sentence. */
  alt: string;
  /** How the capture script reaches the state. */
  capture?: HelpShotCapture;
};

/** Scripted steps the capture script runs after loading `path` (translated from `setup`). */
export type HelpShotAction =
  | { click: string; nth?: number } // Playwright selector (e.g. 'role=button[name="Add step"]', '[data-testid=x]', 'text=Shadow days')
  | { hover: string }
  | { fill: string; value: string }
  | { press: string }
  | { scrollTo: string }
  | { wait: number }
  | { waitFor: string };

export type HelpShotCapture = {
  /** Steps to reach the state; omitted = the page as loaded. */
  actions?: HelpShotAction[];
  /** Screenshot just this element (selector) instead of the viewport. */
  clip?: string;
  /** Viewport height override for tall pages (web, CSS px). */
  height?: number;
  /** Skip in automated capture (captured by hand / not reachable). */
  manual?: boolean;
};
