/**
 * LOCAL ONLY: turns the fictional "Your School" seed into Honeycomb Cottage School, so the real mobile app
 * can be screenshotted for Honeycomb's product tour (/demo/honeycomb-tour, walkthroughs/honeycomb-cottage-school-tour.ts).
 * Families, staff and messages stay fictional; the calendar, classes, tuition and photos are Honeycomb's own
 * (from their public website and 2026–2027 school calendar). Never run against a hosted project: it refuses
 * any NEXT_PUBLIC_SUPABASE_URL that isn't 127.0.0.1 / localhost.
 *
 * Run from the repo root, with local Supabase up and `.env.e2e.local` pointing at it:
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-your-school-marketing-local.ts
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-your-school-features-local.ts
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-honeycomb-showcase-local.ts
 *
 * It renames the `your-school` org to `honeycomb-cottage-school` (an earlier Honeycomb org is deleted first), so
 * rerun all three to start over. Sign-in emails move to @honeycomb-cottage.test, with the base seed's local password:
 *   Parent:  sarah@honeycomb-cottage.test   (Sarah Mitchell; Emma in Early Childhood, Liam in Lower Grades)
 *   Teacher: hannah@honeycomb-cottage.test  (Hannah Ellsworth, Early Childhood lead teacher)
 *   Admin:   office@honeycomb-cottage.test  (Abigail Thorne, school coordinator)
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import sharp from "sharp";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import ws from "ws";
import { buildParticipantSignature } from "@/lib/messages/participant-signature";
import { createSampleEdition } from "@/lib/school-admin/newsletter/newsletter-sample";
import { createNewsletterId } from "@/lib/school-admin/newsletter/newsletter-types";
import {
  HONEYCOMB_COTTAGE_SCHOOL_ADMIN_COLORS,
  HONEYCOMB_COTTAGE_SCHOOL_LOGO,
} from "@/data/school-demos/honeycomb-cottage-school-admin-demo";

const FROM_SLUG = "your-school";
const SLUG = "honeycomb-cottage-school";
const NAME = "Honeycomb Cottage School";
const TZ = "America/Chicago"; // the base seeds' school time; kept so their times still line up
const EMAIL_DOMAIN = "honeycomb-cottage.test";
const PHOTOS = path.join(process.cwd(), "public/images/demo/honeycombcottageschool/photos");

if (fs.existsSync(".env.e2e.local")) dotenv.config({ path: ".env.e2e.local", override: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(url)) {
  throw new Error(`Refusing to seed: NEXT_PUBLIC_SUPABASE_URL is "${url}", not the local stack.`);
}
if (!serviceKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY (local).");

const db: SupabaseClient = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: ws as never },
});

function check<T>(res: { data: T; error: unknown }, what: string): T {
  if (res.error) throw new Error(`${what}: ${JSON.stringify(res.error)}`);
  return res.data;
}

// ---------- dates (school time)
const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const dateObj = (d: string) => new Date(`${d}T12:00:00Z`);
const addDays = (d: string, n: number) => {
  const x = dateObj(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const weekday = (d: string) => dateObj(d).getUTCDay();
/** Chicago wall time → ISO (fixed −6h, fine Nov–Mar). */
const at = (d: string, hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCHours(h + 6, m, 0, 0);
  return x.toISOString();
};
/** Honeycomb meets Tuesday, Wednesday and Thursday. */
const isSchoolDay = (d: string) => [2, 3, 4].includes(weekday(d));
/** The last N Honeycomb school days before today, oldest first. */
function pastSchoolDays(n: number): string[] {
  const out: string[] = [];
  let d = addDays(todayStr, -1);
  while (out.length < n) {
    if (isSchoolDay(d)) out.unshift(d);
    d = addDays(d, -1);
  }
  return out;
}

async function listUsers() {
  const all: Array<{ id: string; email?: string }> = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    all.push(...data.users);
    if (data.users.length < 200) break;
  }
  return all;
}

async function removeGallery(orgId: string) {
  const prefix = `${orgId}/gallery`;
  const { data: dirs } = await db.storage.from("school-gallery-files").list(prefix, { limit: 1000 });
  for (const dir of dirs ?? []) {
    const sub = `${prefix}/${dir.name}`;
    const { data: files } = await db.storage.from("school-gallery-files").list(sub, { limit: 1000 });
    const paths = (files ?? []).map((f) => `${sub}/${f.name}`);
    if (paths.length) await db.storage.from("school-gallery-files").remove(paths);
  }
}

