import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardAccent = "emerald" | "slate" | "amber" | "red" | "navy" | "indigo";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: StatCardAccent;
  className?: string;
}

const ACCENT_STYLES: Record<
  StatCardAccent,
  {
    iconBg: string;
    subtitle: string;
    hoverBorder: string;
  }
> = {
  emerald: {
    iconBg: "bg-emerald-50 text-[#2E8B57]",
    subtitle: "text-[#2E8B57]",
    hoverBorder: "hover:border-emerald-200/90",
  },
  slate: {
    iconBg: "bg-sky-50 text-[#123B6D]",
    subtitle: "text-[#1D548B]",
    hoverBorder: "hover:border-sky-200/90",
  },
  navy: {
    iconBg: "bg-[#0D2B4E]/10 text-[#0D2B4E]",
    subtitle: "text-[#123B6D]",
    hoverBorder: "hover:border-[#0D2B4E]/25",
  },
  indigo: {
    iconBg: "bg-indigo-50 text-indigo-600",
    subtitle: "text-indigo-600",
    hoverBorder: "hover:border-indigo-200/90",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600",
    subtitle: "text-amber-600",
    hoverBorder: "hover:border-amber-200/90",
  },
  red: {
    iconBg: "bg-rose-50 text-rose-600",
    subtitle: "text-rose-600",
    hoverBorder: "hover:border-rose-200/90",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "emerald",
  className,
}: StatCardProps) {
  const styles = ACCENT_STYLES[accent] ?? ACCENT_STYLES.emerald;
  const formattedValue =
    typeof value === "number" ? value.toLocaleString() : value;

  return (
    <Card
      className={cn(
        "rounded-2xl border-slate-200/80 bg-white py-0 shadow-[0_2px_10px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-md",
        styles.hoverBorder,
        className
      )}
    >
      <CardContent className="flex items-start justify-between gap-3.5 p-5">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-xs font-medium text-slate-500">
            {title}
          </p>
          <p className="truncate text-2xl font-bold tracking-tight text-[#0D2B4E]">
            {formattedValue}
          </p>
          {subtitle && (
            <p className={cn("truncate text-xs font-semibold", styles.subtitle)}>
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            styles.iconBg
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}