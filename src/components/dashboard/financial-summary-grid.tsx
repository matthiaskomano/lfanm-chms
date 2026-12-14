import {
  Coins,
  HeartHandshake,
  Scale,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { formatLRD, formatUSD } from "@/lib/format";
import type { FinancialSummary } from "@/lib/dashboard/queries";

export function FinancialSummaryGrid({
  summary,
}: {
  summary: FinancialSummary;
}) {
  const isBalancePositive =
    summary.balance_usd >= 0 && summary.balance_lrd >= 0;

  const items = [
    {
      label: "Total Offerings",
      lrd: summary.offerings_lrd,
      usd: summary.offerings_usd,
      icon: Wallet,
      iconBg: "bg-emerald-50 text-[#2E8B57]",
      valueColor: "text-[#0D2B4E]",
      cardClass:
        "border-slate-200/80 bg-white hover:border-slate-300/90",
      lrdPillClass: "bg-slate-50 text-slate-700 border-slate-100",
    },
    {
      label: "Total Tithes",
      lrd: summary.tithes_lrd,
      usd: summary.tithes_usd,
      icon: Coins,
      iconBg: "bg-sky-50 text-[#123B6D]",
      valueColor: "text-[#0D2B4E]",
      cardClass:
        "border-slate-200/80 bg-white hover:border-slate-300/90",
      lrdPillClass: "bg-slate-50 text-slate-700 border-slate-100",
    },
    {
      label: "Total Donations",
      lrd: summary.donations_lrd,
      usd: summary.donations_usd,
      icon: HeartHandshake,
      iconBg: "bg-amber-50 text-amber-600",
      valueColor: "text-[#0D2B4E]",
      cardClass:
        "border-slate-200/80 bg-white hover:border-slate-300/90",
      lrdPillClass: "bg-slate-50 text-slate-700 border-slate-100",
    },
    {
      label: "Total Expenditure",
      lrd: summary.expenditure_lrd,
      usd: summary.expenditure_usd,
      icon: TrendingDown,
      iconBg: "bg-rose-50 text-rose-600",
      valueColor: "text-rose-700",
      cardClass:
        "border-slate-200/80 bg-white hover:border-rose-200",
      lrdPillClass: "bg-rose-50/60 text-rose-700 border-rose-100",
    },
    {
      label: "Financial Balance",
      lrd: summary.balance_lrd,
      usd: summary.balance_usd,
      icon: Scale,
      iconBg: isBalancePositive
        ? "bg-[#2E8B57] text-white shadow-2xs"
        : "bg-rose-600 text-white shadow-2xs",
      valueColor: isBalancePositive ? "text-[#186043]" : "text-rose-700",
      cardClass: isBalancePositive
        ? "border-emerald-200/90 bg-gradient-to-br from-white via-white to-[#E9F7EF]/75 hover:border-emerald-300"
        : "border-rose-200/90 bg-gradient-to-br from-white via-white to-rose-50/75 hover:border-rose-300",
      lrdPillClass: isBalancePositive
        ? "bg-white/90 text-[#186043] border-emerald-200/70"
        : "bg-white/90 text-rose-700 border-rose-200/70",
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Approved Reports &amp; Direct Ledger
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D2B4E] shadow-2xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2E8B57]" />
          LRD &amp; USD tracked separately
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`flex flex-col justify-between rounded-2xl border p-4 shadow-[0_2px_10px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-md ${item.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-slate-500">
                  {item.label}
                </p>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    USD
                  </span>
                  <p
                    className={`truncate text-lg font-bold tracking-tight sm:text-xl ${item.valueColor}`}
                  >
                    {formatUSD(item.usd)}
                  </p>
                </div>

                <div
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${item.lrdPillClass}`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                    LRD
                  </span>
                  <span className="truncate text-xs font-bold">
                    {formatLRD(item.lrd)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}