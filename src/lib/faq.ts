import { PRICING_SHORT_SUMMARY } from "@/lib/marketing/pricing";

export type FaqItem = {
  question: string;
  answer: string;
};

export const HOME_FAQ: FaqItem[] = [
  {
    question: "What is MudKitchen?",
    answer:
      "MudKitchen is microschool software: an all-in-one operating system for microschools and small private schools. It brings enrollment, tuition and billing, parent communication, student records, and daily school operations into one platform — built inside a real microschool to replace the patchwork of spreadsheets, form builders, and disconnected tools founders typically stitch together.",
  },
  {
    question: "Who is MudKitchen built for?",
    answer:
      "MudKitchen is built for microschool founders, school administrators, and private school operators who need parents, teachers, and admins aligned in one system. Whether you are launching a new microschool or running an established program, MudKitchen is designed for teams that want one shared place for enrollment, communication, billing, and operations.",
  },
  {
    question: "What tools does MudKitchen replace?",
    answer:
      "MudKitchen replaces the common stack of separate tools for school websites, enrollment forms, parent email and texts, tuition billing, student spreadsheets, and admin task tracking. Instead of running your school across five or more apps, your team works from one system where everyone knows where things live and what needs attention next.",
  },
  {
    question: "Does MudKitchen include a school website and enrollment?",
    answer:
      "Yes. MudKitchen includes a branded public school website with programs, team profiles, FAQs, and enrollment pathways. Families can apply, submit health information and emergency contacts, upload documents, and complete registration — all connected to your admin dashboard, tuition setup, and parent portal.",
  },
  {
    question: "How much does MudKitchen cost?",
    answer: `${PRICING_SHORT_SUMMARY} Full details: trymudkitchen.com/pricing.`,
  },
  {
    question: "How do I get started or book a demo?",
    answer:
      "Book a free 30-minute demo at trymudkitchen.com/get-started. You will walk through your school with the founder who built MudKitchen to run a real microschool first — no commitment and no sales pressure, just a practical conversation about your enrollment, billing, and operations needs.",
  },
];
