"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";
import type { UserRole } from "@/types/auth";

export function MobileNav({ role }: { role: UserRole }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open navigation menu"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "h-10 w-10 rounded-xl border border-slate-200/80 bg-slate-50/70 text-[#0D2B4E] transition-colors hover:border-slate-300 hover:bg-slate-100 lg:hidden"
        )}
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Open navigation menu</span>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="w-[248px] max-w-[72vw] border-r border-white/10 bg-[#0D2B4E] p-0 text-white shadow-2xl [&>button]:right-3 [&>button]:top-3 [&>button]:rounded-lg [&>button]:text-sky-100/80 [&>button]:transition-colors [&>button]:hover:bg-white/10 [&>button]:hover:text-white"
      >
        <SheetTitle className="sr-only">
          Life for All Nations Ministry Navigation
        </SheetTitle>
        <Sidebar role={role} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}