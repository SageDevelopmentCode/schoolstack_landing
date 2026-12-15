/**
 * Brings every standard 9-step school demo walkthrough to 12 steps, borrowing the generic steps
 * of the Honeycomb tour (src/data/school-demos/walkthroughs/honeycomb-cottage-school-tour.ts):
 *
 *   discover → <inquiry> → view-lead → send-application-link → parent-enrollment →
 *   parent-pays-tuition → admin-tuition → committees → teacher-attendance → teacher-messages →
 *   mobile-app → get-in-touch
 *
 * A file is converted only when it exports one walkthrough array whose step ids are exactly the
 * standard 9 (step 2, the inquiry form, goes by many ids: inquire, discovery-call, schedule-tour,
 * …). The parent-enrollment step also gets `interactivePayment: true` and the "tap Pay" hint,
 * unless the file already sets its own. Everything else is skipped and reported.
 *
 *   npx tsx scripts/demo-walkthroughs/add-tour-steps.ts          # edit the files
 *   npx tsx scripts/demo-walkthroughs/add-tour-steps.ts --check  # report only, write nothing
 *
 * Safe to re-run: converted files no longer match the 9-step shape, so they are skipped.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const DIR = path.resolve(__dirname, "../../src/data/school-demos/walkthroughs");
const CHECK = process.argv.includes("--check");

/** The standard 9 steps; `null` is the inquiry step, whose id varies by school. */
const STANDARD: (string | null)[] = [
  "discover",
  null,
  "view-lead",
  "send-application-link",
  "parent-enrollment",
  "parent-pays-tuition",
  "teacher-attendance",
  "mobile-app",
  "get-in-touch",
];

const BUILDERS = {
  adminTuition: "createAdminTuitionWalkthroughStep",
  committees: "createCommitteesWalkthroughStep",
  teacherMessages: "createTeacherMessagesWalkthroughStep",
} as const;

const NOT_WALKTHROUGHS = new Set(["shared.ts", "step-guides.ts"]);

type Skip = { file: string; reason: string };

/** The step id each shared builder in ./shared returns. */
const BUILDER_IDS: Record<string, string> = {
  createMobileAppWalkthroughStep: "mobile-app",
  [BUILDERS.adminTuition]: "admin-tuition",
  [BUILDERS.committees]: "committees",
  [BUILDERS.teacherMessages]: "teacher-messages",
};

/** A step's id: the `id` property of an object literal, or the id a shared builder returns. */
function stepId(element: ts.Expression): string | null {
  if (ts.isCallExpression(element) && ts.isIdentifier(element.expression)) {
    return BUILDER_IDS[element.expression.text] ?? null;
  }
  if (!ts.isObjectLiteralExpression(element)) return null;
  for (const prop of element.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      ts.isIdentifier(prop.name) &&
      prop.name.text === "id" &&
      ts.isStringLiteralLike(prop.initializer)
    ) {
      return prop.initializer.text;
    }
  }
  return null;
}

/** Every exported `const X: DemoWalkthroughStep[] = [ ... ]` array in the file. */
function walkthroughArrays(source: ts.SourceFile): ts.ArrayLiteralExpression[] {
  const arrays: ts.ArrayLiteralExpression[] = [];
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) continue;
    for (const decl of statement.declarationList.declarations) {
      if (decl.initializer && ts.isArrayLiteralExpression(decl.initializer)) {
        arrays.push(decl.initializer);
      }
    }
  }
  return arrays;
}

function matchesStandard(ids: (string | null)[]): boolean {
  return (
    ids.length === STANDARD.length &&
    STANDARD.every((expected, index) => (expected === null ? ids[index] != null : ids[index] === expected))
  );
}

function hasProperty(object: ts.ObjectLiteralExpression, name: string): boolean {
  return object.properties.some(
    (prop) => prop.name && ts.isIdentifier(prop.name) && prop.name.text === name,
  );
}

/** Leading whitespace of the line `pos` sits on. */
function indentAt(text: string, pos: number): string {
  const lineStart = text.lastIndexOf("\n", pos - 1) + 1;
  return /^[ \t]*/.exec(text.slice(lineStart))?.[0] ?? "";
}

type Edit = { pos: number; insert: string };

