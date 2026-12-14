"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { getNavForRole } from "@/config/navigation";
import { ROLE_LABELS, type UserRole } from "@/types/auth";

interface SidebarProps {
  role: UserRole;
  onNavigate?: () => void;
}

interface NavGroupDefinition {
  id: string;
  label: string;
  routes: string[];
}

const NAV_GROUPS: NavGroupDefinition[] = [
  {
    id: "overview",
    label: "Overview",
    routes: ["/dashboard"],
  },
  {
    id: "ministry",
    label: "Ministry & Care",
    routes: [
      "/membership",
      "/attendance",
      "/pastoral-records",
      "/events",
      "/announcements",
    ],
  },
  {
    id: "stewardship",
    label: "Reports & Finance",
    routes: [
      "/weekly-reports",
      "/finance",
      "/tithes",
      "/donations",
      "/expenses",
      "/analytics",
    ],
  },
  {
    id: "administration",
    label: "Administration",
    routes: ["/users", "/audit-logs", "/settings"],
  },
];

export function Sidebar({ role, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const navItems = getNavForRole(role);
  const roleLabel = ROLE_LABELS[role];
  const [logoError, setLogoError] = useState(false);

  const matchedHrefs = new Set<string>();
  const groupedNav = NAV_GROUPS.map((group) => {
    const items = navItems.filter((item) => {
      const isMatch = group.routes.includes(item.href);
      if (isMatch) matchedHrefs.add(item.href);
      return isMatch;
    });
    return { ...group, items };
  }).filter((group) => group.items.length > 0);

  const ungroupedItems = navItems.filter(
    (item) => !matchedHrefs.has(item.href)
  );
  if (ungroupedItems.length > 0) {
    groupedNav.push({
      id: "other",
      label: "More",
      routes: [],
      items: ungroupedItems,
    });
  }

  return (
    <aside className="flex h-full flex-col border-r border-white/10 bg-gradient-to-b from-[#0A2240] via-[#0D2B4E] to-[#081D38] text-white">
      {/* Church Logo & Ministry Identity */}
      <div className="border-b border-white/10 px-3.5 py-4 lg:px-4 lg:pt-6 lg:pb-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="group flex flex-col items-center text-center"
        >
          <div className="mb-2 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-300/40 bg-white shadow-lg ring-4 ring-white/5 transition-transform group-hover:scale-[1.03] lg:mb-3 lg:h-16 lg:w-16">
            {!logoError ? (
              <img
                src="/logo.png"
                alt="Life for All Nations Ministry"
                className="h-full w-full object-cover"
                onError={() => setLogoError(true)}
              />
            ) : (
              <Shield className="h-6 w-6 text-[#0D2B4E] lg:h-8 lg:w-8" />
            )}
          </div>

          <p className="text-[13px] font-bold leading-snug tracking-tight text-white lg:text-sm">
            Life for All Nations
            <br />
            Ministry
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-sky-200/75 lg:mt-1 lg:text-[11px]">
            Word of Life Victory Center
          </p>

          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-[#2E8B57]/20 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-200 uppercase lg:mt-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {roleLabel}
          </span>
        </Link>
      </div>

      {/* Grouped Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-3.5 overflow-y-auto px-2.5 py-3 lg:space-y-5 lg:px-3 lg:py-4"
      >
        {groupedNav.map((group) => (
          <div key={group.id} className="space-y-0.5 lg:space-y-1">
            <p className="px-2.5 pb-0.5 text-[10px] font-semibold tracking-[0.14em] text-sky-200/50 uppercase lg:px-3 lg:pb-1">
              {group.label}
            </p>

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(`${item.href}/`));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all lg:gap-3 lg:px-3 lg:py-2.5",
                    isActive
                      ? "bg-[#2E8B57] text-white shadow-[0_4px_12px_rgba(46,139,87,0.35)]"
                      : "text-slate-200/85 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors lg:h-7 lg:w-7",
                      isActive
                        ? "bg-white/15 text-white"
                        : "bg-white/5 text-sky-200/80 group-hover:bg-white/10 group-hover:text-white"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                  </span>

                  <span className="min-w-0 flex-1 truncate">{item.title}</span>

                  {isActive && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-200" />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Version Footer Bar */}
      <div className="border-t border-white/10 bg-[#071A33]/90 px-3.5 py-2.5 lg:px-4 lg:py-3">
        <div className="flex items-center justify-between text-[11px] font-medium text-sky-200/75">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2E8B57]" />
            LFANM ChMS
          </span>
          <span className="rounded-md bg-[#186043]/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-100">
            v1.0.0
          </span>
        </div>
      </div>
    </aside>
  );
}