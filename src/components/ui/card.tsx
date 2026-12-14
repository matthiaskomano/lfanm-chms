import * as React from "react";
import { cn } from "@/lib/utils";

type CardVariant = "default" | "elevated" | "interactive" | "navy" | "emerald";

const CARD_VARIANTS: Record<CardVariant, string> = {
  default:
    "border-slate-200/80 bg-white text-slate-900 shadow-[0_2px_10px_rgba(13,43,78,0.04)]",
  elevated:
    "border-slate-200/90 bg-white text-slate-900 shadow-[0_8px_24px_rgba(13,43,78,0.08)]",
  interactive:
    "border-slate-200/80 bg-white text-slate-900 shadow-[0_2px_10px_rgba(13,43,78,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200/90 hover:shadow-[0_8px_24px_rgba(13,43,78,0.08)]",
  navy: "border-white/15 bg-gradient-to-br from-[#0A2547] via-[#0D2B4E] to-[#1D548B] text-white shadow-md",
  emerald:
    "border-emerald-200/80 bg-gradient-to-br from-white via-white to-[#E9F7EF]/80 text-[#0D2B4E] shadow-[0_2px_10px_rgba(13,43,78,0.04)]",
};

function Card({
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & {
  size?: "default" | "sm";
  variant?: CardVariant;
}) {
  return (
    <div
      data-slot="card"
      data-size={size}
      data-variant={variant}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-2xl border py-(--card-spacing) text-sm [--card-spacing:--spacing(5)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3.5)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-2xl *:[img:last-child]:rounded-b-2xl",
        CARD_VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1.5 rounded-t-2xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:border-slate-100 [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-base font-bold leading-snug tracking-tight text-[#0D2B4E] group-data-[size=sm]/card:text-sm group-data-[variant=navy]/card:text-white",
        className
      )}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn(
        "text-xs leading-relaxed text-slate-500 sm:text-sm group-data-[variant=navy]/card:text-sky-100/85",
        className
      )}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-2xl border-t border-slate-100 bg-slate-50/75 p-(--card-spacing) group-data-[variant=navy]/card:border-white/10 group-data-[variant=navy]/card:bg-white/5",
        className
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};