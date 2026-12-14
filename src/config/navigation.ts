import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  Wallet,
  HeartHandshake,
  Coins,
  Receipt,
  BookOpenCheck,
  CalendarDays,
  Megaphone,
  BarChart3,
  Building2,
  ShieldCheck,
  History,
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
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["administrator", "pastor", "secretary"],
  },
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
    icon: FileSpreadsheet,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Finance",
    href: "/finance",
    icon: Wallet,
    roles: ["administrator", "pastor", "secretary"],
  },
  {
    title: "Donations",
    href: "/donations",
    icon: HeartHandshake,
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
  {
    title: "Reports & Analytics",
    href: "/analytics",
    icon: BarChart3,
    roles: ["administrator", "pastor"],
  },
  {
    title: "Church Branches",
    href: "/branches",
    icon: Building2,
    roles: ["administrator"],
  },
  {
    title: "Users & Roles",
    href: "/users",
    icon: ShieldCheck,
    roles: ["administrator"],
  },
  {
    title: "Audit Logs",
    href: "/audit-logs",
    icon: History,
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