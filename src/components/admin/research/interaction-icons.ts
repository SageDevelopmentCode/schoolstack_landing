import { CalendarCheck, CalendarPlus, FileText, Footprints, Inbox, MessageSquare, Monitor, QrCode, type LucideIcon } from "lucide-react";
import type { InteractionKind } from "./research-ui";

/** One icon per thing a school can do: scan the letter QR, open its snapshot or demo, tap Book or Text, book, reply. */
export const INTERACTION_ICON: Record<InteractionKind, LucideIcon> = {
  letter_scan: QrCode,
  snapshot_opened: FileText,
  demo_opened: Monitor,
  demo_step_reached: Footprints,
  book_opened: CalendarPlus,
  text_tapped: MessageSquare,
  booked: CalendarCheck,
  replied: Inbox,
};
