"use client";

import { ChevronDown, LogOut, User } from "lucide-react";
import { logoutAction } from "@/app/(auth)/actions";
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

interface HeaderProps {
  fullName: string;
  email: string;
  role: UserRole;
  notifications?: NotificationItem[];
}

export function Header({
  fullName,
  email,
  role,
  notifications = [],
}: HeaderProps) {
  const roleLabel = ROLE_LABELS[role];
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white px-4 shadow-[0_1px_2px_rgba(13,43,78,0.04)] lg:px-6">
      {/* Left: Mobile Nav + Dashboard Title */}
      <div className="flex items-center gap-3">
        <MobileNav role={role} />
        <div>
          <h1 className="text-lg font-bold leading-tight tracking-tight text-[#0D2B4E] sm:text-xl">
            {roleLabel} Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Welcome back, {fullName}!
          </p>
        </div>
      </div>

      {/* Right: Notifications + Profile Menu */}
      <div className="flex items-center gap-3 sm:gap-4">
        <NotificationsMenu notifications={notifications} />

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-slate-100 focus:outline-none">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D2B4E] text-xs font-semibold text-white shadow-sm">
              {initials || <User className="h-4 w-4" />}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-semibold text-[#0D2B4E]">{fullName}</p>
              <p className="text-xs text-slate-500">{roleLabel}</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <p className="text-sm font-medium text-slate-900">{fullName}</p>
                <p className="text-xs font-normal text-slate-500">{email}</p>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => logoutAction()}
              className="cursor-pointer text-red-600 focus:text-red-600"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}