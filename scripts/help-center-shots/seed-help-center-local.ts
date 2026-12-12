/**
 * LOCAL ONLY: adds the few states the admin help center screenshots need on top of the "Your School"
 * seeds (scripts/seed-your-school-marketing-local.ts, then scripts/seed-your-school-features-local.ts).
 * Refuses any NEXT_PUBLIC_SUPABASE_URL that isn't the local stack. Re-runnable.
 *
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs \
 *     scripts/help-center-shots/seed-help-center-local.ts [--shadow-days]
 *
 * Default: Lower School's apply form asks families to book a campus tour and an observation day, and
 * no observation days are open (the "No open days" warning). Lower School is pinned. Two families are
 * part-way through an application. The Nguyen family has a second parent. Families can send bulletin
 * posts, and one waits for review.
 * --shadow-days: also opens four observation days next month (for the shadow-day screenshots).
 */
import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import { createPostSubmitAction } from "@/lib/admissions/post-submit-templates";

const SLUG = "your-school";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(url)) {
  throw new Error(`Refusing to seed: NEXT_PUBLIC_SUPABASE_URL is "${url}", not the local stack.`);
}
if (!serviceKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY (local).");
const openShadowDays = process.argv.includes("--shadow-days");

const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: ws as never },
});

function check<T>(res: { data: T; error: unknown }, what: string): T {
  if (res.error) throw new Error(`${what}: ${JSON.stringify(res.error)}`);
  return res.data;
}

const DRAFT_FAMILIES = [
  { family: "Reyes Family", email: "lucia.reyes@example.test", guardian: ["Lucía", "Reyes"], student: ["Mia", "Reyes"], grade: "1" },
  { family: "Hart Family", email: "sam.hart@example.test", guardian: ["Sam", "Hart"], student: ["Jonah", "Hart"], grade: "K" },
];
const SECOND_GUARDIAN_EMAIL = "minh.nguyen@example.test";
const PENDING_POST_TITLE = "Lost & found: blue rain jacket";

