/**
 * LOCAL ONLY: turns the fictional "Your School" seed into Micah's Mission School, so the real mobile app
 * can be screenshotted for Micah's product tour (/demo/micahs-mission-tour, walkthroughs/micahs-mission-tour.ts).
 * Families, staff and messages stay fictional (no real student, family or staff member appears); the programs,
 * hours, semester tuition, chapel, fundraisers and photos are Micah's own, from their public website. Their site
 * gives no year for its events, so the 2026–27 dates below are SAMPLE dates, to confirm with the school.
 * Never run against a hosted project: it refuses any NEXT_PUBLIC_SUPABASE_URL that isn't 127.0.0.1 / localhost.
 *
 * Run from the repo root, with local Supabase up and `.env.e2e.local` pointing at it:
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-your-school-marketing-local.ts
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-your-school-features-local.ts
 *   npx tsx --tsconfig tsconfig.json --require ./src/test/integration/mock-server-only.cjs scripts/seed-micahs-mission-showcase-local.ts
 *
 * It renames the `your-school` org to `micahs-mission-school` (an earlier Micah's org is deleted first), so rerun
 * all three to start over. Sign-in emails move to @micahs-mission.test, with the base seed's local password:
 *   Parent:  sarah@micahs-mission.test   (Sarah Mitchell; Emma in the Private Microschool, Liam in Hybrid Homeschool)
 *   Teacher: grace@micahs-mission.test   (Grace Holloway, Private Microschool lead teacher)
 *   Admin:   office@micahs-mission.test  (Leah Simmons, office manager)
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
import { MICAH_MISSION_ADMIN_COLORS, MICAH_MISSION_ADMIN_LOGO } from "@/data/school-demos/micahmission-admin-demo";

const FROM_SLUG = "your-school";
const SLUG = "micahs-mission-school";
const NAME = "Micah's Mission School";
const TZ = "America/Chicago"; // Vicksburg is Central time, like the base seeds
const EMAIL_DOMAIN = "micahs-mission.test";
const PHOTOS = path.join(process.cwd(), "public/images/demo/micahsmissionschool/photos");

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
/** Central wall time → ISO (fixed −6h, fine Nov–Mar). */
const at = (d: string, hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCHours(h + 6, m, 0, 0);
  return x.toISOString();
};
/** Micah's is open Monday to Friday, 7:45 to 4:00. */
const isSchoolDay = (d: string) => [1, 2, 3, 4, 5].includes(weekday(d));
/** The last N school days before today, oldest first. */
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
  // ---------- org: drop an earlier Micah's, then rename Your School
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
          colors: { ...MICAH_MISSION_ADMIN_COLORS },
          logo: { src: MICAH_MISSION_ADMIN_LOGO.src, alt: NAME, width: 112, height: 86 },
          typography: { headingFont: "", bodyFont: "" },
        },
      })
      .eq("organization_id", orgId),
    "branding",
  );

  // ---------- people: fictional staff names and sign-in emails
  const users = await listUsers();
  for (const u of users.filter((x) => x.email?.endsWith(`@${EMAIL_DOMAIN}`))) await db.auth.admin.deleteUser(u.id);
  const people: Array<{ from: string; to: string; first: string; last: string }> = [
    { from: "sarah@your-school.test", to: `sarah@${EMAIL_DOMAIN}`, first: "Sarah", last: "Mitchell" },
    { from: "maya@your-school.test", to: `grace@${EMAIL_DOMAIN}`, first: "Grace", last: "Holloway" },
    { from: "morgan@your-school.test", to: `office@${EMAIL_DOMAIN}`, first: "Leah", last: "Simmons" },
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
  const teacherUserId = userIdByEmail[`grace@${EMAIL_DOMAIN}`];
  const adminUserId = userIdByEmail[`office@${EMAIL_DOMAIN}`];

  const staffRename: Array<[string, Record<string, string>]> = [
    ["maya@your-school.test", { first_name: "Grace", last_name: "Holloway", email: `grace@${EMAIL_DOMAIN}`, role_title: "Lead Teacher, Private Microschool" }],
    ["priya.shah@your-school.test", { first_name: "Monica", last_name: "Tate", email: `monica@${EMAIL_DOMAIN}`, role_title: "Hybrid Homeschool Teacher" }],
    ["ben.carter@your-school.test", { first_name: "Caleb", last_name: "Ross", email: `caleb@${EMAIL_DOMAIN}`, role_title: "Reading & Dyslexia Tutor" }],
    ["morgan@your-school.test", { first_name: "Leah", last_name: "Simmons", email: `office@${EMAIL_DOMAIN}`, role_title: "Office Manager" }],
  ];
  for (const [from, patch] of staffRename) {
    check(await db.from("staff_members").update(patch).eq("organization_id", orgId).eq("email", from), `staff ${from}`);
  }
  const staff = check(await db.from("staff_members").select("id, email, first_name").eq("organization_id", orgId), "staff") as Array<{ id: string; email: string; first_name: string }>;
  const staffId = (first: string) => staff.find((s) => s.first_name === first)!.id;
  const graceId = staffId("Grace");
  const leahId = staffId("Leah");
  check(await db.from("guardians").update({ email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "sarah@your-school.test"), "sarah guardian");
  check(await db.from("guardians").update({ email: `jordan@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "jordan@your-school.test"), "jordan guardian");
  check(await db.from("families").update({ primary_email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("primary_email", "sarah@your-school.test"), "mitchell family");
  check(await db.from("families").update({ primary_email: `jordan@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("primary_email", "jordan@your-school.test"), "park family");
  check(await db.from("tuition_billing_accounts").update({ billing_email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("billing_email", "sarah@your-school.test"), "billing email");
  for (const [from, to] of [["Maya Rivera", "Grace Holloway"], ["Priya Shah", "Monica Tate"]]) {
    check(await db.from("committee_members").update({ display_name: to }).eq("organization_id", orgId).eq("display_name", from), `committee member ${from}`);
  }
  check(await db.from("committee_members").update({ email: `sarah@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "sarah@your-school.test"), "committee sarah email");
  check(await db.from("committee_members").update({ email: `grace@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "maya@your-school.test"), "committee grace email");
  check(await db.from("committee_members").update({ email: `monica@${EMAIL_DOMAIN}` }).eq("organization_id", orgId).eq("email", "priya.shah@your-school.test"), "committee monica email");

  // ---------- programs and classrooms: Private Microschool and Hybrid Homeschool
  check(await db.from("programs").update({ name: "Private Microschool" }).eq("organization_id", orgId).eq("name", "Little Learners"), "microschool program");
  check(await db.from("programs").update({ name: "Hybrid Homeschool" }).eq("organization_id", orgId).eq("name", "Lower School"), "hybrid program");
  check(await db.from("classrooms").update({ name: "Microschool" }).eq("organization_id", orgId).eq("name", "Little Learners"), "microschool room");
  check(await db.from("classrooms").update({ name: "Hybrid Learners" }).eq("organization_id", orgId).eq("name", "Explorers"), "hybrid room");
  const programs = check(await db.from("programs").select("id, name").eq("organization_id", orgId), "programs") as Array<{ id: string; name: string }>;
  const micro = programs.find((p) => p.name === "Private Microschool")!;
  const hybrid = programs.find((p) => p.name === "Hybrid Homeschool")!;
  check(await db.from("application_form_versions").update({ title: "Apply: Private Microschool" }).eq("organization_id", orgId).eq("program_id", micro.id), "micro form");
  check(await db.from("application_form_versions").update({ title: "Apply: Hybrid Homeschool" }).eq("organization_id", orgId).eq("program_id", hybrid.id), "hybrid form");
  check(await db.from("enrollment_checklist_templates").update({ name: "Private Microschool enrollment" }).eq("organization_id", orgId).eq("program_id", micro.id), "micro template");
  check(await db.from("enrollment_checklist_templates").update({ name: "Hybrid Homeschool enrollment" }).eq("organization_id", orgId).eq("program_id", hybrid.id), "hybrid template");
  check(await db.from("enrollment_checklist_template_items").update({ label: "Enrollment agreement" }).eq("organization_id", orgId).eq("item_key", "agreement"), "agreement item");
  // Their site publishes no registration fee: the generic $150, to confirm with the school.
  check(await db.from("enrollment_checklist_template_items").update({ label: "Registration fee" }).eq("organization_id", orgId).eq("item_key", "deposit"), "deposit item");
  check(await db.from("fee_definitions").update({ label: "Registration fee", amount_cents: 15000 }).eq("organization_id", orgId).eq("code", "enrollment_deposit"), "registration fee");
  // K–12: the Hybrid Homeschool learners are middle and high schoolers
  const gradeFixes: Array<[string, string, string]> = [
    ["Liam", "7", "2013-09-03"],
    ["Nora", "6", "2014-02-20"],
    ["Sofia", "8", "2012-05-11"],
    ["Jack", "9", "2011-10-02"],
    ["Elena", "6", "2014-08-21"],
  ];
  for (const [first, grade, dob] of gradeFixes) {
    check(await db.from("students").update({ grade, date_of_birth: dob }).eq("organization_id", orgId).eq("first_name", first).neq("status", "prospect"), `grade ${first}`);
  }
  check(await db.from("students").update({ grade: "K" }).eq("organization_id", orgId).eq("grade", "k"), "kindergarten grade");
  // Every teacher gets a local sign-in and a teacher membership, signed in once, so Staff shows them as portal active
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const basePassword = "YourSchoolLocal2026!"; // the base seed's local-only test password
  for (const first of ["Monica", "Caleb"]) {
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

  // ---------- the 2026–27 calendar. SAMPLE DATES: their site lists events without a year; confirm with the school.
  check(await db.from("organization_events").delete().eq("organization_id", orgId), "clear events");
  type Ev = { title: string; date: string; type: string; time?: string; end?: string; desc?: string; location?: string };
  const chapel = (date: string): Ev => ({ title: "Chapel", date, type: "community", time: "8:15 AM", end: "8:45 AM", location: "The chapel", desc: "Worship, a verse and our word for the week." });
  const calendar: Ev[] = [
    { title: "Fall semester begins", date: "2026-08-10", type: "academic", time: "7:45 AM" },
    { title: "Labor Day: no school", date: "2026-09-07", type: "no_school" },
    { title: "Sponsor-a-Student Month", date: "2026-10-01", type: "community", desc: "All October, every gift helps sponsor a student's school days." },
    { title: "Fall Break", date: "2026-10-12", type: "no_school" },
    { title: "Thanksgiving Break", date: "2026-11-25", type: "no_school" },
    chapel("2026-12-09"),
    chapel("2026-12-16"),
    { title: "Christmas Program", date: "2026-12-18", type: "community", time: "10:00 AM", end: "11:30 AM", location: "The chapel", desc: "Our students sing, read the Christmas story and share their word for the year. Families are welcome. Last day of the Fall semester." },
    { title: "Christmas Break", date: "2026-12-21", type: "no_school" },
    { title: "Spring semester begins", date: "2027-01-05", type: "academic", time: "7:45 AM" },
    chapel("2027-01-06"),
    chapel("2027-01-13"),
    { title: "Peer socialization session", date: "2027-01-13", type: "academic", time: "1:00 PM", location: "Micah's, 900 Crawford St" },
    { title: "Martin Luther King Jr. Day: no school", date: "2027-01-18", type: "no_school" },
    chapel("2027-01-20"),
    { title: "Field trip: Vicksburg National Military Park", date: "2027-02-11", type: "field_trip", time: "9:00 AM" },
    { title: "Spring Break", date: "2027-03-15", type: "no_school" },
    { title: "Good Friday: no school", date: "2027-03-26", type: "no_school" },
    { title: "Last day of Spring semester", date: "2027-05-21", type: "academic", time: "7:45 AM" },
    { title: "Graduation", date: "2027-05-22", type: "community", time: "10:00 AM" },
    { title: "Summer semester begins", date: "2027-06-01", type: "academic", time: "7:45 AM" },
    { title: "Camp Wesley Pines", date: "2027-06-14", type: "field_trip", desc: "Summer camp with Camp Wesley Pines." },
    { title: "Golf Tournament: 4-Man Scramble", date: "2027-07-10", type: "community", time: "8:00 AM", location: "Clear Creek Golf Course" },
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
      { organization_id: orgId, title: "Christmas Program is Friday 🎄", body: "Friday, December 18 at 10:00 in the chapel. Our students will sing, read the Christmas story and share their word for the year. Families are warmly welcome.", status: "published", audiences: ["school_wide"], program_ids: [], published_at: at(addDays(todayStr, -1), "09:00"), expires_at: at("2026-12-19", "23:00"), created_by: leahId },
      { organization_id: orgId, title: "Spring tuition is due January 4", body: "Spring semester tuition is due Monday, January 4. Autopay families don't need to do anything. Every receipt is in Billing.", status: "published", audiences: ["parents"], program_ids: [], published_at: at(addDays(todayStr, -2), "15:30"), created_by: leahId },
      { organization_id: orgId, title: "Chapel songs for Friday", body: "Teachers: the song sheets for the Christmas Program are on the office table. Please run through them with your class on Thursday.", status: "published", audiences: ["teachers"], program_ids: [], published_at: at(addDays(todayStr, -2), "16:00"), created_by: leahId },
    ])),
    "bulletin",
  );

  // ---------- photos: Micah's own, from their website
  await removeGallery(orgId);
  check(await db.from("school_gallery_photos").delete().eq("organization_id", orgId), "clear photos");
  const days = pastSchoolDays(9);
  const photoDays: Array<[string, string[]]> = [
    [days[days.length - 1], ["students-dressed-up", "camp-ropes", "horse-show-hug", "golf-team-young"]],
    [days[days.length - 2], ["golf-team", "horse-show-team", "golf-player", "diploma"]],
    [days[days.length - 4], ["graduation", "teacher-purple"]],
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

  // ---------- newsletters: last week (published), Christmas week (draft)
  check(await db.from("school_newsletter_editions").delete().eq("organization_id", orgId), "clear newsletters");
  const primary = MICAH_MISSION_ADMIN_COLORS.accent;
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
  const lastMonday = (() => {
    let d = addDays(todayStr, -7);
    while (weekday(d) !== 1) d = addDays(d, -1);
    return d;
  })();
  const published = createSampleEdition(NAME, primary).editions[0];
  published.title = "This week at Micah's";
  setBlocks(published, {
    welcome: "Dear families,\n\nWhat a week! Here's what our students have been learning, and what's coming up before Christmas.",
    learning: "reading with our phonics program, fractions with real recipes, and the Fruits of the Spirit",
    moment: "The Daily Living class made cornbread from scratch, and everyone practiced their lines for the Christmas Program.",
    next: "our Christmas Program on Friday the 18th",
    family: "Ask your child about their word for the month, and the verse that goes with it.",
  });
  published.events = [
    { id: createNewsletterId(), title: "Christmas Program", date: "2026-12-18", time: "10:00 AM", note: "In the chapel. Last day of the Fall semester." },
    { id: createNewsletterId(), title: "Spring semester begins", date: "2027-01-05", time: "7:45 AM", note: "Spring tuition is due January 4." },
  ];
  published.photos = galleryIds.slice(0, 4).map((gid, i) => ({ id: createNewsletterId(), src: "", caption: ["Dressed up for a special day", "Teamwork at camp", "Horse show day", "Our youngest golfers"][i], galleryPhotoId: gid }));
  published.coverGalleryPhotoId = galleryIds[0];
  published.teacherUpdates = {};
  const draft = createSampleEdition(NAME, primary).editions[0];
  draft.title = "Christmas week";
  setBlocks(draft, {
    welcome: "Dear families,\n\nThank you for a wonderful Fall semester. We can't wait to see you at the Christmas Program.",
    learning: "the Christmas story, kindness and our word for the year",
    next: "a restful Christmas Break, and Spring on January 5",
  });
  draft.events = [{ id: createNewsletterId(), title: "Christmas Program", date: "2026-12-18", time: "10:00 AM", note: "Families welcome." }];
  draft.photos = galleryIds.slice(4, 7).map((gid, i) => ({ id: createNewsletterId(), src: "", caption: ["Our golf team", "The horse show team", "On the green"][i], galleryPhotoId: gid }));
  draft.coverGalleryPhotoId = galleryIds[4];
  check(
    await db.from("school_newsletter_editions").insert([
      { organization_id: orgId, title: published.title, week: lastMonday, week_end: addDays(lastMonday, 4), status: "published", published_at: at(addDays(lastMonday, 4), "13:30"), content: contentOf(published), created_by: leahId },
      { organization_id: orgId, title: draft.title, week: addDays(lastMonday, 7), week_end: addDays(lastMonday, 11), status: "draft", content: contentOf(draft), created_by: leahId },
    ]),
    "newsletters",
  );

  // ---------- committees: Fundraising (golf tournament, horse show), Chapel & Camp, Daily Living Kitchen
  const committees = check(await db.from("committees").select("id, name").eq("organization_id", orgId), "committees") as Array<{ id: string; name: string }>;
  const committeeId = (name: string) => committees.find((c) => c.name === name)!.id;
  const fundraisingId = committeeId("Garden Crew");
  check(await db.from("committees").update({ name: "Daily Living Kitchen", description: "Helps in the Daily Living & Culinary class: groceries, recipes and kitchen safety." }).eq("id", committeeId("Fundraising Committee")), "kitchen committee");
  check(await db.from("committees").update({ name: "Chapel & Camp", description: "Helps with weekly chapel and gets students ready for summer camp at Camp Wesley Pines." }).eq("id", committeeId("Family Events Committee")), "chapel committee");
  check(await db.from("committees").update({ name: "Fundraising Committee", description: "Runs our fundraisers: the golf tournament, the horse show and Sponsor-a-Student Month, so every student who needs Micah's can come." }).eq("id", fundraisingId), "fundraising committee");
  const fundraisingMembers = check(await db.from("committee_members").select("id, display_name").eq("committee_id", fundraisingId), "fundraising members") as Array<{ id: string; display_name: string }>;
  const member = (n: string) => fundraisingMembers.find((m) => m.display_name === n)!.id;
  check(await db.from("committee_tasks").delete().eq("committee_id", fundraisingId), "clear tasks");
  check(
    await db.from("committee_tasks").insert([
      { committee_id: fundraisingId, title: "Confirm the date with Clear Creek Golf Course", group_key: "general", status: "done", assignee_member_id: member("Sarah Mitchell"), due_date: addDays(todayStr, -6), sort_order: 0 },
      { committee_id: fundraisingId, title: "Students paint sailboat canvases for the winning teams", group_key: "general", status: "in_progress", assignee_member_id: member("Grace Holloway"), due_date: "2027-06-15", sort_order: 1 },
      { committee_id: fundraisingId, title: "Ask last year's Diamond sponsors back", group_key: "general", status: "claimed", assignee_member_id: member("Lily Chen"), due_date: "2027-02-01", sort_order: 2 },
      { committee_id: fundraisingId, title: "Sell 18 hole sponsorships", group_key: "general", status: "open", due_date: "2027-05-01", sort_order: 3 },
      { committee_id: fundraisingId, title: "Print sponsor signs for the golf tournament", group_key: "general", status: "open", due_date: "2027-06-20", sort_order: 4 },
      { committee_id: fundraisingId, title: "Book the arena for the Horse Show", group_key: "general", status: "open", due_date: "2027-06-01", sort_order: 5 },
      { committee_id: fundraisingId, title: "Plan Sponsor-a-Student Month for October", group_key: "general", status: "open", due_date: "2027-08-15", sort_order: 6 },
    ]),
    "fundraising tasks",
  );
  check(await db.from("committee_events").delete().eq("committee_id", fundraisingId), "clear committee events");
  check(
    await db.from("committee_events").insert([
      { committee_id: fundraisingId, title: "Golf Tournament planning", event_date: "2027-01-14", event_time: "5:30 PM", event_type: "meeting", location: "Micah's, 900 Crawford St" },
      { committee_id: fundraisingId, title: "Golf Tournament: 4-Man Scramble", event_date: "2027-07-10", event_time: "8:00 AM", event_type: "service", location: "Clear Creek Golf Course" },
    ]),
    "committee events",
  );
  check(await db.from("committee_messages").delete().eq("committee_id", fundraisingId), "clear committee messages");
  check(
    await db.from("committee_messages").insert([
      { committee_id: fundraisingId, sender_member_id: member("Sarah Mitchell"), body: "Clear Creek is booked for July! Let's start on sponsors in January.", created_at: at(addDays(todayStr, -6), "16:10") },
      { committee_id: fundraisingId, sender_member_id: member("Grace Holloway"), body: "The students want to paint the sailboat canvases again. We'll start after Christmas.", created_at: at(addDays(todayStr, -2), "11:25") },
      { committee_id: fundraisingId, sender_member_id: member("Lily Chen"), body: "I'll call last year's Diamond sponsors this week.", created_at: at(addDays(todayStr, -1), "20:02") },
    ]),
    "committee messages",
  );
  check(await db.from("committee_join_requests").update({ note: "I'd love to help find sponsors for the golf tournament!" }).eq("organization_id", orgId), "join request");

  // ---------- classroom signups and forms
  const signups = check(await db.from("classroom_signups").select("id, title, config").eq("organization_id", orgId), "signups") as Array<{ id: string; title: string; config: Record<string, unknown> }>;
  for (const s of signups) {
    const config = { ...s.config, audienceClassroomNames: ["Microschool"] };
    if (s.title.startsWith("Reading buddies")) {
      const slot = (id: string, date: string, label: string) => ({ id, date, label, startTime: "11:00", endTime: "12:00", capacity: 2 });
      const slots = [
        slot("slot-0-a", "2026-12-17", "Thursday, Dec 17"),
        slot("slot-1-a", "2027-01-07", "Thursday, Jan 7"),
        slot("slot-1-b", "2027-01-08", "Friday, Jan 8"),
        slot("slot-2-a", "2027-01-14", "Thursday, Jan 14"),
        slot("slot-2-b", "2027-01-15", "Friday, Jan 15"),
      ];
      check(await db.from("classroom_signups").update({ title: "Daily Living kitchen helpers", description: "Help our Daily Living & Culinary class cook lunch: measuring, chopping and kitchen safety. Bring an apron!", response_deadline: at("2027-01-13", "23:59"), config: { ...config, slots } }).eq("id", s.id), "kitchen signup");
      check(await db.from("classroom_signup_responses").update({ note: "Emma would love to make cornbread with me!" }).eq("signup_id", s.id).not("note", "is", null), "kitchen note");
    } else {
      const roles = [
        { id: "role-setup", name: "Chapel set-up", description: "Set out chairs and the manger scene (Friday, 9:00 AM).", quantityNeeded: 3 },
        { id: "role-snacks", name: "Christmas treats", description: "Bring cookies or punch to share after the program.", quantityNeeded: 4 },
        { id: "role-photos", name: "Photographer", description: "Take photos for the family newsletter.", quantityNeeded: 1 },
        { id: "role-cleanup", name: "Clean-up crew", description: "Stay 20 minutes after to tidy the chapel.", quantityNeeded: 2 },
      ];
      check(await db.from("classroom_signups").update({ title: "Christmas Program helpers", description: "Our Christmas Program is Friday, December 18 at 10:00. Pick a way to help!", response_deadline: at("2026-12-17", "23:59"), config: { ...config, roles } }).eq("id", s.id), "program signup");
      check(await db.from("classroom_signup_responses").update({ note: "I'll bring two dozen sugar cookies." }).eq("signup_id", s.id).not("note", "is", null), "program note");
    }
  }
  const formUpdates: Array<[string, Record<string, unknown>]> = [
    ["Field trip permission slip — Botanical garden", { title: "Field trip: Vicksburg National Military Park", description: "Our field trip is Thursday, February 11, 9:00 AM to 2:00 PM. Please sign so your child can come along.", due_date: "2027-02-05" }],
    ["Family Handbook 2026–27", { title: "Micah's Family Handbook 2026–27", description: "Our day, chapel, tuition by the semester, and how we work together. Please read and sign." }],
  ];
  for (const [title, patch] of formUpdates) check(await db.from("teacher_parent_forms").update(patch).eq("organization_id", orgId).eq("title", title), `form ${title}`);
  const forms = check(await db.from("teacher_parent_forms").select("id, config").eq("organization_id", orgId), "forms") as Array<{ id: string; config: Record<string, unknown> | null }>;
  const roomName: Record<string, string> = { "Little Learners": "Microschool", Explorers: "Hybrid Learners" };
  for (const f of forms) {
    const names = f.config?.classroomNames;
    if (Array.isArray(names)) {
      check(await db.from("teacher_parent_forms").update({ config: { ...f.config, classroomNames: names.map((n: string) => roomName[n] ?? n) } }).eq("id", f.id), "form classrooms");
    }
  }

  // ---------- messages: Micah's threads (rebuilt)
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
  const yesterday = days[days.length - 1];
  const dayBefore = days[days.length - 2];
  const office: P = { kind: "school_office" };
  const grace: P = { kind: "staff_member", staffMemberId: graceId };
  await thread("Emma's week", [{ kind: "guardian", guardianId: sarah.id }, grace], [
    { from: "staff", staffId: graceId, userId: teacherUserId, body: "Emma read her whole sight-word book to me today 📖 Her word this month is Joy, and it shows!", at: at(dayBefore, "13:05") },
    { from: "guardian", guardianId: sarah.id, userId: parentUserId, body: "She told us all about it at dinner! Thank you for sharing.", at: at(dayBefore, "18:48") },
    { from: "staff", staffId: graceId, userId: teacherUserId, body: "A reminder that the Christmas Program is Friday at 10:00 in the chapel. Emma has a line!", at: at(todayStr, "08:32") },
  ]);
  await thread("Spring tuition", [{ kind: "guardian", guardianId: sarah.id }, office], [
    { from: "guardian", guardianId: sarah.id, userId: parentUserId, body: "Does autopay take Spring tuition over Christmas Break?", at: at(yesterday, "20:15") },
    { from: "office", userId: adminUserId, body: "It comes out Monday, January 4, the day before Spring starts. Every receipt is in Billing.", at: at(todayStr, "08:40") },
  ]);
  await thread("Christmas Program cookies", [{ kind: "guardian", guardianId: lily.id }, office], [
    { from: "guardian", guardianId: lily.id, userId: lily.user_id!, body: "Could I drop off cookies and punch Thursday afternoon for after the program?", at: at(yesterday, "18:20") },
    { from: "office", userId: adminUserId, body: "Wonderful, thank you Lily! The office is open until 4:00.", at: at(yesterday, "18:42") },
  ]);
  await thread("Pick-up Friday", [{ kind: "guardian", guardianId: raj.id }, office], [
    { from: "guardian", guardianId: raj.id, userId: raj.user_id!, body: "Noah's aunt will pick him up after the program on Friday. She's already on our pick-up list.", at: at(todayStr, "07:05") },
  ]);
  await thread("Ava's reading glasses", [{ kind: "guardian", guardianId: lily.id }, grace], [
    { from: "staff", staffId: graceId, userId: teacherUserId, body: "Ava left her reading glasses on the bookshelf. I've put them in her backpack.", at: at(dayBefore, "12:50") },
    { from: "guardian", guardianId: lily.id, userId: lily.user_id!, body: "Thank you! She's been looking everywhere for them.", at: at(dayBefore, "17:22") },
  ]);
  await thread("Noah's word", [{ kind: "guardian", guardianId: raj.id }, grace], [
    { from: "guardian", guardianId: raj.id, userId: raj.user_id!, body: "Noah chose Patience as his word, and he told us his verse at dinner!", at: at(yesterday, "19:40") },
    { from: "staff", staffId: graceId, userId: teacherUserId, body: "That makes my day. He says it at chapel too.", at: at(todayStr, "07:55") },
  ]);
  await thread("Chapel next week", [grace, office], [
    { from: "staff", staffId: graceId, userId: teacherUserId, body: "Could the Microschool class lead the songs at chapel on January 6?", at: at(dayBefore, "14:10") },
    { from: "office", userId: adminUserId, body: "Yes, please! I'll add it to the calendar.", at: at(dayBefore, "14:35") },
  ]);

  // ---------- tuition: by the semester, $5,000 for Fall (due Aug 4) and $5,000 for Spring (due Jan 4)
  check(await db.from("tuition_rate_plans").update({ amount_cents: 1000000 }).eq("organization_id", orgId), "rate plans");
  check(await db.from("tuition_rate_plans").update({ name: "Private Microschool 2026–27" }).eq("organization_id", orgId).eq("program_id", micro.id), "micro rate plan");
  check(await db.from("tuition_rate_plans").update({ name: "Hybrid Homeschool 2026–27" }).eq("organization_id", orgId).eq("program_id", hybrid.id), "hybrid rate plan");
  check(await db.from("tuition_payment_plans").update({ name: "By the semester", installment_count: 2, installment_amount_cents: 500000, billing_day_of_month: 4 }).eq("organization_id", orgId), "payment plans");
  // Rebuild every family's schedule as Fall and Spring. Fall is paid, except for a family who still owes part
  // of it; Spring is scheduled. One payment row per paid semester, so Billing and Transactions agree.
  const oldCharges = check(await db.from("tuition_charges").select("id, status, assignment_id, family_id, guardian_id, label, due_date, charge_type").eq("organization_id", orgId), "charges") as Array<{ id: string; status: string; assignment_id: string; family_id: string; guardian_id: string; label: string; due_date: string; charge_type: string }>;
  const oldPayments = check(await db.from("application_payments").select("family_id, payer_user_id, payment_method_type").eq("organization_id", orgId).eq("payment_type", "tuition"), "old payments") as Array<{ family_id: string; payer_user_id: string | null; payment_method_type: string }>;
  const payerOf = new Map(oldPayments.map((p) => [p.family_id, p]));
  const overdueAssignments = new Set(oldCharges.filter((c) => c.status === "overdue").map((c) => c.assignment_id));
  const assignments = [...new Map(oldCharges.filter((c) => c.charge_type === "tuition").map((c) => [c.assignment_id, c])).values()];
  check(await db.from("application_payments").delete().eq("organization_id", orgId).eq("payment_type", "tuition"), "drop tuition payments");
  check(await db.from("tuition_charges").delete().eq("organization_id", orgId), "drop charges");
  const semesters = [
    { due: "2026-08-04", label: "Fall semester" },
    { due: "2027-01-04", label: "Spring semester" },
  ];
  const SEMESTER = 500000;
  const tuitionPayments: Array<Record<string, unknown>> = [];
  for (const [ai, a] of assignments.entries()) {
    const rows = semesters.map(({ due }, i) => {
      const past = due <= todayStr;
      const owes = overdueAssignments.has(a.assignment_id) && i === 0;
      const status = !past ? "scheduled" : owes ? "overdue" : "paid";
      const paidCents = status === "paid" ? SEMESTER : owes ? 350000 : 0;
      return {
        organization_id: orgId,
        assignment_id: a.assignment_id,
        family_id: a.family_id,
        guardian_id: a.guardian_id,
        label: a.label,
        base_amount_cents: SEMESTER,
        amount_cents: SEMESTER,
        paid_cents: paidCents,
        due_date: due,
        status,
        charge_type: "tuition",
        installment_number: i + 1,
        sent_at: past ? at(addDays(due, -14), "09:00") : null,
        paid_at: status === "paid" ? at(due, "09:00") : null,
      };
    });
    const inserted = check(await db.from("tuition_charges").insert(rows).select("id, due_date, status, paid_at, paid_cents"), "semesters") as Array<{ id: string; due_date: string; status: string; paid_at: string | null; paid_cents: number }>;
    const payer = payerOf.get(a.family_id);
    const method = payer?.payment_method_type ?? (ai % 2 === 0 ? "card" : "us_bank_account");
    for (const c of inserted.filter((x) => x.paid_cents > 0)) {
      const paidAt = c.paid_at ?? at(c.due_date, "09:00");
      tuitionPayments.push({
        organization_id: orgId,
        family_id: a.family_id,
        payer_user_id: payer?.payer_user_id ?? null,
        tuition_charge_id: c.id,
        payment_type: "tuition",
        label: a.label,
        amount_cents: c.paid_cents,
        amount_applied_cents: c.paid_cents,
        charged_amount_cents: c.paid_cents,
        processing_fee_cents: method === "card" ? Math.round(c.paid_cents * 0.029) + 30 : 500,
        payment_method_type: method,
        status: "succeeded",
        stripe_payment_intent_id: `pi_micahs_${ai}_${c.due_date}`,
        created_at: paidAt,
        paid_at: paidAt,
      });
    }
  }
  check(await db.from("application_payments").insert(tuitionPayments), "tuition payments");
  check(await db.from("application_payments").update({ label: "Registration fee", amount_cents: 15000, charged_amount_cents: 15000 }).eq("organization_id", orgId).eq("payment_type", "enrollment_checklist"), "registration payment");
  check(await db.from("application_payments").update({ label: "Registration fee", amount_cents: 15000, charged_amount_cents: 15000, processing_fee_cents: 465 }).eq("organization_id", orgId).eq("payment_type", "application_fee"), "app fee payments");

  // ---------- Monday to Friday, 7:45 to 4:00: attendance and staff hours on Micah's hours
  const { data: att } = await db.from("student_attendance_records").select("id, attendance_date").eq("organization_id", orgId);
  const offDays = (att ?? []).filter((r) => !isSchoolDay(r.attendance_date as string)).map((r) => r.id as string);
  for (let i = 0; i < offDays.length; i += 200) check(await db.from("student_attendance_records").delete().in("id", offDays.slice(i, i + 200)), "off-day attendance");
  // drop-off 7:45–8:00, pick-up 3:45–4:00
  const { data: attTimes } = await db.from("student_attendance_records").select("id, attendance_date, present_at, picked_up_at").eq("organization_id", orgId);
  const shift = (d: string, base: string, prev: string | null) => (prev ? at(d, `${base.slice(0, 3)}${String(Number(base.slice(3)) + (new Date(prev).getUTCMinutes() % 15)).padStart(2, "0")}`) : null);
  for (const r of attTimes ?? []) {
    const d = r.attendance_date as string;
    check(await db.from("student_attendance_records").update({ present_at: shift(d, "07:45", r.present_at as string | null), picked_up_at: shift(d, "15:45", r.picked_up_at as string | null) }).eq("id", r.id as string), "attendance times");
  }
  const { data: hrs } = await db.from("staff_work_time_entries").select("id, work_date").eq("organization_id", orgId);
  const offHours = (hrs ?? []).filter((r) => !isSchoolDay(r.work_date as string)).map((r) => r.id as string);
  for (let i = 0; i < offHours.length; i += 200) check(await db.from("staff_work_time_entries").delete().in("id", offHours.slice(i, i + 200)), "off-day hours");
  // Teachers' hours: in by about 7:30, out by about 4:15
  const { data: hrsLeft } = await db.from("staff_work_time_entries").select("id, work_date, clock_in_at, clock_out_at").eq("organization_id", orgId);
  for (const r of hrsLeft ?? []) {
    const d = r.work_date as string;
    const jitter = new Date(r.clock_in_at as string).getUTCMinutes() % 10;
    check(
      await db
        .from("staff_work_time_entries")
        .update({ clock_in_at: at(d, `07:${String(25 + jitter).padStart(2, "0")}`), clock_out_at: r.clock_out_at ? at(d, `16:${String(10 + jitter).padStart(2, "0")}`) : null })
        .eq("id", r.id as string),
      "hours times",
    );
  }
  check(
    await db
      .from("staff_hours_adjustment_requests")
      .update({ note: "Forgot to clock out after Christmas Program practice. I left at 4:45.", work_date: dayBefore, proposed_sessions: [{ clockIn: "07:30", clockOut: "16:45" }], previous_sessions: [{ clockIn: "07:30", clockOut: "16:00" }] })
      .eq("organization_id", orgId),
    "adjustment",
  );

  // ---------- admissions: applicants across both programs and K–12
  const prospects = check(await db.from("students").select("id, first_name, last_name").eq("organization_id", orgId).eq("status", "prospect"), "prospects") as Array<{ id: string; first_name: string; last_name: string }>;
  const olderApplicants: Record<string, [string, string]> = { Brooks: ["8", "2012-03-14"], Silva: ["5", "2015-06-02"], Walsh: ["10", "2010-11-19"] };
  for (const s of prospects) {
    const older = olderApplicants[s.last_name];
    if (!older) continue;
    check(await db.from("students").update({ grade: older[0], date_of_birth: older[1] }).eq("id", s.id), "prospect grade");
    if (s.last_name !== "Silva") check(await db.from("applications").update({ program_id: hybrid.id }).eq("student_id", s.id), "prospect program");
  }

  console.log(`Seeded ${NAME} (${SLUG}) on ${url}: org ${orgId}, ${galleryIds.length} photos, ${calendar.length} calendar dates.`);
  console.log(`Sign in: sarah@${EMAIL_DOMAIN} (parent), grace@${EMAIL_DOMAIN} (teacher), office@${EMAIL_DOMAIN} (admin), base seed password.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
