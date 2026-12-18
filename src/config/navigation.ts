import {
  Home,
  Church,
  Users,
  Layers,
  BarChart3,
  CalendarCheck,
  FileText,
  Banknote,
  Heart,
  Coins,
  Receipt,
  BookOpenCheck,
  CalendarDays,
  Megaphone,
  Clock,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types/auth";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
}

export const SIDEBAR_NAV: NavItem[] = [
  // Overview
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Home,
    roles: ["administrator", "pastor", "secretary"],
  },

  // Ministry Management
  {
    title: "Church Branches",
    href: "/branches",
    icon: Church,
    roles: ["administrator"],
  },
  {
    title: "Users & Roles",
    href: "/users",
    icon: Users,
    roles: ["administrator"],
  },
  {
    title: "Reports (All Branches)",
    href: "/reports",
    icon: FileText,
    roles: ["administrator"],
  },
  {
    title: "Financial Overview",
    href: "/financial-overview",
    icon: BarChart3,
    roles: ["administrator"],
  },
  {
    title: "Consolidated Reports",
    href: "/analytics",
    icon: Layers,
    roles: ["administrator", "pastor"],
  },

  // Church Operations
  {
    title: "Membership",
    href: "/membership",
    icon: Users,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Attendance",
    href: "/attendance",
    icon: CalendarCheck,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Weekly Reports",
    href: "/weekly-reports",
    icon: FileText,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Finance",
    href: "/finance",
    icon: Banknote,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Donations",
    href: "/donations",
    icon: Heart,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Tithes",
    href: "/tithes",
    icon: Coins,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Expenses",
    href: "/expenses",
    icon: Receipt,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Pastoral Records",
    href: "/pastoral-records",
    icon: BookOpenCheck,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Events & Activities",
    href: "/events",
    icon: CalendarDays,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Announcements",
    href: "/announcements",
    icon: Megaphone,
    roles: ["administrator", "pastor", "secretary"],
  },

  // System
  {
    title: "Audit Logs",
    href: "/audit-logs",
    icon: Clock,
    roles: ["administrator", "pastor"],
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["administrator"],
  },
];

export function getNavForRole(role: UserRole): NavItem[] {
  return SIDEBAR_NAV.filter((item) => item.roles.includes(role));
}