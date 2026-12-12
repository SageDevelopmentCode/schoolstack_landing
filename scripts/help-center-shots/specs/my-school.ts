import type { HelpShotSpec } from "../types";

/** Shots for src/lib/school-admin/help-center/guides/my-school.ts. */
export const mySchoolShotSpecs: HelpShotSpec[] = [
  {
    id: "web/school-profile-1",
    platform: "web",
    path: "my_school/school_profile",
    setup: [],
    highlight: '[data-testid="school-profile-section-nav"]',
    needs:
      "A filled-in school profile: website, About your school, a couple of social links, campus name and address, an office phone and a contact email, office hours (the seeds write none of this today), plus 2–3 school photos.",
    caption: "My School · School profile",
    alt: "The School profile page with the About & links, Campus, Phones, Emails, Hours & directions and School photos tabs and the profile checklist.",
  },
  {
    id: "web/student-profile-classrooms-2",
    platform: "web",
    path: "my_school/students",
    setup: ["Click Emma Mitchell in the Enrolled students list"],
    needs:
      "Enrolled students placed in classrooms with lead teachers and a family email (base seed: Emma Mitchell in Little Learners with Maya Rivera).",
    caption: "My School · My Students",
    alt: "Emma Mitchell's student profile open on the Overview tab, with her classroom, teachers, family and photo permissions.",
  },
  {
    id: "web/upload-student-document-2",
    platform: "web",
    path: "my_school/student_documents",
    setup: [
      "Click Upload document",
      "Choose Emma Mitchell under Student",
      "Type Fall personalized education plan under Title",
      "Turn on Family can see this",
    ],
    highlight: '[data-testid="student-document-editor"]',
    needs:
      "Enrolled students (base seed) and the student documents tables migrated locally; one or two existing documents (an Education plan shared with the family, an Evaluation hidden from the family) so the page behind the dialog isn't empty. The seeds write no student documents today.",
    caption: "My School · Student documents",
    alt: "The Upload a document dialog with Emma Mitchell chosen, a title filled in, Family can see this turned on and the staff access choices.",
  },
  {
    id: "web/take-attendance-pickup-1",
    platform: "web",
    path: "my_school/attendance",
    setup: [],
    highlight: '[data-testid="attendance-board"]',
    needs:
      "Today's attendance for the enrolled students with a mix of statuses: several present, one absent, one picked up and a few not marked yet (dates relative to today).",
    caption: "My School · Attendance",
    alt: "Today's attendance roster with Present, Absent, Not marked and Picked up counts and a Mark Present or Record Pickup button on each student.",
  },
  {
    id: "web/take-attendance-pickup-4",
    platform: "web",
    path: "my_school/attendance",
    setup: ["Click Record Pickup on Emma Mitchell's row"],
    needs:
      "Emma Mitchell marked present today and not yet picked up, with a parent on file (Sarah Mitchell) and authorized pickup contacts (features seed: David and Ruth Mitchell).",
    caption: "My School · Attendance · Record Pickup",
    alt: "The Record Pickup panel for Emma Mitchell listing Parents on file and Authorized pickup contacts with a Confirm pickup button.",
  },
  {
    id: "web/add-staff-portal-access-2",
    platform: "web",
    path: "my_school/staff",
    setup: ["Click Maya Rivera in the Staff list", "Click the Portal access tab"],
    highlight: '[data-testid="staff-login-url"]',
    needs:
      "Several staff with job titles and portal accounts (base + features seed: Maya Rivera, Priya Shah, Ben Carter, Morgan Ellis); Maya has signed in at least once so Sign-in status shows a last sign-in.",
    caption: "My School · Staff · Portal access",
    alt: "Maya Rivera's staff profile on the Portal access tab with her role, sign-in status, the Sign-in link to copy and Deactivate portal access.",
  },
  {
    id: "web/review-staff-hours-2",
    platform: "web",
    path: "my_school/staff_hours?view=requests",
    setup: [],
    highlight: '[data-testid="staff-hours-requests-panel"]',
    needs:
      "A pending staff-hours adjustment request (features seed: Maya Rivera's forgotten clock-out) with Require approval for hour adjustments on (the default), plus one approved request for the History list.",
    caption: "My School · Staff hours · Requests",
    alt: "The Requests tab of Staff hours showing a pending hour adjustment with current and proposed times and Approve and Deny buttons.",
  },
  {
    id: "web/create-classroom-roster-2",
    platform: "web",
    path: "my_school/classrooms",
    setup: ["Click Little Learners in the Classrooms list"],
    highlight: '[data-testid="classroom-detail"]',
    needs:
      "Two classrooms (base + features seed: Little Learners and Explorers), each with a lead teacher and a few roster students; an assistant on one of them.",
    caption: "My School · Classrooms",
    alt: "The Little Learners classroom open with its Staff list, Assign staff button, roster students and Add students button.",
  },
  {
    id: "web/create-send-family-form-2",
    platform: "web",
    path: "my_school/forms_documents",
    setup: ["Click Create form"],
    needs:
      "At least one existing form so the header Create form button shows (features seed: Field trip permission slip — Botanical garden and Family Handbook 2026–27).",
    caption: "My School · Forms & documents · Create form",
    alt: "The Create form screen asking how to create, with the Upload a file and Build a form choices.",
  },
  {
    id: "web/setup-tuition-rate-plan-2",
    platform: "web",
    path: "my_school/tuition?tab=catalog",
    setup: ["Click New rate plan"],
    needs: "Programs to choose from (base seed: Little Learners and Lower School).",
    caption: "My School · Tuition · New rate plan",
    alt: "The tuition rate plan setup on its Program & schedule step, asking for the program, plan name and school year dates.",
  },
  {
    id: "web/manage-tuition-assignments-2",
    platform: "web",
    path: "my_school/tuition?tab=families",
    setup: ["Click Mitchell Family in the family list"],
    highlight: '[data-testid="tuition-family-panel-assignments"]',
    needs:
      "Mitchell Family with active tuition assignments for Emma (Little Learners 2026–27) and Liam (Lower School 2026–27) on the 10 monthly payments schedule (base seed), and other billed families in the list (features seed).",
    caption: "My School · Tuition · Families",
    alt: "The Mitchell Family's Assignments tab listing Emma's and Liam's rate plans with Edit, Adjust tuition and Unassign buttons.",
  },
  {
    id: "web/apply-family-tuition-discount-3",
    platform: "web",
    path: "my_school/tuition?tab=families",
    setup: [
      "Click Mitchell Family in the family list",
      "Click Adjust tuition on Emma's assignment",
      "Choose % Discount under What type of discount should apply?",
      "Type 10 as the discount",
    ],
    needs: "Mitchell Family with Emma's tuition assignment and upcoming installments (base seed).",
    caption: "My School · Tuition · Adjust tuition",
    alt: "The Adjust tuition panel for Emma with a 10% discount entered, the reason picker and the Apply adjustment button.",
  },
  {
    id: "web/send-tuition-invoice-2",
    platform: "web",
    path: "my_school/tuition?tab=families",
    setup: ["Click Mitchell Family in the family list", "Click the Schedule tab"],
    highlight: '[data-testid="tuition-family-panel-schedule"]',
    needs:
      "Mitchell Family with scheduled, not-yet-sent December installments for Emma and Liam and the open Activity fee — Liam (base seed).",
    caption: "My School · Tuition · Schedule",
    alt: "The Mitchell Family's Schedule tab with upcoming tuition installments, each with Send invoice and Mark paid buttons.",
  },
  {
    id: "web/rate-catalog-fees-3",
    platform: "web",
    path: "my_school/tuition?tab=catalog",
    setup: ["Click Little Learners 2026–27 in the rate plan list", "Click the Payment options tab"],
    highlight: '[data-testid="tuition-rate-catalog-panel-payment_options"]',
    needs:
      "An active rate plan with two or three payment schedules (for example 1, 2 and 10 payments, 10 as default); the base seed only gives each plan the 10 monthly payments schedule.",
    caption: "My School · Tuition · Rate catalog",
    alt: "The Little Learners 2026–27 rate plan on the Payment options tab with schedule cards, the default payment option and Save payment options.",
  },
];
