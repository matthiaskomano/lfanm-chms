"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  FileText,
  Globe,
  Loader2,
  LogOut,
  Search,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
import { setActiveBranchAction } from "@/app/actions/branch-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationItem } from "@/lib/notifications";
import { MobileNav } from "./mobile-nav";
import { NotificationsMenu } from "./notifications-menu";
import { ROLE_LABELS, type UserRole } from "@/types/auth";

export interface HeaderBranchOption {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
  status: "active" | "inactive";
}

interface HeaderProps {
  fullName: string;
  email: string;
  role: UserRole;
  notifications?: NotificationItem[];
  branches?: HeaderBranchOption[];
  selectedChurchId?: string | null;
  activeBranchName?: string | null;
}

export function Header({
  fullName,
  email,
  role,
  notifications = [],
  branches = [],
  selectedChurchId = null,
  activeBranchName = null,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSwitching, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const roleLabel = ROLE_LABELS[role];
  const isCentralAdmin = role === "administrator";
  const isScopedToBranch = isCentralAdmin && Boolean(selectedChurchId);
  const isDashboardHome = pathname === "/dashboard";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const headerSubtitle = useMemo(() => {
    if (isCentralAdmin) {
      if (isScopedToBranch && activeBranchName) {
        return `${activeBranchName} · Branch Overview and Management`;
      }
      return "Ministry-Wide Overview and Branch Management";
    }
    if (role === "pastor") {
      return "Oversee your church and approve reports";
    }
    if (role === "secretary") {
      return "Manage your church records and submit weekly reports";
    }
    return activeBranchName
      ? `${activeBranchName} · Welcome back, ${fullName}`
      : `Welcome back, ${fullName}`;
  }, [isCentralAdmin, isScopedToBranch, activeBranchName, role, fullName]);

  const trimmedQuery = searchQuery.trim();

  const matchingBranches = useMemo(() => {
    if (!isCentralAdmin || !trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    return branches
      .filter((branch) => {
        const display = (branch.branch_name || branch.name).toLowerCase();
        return (
          display.includes(q) || branch.branch_code.toLowerCase().includes(q)
        );
      })
      .slice(0, 4);
  }, [branches, isCentralAdmin, trimmedQuery]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleBranchChange = (nextBranchId: string) => {
    startTransition(async () => {
      const res = await setActiveBranchAction(nextBranchId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.success) {
        setSearchOpen(false);
        setSearchQuery("");
        router.refresh();
      }
    });
  };

  const navigateToSearch = (targetPath: string) => {
    const querySuffix = trimmedQuery
      ? `?q=${encodeURIComponent(trimmedQuery)}`
      : "";
    setSearchOpen(false);
    router.push(`${targetPath}${querySuffix}`);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!trimmedQuery) return;

    const q = trimmedQuery.toLowerCase();
    if (q.includes("report")) {
      navigateToSearch("/weekly-reports");
      return;
    }
    if (q.includes("branch") && isCentralAdmin) {
      navigateToSearch("/branches");
      return;
    }
    if (q.includes("event")) {
      navigateToSearch("/events");
      return;
    }
    if (
      q.includes("finance") ||
      q.includes("tithe") ||
      q.includes("offering") ||
      q.includes("expense")
    ) {
      navigateToSearch("/finance");
      return;
    }

    navigateToSearch("/membership");
  };

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-[0_1px_3px_rgba(13,43,78,0.05)] backdrop-blur-md lg:px-6">
      {/* Left: Mobile Nav + Dashboard Title & Subtitle */}
      <div className="flex min-w-0 items-center gap-3">
        <MobileNav role={role} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold leading-tight tracking-tight text-[#0D2B4E] sm:text-xl">
              {roleLabel} Dashboard
            </h1>
            {!isCentralAdmin && activeBranchName && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/90 bg-[#E9F7EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#186043] xl:inline-flex">
                <Building2 className="h-3 w-3 shrink-0 text-[#1F8A4C]" />
                <span className="max-w-[180px] truncate">
                  {activeBranchName}
                </span>
              </span>
            )}
          </div>
          <p className="truncate text-xs font-medium text-slate-500">
            {headerSubtitle}
          </p>
        </div>
      </div>

      {/* Right: Search Input + Optional Branch Switcher (Non-Dashboard Pages) + Bell + Profile */}
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
        {/* Global Search Bar */}
        <div
          ref={searchContainerRef}
          className="relative hidden md:block md:w-64 lg:w-80"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearchOpen(false);
              }}
              placeholder="Search members, reports, branches..."
              aria-label="Search members, reports, branches"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-3.5 pr-9 text-xs font-medium text-[#0D2B4E] placeholder:text-slate-400 outline-none transition-colors focus:border-[#1F8A4C] focus:bg-white"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0D2B4E]"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
          </form>

          {searchOpen && trimmedQuery.length > 0 && (
            <div className="absolute right-0 top-12 z-40 w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_12px_32px_rgba(13,43,78,0.12)]">
              {matchingBranches.length > 0 && (
                <div className="mb-1 border-b border-slate-100 pb-1">
                  <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    Switch to Branch
                  </p>
                  {matchingBranches.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      disabled={isSwitching}
                      onClick={() => handleBranchChange(branch.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#0D2B4E] transition-colors hover:bg-emerald-50/70"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" />
                        <span className="truncate">
                          {branch.branch_name || branch.name}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
                        {branch.branch_code}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Search Modules for &ldquo;{trimmedQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => navigateToSearch("/membership")}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
              >
                <Users className="h-3.5 w-3.5 text-violet-600" />
                <span>Search Membership Directory</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToSearch("/weekly-reports")}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
              >
                <FileText className="h-3.5 w-3.5 text-[#1F8A4C]" />
                <span>Search Weekly Reports</span>
              </button>
              {isCentralAdmin && (
                <button
                  type="button"
                  onClick={() => navigateToSearch("/branches")}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#0D2B4E]" />
                  <span>Search Church Branches</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateToSearch("/finance")}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
              >
                <Wallet className="h-3.5 w-3.5 text-[#1D548B]" />
                <span>Search Finance &amp; Offerings</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToSearch("/events")}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B4E]"
              >
                <CalendarDays className="h-3.5 w-3.5 text-rose-500" />
                <span>Search Events &amp; Activities</span>
              </button>
            </div>
          )}
        </div>

        {/* Keep Branch Switcher Accessible on Sub-Pages (Hidden on /dashboard to Match Mockup) */}
        {!isDashboardHome && isCentralAdmin && branches.length > 0 && (
          <div className="relative hidden items-center sm:flex">
            {isSwitching ? (
              <Loader2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 animate-spin text-[#1F8A4C]" />
            ) : isScopedToBranch ? (
              <Building2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#1F8A4C]" />
            ) : (
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#123B6D]" />
            )}

            <select
              aria-label="Select church branch"
              disabled={isSwitching}
              value={selectedChurchId ?? "all"}
              onChange={(e) => handleBranchChange(e.target.value)}
              className={`h-9 max-w-[190px] cursor-pointer appearance-none truncate rounded-lg border py-1 pl-8 pr-7 text-xs font-semibold outline-none transition-all disabled:cursor-wait disabled:opacity-60 ${
                isScopedToBranch
                  ? "border-emerald-200 bg-[#E9F7EF]/80 text-[#186043] hover:border-[#1F8A4C] focus:border-[#1F8A4C] focus:bg-white"
                  : "border-slate-200 bg-slate-50/80 text-[#0D2B4E] hover:border-[#123B6D]/40 focus:border-[#1F8A4C] focus:bg-white"
              }`}
            >
              <option value="all">All Churches ({branches.length})</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.branch_name || branch.name} ({branch.branch_code})
                  {branch.status === "inactive" ? " · Inactive" : ""}
                </option>
              ))}
            </select>

            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
          </div>
        )}

        <NotificationsMenu notifications={notifications} />

        {/* Profile Dropdown with Solid Green Initials Avatar */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-1.5 text-left transition-colors hover:border-slate-200/80 hover:bg-slate-50 focus:outline-none">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1F8A4C] text-xs font-bold tracking-wide text-white shadow-xs">
              {initials || <User className="h-4 w-4" />}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="max-w-[140px] truncate text-sm font-bold text-[#0D2B4E]">
                {fullName}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {roleLabel}
              </p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 shadow-[0_12px_32px_rgba(13,43,78,0.12)]"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-3 text-white">
                <p className="truncate text-sm font-bold text-white">
                  {fullName}
                </p>
                <p className="mt-0.5 truncate text-xs font-normal text-sky-100/85">
                  {email}
                </p>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#229653]/35 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-200 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  {roleLabel}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="m-0 bg-slate-100" />

            <div className="p-1.5">
              <DropdownMenuItem
                onClick={() => logoutAction()}
                className="cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 focus:bg-rose-50 focus:text-rose-700"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}