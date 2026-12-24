"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  endOfMonth,
  endOfWeek,
  format,
  formatDistanceToNow,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import { toast } from "sonner";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  FileText,
  Layers,
  Loader2,
  PieChart as PieChartIcon,
  Plus,
  Scale,
  Shield,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { setActiveBranchAction } from "@/app/actions/branch-context";
import type { DashboardData, DashboardPeriod } from "@/lib/dashboard/queries";
import { AttendanceChart } from "./attendance-chart";

type CurrencyCode = "USD" | "LRD";
type TrendWindow = "6w" | "12w" | "all";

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
  selectedPeriod?: DashboardPeriod;
  customFrom?: string;
  customTo?: string;
}

interface FinancialTotals {
  offerings: number;
  tithes: number;
  donations: number;
  otherPrograms: number;
  expenditure: number;
  grossIncome: number;
  balance: number;
}

interface NormalizedTrendPoint {
  label: string;
  attendance: number;
}

interface NormalizedBranchStat {
  id: string;
  name: string;
  members: number | null;
  attendance: number | null;
  incomeUsd: number | null;
  reports: number | null;
  status: "active" | "inactive";
}

function formatDualCurrency(amount: number, currency: CurrencyCode) {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${currency} ${formatted}`;
}

function formatShortUsd(amount: number) {
  return `$${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))}`;
}

function formatCompactCurrency(amount: number, currency: CurrencyCode) {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return currency === "USD" ? `$${formatted}` : `L$${formatted}`;
}

function formatCustomRangeLabel(fromStr?: string, toStr?: string): string {
  const fromDate = fromStr ? parseISO(fromStr) : null;
  const toDate = toStr ? parseISO(toStr) : null;
  const validFrom = fromDate && isValid(fromDate);
  const validTo = toDate && isValid(toDate);

  if (validFrom && validTo) {
    if (fromStr === toStr) {
      return format(fromDate!, "MMM d, yyyy");
    }
    return `${format(fromDate!, "MMM d")} – ${format(toDate!, "MMM d, yyyy")}`;
  }
  if (validFrom) return format(fromDate!, "MMM d, yyyy");
  if (validTo) return format(toDate!, "MMM d, yyyy");
  return "Custom Range";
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

function pickString(
  source: Record<string, unknown>,
  keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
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

  const otherPrograms =
    pickNumber(sources, [
      `other_programs${suffix}`,
      `other${suffix}`,
      `special_offerings${suffix}`,
      ...(currency === "USD"
        ? ["otherPrograms", "other_programs", "other"]
        : []),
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
      : offerings + tithes + donations + otherPrograms;

  const balance = grossIncome - expenditure;

  return {
    offerings,
    tithes,
    donations,
    otherPrograms,
    expenditure,
    grossIncome,
    balance,
  };
}

function normalizeAttendanceTrend(raw: unknown): NormalizedTrendPoint[] {
  if (!Array.isArray(raw)) return [];
  const points: NormalizedTrendPoint[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const label = pickString(record, [
      "label",
      "week",
      "weekLabel",
      "week_label",
      "period",
      "date",
      "service_date",
      "name",
    ]);
    const attendance = pickNumber(
      [record],
      [
        "attendance",
        "total",
        "totalAttendance",
        "total_attendance",
        "count",
        "adults_and_children",
        "value",
      ]
    );
    if (label && attendance !== undefined) {
      points.push({ label, attendance });
    }
  }

  return points;
}

function formatModuleLabel(recordType: string) {
  return recordType
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatActivityTitle(
  action: string,
  recordType: string,
  userName: string
) {
  const cleanAction = action.replace(/_/g, " ").toLowerCase();
  const moduleLabel = formatModuleLabel(recordType);
  return `${moduleLabel} ${cleanAction} — ${userName}`;
}

function getActivityIconStyle(action: string, recordType: string) {
  const a = action.toLowerCase();
  const r = recordType.toLowerCase();

  if (r.includes("finance") || r.includes("offering") || r.includes("expense")) {
    return {
      icon: Coins,
      classes: "bg-amber-50 text-amber-600 border-amber-200/70",
    };
  }
  if (r.includes("member")) {
    return {
      icon: Users,
      classes: "bg-violet-50 text-violet-600 border-violet-200/70",
    };
  }
  if (a.includes("approve") || a.includes("create") || a.includes("insert")) {
    return {
      icon: CheckCircle2,
      classes: "bg-emerald-50 text-[#1F8A4C] border-emerald-200/70",
    };
  }
  if (a.includes("delete") || a.includes("reject")) {
    return {
      icon: XCircle,
      classes: "bg-rose-50 text-rose-600 border-rose-200/70",
    };
  }
  return {
    icon: FileText,
    classes: "bg-sky-50 text-[#1D548B] border-sky-200/70",
  };
}

const DONUT_COLORS = {
  offerings: "#22A06B",
  tithes: "#1D7AFC",
  donations: "#8B5CF6",
  otherPrograms: "#F59E0B",
};

export function AdminDashboard({
  data,
  selectedChurchId = null,
  activeChurch = null,
  branches = [],
  selectedPeriod = "this_month",
  customFrom,
  customTo,
}: AdminDashboardProps) {
  const router = useRouter();
  const [isSwitchingBranch, startBranchTransition] = useTransition();
  const [isSwitchingPeriod, startPeriodTransition] = useTransition();
  const [pendingPeriod, setPendingPeriod] = useState<DashboardPeriod | null>(
    null
  );
  const [failedLogoSrcs, setFailedLogoSrcs] = useState<string[]>([]);
  const [bannerError, setBannerError] = useState(false);
  const [donutCurrency, setDonutCurrency] = useState<CurrencyCode>("USD");
  const [trendWindow, setTrendWindow] = useState<TrendWindow>("6w");

  const isCustomActive = Boolean(customFrom || customTo);
  const effectiveSelectedPeriod: DashboardPeriod = isCustomActive
    ? "custom"
    : selectedPeriod;

  const activePeriod =
    isSwitchingPeriod && pendingPeriod
      ? pendingPeriod
      : effectiveSelectedPeriod;

  const [showCustomPicker, setShowCustomPicker] = useState(isCustomActive);
  const [fromInput, setFromInput] = useState(
    customFrom ?? data.dateRange.startDate
  );
  const [toInput, setToInput] = useState(customTo ?? data.dateRange.endDate);

  const today = useMemo(() => new Date(), []);

  const periodOptions = useMemo(() => {
    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);
    const weekStart = startOfWeek(today, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
    const last30Start = subDays(today, 30);

    return [
      {
        value: "this_month" as const,
        label: `This Month (${format(monthStart, "MMM d")} – ${format(
          monthEnd,
          "MMM d, yyyy"
        )})`,
        shortLabel: "This Month",
      },
      {
        value: "this_week" as const,
        label: `This Week (${format(weekStart, "MMM d")} – ${format(
          weekEnd,
          "MMM d, yyyy"
        )})`,
        shortLabel: "This Week",
      },
      {
        value: "last_30_days" as const,
        label: `Last 30 Days (${format(last30Start, "MMM d")} – ${format(
          today,
          "MMM d, yyyy"
        )})`,
        shortLabel: "Last 30 Days",
      },
      {
        value: "this_year" as const,
        label: `This Year (${format(today, "yyyy")})`,
        shortLabel: format(today, "yyyy"),
      },
      {
        value: "custom" as const,
        label: isCustomActive
          ? `Custom (${formatCustomRangeLabel(
              data.dateRange.startDate,
              data.dateRange.endDate
            )})`
          : "Custom Date Range...",
        shortLabel: formatCustomRangeLabel(
          data.dateRange.startDate,
          data.dateRange.endDate
        ),
      },
    ];
  }, [today, isCustomActive, data.dateRange.startDate, data.dateRange.endDate]);

  const activePeriodMeta =
    periodOptions.find((item) => item.value === activePeriod) ??
    periodOptions[0];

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
    startBranchTransition(async () => {
      const res = await setActiveBranchAction(nextBranchId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.success) {
        const params = new URLSearchParams();
        if (isCustomActive) {
          params.set("period", "custom");
          if (customFrom) params.set("from", customFrom);
          if (customTo) params.set("to", customTo);
        } else if (selectedPeriod !== "this_month") {
          params.set("period", selectedPeriod);
        }
        const qs = params.toString();
        router.push(qs ? `/dashboard?${qs}` : "/dashboard");
        router.refresh();
      }
    });
  };

  const handleSelectPeriod = (nextPeriod: DashboardPeriod) => {
    if (nextPeriod === "custom") {
      setShowCustomPicker(true);
      setFromInput(customFrom ?? data.dateRange.startDate);
      setToInput(customTo ?? data.dateRange.endDate);
      return;
    }

    setShowCustomPicker(false);
    setPendingPeriod(nextPeriod);
    startPeriodTransition(() => {
      const params = new URLSearchParams();
      if (selectedChurchId) {
        params.set("branch", selectedChurchId);
      }
      if (nextPeriod !== "this_month") {
        params.set("period", nextPeriod);
      }
      const qs = params.toString();
      router.push(qs ? `/dashboard?${qs}` : "/dashboard");
    });
  };

  const handleApplyCustomDates = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromInput && !toInput) {
      toast.error("Please select at least one date.");
      return;
    }

    const start = fromInput || toInput;
    const end = toInput || fromInput;

    setPendingPeriod("custom");
    startPeriodTransition(() => {
      const params = new URLSearchParams();
      if (selectedChurchId) {
        params.set("branch", selectedChurchId);
      }
      params.set("period", "custom");
      params.set("from", start);
      params.set("to", end);
      router.push(`/dashboard?${params.toString()}`);
    });
  };

  const finUsd = extractFinancialTotals(data.financialSummary, "USD");
  const finLrd = extractFinancialTotals(data.financialSummary, "LRD");
  const activeDonutFin = donutCurrency === "USD" ? finUsd : finLrd;

  const activeRate =
    data.totalMembers > 0
      ? ((data.activeMembers / data.totalMembers) * 100).toFixed(1)
      : "0.0";

  const firstTimerShare =
    data.latestAttendance > 0
      ? ((data.totalFirstTimers / data.latestAttendance) * 100).toFixed(1)
      : "0.0";

  const hasDonutIncome = activeDonutFin.grossIncome > 0;
  const donutCategories = [
    {
      name: "Offerings",
      value: activeDonutFin.offerings,
      color: DONUT_COLORS.offerings,
    },
    {
      name: "Tithes",
      value: activeDonutFin.tithes,
      color: DONUT_COLORS.tithes,
    },
    {
      name: "Donations",
      value: activeDonutFin.donations,
      color: DONUT_COLORS.donations,
    },
    {
      name: "Other Programs",
      value: activeDonutFin.otherPrograms,
      color: DONUT_COLORS.otherPrograms,
    },
  ];

  const donutChartData = hasDonutIncome
    ? donutCategories.filter((item) => item.value > 0)
    : [{ name: "No income recorded", value: 1, color: "#E2E8F0" }];

  const getDonutPercent = (amount: number) =>
    hasDonutIncome
      ? `${((amount / activeDonutFin.grossIncome) * 100).toFixed(1)}%`
      : "0.0%";

  const normalizedTrend = useMemo(
    () => normalizeAttendanceTrend(data.attendanceTrend),
    [data.attendanceTrend]
  );

  const visibleTrend = useMemo(() => {
    if (trendWindow === "6w") return normalizedTrend.slice(-6);
    if (trendWindow === "12w") return normalizedTrend.slice(-12);
    return normalizedTrend;
  }, [normalizedTrend, trendWindow]);

  const reportCountsRaw = (
    data.reportCounts && typeof data.reportCounts === "object"
      ? data.reportCounts
      : {}
  ) as Record<string, unknown>;

  const pendingReports =
    pickNumber(
      [reportCountsRaw],
      ["pendingApproval", "pending", "pendingReview", "pending_approval"]
    ) ?? 0;
  const approvedReports =
    pickNumber(
      [reportCountsRaw],
      ["approved", "approvedCount", "approved_count"]
    ) ?? 0;
  const rejectedReports =
    pickNumber(
      [reportCountsRaw],
      ["rejected", "rejectedCount", "rejected_count"]
    ) ?? 0;
  const totalReports =
    pickNumber(
      [reportCountsRaw],
      ["total", "totalReports", "total_reports"]
    ) ?? approvedReports + pendingReports + rejectedReports;

  const dataRecord = data as unknown as Record<string, unknown>;
  const rawBranchStats = Array.isArray(dataRecord.branchPerformance)
    ? (dataRecord.branchPerformance as Array<Record<string, unknown>>)
    : Array.isArray(dataRecord.branchStats)
      ? (dataRecord.branchStats as Array<Record<string, unknown>>)
      : [];

  const branchPerformanceRows: NormalizedBranchStat[] = useMemo(() => {
    if (rawBranchStats.length > 0) {
      return rawBranchStats.map((row, idx) => ({
        id:
          pickString(row, ["id", "church_id", "branch_id"]) ??
          `branch-${idx + 1}`,
        name:
          pickString(row, ["branch_name", "name", "church_name"]) ??
          `Branch ${idx + 1}`,
        members:
          pickNumber([row], ["members", "totalMembers", "member_count"]) ??
          null,
        attendance:
          pickNumber(
            [row],
            ["attendance", "latestAttendance", "weekly_attendance"]
          ) ?? null,
        incomeUsd:
          pickNumber(
            [row],
            ["incomeUsd", "income_usd", "income", "total_income_usd"]
          ) ?? null,
        reports:
          pickNumber([row], ["reports", "reportCount", "reports_count"]) ??
          null,
        status:
          pickString(row, ["status"]) === "inactive" ? "inactive" : "active",
      }));
    }

    return branches.map((branch) => ({
      id: branch.id,
      name: branch.branch_name || branch.name,
      members:
        !isAllChurches && activeChurch?.id === branch.id
          ? data.totalMembers
          : null,
      attendance:
        !isAllChurches && activeChurch?.id === branch.id
          ? data.latestAttendance
          : null,
      incomeUsd:
        !isAllChurches && activeChurch?.id === branch.id
          ? finUsd.grossIncome
          : null,
      reports:
        !isAllChurches && activeChurch?.id === branch.id ? totalReports : null,
      status: branch.status,
    }));
  }, [
    rawBranchStats,
    branches,
    isAllChurches,
    activeChurch,
    data.totalMembers,
    data.latestAttendance,
    finUsd.grossIncome,
    totalReports,
  ]);

  const scopeBadgeLabel = isAllChurches
    ? "All Churches"
    : activeChurch.branch_name || activeChurch.name;

  return (
    <div className="space-y-4">
      {/* 1. Ministry Hero Banner with Building Photo */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0A2240] px-5 py-5 text-white shadow-md sm:px-7 sm:py-6">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt="Life for All Nations Ministry"
            onError={() => setBannerError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-center opacity-70 sm:w-[62%]"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#091E3A] via-[#0B264A]/92 via-50% to-[#0B264A]/20" />

        <div className="relative z-10 flex items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/80 bg-[#0A2240] shadow-lg ring-2 ring-white/20 sm:h-[72px] sm:w-[72px]">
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
              <Shield className="h-8 w-8 text-amber-300" />
            )}
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-white drop-shadow-xs sm:text-2xl md:text-[26px]">
              {isAllChurches
                ? "Life for All Nations Ministry"
                : activeChurch.name}
            </h1>
            <p className="mt-1 truncate text-xs font-medium text-sky-100/95 sm:text-sm">
              {isAllChurches
                ? "The Center of Testimony, Gbatu's Quarter, Ganta, Nimba County, Liberia."
                : activeChurch.location
                  ? `${activeChurch.branch_name ? `${activeChurch.branch_name}, ` : ""}${activeChurch.location}`
                  : `${activeChurch.branch_code} · Church Branch Overview`}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Filter & Action Strip: Viewing | Reporting Period + Calendar Picker | + Add Church Branch */}
      <section className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            {/* Viewing Branch Dropdown */}
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-xs font-semibold text-slate-500">
                Viewing:
              </span>
              <div className="relative flex-1 sm:flex-initial">
                {isSwitchingBranch ? (
                  <Loader2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#1F8A4C]" />
                ) : (
                  <Layers className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#0D2B4E]" />
                )}
                <select
                  aria-label="Viewing church scope"
                  disabled={isSwitchingBranch}
                  value={selectedChurchId ?? "all"}
                  onChange={(e) => handleSelectBranch(e.target.value)}
                  className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-xs font-semibold text-[#0D2B4E] outline-none transition-colors hover:border-[#1F8A4C] focus:border-[#1F8A4C] focus:bg-white disabled:opacity-60 sm:min-w-[215px]"
                >
                  <option value="all">All Churches (Ministry-Wide)</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.branch_name || branch.name} ({branch.branch_code})
                      {branch.status === "inactive" ? " · Inactive" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <span className="hidden h-5 w-px bg-slate-200 sm:block" />

            {/* Live Reporting Period Dropdown */}
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-xs font-semibold text-slate-500">
                Reporting Period:
              </span>
              <div className="relative flex-1 sm:flex-initial">
                {isSwitchingPeriod ? (
                  <Loader2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#1F8A4C]" />
                ) : (
                  <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#0D2B4E]" />
                )}
                <select
                  aria-label="Reporting period"
                  disabled={isSwitchingPeriod}
                  value={showCustomPicker ? "custom" : activePeriod}
                  onChange={(e) =>
                    handleSelectPeriod(e.target.value as DashboardPeriod)
                  }
                  className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-xs font-semibold text-[#0D2B4E] outline-none transition-colors hover:border-[#1F8A4C] focus:border-[#1F8A4C] focus:bg-white disabled:opacity-60 sm:min-w-[235px]"
                >
                  {periodOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>

              <button
                type="button"
                onClick={() => setShowCustomPicker((prev) => !prev)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  showCustomPicker || isCustomActive
                    ? "border-[#1F8A4C] bg-emerald-50 text-[#1F8A4C]"
                    : "border-slate-200 bg-slate-50/70 text-[#0D2B4E] hover:border-[#1F8A4C]"
                }`}
                title="Pick custom calendar dates"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Pick Date</span>
              </button>
            </div>
          </div>

          <Link
            href="/branches"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1F8A4C] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#18703D]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Add Church Branch</span>
          </Link>
        </div>

        {/* Custom Calendar Date Range Bar */}
        {showCustomPicker && (
          <form
            onSubmit={handleApplyCustomDates}
            className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-2.5"
          >
            <span className="text-xs font-semibold text-slate-600">
              Select Calendar Range:
            </span>
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="dashboard-from-date"
                className="text-[11px] font-medium text-slate-500"
              >
                From
              </label>
              <input
                id="dashboard-from-date"
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-[#0D2B4E] outline-none focus:border-[#1F8A4C] focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="dashboard-to-date"
                className="text-[11px] font-medium text-slate-500"
              >
                To
              </label>
              <input
                id="dashboard-to-date"
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-[#0D2B4E] outline-none focus:border-[#1F8A4C] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={isSwitchingPeriod}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0D2B4E] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#153f70] disabled:opacity-60"
            >
              {isSwitchingPeriod && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>Apply Dates</span>
            </button>
            {isCustomActive && (
              <button
                type="button"
                onClick={() => handleSelectPeriod("this_month")}
                className="inline-flex h-8 items-center rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </form>
        )}
      </section>

      {/* 3. Six KPI Cards in One Responsive Row (6 Columns on XL) */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* Card 1: Total Branches */}
        <Link
          href="/branches"
          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:border-emerald-300 hover:shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#1F8A4C]">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                {isAllChurches ? "Total Branches" : "Branch Code"}
              </p>
              <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-[#0D2B4E]">
                {isAllChurches
                  ? branches.length.toLocaleString()
                  : activeChurch.branch_code}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col items-start gap-1">
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1F8A4C]">
              ↑ {activeBranchesCount} active
            </span>
            <p className="text-[11px] text-slate-400">
              {isAllChurches ? "Active churches" : "Selected branch"}
            </p>
          </div>
        </Link>

        {/* Card 2: Total Members */}
        <Link
          href="/membership"
          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:border-violet-300 hover:shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                Total Members
              </p>
              <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-[#0D2B4E]">
                {data.totalMembers.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col items-start gap-1">
            <span className="inline-flex max-w-full truncate items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1F8A4C]">
              {data.newMembersInPeriod > 0
                ? `↑ +${data.newMembersInPeriod} new (${activePeriodMeta.shortLabel})`
                : `↑ ${activeRate}% active`}
            </span>
            <p className="text-[11px] text-slate-400">
              {isAllChurches ? "Across all branches" : "In this branch"}
            </p>
          </div>
        </Link>

        {/* Card 3: Weekly Attendance */}
        <Link
          href="/attendance"
          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:border-sky-300 hover:shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[#1D548B]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                Weekly Attendance
              </p>
              <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-[#0D2B4E]">
                {data.latestAttendance.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col items-start gap-1">
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1F8A4C]">
              ↑ +{firstTimerShare}% guests
            </span>
            <p className="line-clamp-1 text-[11px] text-slate-400">
              {activePeriodMeta.shortLabel} (
              {isAllChurches
                ? "all branches"
                : `${data.totalFirstTimers} first-timers`}
              )
            </p>
          </div>
        </Link>

        {/* Card 4: Total Income (Dual Currency LRD + USD) */}
        <Link
          href="/finance"
          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:border-emerald-300 hover:shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#1F8A4C]">
              <Coins className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                Total Income
              </p>
              <p className="mt-0.5 truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finLrd.grossIncome, "LRD")}
              </p>
              <p className="truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finUsd.grossIncome, "USD")}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-col items-start gap-1">
            <span className="inline-flex max-w-full truncate items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1F8A4C]">
              {data.financeFilteredByPeriod
                ? activePeriodMeta.shortLabel
                : "Approved inflows"}
            </span>
            <p className="truncate text-[11px] text-slate-400">
              Offerings, tithes &amp; donations
            </p>
          </div>
        </Link>

        {/* Card 5: Total Expenditure (Dual Currency LRD + USD) */}
        <Link
          href="/expenses"
          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:border-rose-300 hover:shadow-sm"
        >
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                Total Expenditure
              </p>
              <p className="mt-0.5 truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finLrd.expenditure, "LRD")}
              </p>
              <p className="truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finUsd.expenditure, "USD")}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-col items-start gap-1">
            <span className="inline-flex max-w-full truncate items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
              {data.financeFilteredByPeriod
                ? activePeriodMeta.shortLabel
                : "Recorded outflows"}
            </span>
            <p className="truncate text-[11px] text-slate-400">
              {isAllChurches ? "All churches" : "Branch expenses"}
            </p>
          </div>
        </Link>

        {/* Card 6: Available Balance (Soft Mint Highlight + Dual Currency) */}
        <Link
          href="/finance"
          className={`flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:shadow-sm ${
            finUsd.balance >= 0 && finLrd.balance >= 0
              ? "border-emerald-200/80 bg-[#EAF7F0]"
              : "border-rose-200 bg-rose-50/80"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                finUsd.balance >= 0 && finLrd.balance >= 0
                  ? "bg-emerald-100 text-[#1F8A4C]"
                  : "bg-rose-100 text-rose-600"
              }`}
            >
              <Scale className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-slate-700">
                Available Balance
              </p>
              <p className="mt-0.5 truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finLrd.balance, "LRD")}
              </p>
              <p className="truncate text-sm font-bold leading-snug text-[#0D2B4E]">
                {formatDualCurrency(finUsd.balance, "USD")}
              </p>
            </div>
          </div>
          <div className="mt-2.5">
            <p className="truncate text-[11px] font-medium text-[#186043]">
              {isAllChurches ? "Ministry-wide balance" : "Branch net balance"}
            </p>
          </div>
        </Link>
      </section>

      {/* 4. Middle Analytics Row: Attendance Trend | Income by Category | Reports Status */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Attendance Trend (5 cols) */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <BarChart3 className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
              <h2
                className="truncate text-sm font-bold text-[#0D2B4E]"
                title={`Attendance Trend (${scopeBadgeLabel})`}
              >
                Attendance Trend ({scopeBadgeLabel})
              </h2>
            </div>

            <div className="relative shrink-0">
              <select
                aria-label="Attendance trend timeframe"
                value={trendWindow}
                onChange={(e) => setTrendWindow(e.target.value as TrendWindow)}
                className="h-7 cursor-pointer appearance-none rounded-md border border-slate-200 bg-slate-50 pl-2.5 pr-6 text-[11px] font-semibold text-slate-700 outline-none hover:border-[#1F8A4C]"
              >
                <option value="6w">Last 6 Weeks</option>
                <option value="12w">Last 12 Weeks</option>
                <option value="all">All Recorded</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {visibleTrend.length > 0 ? (
            <div className="h-[205px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={visibleTrend}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="lfanmAttendanceFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#22A06B"
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor="#22A06B"
                        stopOpacity={0.03}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#64748B" }}
                    tickFormatter={(v) => Number(v).toLocaleString()}
                  />
                  <Tooltip
                    formatter={(value) => [
                      Number(value ?? 0).toLocaleString(),
                      "Attendance",
                    ]}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(13,43,78,0.08)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="attendance"
                    stroke="#1F8A4C"
                    strokeWidth={2.5}
                    fill="url(#lfanmAttendanceFill)"
                    dot={{
                      r: 4,
                      fill: "#1F8A4C",
                      stroke: "#FFFFFF",
                      strokeWidth: 1.5,
                    }}
                    activeDot={{ r: 5.5, fill: "#1F8A4C" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <AttendanceChart data={data.attendanceTrend} />
            </div>
          )}
        </div>

        {/* Income by Category Donut (4 cols) */}
        <div className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <PieChartIcon className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
              <h2
                className="truncate text-sm font-bold text-[#0D2B4E]"
                title={`Income by Category (${scopeBadgeLabel})`}
              >
                Income by Category ({scopeBadgeLabel})
              </h2>
            </div>

            <div className="inline-flex shrink-0 rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-semibold">
              {(["USD", "LRD"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setDonutCurrency(code)}
                  className={`rounded-xs px-2 py-0.5 transition-colors ${
                    donutCurrency === code
                      ? "bg-[#0D2B4E] text-white"
                      : "text-slate-600 hover:text-[#0D2B4E]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-1 2xl:flex-row 2xl:justify-between">
            <div className="relative h-[155px] w-[155px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={68}
                    paddingAngle={hasDonutIncome ? 2 : 0}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {donutChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  {hasDonutIncome && (
                    <Tooltip
                      formatter={(value) =>
                        formatCompactCurrency(
                          Number(value ?? 0),
                          donutCurrency
                        )
                      }
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #E2E8F0",
                        fontSize: "12px",
                      }}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
                <span className="text-[10px] font-medium text-slate-500">
                  Total Income
                </span>
                <span className="mt-0.5 max-w-[82px] truncate text-xs font-bold text-[#0D2B4E]">
                  {formatDualCurrency(
                    activeDonutFin.grossIncome,
                    donutCurrency
                  )}
                </span>
              </div>
            </div>

            <div className="w-full min-w-0 flex-1 space-y-2 text-xs">
              {donutCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="flex min-w-0 items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate font-medium text-slate-700">
                      {cat.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-right">
                    <span className="font-bold text-[#0D2B4E]">
                      {formatCompactCurrency(cat.value, donutCurrency)}
                    </span>
                    <span className="w-10 text-right text-[11px] text-slate-500">
                      {getDonutPercent(cat.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reports Status (3 cols) */}
        <div className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-3">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
                <h2
                  className="truncate text-sm font-bold text-[#0D2B4E]"
                  title={`Reports Status (${activePeriodMeta.shortLabel})`}
                >
                  Reports Status{" "}
                  <span className="font-normal text-slate-500">
                    ({activePeriodMeta.shortLabel})
                  </span>
                </h2>
              </div>
            </div>

            <div className="space-y-2">
              <Link
                href="/reports?status=approved"
                className="flex items-center justify-between rounded-lg bg-[#EAF7F0] px-3 py-2.5 transition-colors hover:bg-emerald-100/80"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
                  <span className="text-xs font-semibold text-slate-800">
                    Approved
                  </span>
                </div>
                <span className="text-sm font-bold text-[#0D2B4E]">
                  {approvedReports}
                </span>
              </Link>

              <Link
                href="/reports?status=pending"
                className="flex items-center justify-between rounded-lg bg-amber-50/90 px-3 py-2.5 transition-colors hover:bg-amber-100/80"
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-amber-500" />
                  <span className="text-xs font-semibold text-slate-800">
                    Pending Review
                  </span>
                </div>
                <span className="text-sm font-bold text-[#0D2B4E]">
                  {pendingReports}
                </span>
              </Link>

              <Link
                href="/reports?status=rejected"
                className="flex items-center justify-between rounded-lg bg-rose-50/90 px-3 py-2.5 transition-colors hover:bg-rose-100/80"
              >
                <div className="flex items-center gap-2.5">
                  <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span className="text-xs font-semibold text-slate-800">
                    Rejected
                  </span>
                </div>
                <span className="text-sm font-bold text-[#0D2B4E]">
                  {rejectedReports}
                </span>
              </Link>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-bold text-[#0D2B4E]">
              Total Reports
            </span>
            <Link
              href="/reports"
              className="text-sm font-bold text-[#0D2B4E] hover:text-[#1F8A4C]"
            >
              {totalReports}
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Bottom Operations Row: Branch Performance | Recent Activities | Upcoming Events */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Branch Performance Table (5 cols) */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Building2 className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
              <h2 className="truncate text-sm font-bold text-[#0D2B4E]">
                Branch Performance
              </h2>
            </div>
            <Link
              href="/branches"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1F8A4C] hover:underline"
            >
              <span>View All Branches</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {branchPerformanceRows.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
              <Building2 className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-600">
                No church branches registered yet
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Church Branch</th>
                    <th className="py-2 px-2 text-right">Members</th>
                    <th className="py-2 px-2 text-right">Attendance</th>
                    <th className="py-2 px-2 text-right">Income (USD)</th>
                    <th className="py-2 px-2 text-center">Reports</th>
                    <th className="py-2 pl-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {branchPerformanceRows.slice(0, 6).map((branch, idx) => (
                    <tr
                      key={branch.id}
                      onClick={() => handleSelectBranch(branch.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/90"
                    >
                      <td className="py-2.5 pr-2 font-medium text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" />
                          <span className="truncate font-semibold text-[#0D2B4E]">
                            {branch.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-medium text-slate-700">
                        {branch.members !== null
                          ? branch.members.toLocaleString()
                          : "—"}
                      </td>
                      <td className="py-2.5 px-2 text-right font-medium text-slate-700">
                        {branch.attendance !== null
                          ? branch.attendance.toLocaleString()
                          : "—"}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#0D2B4E]">
                        {branch.incomeUsd !== null
                          ? formatShortUsd(branch.incomeUsd)
                          : "—"}
                      </td>
                      <td className="py-2.5 px-2 text-center font-medium text-slate-700">
                        {branch.reports !== null ? branch.reports : "—"}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            branch.status === "active"
                              ? "bg-emerald-50 text-[#1F8A4C]"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {branch.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Activities Feed (4 cols) */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
              <h2 className="truncate text-sm font-bold text-[#0D2B4E]">
                Recent Activities (
                {isAllChurches ? "Ministry-Wide" : scopeBadgeLabel})
              </h2>
            </div>
            <Link
              href="/audit-logs"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1F8A4C] hover:underline"
            >
              <span>View Logs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.recentAudits.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
              <Activity className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                No activity logged for {activePeriodMeta.shortLabel}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentAudits.slice(0, 5).map((log) => {
                const style = getActivityIconStyle(
                  log.action,
                  log.record_type
                );
                const Icon = style.icon;
                const relativeTime = formatDistanceToNow(
                  parseISO(log.created_at),
                  { addSuffix: true }
                );

                return (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${style.classes}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#0D2B4E]">
                        {formatActivityTitle(
                          log.action,
                          log.record_type,
                          log.user_name
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {relativeTime}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Events (3 cols) */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
              <h2 className="truncate text-sm font-bold text-[#0D2B4E]">
                Upcoming Events
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1F8A4C] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.upcomingEvents.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center">
              <CalendarDays className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                No upcoming events scheduled
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.upcomingEvents.slice(0, 4).map((ev) => {
                const parsed = parseISO(ev.event_date);
                const evRecord = ev as unknown as Record<string, unknown>;
                const eventTime =
                  pickString(evRecord, ["event_time", "start_time", "time"]) ??
                  format(parsed, "EEE");
                const eventScope =
                  pickString(evRecord, ["branch_name", "location"]) ??
                  (isAllChurches ? "All Branches" : scopeBadgeLabel);

                return (
                  <Link
                    key={ev.id}
                    href="/events"
                    className="flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-rose-100 bg-rose-50/70">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-rose-600">
                        {format(parsed, "MMM")}
                      </span>
                      <span className="text-sm font-extrabold leading-tight text-[#0D2B4E]">
                        {format(parsed, "d")}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#0D2B4E]">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {eventScope} &middot; {eventTime}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}