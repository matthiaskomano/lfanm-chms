"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  ChevronDown,
  Globe,
  Loader2,
  LogOut,
  User,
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
  const [isSwitching, startTransition] = useTransition();

  const roleLabel = ROLE_LABELS[role];
  const isCentralAdmin = role === "administrator";
  const isScopedToBranch = isCentralAdmin && Boolean(selectedChurchId);

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleBranchChange = (nextBranchId: string) => {
    startTransition(async () => {
      const res = await setActiveBranchAction(nextBranchId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.success) {
        router.refresh();
      }
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-[0_1px_3px_rgba(13,43,78,0.05)] backdrop-blur-md lg:px-6">
      {/* Left: Mobile Nav + Dashboard Title & Branch Context */}
      <div className="flex min-w-0 items-center gap-3">
        <MobileNav role={role} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold leading-tight tracking-tight text-[#0D2B4E] sm:text-xl">
              {roleLabel} Dashboard
            </h1>
            {!isCentralAdmin && activeBranchName && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/90 bg-[#E9F7EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#186043] md:inline-flex">
                <Building2 className="h-3 w-3 shrink-0 text-[#2E8B57]" />
                <span className="max-w-[190px] truncate">
                  {activeBranchName}
                </span>
              </span>
            )}
          </div>
          <p className="truncate text-xs text-slate-500">
            Welcome back,{" "}
            <span className="font-medium text-slate-700">{fullName}</span>
            {!isCentralAdmin && activeBranchName && (
              <span className="font-semibold text-[#2E8B57] md:hidden">
                {" "}
                · {activeBranchName}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Right: Central Admin Branch Switcher + Notifications + Profile Menu */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
        {isCentralAdmin && branches.length > 0 && (
          <div className="relative flex items-center">
            {isSwitching ? (
              <Loader2 className="pointer-events-none absolute left-3 h-3.5 w-3.5 animate-spin text-[#2E8B57]" />
            ) : isScopedToBranch ? (
              <Building2 className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#2E8B57]" />
            ) : (
              <Globe className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#123B6D]" />
            )}

            <select
              aria-label="Select church branch"
              disabled={isSwitching}
              value={selectedChurchId ?? "all"}
              onChange={(e) => handleBranchChange(e.target.value)}
              className={`h-10 max-w-[160px] cursor-pointer appearance-none truncate rounded-xl border py-1.5 pl-8 pr-8 text-xs font-semibold outline-none transition-all disabled:cursor-wait disabled:opacity-60 sm:max-w-[240px] ${
                isScopedToBranch
                  ? "border-emerald-200 bg-[#E9F7EF]/80 text-[#186043] hover:border-[#2E8B57] focus:border-[#2E8B57] focus:bg-white"
                  : "border-slate-200/90 bg-slate-50/80 text-[#0D2B4E] hover:border-[#123B6D]/40 focus:border-[#2E8B57] focus:bg-white"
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

            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>
        )}

        <NotificationsMenu notifications={notifications} />

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-2 text-left transition-colors hover:border-slate-200/80 hover:bg-slate-50 focus:outline-none">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0A2547] to-[#1D548B] text-xs font-bold text-white shadow-xs ring-2 ring-emerald-500/20">
              {initials || <User className="h-4 w-4" />}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="max-w-[140px] truncate text-sm font-semibold text-[#0D2B4E]">
                {fullName}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {roleLabel}
              </p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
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
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#2E8B57]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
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