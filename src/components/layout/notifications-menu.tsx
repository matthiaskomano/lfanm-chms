"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Bell, CheckCheck, Inbox, Loader2 } from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(dashboard)/weekly-reports/approval-actions";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { NotificationItem } from "@/lib/notifications";

function formatRelativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return value;
  }
}

export function NotificationsMenu({
  notifications,
}: {
  notifications: NotificationItem[];
}) {
  const router = useRouter();
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.is_read) {
      await markNotificationReadAction(item.id);
    }
    if (item.link) {
      router.push(item.link);
    }
    router.refresh();
  };

  const handleMarkAllRead = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (markingAll || unreadCount === 0) return;

    setMarkingAll(true);
    try {
      await markAllNotificationsReadAction();
      router.refresh();
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "relative h-10 w-10 rounded-full border border-slate-200/80 bg-slate-50/70 text-[#0D2B4E] transition-colors hover:border-slate-300 hover:bg-slate-100"
        )}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#2E8B57] px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
        <span className="sr-only">Notifications</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-0 shadow-[0_12px_32px_rgba(13,43,78,0.12)] sm:w-96"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#2E8B57] px-2 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 transition-colors hover:bg-white/20 hover:text-white disabled:opacity-60"
              >
                {markingAll ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <CheckCheck className="h-3 w-3" />
                )}
                <span>Mark all read</span>
              </button>
            )}
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="m-0 bg-slate-100" />

        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Inbox className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0D2B4E]">
              You&apos;re all caught up
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Report approvals and church office alerts will appear here.
            </p>
          </div>
        ) : (
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {notifications.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onClick={() => handleOpenNotification(n)}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-1.5 rounded-none px-4 py-3.5 transition-colors focus:bg-slate-50",
                  !n.is_read
                    ? "bg-[#E9F7EF]/45 hover:bg-[#E9F7EF]/75"
                    : "bg-white hover:bg-slate-50"
                )}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        !n.is_read ? "bg-[#2E8B57]" : "bg-slate-200"
                      )}
                    />
                    <span
                      className={cn(
                        "truncate text-xs",
                        !n.is_read
                          ? "font-bold text-[#0D2B4E]"
                          : "font-semibold text-slate-700"
                      )}
                    >
                      {n.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-slate-400">
                    {formatRelativeTime(n.created_at)}
                  </span>
                </div>

                <p className="line-clamp-2 pl-4 text-xs leading-relaxed text-slate-600">
                  {n.message}
                </p>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}