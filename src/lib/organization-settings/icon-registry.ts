import type { LucideIcon } from "lucide-react";
import {
  BarChart2,
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock,
  CreditCard,
  DollarSign,
  Eye,
  FileText,
  Folder,
  GitBranch,
  GraduationCap,
  Heart,
  Home,
  Image,
  LayoutDashboard,
  Lightbulb,
  ListFilter,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Puzzle,
  School,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";

export { DEFAULT_FEATURE_ICON_SLUG } from "./feature-icon-defaults";

export type FeatureIconOption = {
  slug: string;
  label: string;
  icon: LucideIcon;
};

const ICON_MAP: Record<string, LucideIcon> = {
  bell: Bell,
  "layout-dashboard": LayoutDashboard,
  "graduation-cap": GraduationCap,
  users: Users,
  "book-open": BookOpen,
  heart: Heart,
  "heart-pulse": Heart,
  "dollar-sign": DollarSign,
  megaphone: Megaphone,
  mail: Mail,
  "map-pin": MapPin,
  eye: Eye,
  puzzle: Puzzle,
  school: School,
  "message-square": MessageSquare,
  "calendar-days": CalendarDays,
  "clipboard-list": ClipboardList,
  home: Home,
  image: Image,
  "file-text": FileText,
  folder: Folder,
  clock: Clock,
  wallet: Wallet,
  "bar-chart-2": BarChart2,
  "git-branch": GitBranch,
  "user-check": UserCheck,
  "trending-up": TrendingUp,
  lightbulb: Lightbulb,
  "list-filter": ListFilter,
  "credit-card": CreditCard,
};

export const FEATURE_ICON_OPTIONS: FeatureIconOption[] = [
  { slug: "bell", label: "Bell", icon: Bell },
  { slug: "layout-dashboard", label: "Dashboard", icon: LayoutDashboard },
  { slug: "graduation-cap", label: "Graduation cap", icon: GraduationCap },
  { slug: "users", label: "Users", icon: Users },
  { slug: "book-open", label: "Book", icon: BookOpen },
  { slug: "heart", label: "Heart", icon: Heart },
  { slug: "heart-pulse", label: "Heart pulse", icon: Heart },
  { slug: "dollar-sign", label: "Dollar", icon: DollarSign },
  { slug: "megaphone", label: "Megaphone", icon: Megaphone },
  { slug: "mail", label: "Mail", icon: Mail },
  { slug: "map-pin", label: "Map pin", icon: MapPin },
  { slug: "eye", label: "Eye", icon: Eye },
  { slug: "school", label: "School", icon: School },
  { slug: "message-square", label: "Message", icon: MessageSquare },
  { slug: "calendar-days", label: "Calendar", icon: CalendarDays },
  { slug: "clipboard-list", label: "Clipboard", icon: ClipboardList },
  { slug: "home", label: "Home", icon: Home },
  { slug: "image", label: "Image", icon: Image },
  { slug: "file-text", label: "Document", icon: FileText },
  { slug: "folder", label: "Folder", icon: Folder },
  { slug: "clock", label: "Clock", icon: Clock },
  { slug: "wallet", label: "Wallet", icon: Wallet },
  { slug: "bar-chart-2", label: "Chart", icon: BarChart2 },
  { slug: "puzzle", label: "Puzzle", icon: Puzzle },
  { slug: "git-branch", label: "Branch", icon: GitBranch },
  { slug: "user-check", label: "User check", icon: UserCheck },
  { slug: "trending-up", label: "Trending up", icon: TrendingUp },
  { slug: "lightbulb", label: "Lightbulb", icon: Lightbulb },
  { slug: "list-filter", label: "List filter", icon: ListFilter },
  { slug: "credit-card", label: "Credit card", icon: CreditCard },
];

export function getFeatureIcon(slug: string | undefined): LucideIcon {
  if (!slug) return Puzzle;
  return ICON_MAP[slug] ?? Puzzle;
}
