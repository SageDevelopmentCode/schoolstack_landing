import type { HelpShotSpec } from "../types";

/**
 * Mobile app shots for the help center's Mobile app tab. Captured in the iOS simulator signed in
 * as the "Your School" admin (morgan@your-school.test) on LOCAL Supabase. `path` is the expo-router
 * path after /school-admin/your-school/; detail screens are reached by the taps in `setup`.
 */
export const mobileShotSpecs: HelpShotSpec[] = [
  // ---------------------------------------------------------------- Get the app
  {
    id: "mobile/mobile-sign-in-2",
    platform: "mobile",
    path: "",
    setup: [
      "Start signed out, on the app's first screen",
      "Tap Log in to continue",
      "Type morgan@your-school.test in Email (don't send the code)",
    ],
    needs: "Nothing beyond a signed-out app.",
    caption: "Mobile · Sign in",
    alt: "The Sign in to your school screen with an email filled in above the Send verification code button.",
  },

  // ---------------------------------------------------------------- Dashboard
  {
    id: "mobile/mobile-dashboard-1",
    platform: "mobile",
    path: "dashboard",
    setup: [],
    needs:
      "Admissions pipeline (Theo Nguyen and Ruby Brooks submitted) so the work queue has items; recent school activity rows; setup complete so Setup progress is hidden.",
    caption: "Mobile · Dashboard",
    alt: "The admin Dashboard with the Overview and Attendance switch and a work queue of things that need attention.",
  },
  {
    id: "mobile/mobile-get-help-2",
    platform: "mobile",
    path: "dashboard",
    setup: ["Scroll to the Need help? card", "Tap Get help", "Tap the General question topic"],
    caption: "Mobile · Get help",
    alt: "The Get help sheet with a Topic menu, a description box and an upload area for screenshots.",
  },

  // ---------------------------------------------------------------- Admissions
  {
    id: "mobile/mobile-review-application-1",
    platform: "mobile",
    path: "admissions/submissions",
    setup: [],
    needs:
      "Applications in several statuses: Theo Nguyen and Ruby Brooks submitted, Mateo Silva under review, Finn Walsh observation, Ada Okafor accepted, Owen Park enrolling.",
    caption: "Mobile · Admissions",
    alt: "The Admissions list with application count tiles, status filter chips and a Review strip for the newest submission.",
  },
  {
    id: "mobile/mobile-review-application-3",
    platform: "mobile",
    path: "admissions/submissions",
    setup: ["Tap Theo Nguyen's application (Submitted)", "Scroll to the Decision card"],
    needs: "Theo Nguyen's application in Submitted status with a filled-in application form.",
    caption: "Mobile · Application",
    alt: "An application's Decision card with Accept, Mark under review and Decline buttons.",
  },
  {
    id: "mobile/mobile-mark-enrolled-2",
    platform: "mobile",
    path: "admissions/submissions",
    setup: ["Tap the Enrolling filter chip", "Tap Owen Park's application", "Scroll to the Enrollment card"],
    needs: "Owen Park's application in Enrolling status with a published enrollment checklist (half done is fine).",
    caption: "Mobile · Enrollment",
    alt: "An enrolling application's Enrollment card with the Mark enrolled button.",
  },

  // ---------------------------------------------------------------- Students
  {
    id: "mobile/mobile-student-classrooms-2",
    platform: "mobile",
    path: "students",
    setup: ["Tap Emma Mitchell", "Tap Change on the Classrooms card"],
    needs: "Two classrooms (Little Learners and Explorers); Emma Mitchell enrolled in Little Learners.",
    caption: "Mobile · Students",
    alt: "The Assign classrooms sheet for a student with a search box and classroom choices.",
  },
  {
    id: "mobile/mobile-student-health-1",
    platform: "mobile",
    path: "students",
    setup: ["Tap Emma Mitchell", "Tap Health"],
    needs: "Emma Mitchell's Peanuts allergy (high severity, with treatment notes).",
    caption: "Mobile · Student health",
    alt: "A student's Health tab with Allergies, a medication on file, and the Add allergy and Add medication buttons.",
  },

  // ---------------------------------------------------------------- Messages
  {
    id: "mobile/mobile-new-conversation-2",
    platform: "mobile",
    path: "messages",
    setup: ["Tap New", "Tap New conversation"],
    needs: "Several parents and staff (Maya Rivera, Priya Shah, Ben Carter) as contacts; at least one existing thread so a row shows Open conversation.",
    caption: "Mobile · Messages",
    alt: "The Start a conversation sheet with a contact search, All, Parents and Staff filters and a list of people.",
  },
  {
    id: "mobile/mobile-bulk-message-2",
    platform: "mobile",
    path: "messages",
    setup: ["Tap New", "Tap Bulk message", "Tap Little Learners under Program"],
    needs: "Programs Little Learners and Lower School with enrolled families whose guardians have parent accounts.",
    caption: "Mobile · Bulk message",
    alt: "The Bulk message sheet with a program selected and a Continue button showing how many parents it reaches.",
  },

  // ---------------------------------------------------------------- Attendance & staff
  {
    id: "mobile/mobile-attendance-pickup-1",
    platform: "mobile",
    path: "more/attendance",
    setup: [],
    needs: "Today's roll call in progress: some students present or absent, some Not marked.",
    caption: "Mobile · Attendance",
    alt: "Today's attendance roster with filter chips and a Mark Present button on each student.",
  },
  {
    id: "mobile/mobile-attendance-pickup-3",
    platform: "mobile",
    path: "more/attendance",
    setup: ["Tap Pickup on Emma Mitchell's row"],
    needs: "Emma Mitchell marked Present today; her authorized pickup contacts David Mitchell and Ruth Mitchell plus guardian Sarah.",
    caption: "Mobile · Pickup",
    alt: "The Record pickup sheet asking who picked up a student, with guardians and authorized pickup contacts to choose.",
  },
  {
    id: "mobile/mobile-staff-hours-1",
    platform: "mobile",
    path: "more/staff-hours",
    setup: [],
    needs: "At least one staff member clocked in right now (an open session today) plus completed sessions earlier today.",
    caption: "Mobile · Staff hours",
    alt: "The Staff hours Live view with who is clocked in now and today's completed sessions.",
  },
  {
    id: "mobile/mobile-staff-hours-3",
    platform: "mobile",
    path: "more/staff-hours",
    setup: ["Tap Requests"],
    needs: "One pending hour adjustment request with current and proposed times.",
    caption: "Mobile · Hour adjustments",
    alt: "A pending hour adjustment showing current and proposed times with Approve and Deny buttons.",
  },
  {
    id: "mobile/mobile-staff-access-learners-2",
    platform: "mobile",
    path: "more/staff",
    setup: ["Tap Maya Rivera", "Tap Portal access"],
    needs: "Maya Rivera linked to a login that has signed in, so access shows as on and Portal active.",
    caption: "Mobile · Staff",
    alt: "A staff member's Portal access tab showing portal access is on, the linked account and the last sign-in.",
  },

  // ---------------------------------------------------------------- More
  {
    id: "mobile/mobile-schedule-events-slots-3",
    platform: "mobile",
    path: "more/schedule?tab=tours",
    setup: ["Tap the next Tuesday highlighted as open"],
    needs: "Open tour slots on Tue and Thu mornings, and Olivia Grant's tour booked at 9:30 AM next Tuesday.",
    caption: "Mobile · Schedule",
    alt: "A day's tour slots with 30-minute times marked Open, Closed or Booked.",
  },
  {
    id: "mobile/mobile-bulletin-post-review-4",
    platform: "mobile",
    path: "more/bulletin?tab=pending",
    setup: ["Tap Review on the Waiting longest strip"],
    needs:
      "Community posts on (Families can send posts) and one parent-sent post waiting for review (e.g. from Sarah Mitchell). Not in the features seed yet.",
    caption: "Mobile · Bulletin",
    alt: "The review sheet for a family's bulletin post with a preview and the Approve & publish and Decline buttons.",
  },
  {
    id: "mobile/mobile-photos-1",
    platform: "mobile",
    path: "more/photos",
    setup: [],
    needs: "About a dozen photos over several days.",
    caption: "Mobile · Photos",
    alt: "The Photos gallery grid with Upload, Photo permissions and Select buttons.",
  },
  {
    id: "mobile/mobile-committees-3",
    platform: "mobile",
    path: "more/committees",
    setup: ["Tap Join requests"],
    needs: "A pending committee join request, and committees with duty roles to choose from.",
    caption: "Mobile · Committees",
    alt: "A committee join request with Access level and Duty role choices and Approve and Decline buttons.",
  },
];
