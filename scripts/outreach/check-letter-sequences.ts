/**
 * Checks letter-plan sequences against the Dec 2026 "letter sequence" rules (reworked Dec 14) (school-outreach-research
 * reference.md). Usage: npx tsx --require ./src/test/integration/mock-server-only.cjs \
 *   scripts/outreach/check-letter-sequences.ts <slug> [<slug> …]   (no slugs: every letter plan)
 */
import { listOutreachPlans } from "@/data/outreach";
import { OLD_FIRST_EMAIL_TEMPLATE } from "@/data/outreach/letter-first-email";
import { DEMO_LINK_TOKEN, SNAPSHOT_LINK_TOKEN } from "@/data/outreach/types";
import { countWords, outreachWarnings } from "@/lib/admin-crm/outreach-email";

const PITCH_SUBJECT = /\b(mudkitchen|software|demo|tuition|billing|payments?)\b/i;
const GAP_QUESTIONS = /\b(how do you (keep track|track|manage|handle)|where do .* live|spreadsheet|in your head)\b/i;
const OLD_OPENERS = /^(picking up my|this is my last note|i also made a one-page)/i;

function openingLine(body: string): string {
  const after = body.split(/\n{2,}/).slice(1).join(" ").trim();
  return (after.match(/^[^.?!]*[.?!]?/)?.[0] ?? "").toLowerCase().replace(/\s+/g, " ");
}

const wanted = new Set(process.argv.slice(2));
const plans = listOutreachPlans().filter((p) => p.letter && !p.doNotEmail && (wanted.size === 0 || wanted.has(p.slug)));
const missing = [...wanted].filter((s) => !plans.some((p) => p.slug === s));
const problems: string[] = missing.map((s) => `${s}: no letter plan with this slug`);
const seen = new Map<string, string>();

for (const plan of plans) {
  const bad = (msg: string) => problems.push(`${plan.slug}: ${msg}`);
  const ids = plan.steps.map((s) => s.id).join(",");
  if (ids !== "first,follow-1,social,follow-2,close") bad(`steps should be first,follow-1,social,follow-2,close (got ${ids})`);
  for (const step of plan.steps) {
    const subject = step.kind === "email" ? step.subject : undefined;
    for (const w of outreachWarnings({ stepId: step.id, subject, body: step.body, allowFillIns: true })) bad(`${step.id}: ${w.message}`);
    if (step.body.includes("{loom link}")) bad(`${step.id}: no {loom link} in letter sequences`);
    if (step.id !== "first" && (step.body.includes(SNAPSHOT_LINK_TOKEN) || step.body.includes(DEMO_LINK_TOKEN))) bad(`${step.id}: links belong in the first email only`);
    if (GAP_QUESTIONS.test(step.body)) bad(`${step.id}: reads like a question about what they're doing wrong`);
    if (step.kind !== "email") continue;
    if (!step.body.startsWith(`Hi ${plan.recipient.firstName},`)) bad(`${step.id}: greet "Hi ${plan.recipient.firstName},"`);
    if (!step.body.trimEnd().endsWith("Julius")) bad(`${step.id}: sign "Julius"`);
    const opening = openingLine(step.body);
    if (OLD_OPENERS.test(opening)) bad(`${step.id}: old template opener "${opening}"`);
    const key = `${step.id}: ${opening}`;
    if (seen.has(key)) bad(`${step.id}: same opening line as ${seen.get(key)} ("${opening}")`);
    seen.set(key, plan.slug);
  }
  const first = plan.steps.find((s) => s.id === "first");
  if (first?.kind !== "email") continue;
  const subject = first.subject ?? "";
  if (!/\b(note|letter)\b/i.test(subject)) bad(`subject "${subject}" should point at the handwritten note`);
  if (PITCH_SUBJECT.test(subject)) bad(`subject "${subject}" reads like a pitch`);
  if (/the card i mailed/i.test(subject)) bad(`subject "${subject}" is the old pattern`);
  const subjectKey = `subject: ${subject.toLowerCase()}`;
  if (seen.has(subjectKey)) bad(`subject also used by ${seen.get(subjectKey)}`);
  seen.set(subjectKey, plan.slug);
  if (!first.body.includes(SNAPSHOT_LINK_TOKEN)) bad("first email must link {snapshot link}");
  // Re-contact schools (emailed before) may get the snapshot alone: it leads on to the demo.
  if (!plan.priorContact && !first.body.includes(DEMO_LINK_TOKEN)) bad("first email must link {demo link}");
  if (OLD_FIRST_EMAIL_TEMPLATE.test(first.body)) bad("first email uses a line from the old template");
  if (!first.body.includes("MudKitchen")) bad("first email must name MudKitchen");
  if (!/\b(note|letter)\b/i.test(first.body)) bad("first email must mention the note");
  if (!/\?/.test(first.body)) bad("first email should end with one question about their goal");
  console.log(`${plan.slug} · "${subject}" · first ${countWords(first.body)} words`);
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(`- ${p}`);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${plans.length} letter sequence(s) pass.`);
}
