"use server";

import { getOutreachPlan } from "@/data/outreach";
import { DEMO_ROUTES } from "@/data/school-demos/demo-routes";
import type { DemoWalkthroughLetter } from "@/data/school-demos/walkthrough-story";

/**
 * Who the handwritten letter went to, for the booking step. The demo page is static and
 * public, so the founder's name isn't in its HTML: the shell asks for it only when the
 * visitor came from the letter (`?via=letter`), and only the name and short school name
 * leave the server (never the plan's research or address).
 */
export async function loadDemoLetterGreeting(slug: string): Promise<DemoWalkthroughLetter | null> {
  if (!Object.prototype.hasOwnProperty.call(DEMO_ROUTES, slug)) return null;
  const letter = getOutreachPlan(slug)?.letter;
  if (!letter?.founder) return null;
  return {
    founderName: letter.founder.fullName,
    founderFirstName: letter.founder.firstName,
    shortSchoolName: letter.shortSchoolName,
  };
}