async function main() {
  const org = check(await db.from("organizations").select("id").eq("slug", SLUG).maybeSingle(), "org") as { id: string } | null;
  if (!org) throw new Error("Run the Your School seeds first.");
  const orgId = org.id;

  const programs = check(await db.from("programs").select("id,name").eq("organization_id", orgId), "programs") as { id: string; name: string }[];
  const lower = programs.find((p) => p.name === "Lower School");
  const little = programs.find((p) => p.name === "Little Learners");
  if (!lower || !little) throw new Error("Expected Lower School and Little Learners programs.");

  // ---------- post-submit steps: tour on both forms, observation day on Lower School
  const forms = check(
    await db.from("application_form_versions").select("id,program_id,schema").eq("organization_id", orgId).eq("form_kind", "apply").eq("status", "published"),
    "forms",
  ) as { id: string; program_id: string; schema: unknown }[];
  for (const form of forms) {
    const actions = [createPostSubmitAction("schedule_campus_tour")];
    if (form.program_id === lower.id) actions.push(createPostSubmitAction("schedule_observation_day"));
    check(await db.from("application_form_versions").update({ post_submit_config: { actions } }).eq("id", form.id), "post-submit steps");
  }

  // ---------- pin Lower School so it sorts first on Enrollment flows
  check(await db.from("programs").update({ pinned_at: null }).eq("organization_id", orgId), "unpin");
  check(await db.from("programs").update({ pinned_at: new Date().toISOString() }).eq("id", lower.id), "pin");

  // ---------- observation days: none open by default; four next month with --shadow-days
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
  check(await db.from("admissions_observation_slots").delete().eq("organization_id", orgId).gte("date", today), "clean future observation days");
  if (openShadowDays) {
    const start = new Date(`${today}T12:00:00Z`);
    start.setUTCMonth(start.getUTCMonth() + 1, 1);
    const days: string[] = [];
    for (let d = new Date(start); days.length < 4; d.setUTCDate(d.getUTCDate() + 1)) {
      const dow = d.getUTCDay();
      if (dow === 2 || dow === 4) days.push(d.toISOString().slice(0, 10)); // Tuesdays and Thursdays
    }
    check(
      await db.from("admissions_observation_slots").insert(days.map((date) => ({ organization_id: orgId, date, start_time: "ALL_DAY", end_time: null, label: null }))),
      "observation days",
    );
  }

  // ---------- two families part-way through an application (status "draft" = Applying)
  const lowerForm = forms.find((f) => f.program_id === lower.id) ?? forms[0];
  for (const draft of DRAFT_FAMILIES) {
    const old = check(await db.from("families").select("id").eq("organization_id", orgId).eq("primary_email", draft.email), "find draft family") as { id: string }[];
    for (const f of old) {
      check(await db.from("applications").delete().eq("family_id", f.id), "clean draft apps");
      check(await db.from("students").delete().eq("family_id", f.id), "clean draft students");
      check(await db.from("guardians").delete().eq("family_id", f.id), "clean draft guardians");
      check(await db.from("families").delete().eq("id", f.id), "clean draft family");
    }
    const family = check(
      await db.from("families").insert({ organization_id: orgId, name: draft.family, primary_email: draft.email }).select("id").single(),
      "family",
    ) as { id: string };
    const guardian = check(
      await db
        .from("guardians")
        .insert({ organization_id: orgId, family_id: family.id, first_name: draft.guardian[0], last_name: draft.guardian[1], email: draft.email, relationship: "Parent" })
        .select("id")
        .single(),
      "guardian",
    ) as { id: string };
    const student = check(
      await db
        .from("students")
        .insert({ organization_id: orgId, family_id: family.id, first_name: draft.student[0], last_name: draft.student[1], grade: draft.grade, status: "prospect" })
        .select("id")
        .single(),
      "student",
    ) as { id: string };
    check(
      await db.from("applications").insert({
        organization_id: orgId,
        program_id: lowerForm.program_id,
        form_version_id: lowerForm.id,
        family_id: family.id,
        student_id: student.id,
        primary_guardian_id: guardian.id,
        status: "draft",
        responses: {},
        fee_status: "not_required",
      }),
      "draft application",
    );
  }

  // ---------- a second parent on the Nguyen family
  const nguyen = check(
    await db.from("guardians").select("family_id").eq("organization_id", orgId).eq("last_name", "Nguyen").limit(1).maybeSingle(),
    "nguyen",
  ) as { family_id: string } | null;
  if (nguyen) {
    check(await db.from("guardians").delete().eq("organization_id", orgId).eq("email", SECOND_GUARDIAN_EMAIL), "clean second guardian");
    check(
      await db.from("guardians").insert({
        organization_id: orgId,
        family_id: nguyen.family_id,
        first_name: "Minh",
        last_name: "Nguyen",
        email: SECOND_GUARDIAN_EMAIL,
        relationship: "Parent",
      }),
      "second guardian",
    );
  }

  // ---------- bulletin: families can send posts; one waits for review
  const settings = check(await db.from("organization_settings").select("features").eq("organization_id", orgId).single(), "settings") as {
    features: Record<string, unknown>;
  };
  check(
    await db
      .from("organization_settings")
      .update({ features: { ...settings.features, bulletin_family_submissions: true, bulletin_staff_submissions: false } })
      .eq("organization_id", orgId),
    "bulletin submissions",
  );
  check(await db.from("school_bulletin_posts").delete().eq("organization_id", orgId).eq("title", PENDING_POST_TITLE), "clean pending post");
  const sarah = check(
    await db.from("guardians").select("id,family_id,user_id").eq("organization_id", orgId).eq("email", "sarah@your-school.test").maybeSingle(),
    "sarah",
  ) as { id: string; family_id: string; user_id: string | null } | null;
  if (sarah) {
    check(
      await db.from("school_bulletin_posts").insert({
        organization_id: orgId,
        title: PENDING_POST_TITLE,
        body: "Found after Friday pickup by the garden gate: a small blue rain jacket with a fox on the pocket. It's on the hook by the front office.",
        status: "pending",
        audiences: ["parents"],
        author_kind: "family",
        author_user_id: sarah.user_id,
        author_guardian_id: sarah.id,
        author_family_id: sarah.family_id,
        author_display_name: "Sarah Mitchell",
        author_role_label: "Parent",
        submitted_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      }),
      "pending bulletin post",
    );
  }

  console.log(
    `Help center states seeded for ${SLUG}: observation step on Lower School, Lower School pinned, ${DRAFT_FAMILIES.length} applications in progress, a second Nguyen parent, a pending family bulletin post${
      openShadowDays ? ", 4 open observation days next month" : ", no open observation days"
    }.`,
  );
}

void main();