async function main() {
  // ---------- org: drop an earlier Honeycomb, then rename Your School
  const earlier = check(await db.from("organizations").select("id").eq("slug", SLUG).maybeSingle(), "earlier org") as { id: string } | null;
  if (earlier) {
    await removeGallery(earlier.id);
    check(await db.from("organizations").delete().eq("id", earlier.id), "delete earlier org");
  }
  const org = check(await db.from("organizations").select("id").eq("slug", FROM_SLUG).maybeSingle(), "org") as { id: string } | null;
  if (!org) throw new Error("your-school org not found: run the two Your School seeds first (see the header).");
  const orgId = org.id;
  check(await db.from("organizations").update({ slug: SLUG, name: NAME }).eq("id", orgId), "rename org");
  check(
    await db
      .from("organization_settings")
      .update({
        branding: {
          colors: { ...HONEYCOMB_COTTAGE_SCHOOL_ADMIN_COLORS },
          logo: { src: HONEYCOMB_COTTAGE_SCHOOL_LOGO.src, alt: NAME, width: 112, height: 86 },
          typography: { headingFont: "", bodyFont: "" },
        },
      })
      .eq("organization_id", orgId),
    "branding",
  );

  // ---------- people: Honeycomb staff names and sign-in emails (all fictional)
  const users = await listUsers();
  for (const u of users.filter((x) => x.email?.endsWith(`@${EMAIL_DOMAIN}`))) await db.auth.admin.deleteUser(u.id);
  const people: Array<{ from: string; to: string; first: string; last: string }> = [
    { from: "sarah@your-school.test", to: `sarah@${EMAIL_DOMAIN}`, first: "Sarah", last: "Mitchell" },
    { from: "maya@your-school.test", to: `hannah@${EMAIL_DOMAIN}`, first: "Hannah", last: "Ellsworth" },
    { from: "morgan@your-school.test", to: `office@${EMAIL_DOMAIN}`, first: "Abigail", last: "Thorne" },
    { from: "jordan@your-school.test", to: `jordan@${EMAIL_DOMAIN}`, first: "Jordan", last: "Park" },
  ];
  const userIdByEmail: Record<string, string> = {};
  for (const p of people) {
    const u = users.find((x) => x.email?.toLowerCase() === p.from);
    if (!u) throw new Error(`${p.from} not found: run the base seed first.`);
    const { error } = await db.auth.admin.updateUserById(u.id, { email: p.to, email_confirm: true, user_metadata: { full_name: `${p.first} ${p.last}`, first_name: p.first } });
    if (error) throw error;
    userIdByEmail[p.to] = u.id;
  }
  const parentUserId = userIdByEmail[`sarah@${EMAIL_DOMAIN}`];
  const teacherUserId = userIdByEmail[`hannah@${EMAIL_DOMAIN}`];
  const adminUserId = userIdByEmail[`office@${EMAIL_DOMAIN}`];

  const staffRename: Array<[string, Record<string, string>]> = [
    ["maya@your-school.test", { first_name: "Hannah", last_name: "Ellsworth", email: `hannah@${EMAIL_DOMAIN}`, role_title: "Early Childhood Lead Teacher" }],
    ["priya.shah@your-school.test", { first_name: "Clara", last_name: "Whitfield", email: `clara@${EMAIL_DOMAIN}`, role_title: "Lower Grades Lead Teacher" }],
    ["ben.carter@your-school.test", { first_name: "Lucy", last_name: "Park", email: `lucy@${EMAIL_DOMAIN}`, role_title: "Teaching Assistant" }],
    ["morgan@your-school.test", { first_name: "Abigail", last_name: "Thorne", email: `office@${EMAIL_DOMAIN}`, role_title: "School Coordinator" }],
  ];
  for (const [from, patch] of staffRename) {
    check(await db.from("staff_members").update(patch).eq("organization_id", orgId).eq("email", from), `staff ${from}`);
  }
  const staff = check(await db.from("staff_members").select("id, email, first_name").eq("organization_id", orgId), "staff") as Array<{ id: string; email: string; first_name: string }>;
  const staffId = (first: string) => staff.find((s) => s.first_name === first)!.id;
  const hannahId = staffId("Hannah");
  const abigailId = staffId("Abigail");
  check(await db.from("guardians").update({ email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "sarah@your-school.test"), "sarah guardian");
  check(await db.from("guardians").update({ email: `jordan@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "jordan@your-school.test"), "jordan guardian");
  check(await db.from("families").update({ primary_email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("primary_email", "sarah@your-school.test"), "mitchell family");
  check(await db.from("families").update({ primary_email: `jordan@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("primary_email", "jordan@your-school.test"), "park family");
  check(await db.from("tuition_billing_accounts").update({ billing_email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("billing_email", "sarah@your-school.test"), "billing email");
  for (const [from, to] of [["Maya Rivera", "Hannah Ellsworth"], ["Priya Shah", "Clara Whitfield"]]) {
    check(await db.from("committee_members").update({ display_name: to }).eq("organization_id", orgId).eq("display_name", from), `committee member ${from}`);
  }
  check(await db.from("committee_members").update({ email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "sarah@your-school.test"), "committee sarah email");
  check(await db.from("committee_members").update({ email: `hannah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "maya@your-school.test"), "committee hannah email");
  check(await db.from("committee_members").update({ email: `clara@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "priya.shah@your-school.test"), "committee clara email");

  // ---------- classes: Early Childhood and Lower Grades
  const renames: Array<[string, string]> = [["Little Learners", "Early Childhood"], ["Lower School", "Lower Grades"], ["Explorers", "Lower Grades"]];
  for (const [from, to] of renames) {
    check(await db.from("programs").update({ name: to }).eq("organization_id", orgId).eq("name", from), `program ${from}`);
    check(await db.from("classrooms").update({ name: to }).eq("organization_id", orgId).eq("name", from), `classroom ${from}`);
  }
  const programs = check(await db.from("programs").select("id, name").eq("organization_id", orgId), "programs") as Array<{ id: string; name: string }>;
  const ec = programs.find((p) => p.name === "Early Childhood")!;
  const lower = programs.find((p) => p.name === "Lower Grades")!;
  check(await db.from("application_form_versions").update({ title: "Registration Questionnaire" }).eq("organization_id", orgId).eq("program_id", ec.id), "ec form");
  check(await db.from("application_form_versions").update({ title: "Registration Questionnaire: Lower Grades" }).eq("organization_id", orgId).eq("program_id", lower.id), "lower form");
  check(await db.from("enrollment_checklist_templates").update({ name: "Early Childhood enrollment" }).eq("organization_id", orgId).eq("program_id", ec.id), "ec template");
  check(await db.from("enrollment_checklist_templates").update({ name: "Lower Grades enrollment" }).eq("organization_id", orgId).eq("program_id", lower.id), "lower template");
  check(await db.from("enrollment_checklist_template_items").update({ label: "One-year commitment & six-week trial" }).eq("organization_id", orgId).eq("item_key", "agreement"), "agreement item");
  check(await db.from("enrollment_checklist_template_items").update({ label: "Registration & t-shirt fee" }).eq("organization_id", orgId).eq("item_key", "deposit"), "deposit item");
  check(await db.from("fee_definitions").update({ label: "Registration & t-shirt fee", amount_cents: 12500 }).eq("organization_id", orgId).eq("code", "enrollment_deposit"), "registration fee");

  // ---------- classrooms: Honeycomb's watercolor names (programs stay Early Childhood / Lower Grades)
  const classroomRenames: Array<[string, string]> = [["Early Childhood", "Snapdragon"], ["Lower Grades", "Lupine"]];
  for (const [from, to] of classroomRenames) {
    check(await db.from("classrooms").update({ name: to }).eq("organization_id", orgId).eq("name", from), `classroom ${to}`);
  }
  const lupine = check(await db.from("classrooms").select("id").eq("organization_id", orgId).eq("name", "Lupine").single(), "lupine") as { id: string };
  const newRooms = check(
    await db
      .from("classrooms")
      .insert([
        { organization_id: orgId, program_id: lower.id, name: "Sunflower", status: "open" },
        { organization_id: orgId, program_id: lower.id, name: "7th Grade", status: "open" },
      ])
      .select("id, name"),
    "new classrooms",
  ) as Array<{ id: string; name: string }>;
  const roomId = (name: string) => newRooms.find((r) => r.name === name)!.id;
  // Two more fictional lead teachers for the new rooms
  const newStaff = check(
    await db
      .from("staff_members")
      .insert([
        { organization_id: orgId, first_name: "Rose", last_name: "Hadley", email: `rose@${EMAIL_DOMAIN}`, role_title: "Fourth/Fifth Grade Lead Teacher" },
        { organization_id: orgId, first_name: "Naomi", last_name: "Carlisle", email: `naomi@${EMAIL_DOMAIN}`, role_title: "7th Grade Lead Teacher" },
      ])
      .select("id, first_name"),
    "new staff",
  ) as Array<{ id: string; first_name: string }>;
  check(
    await db.from("classroom_staff_assignments").insert([
      { organization_id: orgId, classroom_id: roomId("Sunflower"), staff_member_id: newStaff.find((s) => s.first_name === "Rose")!.id, role: "lead" },
      { organization_id: orgId, classroom_id: roomId("7th Grade"), staff_member_id: newStaff.find((s) => s.first_name === "Naomi")!.id, role: "lead" },
    ]),
    "new room leads",
  );
  // Every teacher gets a local sign-in and a teacher membership, signed in once, so Staff shows them as portal active
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const basePassword = "YourSchoolLocal2026!"; // the base seed's local-only test password
  for (const first of ["Clara", "Lucy", "Rose", "Naomi"]) {
    const row = check(await db.from("staff_members").select("id, email").eq("organization_id", orgId).eq("first_name", first).single(), `staff ${first}`) as { id: string; email: string };
    const { data: created, error } = await db.auth.admin.createUser({ email: row.email, password: basePassword, email_confirm: true });
    if (error || !created.user) throw error ?? new Error(`createUser ${row.email}`);
    check(await db.from("organization_memberships").insert({ organization_id: orgId, user_id: created.user.id, role: "teacher", status: "active" }), `membership ${first}`);
    check(await db.from("staff_members").update({ user_id: created.user.id }).eq("id", row.id), `link ${first}`);
    if (anonKey) {
      const client = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false }, realtime: { transport: ws as never } });
      await client.auth.signInWithPassword({ email: row.email, password: basePassword });
    }
  }
  // Move three Lupine children up: Sofia and Jack to Sunflower, Elena to 7th Grade
  const lupineKids = check(
    await db.from("enrollment_classrooms").select("id, enrollments!inner(students!inner(first_name))").eq("classroom_id", lupine.id),
    "lupine kids",
  ) as unknown as Array<{ id: string; enrollments: { students: { first_name: string } } }>;
  for (const k of lupineKids) {
    const first = k.enrollments.students.first_name;
    const to = first === "Sofia" || first === "Jack" ? "Sunflower" : first === "Elena" ? "7th Grade" : null;
    if (to) check(await db.from("enrollment_classrooms").update({ classroom_id: roomId(to) }).eq("id", k.id), `move ${first}`);
  }
  // Grades that match the rooms: kindergarten in Snapdragon, 4th/5th in Sunflower, 7th in 7th Grade
  const gradeFixes: Array<[string, string, string]> = [["Sofia", "4", "2016-05-11"], ["Jack", "5", "2015-10-02"], ["Elena", "7", "2013-08-21"]];
  for (const [first, grade, dob] of gradeFixes) {
    check(await db.from("students").update({ grade, date_of_birth: dob }).eq("organization_id", orgId).eq("first_name", first).neq("status", "prospect"), `grade ${first}`);
  }
  check(await db.from("students").update({ grade: "K" }).eq("organization_id", orgId).eq("grade", "k"), "kindergarten grade");

  // ---------- the 2026–2027 calendar (Honeycomb's own dates)
  check(await db.from("organization_events").delete().eq("organization_id", orgId), "clear events");
  type Ev = { title: string; date: string; type: string; time?: string; end?: string; desc?: string; location?: string };
  const calendar: Ev[] = [
    { title: "Parent Orientation", date: "2026-09-02", type: "community", time: "6:30 PM" },
    { title: "First Day · Sunflower Bridge", date: "2026-09-08", type: "academic", time: "9:00 AM", desc: "We welcome each child across the sunflower bridge into their class." },
    { title: "Michaelmas · Festival of Courage", date: "2026-09-24", type: "community", time: "9:00 AM" },
    { title: "Apple Picking Field Trip", date: "2026-10-08", type: "field_trip", time: "9:00 AM" },
    { title: "Fall Break", date: "2026-10-13", type: "no_school" },
    { title: "Treasuring Childhood · Parent Education #1", date: "2026-11-07", type: "community", time: "10:00 AM" },
    { title: "Martinmas · Festival of Charity", date: "2026-11-19", type: "community", time: "5:30 PM", desc: "Lantern walk at dusk." },
    { title: "Thanksgiving Break", date: "2026-11-24", type: "no_school" },
    { title: "Advent · Winter Faire", date: "2026-12-17", type: "community", time: "9:00 AM", end: "1:30 PM", location: "The cottage", desc: "The Festival of Light: class presentations, the Angel Room, a community meal and the Advent Spiral." },
    { title: "Winter Break", date: "2026-12-22", type: "no_school" },
    { title: "School resumes", date: "2027-01-05", type: "academic", time: "9:00 AM" },
    { title: "Candlemas · Festival of Hope & Love", date: "2027-02-11", type: "community", time: "9:00 AM" },
    { title: "Treasuring Childhood · Parent Education #2", date: "2027-03-13", type: "community", time: "10:00 AM" },
    { title: "Spring Festival · Renewal", date: "2027-03-25", type: "community", time: "9:00 AM" },
    { title: "Spring Field Trip", date: "2027-04-01", type: "field_trip", time: "9:00 AM" },
    { title: "Spring Break", date: "2027-04-06", type: "no_school" },
    { title: "May Day · Festival of Gratitude", date: "2027-05-06", type: "community", time: "9:00 AM" },
    { title: "Last Day · Field Day", date: "2027-05-27", type: "academic", time: "9:00 AM" },
    { title: "Yearbook Party", date: "2027-06-12", type: "community", time: "11:00 AM" },
  ];
  check(
    await db.from("organization_events").insert(
      calendar.map((e) => ({
        organization_id: orgId,
        title: e.title,
        event_date: e.date,
        is_all_day: !e.time,
        event_time: e.time ?? null,
        end_time: e.end ?? null,
        event_type: e.type,
        location: e.location ?? null,
        description: e.desc ?? null,
      })),
    ),
    "calendar",
  );

  // ---------- bulletin
  check(await db.from("school_bulletin_posts").delete().eq("organization_id", orgId), "clear bulletin");
  // created/updated match the publish time, so the admin list doesn't show the seed's run time
  const withTimes = (posts: Array<Record<string, unknown>>) => posts.map((p) => ({ ...p, created_at: p.published_at, updated_at: p.published_at }));
  check(
    await db.from("school_bulletin_posts").insert(withTimes([
      { organization_id: orgId, title: "Winter Faire is Thursday 🕯️", body: "Our Festival of Light is Thursday, December 17, 9:00–1:30: class presentations, the Angel Room, a community meal and the Advent Spiral. Families are warmly welcome.", status: "published", audiences: ["school_wide"], program_ids: [], published_at: at(addDays(todayStr, -1), "09:00"), expires_at: at("2026-12-18", "23:00"), created_by: abigailId },
      { organization_id: orgId, title: "Home Lesson folders", body: "Grades folders go home each Thursday for Friday to Monday. Please send them back on Tuesday.", status: "published", audiences: ["parents"], program_ids: [], published_at: at(addDays(todayStr, -3), "15:30"), created_by: abigailId },
      { organization_id: orgId, title: "Advent Spiral greens", body: "Teachers: evergreen boughs arrive Wednesday afternoon. Please set out the spiral before Thursday circle.", status: "published", audiences: ["teachers"], program_ids: [], published_at: at(addDays(todayStr, -2), "16:00"), created_by: abigailId },
    ])),
    "bulletin",
  );

  // ---------- photos: Honeycomb's own, shared by the teachers
  await removeGallery(orgId);
  check(await db.from("school_gallery_photos").delete().eq("organization_id", orgId), "clear photos");
  const days = pastSchoolDays(9);
  const photoDays: Array<[string, string[]]> = [
    [days[days.length - 1], ["winter-faire", "classes-header", "story", "schedule"]],
    [days[days.length - 2], ["martinmas", "about", "circle", "field-day"]],
    [days[days.length - 4], ["michaelmas", "spring-faire", "enroll-tile", "sunflower-bridge"]],
  ];
  const galleryIds: string[] = [];
  let photoIndex = 0;
  for (const [photoDate, files] of photoDays) {
    const batchId = crypto.randomUUID();
    for (const file of files) {
      const id = crypto.randomUUID();
      const bytes = await sharp(path.join(PHOTOS, `${file}.webp`)).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 84 }).toBuffer();
      const fileName = `${file}.jpg`;
      const storagePath = `${orgId}/gallery/${id}/${fileName}`;
      const { error } = await db.storage.from("school-gallery-files").upload(storagePath, bytes, { contentType: "image/jpeg", upsert: true });
      if (error) throw new Error(`upload ${storagePath}: ${error.message}`);
      check(
        await db.from("school_gallery_photos").insert({
          id,
          organization_id: orgId,
          photo_date: photoDate,
          storage_path: storagePath,
          file_name: fileName,
          mime_type: "image/jpeg",
          size_bytes: bytes.length,
          upload_batch_id: batchId,
          uploaded_by: photoIndex % 3 === 0 ? adminUserId : teacherUserId,
          created_at: at(photoDate, `13:${String(10 + photoIndex).padStart(2, "0")}`),
        }),
        "gallery photo",
      );
      galleryIds.push(id);
      photoIndex += 1;
    }
  }

  // ---------- newsletters: last week's Home Lesson & news (published), Winter Faire week (draft)
  check(await db.from("school_newsletter_editions").delete().eq("organization_id", orgId), "clear newsletters");
  const primary = HONEYCOMB_COTTAGE_SCHOOL_ADMIN_COLORS.accent;
  type Edition = ReturnType<typeof createSampleEdition>["editions"][number];
  const contentOf = (e: Edition) => ({
    layout: "storybook",
    sections: e.sections,
    storyBlocks: e.storyBlocks,
    teacherUpdates: e.teacherUpdates,
    events: e.events,
    reminders: e.reminders,
    photos: e.photos.map((p) => ({ ...p, src: "" })),
    coverGalleryPhotoId: e.coverGalleryPhotoId,
  });
  const setBlocks = (e: Edition, values: Record<string, string>) =>
    e.storyBlocks.forEach((b) => {
      if (values[b.kind] !== undefined) b.value = values[b.kind];
    });
  const lastWeek = days[days.length - 3]; // Tuesday of the week just ended
  const published = createSampleEdition(NAME, primary).editions[0];
  published.title = "Home Lesson & news: lanterns to evergreens";
  setBlocks(published, {
    welcome: "Dear families,\n\nThe days are short and the cottage is warm. Here's what we've been up to, and this week's Home Lesson.",
    learning: "form drawing, the times tables in movement, and the story of St. Lucia",
    moment: "Early Childhood rolled beeswax candles for the Winter Faire, and the Lower Grades practiced their Advent verses by lantern light.",
    next: "our Winter Faire on Thursday the 17th, and the Advent Spiral",
    family: "Home Lesson: cursive practice, two math sheets and this week's spelling words are in the folder. Please send it back Tuesday.",
  });
  published.events = [
    { id: createNewsletterId(), title: "Advent · Winter Faire", date: "2026-12-17", time: "9:00 AM", note: "Class presentations, the Angel Room and a community meal." },
    { id: createNewsletterId(), title: "Winter Break begins", date: "2026-12-22", time: "", note: "School resumes Tuesday, January 5." },
  ];
  published.photos = galleryIds.slice(0, 4).map((gid, i) => ({ id: createNewsletterId(), src: "", caption: ["The Advent Spiral in the snow", "Wet-on-wet painting", "Our seasonal table", "Moon drawing in the Lower Grades"][i], galleryPhotoId: gid }));
  published.coverGalleryPhotoId = galleryIds[0];
  published.teacherUpdates = {};
  const draft = createSampleEdition(NAME, primary).editions[0];
  draft.title = "Winter Faire week";
  setBlocks(draft, {
    welcome: "Dear families,\n\nOur Festival of Light is almost here. Thank you to everyone helping with the Angel Room and the community meal.",
    learning: "Advent verses, candle dipping and winter songs",
    next: "a restful Winter Break",
  });
  draft.events = [{ id: createNewsletterId(), title: "Advent · Winter Faire", date: "2026-12-17", time: "9:00 AM", note: "Families welcome." }];
  draft.photos = galleryIds.slice(4, 7).map((gid, i) => ({ id: createNewsletterId(), src: "", caption: ["Martinmas lanterns", "The seasonal table", "Circle time"][i], galleryPhotoId: gid }));
  draft.coverGalleryPhotoId = galleryIds[4];
  check(
    await db.from("school_newsletter_editions").insert([
      { organization_id: orgId, title: published.title, week: lastWeek, week_end: addDays(lastWeek, 2), status: "published", published_at: at(addDays(lastWeek, 2), "13:30"), content: contentOf(published), created_by: abigailId },
      { organization_id: orgId, title: draft.title, week: addDays(lastWeek, 7), week_end: addDays(lastWeek, 9), status: "draft", content: contentOf(draft), created_by: abigailId },
    ]),
    "newsletters",
  );

  // ---------- committees: the parent volunteers (the "hands")
  const committees = check(await db.from("committees").select("id, name").eq("organization_id", orgId), "committees") as Array<{ id: string; name: string }>;
  const committeeId = (name: string) => committees.find((c) => c.name === name)!.id;
  const festivalId = committeeId("Garden Crew");
  check(await db.from("committees").update({ name: "Festival Committee", description: "Prepares our seasonal festivals: Michaelmas, Martinmas, the Winter Faire, Candlemas, the Spring Festival and May Day." }).eq("id", festivalId), "festival committee");
  check(await db.from("committees").update({ name: "Play Yard & Garden", description: "Cares for the play yard, the garden beds and the animals through the year." }).eq("id", committeeId("Family Events Committee")), "garden committee");
  check(await db.from("committees").update({ name: "Yearbook Committee", description: "Gathers photos from every class and puts together the May yearbook." }).eq("id", committeeId("Fundraising Committee")), "yearbook committee");
  const festivalMembers = check(await db.from("committee_members").select("id, display_name").eq("committee_id", festivalId), "festival members") as Array<{ id: string; display_name: string }>;
  const member = (n: string) => festivalMembers.find((m) => m.display_name === n)!.id;
  check(await db.from("committee_tasks").delete().eq("committee_id", festivalId), "clear tasks");
  check(
    await db.from("committee_tasks").insert([
      { committee_id: festivalId, title: "Gather evergreen boughs for the Advent Spiral", group_key: "general", status: "done", assignee_member_id: member("Luis Garcia"), due_date: addDays(todayStr, -2), sort_order: 0 },
      { committee_id: festivalId, title: "Stock the Angel Room with handmade gifts", group_key: "general", status: "in_progress", assignee_member_id: member("Lily Chen"), due_date: "2026-12-16", sort_order: 1 },
      { committee_id: festivalId, title: "Plan the Winter Faire community meal", group_key: "general", status: "claimed", assignee_member_id: member("Sarah Mitchell"), due_date: "2026-12-15", sort_order: 2 },
      { committee_id: festivalId, title: "Fold paper stars for the Angel Room", group_key: "general", status: "open", due_date: "2026-12-15", sort_order: 3 },
      { committee_id: festivalId, title: "Bake two loaves for the community meal", group_key: "general", status: "open", due_date: "2026-12-16", sort_order: 4 },
      { committee_id: festivalId, title: "Help Early Childhood dip beeswax candles", group_key: "general", status: "open", due_date: "2026-12-16", sort_order: 5 },
      { committee_id: festivalId, title: "Beeswax for Candlemas candle dipping", group_key: "general", status: "open", due_date: "2027-02-01", sort_order: 6 },
    ]),
    "festival tasks",
  );
  check(await db.from("committee_events").delete().eq("committee_id", festivalId), "clear committee events");
  check(
    await db.from("committee_events").insert([
      { committee_id: festivalId, title: "Winter Faire set-up", event_date: "2026-12-16", event_time: "2:00 PM", event_type: "service", location: "The cottage" },
      { committee_id: festivalId, title: "Festival Committee check-in", event_date: "2027-01-12", event_time: "7:00 PM", event_type: "meeting", location: "Video call" },
    ]),
    "committee events",
  );
  check(await db.from("committee_messages").delete().eq("committee_id", festivalId), "clear committee messages");
  check(
    await db.from("committee_messages").insert([
      { committee_id: festivalId, sender_member_id: member("Lily Chen"), body: "Twelve felted gnomes and a basket of beeswax candles are ready for the Angel Room!", created_at: at(addDays(todayStr, -3), "10:12") },
      { committee_id: festivalId, sender_member_id: member("Hannah Ellsworth"), body: "The children would love to help lay the spiral on Wednesday afternoon.", created_at: at(addDays(todayStr, -3), "13:40") },
      { committee_id: festivalId, sender_member_id: member("Sarah Mitchell"), body: "I'll bring soup and bread for the community meal. Who can make a second pot?", created_at: at(addDays(todayStr, -1), "19:05") },
    ]),
    "committee messages",
  );
  check(await db.from("committee_join_requests").update({ note: "Happy to help in the Angel Room at the Winter Faire!" }).eq("organization_id", orgId), "join request");

  // ---------- classroom signups and forms
  const signups = check(await db.from("classroom_signups").select("id, title, config").eq("organization_id", orgId), "signups") as Array<{ id: string; title: string; config: Record<string, unknown> }>;
  for (const s of signups) {
    const config = { ...s.config, audienceClassroomNames: ["Snapdragon"] };
    if (s.title.startsWith("Reading buddies")) {
      // Honeycomb meets Tuesday to Thursday and breaks for winter on December 22.
      const slot = (id: string, date: string, label: string) => ({ id, date, label, startTime: "10:15", endTime: "11:00", capacity: 2 });
      const slots = [
        slot("slot-0-a", "2026-12-15", "Tuesday, Dec 15"),
        slot("slot-0-b", "2026-12-16", "Wednesday, Dec 16"),
        slot("slot-1-a", "2027-01-05", "Tuesday, Jan 5"),
        slot("slot-1-b", "2027-01-06", "Wednesday, Jan 6"),
        slot("slot-2-a", "2027-01-12", "Tuesday, Jan 12"),
        slot("slot-2-b", "2027-01-13", "Wednesday, Jan 13"),
      ];
      check(await db.from("classroom_signups").update({ title: "Nourishing meal helpers", description: "Join us in the kitchen to help the children prepare our whole-foods snack. Bring an apron!", response_deadline: at("2027-01-11", "23:59"), config: { ...config, slots } }).eq("id", s.id), "meal signup");
      check(await db.from("classroom_signup_responses").update({ note: "Emma would love to knead the bread with me!" }).eq("signup_id", s.id).not("note", "is", null), "meal note");
    } else {
      const roles = [
        { id: "role-setup", name: "Advent Spiral set-up", description: "Lay the evergreens and candles (Wednesday, 2:00 PM).", quantityNeeded: 3 },
        { id: "role-snacks", name: "Community meal", description: "Bring a soup or bread to share and help serve.", quantityNeeded: 4 },
        { id: "role-photos", name: "Angel Room helper", description: "Help the children choose a gift for their families.", quantityNeeded: 2 },
        { id: "role-cleanup", name: "Clean-up crew", description: "Stay 20 minutes after to tidy the cottage.", quantityNeeded: 2 },
      ];
      check(await db.from("classroom_signups").update({ title: "Winter Faire helpers", description: "Our Winter Faire is Thursday, December 17. Pick a way to help!", response_deadline: at("2026-12-15", "23:59"), config: { ...config, roles } }).eq("id", s.id), "faire signup");
      check(await db.from("classroom_signup_responses").update({ note: "I'll bring a pot of squash soup." }).eq("signup_id", s.id).not("note", "is", null), "faire note");
    }
  }
  const formUpdates: Array<[string, Record<string, unknown>]> = [
    ["Field trip permission slip — Botanical garden", { title: "Spring Field Trip permission slip", description: "Our Spring Field Trip is Thursday, April 1, 9:00 AM–1:30 PM. Please sign so your child can come along.", due_date: "2027-03-25" }],
    ["Family Handbook 2026–27", { title: "Honeycomb Family Handbook 2026–27", description: "Our rhythm, the Home Lesson, festivals, tuition and the parent volunteer hours. Please read and sign." }],
  ];
  for (const [title, patch] of formUpdates) check(await db.from("teacher_parent_forms").update(patch).eq("organization_id", orgId).eq("title", title), `form ${title}`);
  const forms = check(await db.from("teacher_parent_forms").select("id, config").eq("organization_id", orgId), "forms") as Array<{ id: string; config: Record<string, unknown> | null }>;
  const roomName: Record<string, string> = { "Little Learners": "Snapdragon", Explorers: "Lupine", "Early Childhood": "Snapdragon", "Lower Grades": "Lupine" };
  for (const f of forms) {
    const names = f.config?.classroomNames;
    if (Array.isArray(names)) {
      check(await db.from("teacher_parent_forms").update({ config: { ...f.config, classroomNames: names.map((n: string) => roomName[n] ?? n) } }).eq("id", f.id), "form classrooms");
    }
  }

  // ---------- messages: Honeycomb threads (rebuilt)
  check(await db.from("message_threads").delete().eq("organization_id", orgId), "clear threads");
  const guardians = check(await db.from("guardians").select("id, family_id, first_name, last_name, user_id").eq("organization_id", orgId), "guardians") as Array<{ id: string; family_id: string; first_name: string; last_name: string; user_id: string | null }>;
  const guardian = (last: string) => guardians.find((x) => x.last_name === last && x.user_id)!;
  const sarah = guardian("Mitchell");
  const lily = guardian("Chen");
  const raj = guardian("Patel");
  type P = { kind: "guardian"; guardianId: string } | { kind: "staff_member"; staffMemberId: string } | { kind: "school_office" };
  type M = { from: "guardian" | "staff" | "office"; body: string; at: string; guardianId?: string; userId: string; staffId?: string };
  async function thread(subject: string, participants: P[], msgs: M[]) {
    const last = msgs[msgs.length - 1].at;
    const t = check(await db.from("message_threads").insert({ organization_id: orgId, subject, participant_signature: buildParticipantSignature(participants as never), last_message_at: last, program_id: null }).select("id").single(), "thread") as { id: string };
    check(
      await db.from("message_thread_participants").insert(
        participants.map((p) =>
          p.kind === "guardian"
            ? { thread_id: t.id, organization_id: orgId, participant_kind: "guardian", guardian_id: p.guardianId }
            : p.kind === "staff_member"
              ? { thread_id: t.id, organization_id: orgId, participant_kind: "staff_member", staff_member_id: p.staffMemberId }
              : { thread_id: t.id, organization_id: orgId, participant_kind: "school_office" },
        ),
      ),
      "participants",
    );
    check(
      await db.from("portal_messages").insert(
        msgs.map((m) => ({
          thread_id: t.id,
          organization_id: orgId,
          body: m.body,
          created_at: m.at,
          sender_user_id: m.userId,
          sender_kind: m.from === "guardian" ? "guardian" : m.from === "office" ? "org_admin" : "staff_member",
          sender_guardian_id: m.from === "guardian" ? m.guardianId : null,
          sender_staff_member_id: m.from === "staff" ? m.staffId : null,
        })),
      ),
      "messages",
    );
  }
  const thu = days[days.length - 1];
  const wed = days[days.length - 2];
  const fri = addDays(thu, 1);
  const office: P = { kind: "school_office" };
  const hannah: P = { kind: "staff_member", staffMemberId: hannahId };
  await thread("Emma's week", [{ kind: "guardian", guardianId: sarah.id }, hannah], [
    { from: "staff", staffId: hannahId, userId: teacherUserId, body: "Emma painted the loveliest sunflower in wet-on-wet today 🌻 It's drying on the seasonal table for pick-up.", at: at(wed, "13:05") },
    { from: "guardian", guardianId: sarah.id, userId: parentUserId, body: "She told us all about it at dinner! Thank you for sharing.", at: at(wed, "18:48") },
    { from: "staff", staffId: hannahId, userId: teacherUserId, body: "A reminder that the Winter Faire is Thursday: Early Childhood sings at 9:30 in the cottage.", at: at(todayStr, "08:32") },
  ]);
  await thread("January tuition", [{ kind: "guardian", guardianId: sarah.id }, office], [
    { from: "guardian", guardianId: sarah.id, userId: parentUserId, body: "Does autopay still take the $320 on January 1st over Winter Break?", at: at(thu, "20:15") },
    { from: "office", userId: adminUserId, body: "Yes: tuition is nine equal payments, September to May, so January 1st comes out as usual. Every receipt is in Billing for your UFA reimbursement.", at: at(fri, "08:40") },
  ]);
  await thread("Winter Faire soup", [{ kind: "guardian", guardianId: lily.id }, office], [
    { from: "guardian", guardianId: lily.id, userId: lily.user_id!, body: "Could I drop off two pots of soup Wednesday afternoon for the community meal?", at: at(fri, "18:20") },
    { from: "office", userId: adminUserId, body: "Wonderful, thank you Lily! The kitchen is open from 1:30 on Wednesday.", at: at(fri, "18:42") },
  ]);
  await thread("Pick-up Thursday", [{ kind: "guardian", guardianId: raj.id }, office], [
    { from: "guardian", guardianId: raj.id, userId: raj.user_id!, body: "Noah's grandpa will pick him up after the Faire on Thursday. He's already on our pick-up list.", at: at(todayStr, "07:05") },
  ]);
  await thread("Ava's inhaler refill", [{ kind: "guardian", guardianId: lily.id }, hannah], [
    { from: "staff", staffId: hannahId, userId: teacherUserId, body: "Ava's inhaler is getting low. Could you send a refill on Tuesday?", at: at(wed, "12:50") },
    { from: "guardian", guardianId: lily.id, userId: lily.user_id!, body: "Thanks for the heads up! It'll be in her bag on Tuesday.", at: at(wed, "17:22") },
  ]);
  await thread("Noah's lantern song", [{ kind: "guardian", guardianId: raj.id }, hannah], [
    { from: "guardian", guardianId: raj.id, userId: raj.user_id!, body: "Noah has been singing the lantern song every night since Martinmas!", at: at(thu, "19:40") },
    { from: "staff", staffId: hannahId, userId: teacherUserId, body: "That makes my day. He sings it at circle too.", at: at(fri, "07:55") },
  ]);
  await thread("Treasuring Childhood in March", [hannah, office], [
    { from: "staff", staffId: hannahId, userId: teacherUserId, body: "Could I lead the Early Childhood part of the March 13 Treasuring Childhood evening?", at: at(wed, "14:10") },
    { from: "office", userId: adminUserId, body: "Yes, please! I'll put it on the calendar.", at: at(wed, "14:35") },
  ]);

  // ---------- tuition: $320 a month on the 1st, September through May
  check(await db.from("tuition_rate_plans").update({ amount_cents: 288000 }).eq("organization_id", orgId), "rate plans");
  check(await db.from("tuition_rate_plans").update({ name: "Early Childhood 2026–27" }).eq("organization_id", orgId).eq("program_id", ec.id), "ec rate plan");
  check(await db.from("tuition_rate_plans").update({ name: "Lower Grades 2026–27" }).eq("organization_id", orgId).eq("program_id", lower.id), "lower rate plan");
  check(await db.from("tuition_payment_plans").update({ name: "9 monthly payments", installment_count: 9, installment_amount_cents: 32000, billing_day_of_month: 1 }).eq("organization_id", orgId), "payment plans");
  // Rebuild every family's schedule as nine installments on the 1st (Sep–May), paid through today,
  // with one payment row per paid installment so Billing and Transactions agree.
  const oldCharges = check(await db.from("tuition_charges").select("id, status, assignment_id, family_id, guardian_id, label, due_date, charge_type").eq("organization_id", orgId), "charges") as Array<{ id: string; status: string; assignment_id: string; family_id: string; guardian_id: string; label: string; due_date: string; charge_type: string }>;
  const oldPayments = check(await db.from("application_payments").select("family_id, payer_user_id, payment_method_type").eq("organization_id", orgId).eq("payment_type", "tuition"), "old payments") as Array<{ family_id: string; payer_user_id: string | null; payment_method_type: string }>;
  const payerOf = new Map(oldPayments.map((p) => [p.family_id, p]));
  const overdueAssignments = new Set(oldCharges.filter((c) => c.status === "overdue").map((c) => c.assignment_id));
  const assignments = [...new Map(oldCharges.filter((c) => c.charge_type === "tuition").map((c) => [c.assignment_id, c])).values()];
  check(await db.from("application_payments").delete().eq("organization_id", orgId).eq("payment_type", "tuition"), "drop tuition payments");
  check(await db.from("tuition_charges").delete().eq("organization_id", orgId), "drop charges");
  const installments = ["2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01", "2027-01-01", "2027-02-01", "2027-03-01", "2027-04-01", "2027-05-01"];
  const tuitionPayments: Array<Record<string, unknown>> = [];
  for (const [ai, a] of assignments.entries()) {
    const rows = installments.map((due, i) => {
      const past = due <= todayStr;
      const status = !past ? "scheduled" : overdueAssignments.has(a.assignment_id) && due === "2026-11-01" ? "overdue" : "paid";
      const paidAt = at(due, "09:00");
      return {
        organization_id: orgId,
        assignment_id: a.assignment_id,
        family_id: a.family_id,
        guardian_id: a.guardian_id,
        label: a.label,
        base_amount_cents: 32000,
        amount_cents: 32000,
        paid_cents: status === "paid" ? 32000 : 0,
        due_date: due,
        status,
        charge_type: "tuition",
        installment_number: i + 1,
        sent_at: past ? at(addDays(due, -7), "09:00") : null,
        paid_at: status === "paid" ? paidAt : null,
      };
    });
    const inserted = check(await db.from("tuition_charges").insert(rows).select("id, due_date, status, paid_at"), "installments") as Array<{ id: string; due_date: string; status: string; paid_at: string | null }>;
    const payer = payerOf.get(a.family_id);
    const method = payer?.payment_method_type ?? (ai % 2 === 0 ? "card" : "us_bank_account");
    for (const c of inserted.filter((x) => x.status === "paid")) {
      tuitionPayments.push({
        organization_id: orgId,
        family_id: a.family_id,
        payer_user_id: payer?.payer_user_id ?? null,
        tuition_charge_id: c.id,
        payment_type: "tuition",
        label: a.label,
        amount_cents: 32000,
        amount_applied_cents: 32000,
        charged_amount_cents: 32000,
        processing_fee_cents: method === "card" ? 958 : 256,
        payment_method_type: method,
        status: "succeeded",
        stripe_payment_intent_id: `pi_honeycomb_${ai}_${c.due_date}`,
        created_at: c.paid_at,
        paid_at: c.paid_at,
      });
    }
  }
  check(await db.from("application_payments").insert(tuitionPayments), "tuition payments");
  check(await db.from("application_payments").update({ label: "Registration & t-shirt fee", amount_cents: 12500, charged_amount_cents: 12500 }).eq("organization_id", orgId).eq("payment_type", "enrollment_checklist"), "registration payment");
  check(await db.from("application_payments").update({ label: "Registration & t-shirt fee", amount_cents: 12500, charged_amount_cents: 12500, processing_fee_cents: 393 }).eq("organization_id", orgId).eq("payment_type", "application_fee"), "app fee payments");

  // ---------- Tuesday–Thursday only: attendance and staff hours on Honeycomb's school days
  const { data: att } = await db.from("student_attendance_records").select("id, attendance_date").eq("organization_id", orgId);
  const offDays = (att ?? []).filter((r) => !isSchoolDay(r.attendance_date as string)).map((r) => r.id as string);
  for (let i = 0; i < offDays.length; i += 200) check(await db.from("student_attendance_records").delete().in("id", offDays.slice(i, i + 200)), "off-day attendance");
  // Honeycomb's day: drop-off 8:45–9:00, pick-up 1:15–1:30
  const { data: attTimes } = await db.from("student_attendance_records").select("id, attendance_date, present_at, picked_up_at").eq("organization_id", orgId);
  const shift = (d: string, base: string, prev: string | null) => (prev ? at(d, `${base.slice(0, 3)}${String(Number(base.slice(3)) + (new Date(prev).getUTCMinutes() % 15)).padStart(2, "0")}`) : null);
  for (const r of attTimes ?? []) {
    const d = r.attendance_date as string;
    check(await db.from("student_attendance_records").update({ present_at: shift(d, "08:45", r.present_at as string | null), picked_up_at: shift(d, "13:15", r.picked_up_at as string | null) }).eq("id", r.id as string), "attendance times");
  }
  const { data: hrs } = await db.from("staff_work_time_entries").select("id, work_date").eq("organization_id", orgId);
  const offHours = (hrs ?? []).filter((r) => !isSchoolDay(r.work_date as string)).map((r) => r.id as string);
  for (let i = 0; i < offHours.length; i += 200) check(await db.from("staff_work_time_entries").delete().in("id", offHours.slice(i, i + 200)), "off-day hours");
  // Teachers' hours: in by about 8:15, out by about 2:00 (school runs 9:00–1:30)
  const { data: hrsLeft } = await db.from("staff_work_time_entries").select("id, work_date, clock_in_at, clock_out_at").eq("organization_id", orgId);
  for (const r of hrsLeft ?? []) {
    const d = r.work_date as string;
    const jitter = new Date(r.clock_in_at as string).getUTCMinutes() % 10;
    check(
      await db
        .from("staff_work_time_entries")
        .update({ clock_in_at: at(d, `08:${String(10 + jitter).padStart(2, "0")}`), clock_out_at: r.clock_out_at ? at(d, `14:${String(jitter * 2).padStart(2, "0")}`) : null })
        .eq("id", r.id as string),
      "hours times",
    );
  }
  check(await db.from("staff_hours_adjustment_requests").update({ note: "Forgot to clock out after setting up the seasonal table. I left at 2:15.", work_date: wed }).eq("organization_id", orgId), "adjustment");

  // ---------- admissions: questionnaires across the classes; family meetings, not campus tours
  check(await db.from("admissions_scheduled_visits").delete().eq("organization_id", orgId).eq("action_type", "schedule_campus_tour"), "drop tours");
  const prospects = check(await db.from("students").select("id, first_name, last_name").eq("organization_id", orgId).eq("status", "prospect"), "prospects") as Array<{ id: string; first_name: string; last_name: string }>;
  const moveToLower = ["Brooks", "Silva"];
  for (const s of prospects.filter((p) => moveToLower.includes(p.last_name))) {
    check(await db.from("students").update({ grade: "2", date_of_birth: "2019-02-14" }).eq("id", s.id), "prospect grade");
    check(await db.from("applications").update({ program_id: lower.id }).eq("student_id", s.id), "prospect program");
  }

  console.log(`Seeded ${NAME} (${SLUG}) on ${url}: org ${orgId}, ${galleryIds.length} photos, ${calendar.length} calendar dates.`);
  console.log(`Sign in: sarah@${EMAIL_DOMAIN} (parent), hannah@${EMAIL_DOMAIN} (teacher), office@${EMAIL_DOMAIN} (admin), base seed password.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
