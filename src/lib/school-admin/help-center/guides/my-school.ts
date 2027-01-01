import type { HelpAdminPath, HelpGuideRequirements, WebHelpGuideTemplate } from "../types";

/** Admin route under My School (e.g. `myschool("tuition", "tab=families")`). */
function myschool(subtab: string, query?: string): HelpAdminPath {
  return query ? { feature: "my_school", subtab, query } : { feature: "my_school", subtab };
}

/** My School is on and the subtab is enabled in the nav (and open on the school's plan). */
function needs(subtab: string): HelpGuideRequirements {
  return { admin: { my_school: true }, adminPath: { feature: "my_school", subtab } };
}

export const mySchoolGuides: WebHelpGuideTemplate[] = [
  /* ------------------------------------------------------------------ */
  /* School profile                                                      */
  /* ------------------------------------------------------------------ */
  {
    id: "school-profile",
    platform: "web",
    topic: "My School",
    title: "Fill in your school profile",
    summary: "Add your website, campus address, phone numbers, emails, hours and photos in one place.",
    keywords: ["school profile", "address", "phone", "contact email", "office hours", "campus photos", "social links"],
    requiredFeatures: needs("school_profile"),
    steps: [
      {
        title: "Open School profile",
        description: "Use the section tabs to move between About & links, Campus, Phones, Emails and Hours & directions.",
        action: { label: "Open School profile", path: myschool("school_profile") },
        shot: "web/school-profile-1",
      },
      {
        title: "Add phones and emails",
        description: "Click Add phone or Add email for each line. Pick which one is the primary number or inbox.",
      },
      {
        title: "Save profile",
        description: "Sections with edits show Unsaved. Click Save profile to save them all together.",
      },
      {
        title: "Add school photos",
        description: "In School photos, click Add photos to upload up to 5 campus photos. Photos save as soon as you add them.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Students                                                            */
  /* ------------------------------------------------------------------ */
  {
    id: "student-profile-classrooms",
    platform: "web",
    topic: "My School",
    title: "View a student and set classrooms",
    summary: "Open a student's profile to see their details, family and health, and place them in classrooms.",
    keywords: ["student profile", "roster", "classroom", "assign classroom", "unassigned", "enrolled students"],
    requiredFeatures: needs("students"),
    steps: [
      {
        title: "Open My Students",
        description: "Search the Enrolled students list, or click View unassigned to see who still needs a classroom.",
        action: { label: "Open My Students", path: myschool("students") },
      },
      {
        title: "Open a student",
        description: "Click a student to open their profile. Use the Overview, Family, Health and Documents tabs.",
        shot: "web/student-profile-classrooms-2",
      },
      {
        title: "Set their classrooms",
        description: "On Overview, click the Classrooms chip (it says Unassigned if they have none). Pick every classroom they belong to and save.",
      },
      {
        title: "Open their application",
        description: "Under Admissions, click View application to see the original application.",
      },
    ],
  },
  {
    id: "upload-student-document",
    platform: "web",
    topic: "My School",
    title: "Upload a student document",
    summary: "Attach an education plan, evaluation or report to a student's record and choose who can see it.",
    keywords: ["student documents", "upload", "education plan", "evaluation", "progress report", "iep", "records", "share with family"],
    requiredFeatures: needs("student_documents"),
    steps: [
      {
        title: "Click Upload document",
        description: "Start from Student documents, or from the Documents tab on a student's profile in My Students.",
        action: { label: "Open Student documents", path: myschool("student_documents") },
      },
      {
        title: "Add the file and details",
        description: "Choose the student and a PDF, Word, JPG or PNG file up to 20 MB. Add a title, type and an optional note.",
        shot: "web/upload-student-document-2",
      },
      {
        title: "Choose who can see it",
        description: "Turn on Family can see this to share it in the parent portal. Tick Notify the family to send them a notification and email.",
      },
      {
        title: "Set staff access",
        description: "Under Who on staff can see this, pick Student's teachers, Admins only, All staff or Specific staff. Then click Upload document.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Attendance                                                          */
  /* ------------------------------------------------------------------ */
  {
    id: "take-attendance-pickup",
    platform: "web",
    topic: "My School",
    title: "Take attendance and record pickup",
    summary: "Mark students present or absent for the day and record who picked them up.",
    keywords: ["attendance", "roll call", "present", "absent", "pickup", "sign out", "check in"],
    requiredFeatures: needs("attendance"),
    steps: [
      {
        title: "Open Attendance",
        description: "Today's roster shows who is present, absent, not marked or picked up. Use the arrows to go to another day.",
        action: { label: "Open Attendance", path: myschool("attendance") },
        shot: "web/take-attendance-pickup-1",
      },
      {
        title: "Mark students present",
        description: "Click Mark Present on each student as they arrive. Show who's left filters to students not marked yet.",
      },
      {
        title: "Mark a student absent",
        description: "Click the student to open their details, then click Mark Absent.",
      },
      {
        title: "Record pickup",
        description: "Click Record Pickup, choose who picked them up from Parents on file or Authorized pickup, then Confirm pickup.",
        shot: "web/take-attendance-pickup-4",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Staff                                                               */
  /* ------------------------------------------------------------------ */
  {
    id: "add-staff-portal-access",
    platform: "web",
    topic: "My School",
    title: "Add staff and manage portal access",
    summary: "Add a team member, share their sign-in link, and turn their portal access off or on.",
    keywords: ["staff", "add teacher", "portal access", "sign in", "invite staff", "deactivate", "employee"],
    requiredFeatures: needs("staff"),
    steps: [
      {
        title: "Click Add staff",
        description: "Enter their first and last name, email, job title and portal role (Teacher or Staff). Sign-in codes go to that email.",
        action: { label: "Open Staff", path: myschool("staff") },
      },
      {
        title: "Share the sign-in link",
        description: "Open their profile and the Portal access tab. Copy the Sign-in link and send it to them.",
        shot: "web/add-staff-portal-access-2",
      },
      {
        title: "Edit their profile",
        description: "Click Edit profile to change their name, job title, employment status or portal role, then Save.",
      },
      {
        title: "Turn sign-in off or on",
        description: "On Portal access, click Deactivate portal access if they leave. Reactivate portal access lets them sign in again.",
      },
    ],
  },
  {
    id: "limit-staff-to-programs",
    platform: "web",
    topic: "My School",
    title: "Limit a staff member to certain programs",
    summary: "Give a teacher access to one program, like a co-op, without showing them the rest of the school.",
    keywords: ["program access", "limit teacher", "restrict", "only one program", "co-op teacher", "permissions", "staff"],
    requiredFeatures: needs("staff"),
    steps: [
      {
        title: "Open Portal access",
        description: "Select the person in Staff, then click the Portal access tab. When adding someone new, Program access is at the bottom of the Add staff form. It shows when your school has more than one program.",
        action: { label: "Open Staff", path: myschool("staff") },
      },
      {
        title: "Choose their programs",
        description: "Under Program access, pick Only certain programs, check the programs they work with, then click Save program access.",
      },
      {
        title: "Know what they'll see",
        description: "They see learners, families, attendance and events for those programs, plus school-wide events. Attendance is hidden if none of their programs take it. If a family has a child in another program, they can message the parents but can't open that child.",
      },
    ],
  },
  {
    id: "assign-learners-to-staff",
    platform: "web",
    topic: "My School",
    title: "Assign learners to a staff member",
    summary: "Choose which students a teacher or staff member works with.",
    keywords: ["assign learners", "assign students", "teacher students", "caseload", "unassign", "staff"],
    requiredFeatures: needs("staff"),
    steps: [
      {
        title: "Open the staff member",
        description: "Pick them from the Staff list, then open the Learners & groups tab.",
        action: { label: "Open Staff", path: myschool("staff") },
      },
      {
        title: "Click Assign learners",
        description: "Pick the students they work with and click Assign. Lead teachers also get their classroom's students automatically.",
      },
      {
        title: "Unassign a student",
        description: "Click Unassign next to a student. Undo in the message puts them back.",
      },
    ],
  },
  {
    id: "review-staff-hours",
    platform: "web",
    topic: "My School",
    title: "Review staff hours and requests",
    summary: "See who is clocked in, approve or deny hour changes, and total hours for a date range.",
    keywords: ["staff hours", "timesheet", "clock in", "hour adjustment", "approve hours", "payroll hours"],
    requiredFeatures: needs("staff_hours"),
    steps: [
      {
        title: "Open Staff hours",
        description: "The Live tab shows who is on the clock and who finished today.",
        action: { label: "Open Staff hours", path: myschool("staff_hours") },
      },
      {
        title: "Approve or deny requests",
        description: "On the Requests tab, compare the current and proposed hours, then click Approve or Deny.",
        action: { label: "Open Requests", path: myschool("staff_hours", "view=requests") },
        shot: "web/review-staff-hours-2",
      },
      {
        title: "Choose if changes need approval",
        description: "On the Settings tab, turn Require approval for hour adjustments on or off. When it's off, teacher changes save right away.",
        action: { label: "Open Settings", path: myschool("staff_hours", "view=settings") },
      },
      {
        title: "Total hours for a range",
        description: "On the Summary tab, pick a quick range or From and To dates, then click Apply. Hours by staff shows each person's total.",
        action: { label: "Open Summary", path: myschool("staff_hours", "view=summary") },
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Classrooms                                                          */
  /* ------------------------------------------------------------------ */
  {
    id: "create-classroom-roster",
    platform: "web",
    topic: "My School",
    title: "Create a classroom and roster",
    summary: "Add a classroom, give it a lead teacher, and put students on its roster.",
    keywords: ["classroom", "roster", "class list", "lead teacher", "assistant", "add students", "group"],
    requiredFeatures: needs("classrooms"),
    steps: [
      {
        title: "Click Add classroom",
        description: "Give it a name, an optional program and a status (Open, Full or Inactive). Click Create classroom.",
        action: { label: "Open Classrooms", path: myschool("classrooms") },
      },
      {
        title: "Assign staff",
        description: "Open the classroom and click Assign staff. Choose Lead teacher or Assistant, then pick the person.",
        shot: "web/create-classroom-roster-2",
      },
      {
        title: "Add students",
        description: "Click Add students, pick students from your enrolled list, then click Add to roster.",
      },
      {
        title: "Edit or remove",
        description: "Click Edit to change the name, program or status. Remove takes a person off; Undo puts them back.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Forms & documents                                                   */
  /* ------------------------------------------------------------------ */
  {
    id: "create-send-family-form",
    platform: "web",
    topic: "My School",
    title: "Create and send a family form",
    summary: "Upload a document or build a form, send it to families, and track signatures.",
    keywords: ["forms", "permission slip", "waiver", "signature", "e-sign", "send to families", "documents"],
    requiredFeatures: needs("forms_documents"),
    steps: [
      {
        title: "Click Create form",
        description: "Start from Forms & documents.",
        action: { label: "Open Forms & documents", path: myschool("forms_documents") },
      },
      {
        title: "Choose how to create",
        description: "Pick Upload a file for a PDF or Word document, or Build a form to add your own questions.",
        shot: "web/create-send-family-form-2",
      },
      {
        title: "Set up the form",
        description: "Add a title, description and optional due date, and turn on Require signature if parents must sign. Choose the audience.",
      },
      {
        title: "Send to families",
        description: "Click Send to families. Save for later keeps it as a draft so you can send it from the form later.",
      },
      {
        title: "Track signatures",
        description: "Open a form to see how many families signed and the Family signatures list. Use Duplicate or Archive from there.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Tuition                                                             */
  /* ------------------------------------------------------------------ */
  {
    id: "setup-tuition-rate-plan",
    platform: "web",
    topic: "My School",
    title: "Set up a tuition rate plan",
    summary: "Create a program's tuition rates, payment options and fees, then activate billing.",
    keywords: ["tuition", "rate plan", "tuition rates", "billing setup", "payment schedule", "pricing"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Click New rate plan",
        description: "Open Tuition. The Setup button shows how many billing setup steps are done.",
        action: { label: "Open Tuition", path: myschool("tuition") },
      },
      {
        title: "Program & schedule",
        description: "Choose the program, name the plan, and set when the school year starts and ends. Click Continue.",
        shot: "web/setup-tuition-rate-plan-2",
      },
      {
        title: "Set rates and payment options",
        description: "Choose Single rate or Multiple rates and enter annual or monthly tuition. Then pick the payment schedules families can choose.",
      },
      {
        title: "Add any one-time fees",
        description: "On Additional fees, add fees charged once when a family enrolls. Leave it empty if you have none.",
      },
      {
        title: "Activate rate plan",
        description: "Check Review & activate, then click Activate rate plan. Save progress keeps a draft if you need to stop.",
      },
    ],
  },
  {
    id: "manage-tuition-assignments",
    platform: "web",
    topic: "My School",
    title: "Manage family tuition assignments",
    summary: "Check which rate plan and payment schedule each student is on, and fix missing tuition.",
    keywords: ["tuition", "families", "assignment", "payment schedule", "tier", "sync assignments", "billing"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open a family",
        description: "On the Families tab, search for the family and select it.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Review Assignments",
        description: "The Assignments tab lists each student's rate plan, tier and payment schedule.",
        shot: "web/manage-tuition-assignments-2",
      },
      {
        title: "Change tier or schedule",
        description: "Click Edit (or Set schedule) to change the rate catalog, tier or payment schedule. Future unpaid charges are regenerated.",
      },
      {
        title: "Assign missing tuition",
        description: "Click Assign tuition on a student marked Tuition not assigned yet, or Sync assignments in the Needs attention notice.",
      },
    ],
  },
  {
    id: "apply-family-tuition-discount",
    platform: "web",
    topic: "My School",
    title: "Apply a tuition discount for a family",
    summary: "Lower a student's installments with a percentage or dollar discount, a custom amount or a waiver.",
    keywords: ["discount", "tuition adjustment", "scholarship", "financial aid", "reduce tuition", "waiver"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open the family",
        description: "On the Families tab, select the family to see their Assignments.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Click Adjust tuition",
        description: "Click Adjust tuition on the student's assignment.",
      },
      {
        title: "Choose the discount type",
        description: "Pick % Discount, $ Discount, Custom amount or Waiver, then enter the amount.",
        shot: "web/apply-family-tuition-discount-3",
      },
      {
        title: "Pick a reason",
        description: "Choose one under Why are you applying this adjustment?",
      },
      {
        title: "Click Apply adjustment",
        description: "It applies to each installment and stacks with any current adjustments.",
      },
    ],
  },
  {
    id: "create-tuition-discount-reason",
    platform: "web",
    topic: "My School",
    title: "Create a discount reason option",
    summary: "Add your own reasons, like Scholarship or Staff discount, to the adjustment reason list.",
    keywords: ["discount reason", "adjustment reason", "scholarship", "custom reason", "tuition"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open Adjust tuition",
        description: "On the Families tab, select any family and click Adjust tuition on an assignment.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Click Edit your own reasons",
        description: "Open the reason list under Why are you applying this adjustment? and click Edit your own reasons at the bottom.",
      },
      {
        title: "Add and save",
        description: "Click Add reason, type the label, then click Save reasons. It shows in the list for future adjustments.",
      },
    ],
  },
  {
    id: "create-custom-invoice",
    platform: "web",
    topic: "My School",
    title: "Send a custom invoice",
    summary:
      "Bill one child or several at once for something outside the tuition schedule, like a field trip or supplies.",
    keywords: [
      "invoice",
      "custom invoice",
      "new invoice",
      "bill family",
      "field trip",
      "supplies",
      "incidental",
      "one-time charge",
      "fee",
    ],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open Invoices",
        description: "In Tuition, open the Invoices tab and click New invoice.",
        action: { label: "Open Invoices", path: myschool("tuition", "tab=invoices") },
      },
      {
        title: "Add the details",
        description:
          "Type what it's for (like Field trip: Discovery Center), an optional Description, the Amount and the Due date. The family sees these on the invoice and on their receipt.",
      },
      {
        title: "Pick who it's for",
        description:
          "Check every child who should get it. Each child gets their own invoice for the same amount. If a family splits billing, choose the Payer, or leave it on Either guardian.",
      },
      {
        title: "Review and send",
        description:
          "Check the total, leave Email the invoice to the family now on (or turn it off to send later), and click Create and send. The invoice also shows in each family's Billing tab.",
      },
      {
        title: "Or start from a family",
        description:
          "On the Families tab, select a family and click New invoice. The same steps open with that family's children.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
    ],
  },
  {
    id: "tuition-prepayment-invoice",
    platform: "web",
    topic: "My School",
    title: "Invoice a tuition prepayment (Idaho tax credit)",
    summary:
      "Bill a family a lump sum toward one child's tuition. When it's paid, the child's remaining tuition payments go down.",
    keywords: [
      "tuition prepayment",
      "prepay",
      "tax credit",
      "idaho",
      "parental choice tax credit",
      "lump sum",
      "invoice",
      "credit",
    ],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Start a new invoice",
        description: "In Tuition, open the Invoices tab and click New invoice.",
        action: { label: "Open Invoices", path: myschool("tuition", "tab=invoices") },
      },
      {
        title: "Turn on Count this toward tuition",
        description:
          "Fill in what it's for, the Amount and the Due date, then turn on Count this toward tuition.",
      },
      {
        title: "Pick one child",
        description:
          "A prepayment is for one child. If the family splits billing, choose which guardian pays it.",
      },
      {
        title: "Send it",
        description:
          "Review it and click Create and send. Once it's paid, that child's remaining tuition payments go down by the same amount. If they're all paid already, it becomes credit on the family's account. The family's receipt says it was applied to tuition.",
      },
    ],
  },
  {
    id: "manage-invoices",
    platform: "web",
    topic: "My School",
    title: "Track, resend, mark paid or cancel an invoice",
    summary: "See every custom invoice in one list and follow up on the open ones.",
    keywords: [
      "invoices",
      "open invoices",
      "overdue invoice",
      "resend invoice",
      "mark paid",
      "cancel invoice",
      "invoice status",
    ],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open Invoices",
        description:
          "In Tuition, open the Invoices tab. The tiles show what's open, overdue and paid; click one to filter the list.",
        action: { label: "Open Invoices", path: myschool("tuition", "tab=invoices") },
      },
      {
        title: "Find an invoice",
        description: "Use All, Open, Overdue, Paid or Canceled, or search by title, family or child.",
      },
      {
        title: "Send or resend",
        description:
          "Click Send on an invoice you haven't sent yet, or Resend to email the family again.",
      },
      {
        title: "Mark paid or cancel",
        description:
          "Click Mark paid when a family pays by cash or check. Click Cancel to take back an invoice nobody has paid toward yet. The family can't pay it after that.",
      },
      {
        title: "Open the family",
        description: "Click the family's name to see their full tuition schedule on the Families tab.",
      },
    ],
  },
  {
    id: "send-tuition-invoice",
    platform: "web",
    topic: "My School",
    title: "Send a tuition invoice",
    summary: "Email a family the invoice for a scheduled tuition charge so they can pay it from the parent portal.",
    keywords: ["invoice", "send invoice", "bill family", "tuition", "charge", "email"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open the family",
        description: "On the Families tab, select the family.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Click Send invoice",
        description: "On the Schedule tab, click Send invoice next to a scheduled charge. The family pays it from Billing in the parent portal.",
        shot: "web/send-tuition-invoice-2",
      },
    ],
  },
  {
    id: "record-manual-payment",
    platform: "web",
    topic: "My School",
    title: "Record a cash or check payment",
    summary: "Mark a charge paid when a family pays outside the portal.",
    keywords: ["manual payment", "mark paid", "cash", "check", "offline payment", "record payment"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open the family's Schedule",
        description: "On the Families tab, select the family and open the Schedule tab.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Click Mark paid",
        description: "Click Mark paid next to the charge to open Record manual payment.",
      },
      {
        title: "Enter the amount",
        description: "Type the Payment amount and click Record payment. Paying more than the balance lowers future installments.",
      },
    ],
  },
  {
    id: "refund-waive-charge",
    platform: "web",
    topic: "My School",
    title: "Refund a payment or waive a charge",
    summary: "Forgive an overdue installment or late fee, or refund a payment a family made.",
    keywords: ["refund", "waive", "late fee", "forgive charge", "overdue", "credit"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open the family's Schedule",
        description: "On the Families tab, select the family and open the Schedule tab.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Waive a charge or late fee",
        description: "Click Waive charge on an overdue installment, or Waive late fee on a late fee, then confirm. Waiving an installment also waives its late fees.",
      },
      {
        title: "Refund a payment",
        description: "On the family's Payment history tab, click Refund, then Refund payment. Refunds can't be undone from here.",
      },
    ],
  },
  {
    id: "billing-split",
    platform: "web",
    topic: "My School",
    title: "Split tuition between guardians",
    summary: "Bill each guardian separately for their share of a family's tuition.",
    keywords: ["billing split", "split tuition", "divorced parents", "co-parent", "separate bills", "guardians"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Click Billing split",
        description: "On the Families tab, select the family and click Billing split. They need two parents with portal access.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Choose Split between guardians",
        description: "Enter each guardian's share as a percentage. The total must equal 100%.",
      },
      {
        title: "Click Save",
        description: "Each guardian then gets separate charges for their share. Choose Combined billing to go back to one bill.",
      },
    ],
  },
  {
    id: "autopay",
    platform: "web",
    topic: "My School",
    title: "Check a family's autopay",
    summary: "See whether a family pays tuition automatically and has a card on file.",
    keywords: ["autopay", "automatic payments", "card on file", "recurring", "failed payment"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open the Autopay tab",
        description: "On the Families tab, select the family and open the Autopay tab.",
        action: { label: "Open Families", path: myschool("tuition", "tab=families") },
      },
      {
        title: "Read the status",
        description: "It shows On, Partial or Off, whether each parent has autopay and a card on file, and the last failed autopay.",
      },
      {
        title: "Families turn it on",
        description: "Parents turn on autopay themselves from Billing in the parent portal.",
      },
    ],
  },
  {
    id: "rate-catalog-fees",
    platform: "web",
    topic: "My School",
    title: "Edit rates, payment options and fees",
    summary: "Change a rate plan's tuition rates, payment schedules and one-time fees from the Rate catalog.",
    keywords: ["rate catalog", "tuition rates", "payment options", "fees", "installments", "default schedule"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Pick a rate plan",
        description: "On the Rate catalog tab, select the plan from the list.",
        action: { label: "Open Rate catalog", path: myschool("tuition", "tab=catalog") },
      },
      {
        title: "Edit tuition rates",
        description: "On Tuition rates, click the pencil next to a rate or Add tuition rate.",
      },
      {
        title: "Set payment options",
        description: "On Payment options, choose the schedules families can pick and click Set as default on one. Click Save payment options.",
        shot: "web/rate-catalog-fees-3",
      },
      {
        title: "Add fees",
        description: "On Fees, click Add fee for one-time fees charged at enrollment.",
      },
    ],
  },
  {
    id: "late-fee-rules",
    platform: "web",
    topic: "My School",
    title: "Set up late fees",
    summary: "Choose whether overdue tuition gets an automatic late fee, how much, and when.",
    keywords: ["late fee", "overdue", "grace period", "reminder", "tuition rules", "penalty"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Open Rules",
        description: "On the Rules tab, open Late fees.",
        action: { label: "Open Rules", path: myschool("tuition", "tab=rules") },
      },
      {
        title: "Turn late fees on",
        description: "Choose Yes, charge late fees automatically. Set the amount, check day, grace days and reminder days.",
      },
      {
        title: "Choose if fees repeat",
        description: "Pick Yes, each month until paid, or No, one time per billing period. Click Save settings.",
      },
      {
        title: "Override a month",
        description: "Pick a year, month and day under Add or edit an override, then click Add override.",
      },
    ],
  },
  {
    id: "tuition-agreement-forms",
    platform: "web",
    topic: "My School",
    title: "Send a tuition agreement to families",
    summary: "Publish a service-for-tuition agreement for specific families to review and sign from billing.",
    keywords: ["tuition agreement", "contract", "service for tuition", "work trade", "sign", "forms"],
    requiredFeatures: needs("tuition"),
    steps: [
      {
        title: "Click New agreement",
        description: "Open the Forms tab in Tuition.",
        action: { label: "Open Tuition forms", path: myschool("tuition", "tab=forms") },
      },
      {
        title: "Upload or build it",
        description: "Pick Upload a file or Build a form. Add a title, optional due date and Require signature.",
      },
      {
        title: "Choose the families",
        description: "Pick One or more families, or Choose recipients when you send. Then click Send to families.",
      },
      {
        title: "Track signatures",
        description: "Open the agreement to see Family signatures and who still needs to sign.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Friday Branch                                                       */
  /* ------------------------------------------------------------------ */
  {
    id: "friday-branch-schedule-roster",
    platform: "web",
    topic: "My School",
    title: "Build Friday Branch classes and rosters",
    summary: "Set up Friday Branch blocks, time slots and classes, then email class rosters.",
    keywords: ["friday branch", "enrichment", "classes", "time slot", "roster", "flyer", "signup"],
    requiredFeatures: needs("friday_branch"),
    steps: [
      {
        title: "Add a block",
        description: "Click Add block, then Edit block details to name it and set its Friday dates. Click Save schedule.",
        action: { label: "Open Friday Branch", path: myschool("friday_branch") },
      },
      {
        title: "Add time slot",
        description: "Choose when this group of classes starts on Friday. You can add the first class at the same time.",
      },
      {
        title: "Add a class",
        description: "Click Add class at the slot's time, fill in the details and click Save class. Upload PDF flyer adds a flyer families can view.",
      },
      {
        title: "Send roster",
        description: "Click Send roster on a class, add recipient emails, and check Preview email before you send.",
      },
      {
        title: "Pause parent signup",
        description: "Pause parent signup hides Friday Branch from families. Click Resume parent signup to open it again.",
      },
    ],
  },
];
