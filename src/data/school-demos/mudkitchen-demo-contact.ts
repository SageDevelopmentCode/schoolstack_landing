export const mudkitchenDemoContact = {
  heading: "Ready for next steps?",
  subheading:
    "Let's set up a time to walk through how this concept could work for your school — or reach out directly by email or phone.",
  scheduler: {
    heading: "Pick a time",
    subheading: "20-minute walkthrough · Video call · Central (CT)",
  },
  contact: {
    eyebrow: "Or reach out directly",
    email: "julius@trymudkitchen.com",
    phone: "(562) 332-4687",
    phoneHref: "tel:+15623324687",
    blurb: "Prefer to talk first? Email or text/call and we'll find a time.",
  },
  form: {
    nameLabel: "Your name",
    namePlaceholder: "Your name",
    emailLabel: "Your email",
    emailPlaceholder: "you@school.com",
    schoolLabel: "Your school",
    schoolPlaceholder: "School name",
    contactHint: "Enter your name, email and school above to confirm a time slot.",
    successTitle: "You're booked.",
    successMessage:
      "We'll see you on {date} at {time} Central (CT). We'll email your meeting link 24 hours before.",
    /** When the booking came back with the standing call link (DEMO_MEETING_LINK). */
    successMessageWithLink:
      "We'll see you on {date} at {time} Central (CT). Your meeting link is in your confirmation email and calendar invite, and right here.",
    joinLabel: "Open the meeting link",
  },
  feedback: {
    heading: "Got any questions or comments?",
    subheading:
      "Share your thoughts on this prototype — questions, ideas, or anything you'd like us to know.",
    inputPlaceholder: "Share your thoughts, questions, or feedback…",
    submitLabel: "Send feedback",
    successTitle: "Thanks — we got your feedback.",
    successMessage: "We'll review your notes and follow up if needed.",
  },
} as const;
