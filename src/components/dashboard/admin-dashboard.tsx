"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { endOfWeek, format, parseISO, startOfWeek } from "date-fns";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  History,
  Landmark,
  Loader2,
  MapPin,
  Receipt,
  Shield,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { setActiveBranchAction } from "@/app/actions/branch-context";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardData } from "@/lib/dashboard/queries";
import { AttendanceChart } from "./attendance-chart";

type CurrencyCode = "USD" | "LRD";

export interface AdminBranchOption {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
  location?: string | null;
  logo_url?: string | null;
  status: "active" | "inactive";
  is_headquarters?: boolean;
}

interface AdminDashboardProps {
  data: DashboardData;
  selectedChurchId?: string | null;
  activeChurch?: AdminBranchOption | null;
  branches?: AdminBranchOption[];
}

interface FinancialTotals {
  offerings: number;
  tithes: number;
  donations: number;
  expenditure: number;
  grossIncome: number;
  totalIncome: number;
  balance: number;
}

function formatCurrency(amount: number, currency: CurrencyCode = "USD") {
  if (currency === "LRD") {
    return `L$${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(amount)}`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function pickNumber(
  sources: Array<Record<string, unknown>>,
  keys: string[]
): number | undefined {
  for (const src of sources) {
    for (const key of keys) {
      const value = src[key];
      if (value !== undefined && value !== null && value !== "") {
        const parsed = Number(value);
        if (!Number.isNaN(parsed)) return parsed;
      }
    }
  }
  return undefined;
}

function extractFinancialTotals(
  summary: unknown,
  currency: CurrencyCode
): FinancialTotals {
  const root = (
    summary && typeof summary === "object" ? summary : {}
  ) as Record<string, unknown>;

  const lowerKey = currency.toLowerCase();
  const nestedCandidate = root[lowerKey] ?? root[currency];
  const bucket = (
    nestedCandidate && typeof nestedCandidate === "object"
      ? nestedCandidate
      : {}
  ) as Record<string, unknown>;

  const suffix = `_${lowerKey}`;
  const sources = [bucket, root];

  const offerings =
    pickNumber(sources, [
      `offerings${suffix}`,
      `total_offerings${suffix}`,
      ...(currency === "USD" ? ["offerings", "totalOfferings"] : []),
    ]) ?? 0;

  const tithes =
    pickNumber(sources, [
      `tithes${suffix}`,
      `total_tithes${suffix}`,
      ...(currency === "USD" ? ["tithes", "totalTithes"] : []),
    ]) ?? 0;

  const donations =
    pickNumber(sources, [
      `donations${suffix}`,
      `total_donations${suffix}`,
      ...(currency === "USD" ? ["donations", "totalDonations"] : []),
    ]) ?? 0;

  const expenditure =
    pickNumber(sources, [
      `expenditure${suffix}`,
      `expenses${suffix}`,
      `total_expenditure${suffix}`,
      `total_expenses${suffix}`,
      ...(currency === "USD"
        ? ["expenditure", "expenses", "totalExpenses", "totalExpenditure"]
        : []),
    ]) ?? 0;

  const explicitIncome = pickNumber(sources, [
    `total_income${suffix}`,
    `income${suffix}`,
    ...(currency === "USD" ? ["totalIncome", "income"] : []),
  ]);

  const grossIncome =
    explicitIncome !== undefined
      ? explicitIncome
      : offerings + tithes + donations;

  const totalIncome = grossIncome - expenditure;
  const balance = grossIncome - expenditure;

  return {
    offerings,
    tithes,
    donations,
    expenditure,
    grossIncome,
    totalIncome,
    balance,
  };
}

function formatModuleLabel(recordType: string) {
  return recordType
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getActionBadgeStyle(action: string) {
  const normalized = action.toLowerCase();
  if (
    normalized.includes("delete") ||
    normalized.includes("reject") ||
    normalized.includes("revers")
  ) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (
    normalized.includes("approve") ||
    normalized.includes("create") ||
    normalized.includes("insert")
  ) {
    return "border-emerald-200 bg-emerald-50 text-[#186043]";
  }
  if (normalized.includes("update") || normalized.includes("edit")) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-700";
}

const DONUT_COLORS = {
  offerings: "#2E8B57",
  tithes: "#1D548B",
  donations: "#F59E0B",
};

export function AdminDashboard({
  data,
  selectedChurchId = null,
  activeChurch = null,
  branches = [],
}: AdminDashboardProps) {
  const router = useRouter();
  const [isSwitching, startTransition] = useTransition();
  const [failedLogoSrcs, setFailedLogoSrcs] = useState<string[]>([]);
  const [bannerError, setBannerError] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  const reportingRange = `${format(weekStart, "MMM d")} – ${format(
    weekEnd,
    "MMM d, yyyy"
  )}`;

  const isAllChurches = !selectedChurchId || !activeChurch;
  const activeBranchesCount = branches.filter(
    (b) => b.status === "active"
  ).length;

  const primaryLogo = activeChurch?.logo_url?.trim() || "/logo.png";
  const activeLogoSrc = !failedLogoSrcs.includes(primaryLogo)
    ? primaryLogo
    : !failedLogoSrcs.includes("/logo.png")
      ? "/logo.png"
      : null;

  const handleSelectBranch = (nextBranchId: string) => {
    startTransition(async () => {
      const res = await setActiveBranchAction(nextBranchId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.success) {
        router.push("/dashboard");
        router.refresh();
      }
    });
  };

  const fin = extractFinancialTotals(data.financialSummary, currency);
  const activeRate =
    data.totalMembers > 0
      ? Math.round((data.activeMembers / data.totalMembers) * 100)
      : 0;

  const hasIncome = fin.grossIncome > 0;
  const financeChartData = hasIncome
    ? [
        {
          name: "Offerings",
          value: fin.offerings,
          color: DONUT_COLORS.offerings,
        },
        {
          name: "Tithes",
          value: fin.tithes,
          color: DONUT_COLORS.tithes,
        },
        {
          name: "Donations",
          value: fin.donations,
          color: DONUT_COLORS.donations,
        },
      ]
    : [{ name: "No income recorded", value: 1, color: "#E2E8F0" }];

  const getShare = (amount: number) =>
    hasIncome ? `${Math.round((amount / fin.grossIncome) * 100)}%` : "0%";

  const kpiCards = [
    {
      title: isAllChurches ? "Registered Branches" : "Branch Scope",
      value: isAllChurches
        ? branches.length.toLocaleString()
        : activeChurch.branch_code,
      meta: isAllChurches
        ? `${activeBranchesCount} active across ministry`
        : activeChurch.status === "active"
          ? "Active church branch"
          : "Inactive church branch",
      metaTone:
        isAllChurches || activeChurch.status === "active"
          ? "text-[#2E8B57]"
          : "text-amber-600",
      href: "/branches",
      icon: Building2,
      iconBg: "bg-[#0D2B4E]/10 text-[#0D2B4E]",
      isExpense: false,
    },
    {
      title: isAllChurches ? "Total Members (All)" : "Branch Members",
      value: data.totalMembers.toLocaleString(),
      meta: `${data.activeMembers.toLocaleString()} active (${activeRate}%)`,
      metaTone: "text-[#2E8B57]",
      href: "/membership",
      icon: Users,
      iconBg: "bg-sky-50 text-[#123B6D]",
      isExpense: false,
    },
    {
      title: "Weekly Attendance",
      value: data.latestAttendance.toLocaleString(),
      meta: `${data.totalFirstTimers.toLocaleString()} first-time worshippers`,
      metaTone: "text-[#2E8B57]",
      href: "/attendance",
      icon: CalendarCheck,
      iconBg: "bg-emerald-50 text-[#2E8B57]",
      isExpense: false,
    },
    {
      title: `Total Income (${currency})`,
      value: formatCurrency(fin.totalIncome, currency),
      meta:
        fin.expenditure > 0
          ? `Gross ${formatCurrency(fin.grossIncome, currency)} less expenses`
          : "Offerings, tithes & donations",
      metaTone: fin.totalIncome >= 0 ? "text-[#1D548B]" : "text-rose-600",
      href: "/finance",
      icon: Landmark,
      iconBg: "bg-indigo-50 text-indigo-600",
      isExpense: false,
    },
    {
      title: `Total Expenses (${currency})`,
      value: formatCurrency(fin.expenditure, currency),
      meta: "Deducted from total income",
      metaTone: "text-rose-600",
      href: "/expenses",
      icon: Receipt,
      iconBg: "bg-rose-50 text-rose-600",
      isExpense: true,
    },
    {
      title: `Available Balance (${currency})`,
      value: formatCurrency(fin.balance, currency),
      meta: `After ${formatCurrency(fin.expenditure, currency)} expenses`,
      metaTone: fin.balance >= 0 ? "text-[#2E8B57]" : "text-rose-600",
      href: "/finance",
      icon: Wallet,
      iconBg:
        fin.balance >= 0
          ? "bg-emerald-50 text-[#2E8B57]"
          : "bg-rose-50 text-rose-600",
      isExpense: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Prominent Central Admin Branch Selector Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(13,43,78,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isAllChurches
                ? "bg-[#0D2B4E] text-white"
                : "bg-[#2E8B57] text-white"
            }`}
          >
            {isAllChurches ? (
              <Globe className="h-5 w-5" />
            ) : (
              <Building2 className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Dashboard Scope
            </p>
            <p className="truncate text-sm font-bold text-[#0D2B4E]">
              {isAllChurches
                ? `Consolidated View · All Churches (${branches.length})`
                : `${activeChurch.branch_name || activeChurch.name} (${activeChurch.branch_code})`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {branches.length > 0 && (
            <div className="relative flex flex-1 items-center sm:flex-initial">
              {isSwitching ? (
                <Loader2 className="pointer-events-none absolute left-3 h-4 w-4 animate-spin text-[#2E8B57]" />
              ) : (
                <Building2 className="pointer-events-none absolute left-3 h-4 w-4 text-[#2E8B57]" />
              )}
              <select
                aria-label="Filter dashboard by church branch"
                disabled={isSwitching}
                value={selectedChurchId ?? "all"}
                onChange={(e) => handleSelectBranch(e.target.value)}
                className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-9 text-xs font-semibold text-[#0D2B4E] outline-none transition-colors hover:border-[#2E8B57] focus:border-[#2E8B57] focus:bg-white disabled:opacity-60 sm:w-64"
              >
                <option value="all">
                  All Churches — Consolidated ({branches.length})
                </option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.branch_name || branch.name} ({branch.branch_code})
                    {branch.status === "inactive" ? " · Inactive" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
            </div>
          )}

          {!isAllChurches && (
            <button
              type="button"
              disabled={isSwitching}
              onClick={() => handleSelectBranch("all")}
              className="h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#0D2B4E] hover:bg-slate-50"
            >
              View All Churches
            </button>
          )}

          <Link
            href="/branches"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0D2B4E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#123B6D]"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Manage Branches</span>
          </Link>
        </div>
      </section>

      {/* Dynamic Ministry / Branch Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md sm:px-7">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt="Life for All Nations Ministry"
            onError={() => setBannerError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-25 mix-blend-luminosity md:block"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A2547] via-[#0A2547]/85 to-transparent" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#2E8B57]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-lg sm:h-20 sm:w-20">
              {activeLogoSrc ? (
                <img
                  src={activeLogoSrc}
                  alt={activeChurch?.name ?? "Life for All Nations Ministry"}
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedLogoSrcs((prev) =>
                      prev.includes(activeLogoSrc)
                        ? prev
                        : [...prev, activeLogoSrc]
                    )
                  }
                />
              ) : (
                <Shield className="h-9 w-9 text-[#0D2B4E]" />
              )}
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#2E8B57]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {isAllChurches
                  ? `Central Administration · ${activeBranchesCount} Active Branches`
                  : `${activeChurch.branch_code} · ${activeChurch.is_headquarters ? "Headquarters" : "Church Branch"}`}
              </div>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                {isAllChurches
                  ? "Life for All Nations Ministry"
                  : activeChurch.name}
              </h2>
              <p className="mt-0.5 text-xs italic text-sky-100/90 sm:text-sm">
                {isAllChurches
                  ? "Ministry-Wide Consolidated Dashboard · Together in Faith, Growing in Christ"
                  : activeChurch.location
                    ? `${activeChurch.branch_name ? `${activeChurch.branch_name} · ` : ""}${activeChurch.location}`
                    : "Individual Branch Operational Overview"}
              </p>
            </div>
          </div>

          {/* Right Reporting Period Pill */}
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md backdrop-blur-xs sm:min-w-[235px]">
              <div className="flex items-center gap-2 border-b border-white/20 pb-1.5 text-xs font-semibold text-emerald-100">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-white" />
                <span>{format(today, "EEEE, MMM d, yyyy")}</span>
              </div>
              <div className="pt-1.5">
                <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-100/90">
                  Reporting Period
                </p>
                <p className="text-sm font-bold text-white">{reportingRange}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Primary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              href={item.href}
              className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-[#2E8B57]" />
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p
                  className={`mt-1 text-2xl font-bold tracking-tight ${
                    item.isExpense ? "text-rose-600" : "text-[#0D2B4E]"
                  }`}
                >
                  {item.value}
                </p>
                <p
                  className={`mt-1.5 flex items-center gap-1 text-xs font-semibold ${item.metaTone}`}
                >
                  {item.isExpense ? (
                    <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{item.meta}</span>
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Analytics Row: Weekly Attendance Trend + Recharts Financial Summary */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AttendanceChart data={data.attendanceTrend} />
        </div>

        <Card className="flex flex-col justify-between rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)] lg:col-span-5">
          <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Financial Summary
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                {isAllChurches
                  ? "Consolidated approved income & net balance"
                  : `${activeChurch.branch_name || activeChurch.name} income & net balance`}
              </CardDescription>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(["USD", "LRD"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    currency === code
                      ? "bg-[#0D2B4E] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0D2B4E]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-2">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={financeChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={hasIncome ? 3 : 0}
                      stroke="none"
                    >
                      {financeChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    {hasIncome && (
                      <Tooltip
                        formatter={(value) =>
                          formatCurrency(Number(value ?? 0), currency)
                        }
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          fontSize: "12px",
                          boxShadow: "0 4px 12px rgba(13,43,78,0.08)",
                        }}
                      />
                    )}
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Net Income
                  </span>
                  <span className="mt-0.5 text-sm font-bold text-[#0D2B4E]">
                    {formatCurrency(fin.totalIncome, currency)}
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5 text-xs">
                {[
                  {
                    label: "Offerings",
                    amount: fin.offerings,
                    color: DONUT_COLORS.offerings,
                  },
                  {
                    label: "Tithes",
                    amount: fin.tithes,
                    color: DONUT_COLORS.tithes,
                  },
                  {
                    label: "Donations",
                    amount: fin.donations,
                    color: DONUT_COLORS.donations,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/80 px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="font-medium text-slate-700">
                        {row.label}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-[#0D2B4E]">
                        {formatCurrency(row.amount, currency)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-slate-400">
                        ({getShare(row.amount)})
                      </span>
                    </div>
                  </div>
                ))}

                <Link
                  href="/expenses"
                  className="flex items-center justify-between gap-2 rounded-lg bg-rose-50/70 px-3 py-2 text-xs transition-colors hover:bg-rose-50"
                >
                  <span className="font-semibold text-rose-700">
                    Total Expenses
                  </span>
                  <span className="font-bold text-rose-600">
                    -{formatCurrency(fin.expenditure, currency)}
                  </span>
                </Link>
              </div>
            </div>

            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                fin.balance >= 0
                  ? "border-emerald-200/70 bg-[#E9F7EF]"
                  : "border-rose-200 bg-rose-50"
              }`}
            >
              <span
                className={`text-xs font-semibold ${
                  fin.balance >= 0 ? "text-[#186043]" : "text-rose-700"
                }`}
              >
                Available Balance ({currency})
              </span>
              <span
                className={`text-base font-bold ${
                  fin.balance >= 0 ? "text-[#186043]" : "text-rose-700"
                }`}
              >
                {formatCurrency(fin.balance, currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Branch Network Quick-Switch Directory (Shown in All Churches View) */}
      {isAllChurches && branches.length > 0 && (
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D2B4E] text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-[#0D2B4E]">
                  Registered Church Branches
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Select any branch to inspect its dedicated attendance,
                  finances, and reports
                </CardDescription>
              </div>
            </div>
            <Link
              href="/branches"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2E8B57] hover:underline"
            >
              <span>All Branches</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="pt-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {branches.map((branch) => (
                <button
                  key={branch.id}
                  type="button"
                  disabled={isSwitching}
                  onClick={() => handleSelectBranch(branch.id)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-left transition-all hover:border-[#2E8B57] hover:bg-emerald-50/30 disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[#0D2B4E]">
                        {branch.branch_name || branch.name}
                      </span>
                      {branch.is_headquarters && (
                        <Badge className="bg-[#0D2B4E] px-1.5 py-0 text-[10px] text-white">
                          HQ
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#123B6D]">
                        {branch.branch_code}
                      </span>
                      {branch.location && (
                        <>
                          <span>·</span>
                          <MapPin className="h-3 w-3 shrink-0 text-[#2E8B57]" />
                          <span className="truncate">{branch.location}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        branch.status === "active"
                          ? "border-emerald-200 bg-emerald-50 text-[10px] text-[#186043]"
                          : "border-slate-200 bg-slate-100 text-[10px] text-slate-500"
                      }
                    >
                      {branch.status}
                    </Badge>
                    <ArrowRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-[#2E8B57]" />
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Operations Row: Pending Report Approvals + Upcoming Events */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="flex flex-col justify-between rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)] lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Pending Report Approvals
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                {isAllChurches
                  ? "Weekly reports awaiting review across branches"
                  : "Weekly reports awaiting review in this branch"}
              </CardDescription>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-6 text-center">
              <div
                className={`mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl ${
                  data.reportCounts.pendingApproval > 0
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100 text-[#2E8B57]"
                }`}
              >
                {data.reportCounts.pendingApproval > 0 ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  <CheckCircle2 className="h-6 w-6" />
                )}
              </div>
              <p className="text-4xl font-bold tracking-tight text-[#0D2B4E]">
                {data.reportCounts.pendingApproval}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {data.reportCounts.pendingApproval === 0
                  ? "All submitted reports are reviewed"
                  : data.reportCounts.pendingApproval === 1
                    ? "Report awaiting sign-off"
                    : "Reports awaiting sign-off"}
              </p>
            </div>

            <Link
              href="/weekly-reports"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E8B57] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#247246]"
            >
              <span>Review Weekly Reports</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)] lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Upcoming Events
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Scheduled services, revivals, and church activities
              </CardDescription>
            </div>
            <Link
              href="/events"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 pt-4">
            {data.upcomingEvents.length === 0 ? (
              <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <CalendarDays className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No upcoming events scheduled
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Add services or ministry activities in the Events module.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.upcomingEvents.slice(0, 6).map((ev) => {
                  const parsed = parseISO(ev.event_date);
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center gap-3.5 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 transition-colors hover:border-emerald-200 hover:bg-emerald-50/30"
                    >
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#0D2B4E] text-white shadow-2xs">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                          {format(parsed, "MMM")}
                        </span>
                        <span className="text-base font-bold leading-none">
                          {format(parsed, "d")}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#0D2B4E]">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {format(parsed, "EEEE, MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent System Activity (Audit Logs) */}
      <Card className="rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#0D2B4E]">
              <History className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Recent System Activity
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Latest recorded audit trail across church modules
              </CardDescription>
            </div>
          </div>

          <Link
            href="/audit-logs"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2E8B57] hover:underline"
          >
            <span>Full Audit Log</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        <CardContent className="pt-2">
          {data.recentAudits.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No system activity logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentAudits.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge
                      variant="outline"
                      className={`font-mono text-[11px] font-semibold ${getActionBadgeStyle(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </Badge>
                    <span className="text-sm font-semibold text-[#0D2B4E]">
                      {log.user_name}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {formatModuleLabel(log.record_type)}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    {format(parseISO(log.created_at), "MMM d, yyyy · h:mm a")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}