function convert(file: string, text: string): { text: string } | { skip: string } {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const arrays = walkthroughArrays(source);
  if (arrays.length === 0) return { skip: "no exported walkthrough array" };
  if (arrays.length > 1) return { skip: `${arrays.length} exported walkthrough arrays (custom demo)` };

  const elements = arrays[0].elements;
  const ids = elements.map(stepId);
  if (!matchesStandard(ids)) {
    return { skip: `${elements.length} steps, not the standard 9 (${ids.map((id) => id ?? "?").join(", ")})` };
  }

  const at = (id: string) => elements[ids.indexOf(id)];
  const enrollment = at("parent-enrollment");
  const tuition = at("parent-pays-tuition");
  const attendance = at("teacher-attendance");
  if (!ts.isObjectLiteralExpression(enrollment)) return { skip: "parent-enrollment is not an object literal" };

  const edits: Edit[] = [];
  const stepIndent = indentAt(text, tuition.getStart(source));

  // After parent-pays-tuition (its trailing comma): admin tuition, then committees.
  const tuitionEnd = text.indexOf(",", tuition.getEnd()) + 1;
  edits.push({
    pos: tuitionEnd,
    insert: `\n${stepIndent}${BUILDERS.adminTuition}(),\n${stepIndent}${BUILDERS.committees}(),`,
  });

  // After teacher-attendance: teacher messages.
  const attendanceEnd = text.indexOf(",", attendance.getEnd()) + 1;
  edits.push({ pos: attendanceEnd, insert: `\n${stepIndent}${BUILDERS.teacherMessages}(),` });

  // parent-enrollment: let the visitor tap Pay, unless the school already says otherwise.
  const extra: string[] = [];
  if (!hasProperty(enrollment, "interactivePayment")) extra.push("interactivePayment: true,");
  if (!hasProperty(enrollment, "tryThis")) extra.push('tryThis: "When the fee comes up, tap Pay.",');
  if (extra.length > 0) {
    const iconProp = enrollment.properties.find(
      (prop) => prop.name && ts.isIdentifier(prop.name) && prop.name.text === "icon",
    );
    const anchor = iconProp ?? enrollment.properties[enrollment.properties.length - 1];
    const propIndent = indentAt(text, anchor.getStart(source));
    const lineStart = text.lastIndexOf("\n", anchor.getStart(source) - 1) + 1;
    if (iconProp) {
      // Before `icon:`, the way the Honeycomb tour orders it.
      edits.push({ pos: lineStart, insert: extra.map((line) => `${propIndent}${line}\n`).join("") });
    } else {
      const afterLast = text.indexOf(",", anchor.getEnd()) + 1 || anchor.getEnd();
      edits.push({ pos: afterLast, insert: extra.map((line) => `\n${propIndent}${line}`).join("") });
    }
  }

  // The new builders come from ./shared, next to createMobileAppWalkthroughStep.
  const sharedImport = source.statements.find(
    (statement): statement is ts.ImportDeclaration =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === "./shared",
  );
  const named = sharedImport?.importClause?.namedBindings;
  if (!sharedImport || !named || !ts.isNamedImports(named)) return { skip: "no named import from ./shared" };
  const imported = new Set(named.elements.map((element) => element.name.text));
  const missing = Object.values(BUILDERS).filter((name) => !imported.has(name));
  let result = text;
  for (const edit of [...edits].sort((a, b) => b.pos - a.pos)) {
    result = result.slice(0, edit.pos) + edit.insert + result.slice(edit.pos);
  }
  if (missing.length > 0) {
    const names = [
      ...named.elements.filter((element) => !element.isTypeOnly).map((element) => element.getText(source)),
      ...missing,
    ].sort((a, b) => a.localeCompare(b));
    const types = named.elements.filter((element) => element.isTypeOnly).map((element) => element.getText(source));
    const clause = [...names, ...types].join(", ");
    const statement = `import { ${clause} } from "./shared";`;
    const oneLine = statement.length <= 100 ? statement : `import {\n  ${[...names, ...types].join(",\n  ")},\n} from "./shared";`;
    // Imports come before every edit above, so their offsets are untouched.
    result = result.slice(0, sharedImport.getStart(source)) + oneLine + result.slice(sharedImport.getEnd());
  }
  return { text: result };
}

function main() {
  const converted: string[] = [];
  const skipped: Skip[] = [];
  const files = fs
    .readdirSync(DIR)
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
    .sort();

  for (const file of files) {
    if (NOT_WALKTHROUGHS.has(file)) {
      skipped.push({ file, reason: "not a walkthrough (shared builders / step guides)" });
      continue;
    }
    const full = path.join(DIR, file);
    const outcome = convert(file, fs.readFileSync(full, "utf8"));
    if ("skip" in outcome) {
      skipped.push({ file, reason: outcome.skip });
      continue;
    }
    if (!CHECK) fs.writeFileSync(full, outcome.text);
    converted.push(file);
  }

  console.log(`${CHECK ? "Would convert" : "Converted"} ${converted.length} walkthroughs to 12 steps.`);
  console.log(`Skipped ${skipped.length}:`);
  for (const { file, reason } of skipped) console.log(`  ${file}: ${reason}`);
}

main();
