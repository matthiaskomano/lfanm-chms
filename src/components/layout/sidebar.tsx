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
  ministryName?: string;
  branchName?: string | null;
  branchLogoUrl?: string | null;
}

interface NavGroupDefinition {
  id: string;
  label: string;
  hideLabel?: boolean;
  routes: string[];
}

const SECRETARY_HIDDEN_ROUTES = new Set(["/finance", "/tithes", "/expenses"]);

const NAV_GROUPS: NavGroupDefinition[] = [
  {
    id: "overview",
    label: "Overview",
    hideLabel: true,
    routes: ["/dashboard"],
  },
  {
    id: "ministry-management",
    label: "Ministry Management",
    routes: [
      "/branches",
      "/users",
      "/reports",
      "/financial-overview",
      "/consolidated-reports",
      "/analytics",
    ],
  },
  {
    id: "church-operations",
    label: "Church Operations",
    routes: [
      "/membership",
      "/attendance",
      "/weekly-reports",
      "/finance",
      "/donations",
      "/tithes",
      "/expenses",
      "/pastoral-records",
      "/events",
      "/announcements",
    ],
  },
  {
    id: "system",
    label: "System",
    routes: ["/audit-logs", "/settings"],
  },
];

export function Sidebar({
  role,
  onNavigate,
  ministryName = "Life for All Nations Ministry",
  branchName = null,
  branchLogoUrl,
}: SidebarProps) {
  const pathname = usePathname();
  const roleLabel = ROLE_LABELS[role];
  const isAdminRole = roleLabel.toLowerCase().includes("admin");
  const isSecretaryRole =
    String(role).toLowerCase().includes("secretary") ||
    roleLabel.toLowerCase().includes("secretary");

  const navItems = getNavForRole(role).filter(
    (item) => !(isSecretaryRole && SECRETARY_HIDDEN_ROUTES.has(item.href))
  );

  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);
  const primaryLogo = branchLogoUrl?.trim() || "/logo.png";
  const activeLogoSrc = !failedSrcs.includes(primaryLogo)
    ? primaryLogo
    : !failedSrcs.includes("/logo.png")
      ? "/logo.png"
      : null;

  const displayTitle =
    ministryName === "Life for All Nations Ministry"
      ? "Life for All Nations"
      : ministryName;

  const showBranchSubtitle = Boolean(
    branchName &&
      branchName.trim().toLowerCase() !== ministryName.trim().toLowerCase() &&
      branchName.trim().toLowerCase() !== displayTitle.trim().toLowerCase()
  );

  const subtitleText =
    isAdminRole &&
    (!branchName || branchName === "Word of Life Victory Center")
      ? "Ministry Management System"
      : showBranchSubtitle
        ? branchName
        : "Ministry Management System";

  const matchedHrefs = new Set<string>();
  const groupedNav = NAV_GROUPS.map((group) => {
    const items = navItems
      .filter((item) => {
        const isMatch = group.routes.includes(item.href);
        if (isMatch) matchedHrefs.add(item.href);
        return isMatch;
      })
      .sort(
        (a, b) => group.routes.indexOf(a.href) - group.routes.indexOf(b.href)
      );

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
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-gradient-to-b from-[#081F3B] via-[#0B2648] to-[#071B34] text-white">
      {/* Pinned Top: Ministry Emblem & System Title */}
      <div className="shrink-0 px-4 pt-5 pb-4 lg:pt-6 lg:pb-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="group flex flex-col items-center text-center"
        >
          <div className="mb-2.5 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400/80 bg-[#0A2240] shadow-lg ring-4 ring-white/5 transition-transform group-hover:scale-[1.03] lg:h-[74px] lg:w-[74px]">
            {activeLogoSrc ? (
              <img
                src={activeLogoSrc}
                alt={branchName || ministryName}
                className="h-full w-full object-cover"
                onError={() =>
                  setFailedSrcs((prev) =>
                    prev.includes(activeLogoSrc)
                      ? prev
                      : [...prev, activeLogoSrc]
                  )
                }
              />
            ) : (
              <Shield className="h-7 w-7 text-amber-300 lg:h-9 lg:w-9" />
            )}
          </div>

          <p className="line-clamp-2 text-[15px] font-bold leading-tight tracking-tight text-white">
            {displayTitle}
          </p>

          <p className="mt-1 line-clamp-1 text-[11px] font-medium text-sky-200/80">
            {subtitleText}
          </p>
        </Link>
      </div>

      {/* Scrollable Middle: Grouped Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4 [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin]"
      >
        {groupedNav.map((group) => (
          <div key={group.id} className="space-y-0.5">
            {!group.hideLabel && (
              <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.12em] text-sky-200/55 uppercase">
                {group.label}
              </p>
            )}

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
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors",
                    isActive
                      ? "bg-[#229653] font-semibold text-white shadow-[0_4px_12px_rgba(34,150,83,0.35)]"
                      : "font-medium text-slate-200/90 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive
                        ? "text-white"
                        : "text-sky-200/80 group-hover:text-white"
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Pinned Bottom: Compact Role & Version Footer */}
      <div className="shrink-0 border-t border-white/10 bg-[#06162B]/85 px-4 py-2.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-sky-200/75">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#229653]" />
            <span className="truncate">{roleLabel}</span>
          </span>
          <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
            v1.0
          </span>
        </div>
      </div>
    </div>
  );
}