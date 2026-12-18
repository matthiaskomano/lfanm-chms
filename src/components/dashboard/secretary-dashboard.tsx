"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  format,
  formatDistanceToNow,
  isValid,
  parseISO,
} from "date-fns";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Eye,
  FilePlus2,
  FileText,
  HeartHandshake,
  History,
  MapPin,
  Receipt,
  Shield,
  UserPlus,
  Users,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardData } from "@/lib/dashboard/queries";

export interface SecretaryBranchInfo {
  id: string;
  name: string;
  branch_name?: string | null;
  branch_code?: string;
  location?: string | null;
  logo_url?: string | null;
  status?: "active" | "inactive" | string;
  is_headquarters?: boolean;
}

interface SecretaryDashboardProps {
  data: DashboardData;
  activeChurch?: SecretaryBranchInfo | null;
}

type TrendWindow = "7" | "12" | "all";
type CurrencyCode = "LRD" | "USD";

interface ActivityEntry {
  id: string;
  title: string;
  timestamp: string;
  kind: "attendance" | "report" | "member" | "finance";
}

function formatMoney(amount: number, currency: CurrencyCode) {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${currency} ${formatted}`;
}

function formatEventTime(
  eventDate: string,
  extraRecord: Record<string, unknown>
): string {
  for (const key of ["event_time", "start_time", "time"]) {
    const val = extraRecord[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }

  const parsed = parseISO(eventDate);
  if (!isValid(parsed)) return "Scheduled";

  const hasExplicitTime =
    eventDate.includes("T") && !eventDate.includes("T00:00:00");
  return hasExplicitTime ? format(parsed, "h:mm a") : format(parsed, "EEE");
}

function getSafeRelativeTime(dateStr: string): string {
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return formatDistanceToNow(parsed, { addSuffix: true });
}

export function SecretaryDashboard({
  data,
  activeChurch = null,
}: SecretaryDashboardProps) {
  const [failedLogoSrcs, setFailedLogoSrcs] = useState<string[]>([]);
  const [bannerError, setBannerError] = useState(false);
  const [trendWindow, setTrendWindow] = useState<TrendWindow>("7");

  const branchTitle =
    activeChurch?.branch_name ||
    activeChurch?.name ||
    "Life for All Nations Ministry";
  const branchLocation =
    activeChurch?.location ||
    (activeChurch?.branch_code
      ? `Branch Code: ${activeChurch.branch_code}`
      : "Church Branch Records & Operations");

  const primaryLogo = activeChurch?.logo_url?.trim() || "/logo.png";
  const activeLogoSrc = !failedLogoSrcs.includes(primaryLogo)
    ? primaryLogo
    : !failedLogoSrcs.includes("/logo.png")
      ? "/logo.png"
      : null;

  const fin = data.financialSummary;

  // Prefer LRD as primary display to match the mockup, showing USD alongside whenever recorded
  const primaryCurrency: CurrencyCode =
    fin.offerings_lrd > 0 || fin.balance_lrd !== 0 || fin.total_income_lrd > 0
      ? "LRD"
      : fin.offerings_usd > 0 ||
          fin.balance_usd !== 0 ||
          fin.total_income_usd > 0
        ? "USD"
        : "LRD";

  const secondaryCurrency: CurrencyCode =
    primaryCurrency === "LRD" ? "USD" : "LRD";

  const primaryOfferings =
    primaryCurrency === "LRD" ? fin.offerings_lrd : fin.offerings_usd;
  const secondaryOfferings =
    secondaryCurrency === "LRD" ? fin.offerings_lrd : fin.offerings_usd;

  const primaryBalance =
    primaryCurrency === "LRD" ? fin.balance_lrd : fin.balance_usd;
  const secondaryBalance =
    secondaryCurrency === "LRD" ? fin.balance_lrd : fin.balance_usd;

  const memberGrowthPct =
    data.totalMembers > 0 && data.newMembersInPeriod > 0
      ? Math.max(
          1,
          Math.round((data.newMembersInPeriod / data.totalMembers) * 100)
        )
      : null;

  const activeMemberPct =
    data.totalMembers > 0
      ? Math.round((data.activeMembers / data.totalMembers) * 100)
      : 0;

  // Build bar chart points from branch attendance trend
  const barChartData = useMemo(() => {
    const allPoints = (data.attendanceTrend ?? []).map((pt) => {
      const parsed = parseISO(pt.date);
      const shortLabel = isValid(parsed) ? format(parsed, "MMM d") : pt.label;
      const count = pt.attendance ?? pt.total ?? 0;

      return {
        label: shortLabel,
        fullDate: isValid(parsed) ? format(parsed, "EEE, MMM d, yyyy") : pt.date,
        serviceName: pt.serviceName,
        attendance: count,
        attendanceLabel: count.toLocaleString(),
      };
    });

    if (trendWindow === "7") return allPoints.slice(-7);
    if (trendWindow === "12") return allPoints.slice(-12);
    return allPoints;
  }, [data.attendanceTrend, trendWindow]);

  // Compute service-over-service attendance delta for KPI card 2
  const attendanceDeltaPct = useMemo(() => {
    const pts = data.attendanceTrend ?? [];
    if (pts.length < 2) return null;
    const latest = pts[pts.length - 1]?.attendance ?? pts[pts.length - 1]?.total ?? 0;
    const prev = pts[pts.length - 2]?.attendance ?? pts[pts.length - 2]?.total ?? 0;
    if (prev <= 0) return null;
    return Math.round(((latest - prev) / prev) * 100);
  }, [data.attendanceTrend]);

  // Latest weekly report status card configuration
  const latestReport = data.recentReports[0] ?? null;

  const reportStatusUi = useMemo(() => {
    if (!latestReport) {
      return {
        headerIcon: FileText,
        headerIconClass: "text-slate-500",
        boxClasses: "border-slate-200 bg-slate-50",
        badgeBg: "bg-slate-500 text-white",
        badgeIcon: FilePlus2,
        headline: "No weekly report submitted yet",
        detail: "Prepare and submit this week's church service report.",
        ctaLabel: "Create Weekly Report",
      };
    }

    const updatedParsed = parseISO(latestReport.updated_at);
    const updatedLabel = isValid(updatedParsed)
      ? format(updatedParsed, "MMM d, yyyy 'at' hh:mm a")
      : latestReport.service_date;

    switch (latestReport.status) {
      case "approved":
        return {
          headerIcon: CheckCircle2,
          headerIconClass: "text-[#169B52]",
          boxClasses: "border-emerald-200/80 bg-[#EAF7F0]",
          badgeBg: "bg-[#169B52] text-white",
          badgeIcon: CheckCircle2,
          headline: "Your weekly report is approved!",
          detail: `${latestReport.report_ref} · Approved on ${updatedLabel}`,
          ctaLabel: "View Report",
        };
      case "submitted":
      case "under_review":
        return {
          headerIcon: Clock,
          headerIconClass: "text-amber-500",
          boxClasses: "border-amber-200/80 bg-amber-50/90",
          badgeBg: "bg-amber-500 text-white",
          badgeIcon: Clock,
          headline:
            latestReport.status === "under_review"
              ? "Weekly report is under review"
              : "Weekly report awaiting approval",
          detail: `${latestReport.report_ref} · Updated ${updatedLabel}`,
          ctaLabel: "View Report",
        };
      case "rejected":
        return {
          headerIcon: XCircle,
          headerIconClass: "text-rose-500",
          boxClasses: "border-rose-200/80 bg-rose-50/90",
          badgeBg: "bg-rose-500 text-white",
          badgeIcon: XCircle,
          headline: "Weekly report needs revision",
          detail:
            latestReport.rejection_reason ||
            `${latestReport.report_ref} · Returned on ${updatedLabel}`,
          ctaLabel: "Edit & Resubmit",
        };
      default:
        return {
          headerIcon: FileText,
          headerIconClass: "text-[#1D548B]",
          boxClasses: "border-sky-200/80 bg-sky-50/80",
          badgeBg: "bg-[#1D548B] text-white",
          badgeIcon: FileText,
          headline: "Weekly report saved as draft",
          detail: `${latestReport.report_ref} · Last edited ${updatedLabel}`,
          ctaLabel: "Continue Draft",
        };
    }
  }, [latestReport]);

  const ReportHeaderIcon = reportStatusUi.headerIcon;
  const ReportBadgeIcon = reportStatusUi.badgeIcon;

  // Build unified Recent Activity list from branch attendance, reports, members, and audits
  const activityFeed = useMemo<ActivityEntry[]>(() => {
    const entries: ActivityEntry[] = [];

    for (const att of data.recentAttendance.slice(0, 3)) {
      entries.push({
        id: `att-${att.id}`,
        title: `Attendance recorded for ${att.service_name} (${att.total_attendance.toLocaleString()})`,
        timestamp: att.service_date,
        kind: "attendance",
      });
    }

    for (const rep of data.recentReports.slice(0, 3)) {
      const statusText = rep.status.replace(/_/g, " ");
      entries.push({
        id: `rep-${rep.id}`,
        title: `Weekly report ${rep.report_ref} ${statusText}`,
        timestamp: rep.updated_at || rep.service_date,
        kind: "report",
      });
    }

    for (const mem of data.recentMembers.slice(0, 3)) {
      entries.push({
        id: `mem-${mem.id}`,
        title: `New member registered: ${mem.first_name} ${mem.last_name}`,
        timestamp: mem.created_at,
        kind: "member",
      });
    }

    for (const log of data.recentAudits.slice(0, 3)) {
      entries.push({
        id: `aud-${log.id}`,
        title: `${log.record_type.replace(/_/g, " ")} ${log.action.toLowerCase()}`,
        timestamp: log.created_at,
        kind: log.record_type.toLowerCase().includes("finan")
          ? "finance"
          : "report",
      });
    }

    return entries
      .sort((a, b) => {
        const ta = parseISO(a.timestamp).getTime();
        const tb = parseISO(b.timestamp).getTime();
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
      })
      .slice(0, 4);
  }, [
    data.recentAttendance,
    data.recentReports,
    data.recentMembers,
    data.recentAudits,
  ]);

  const quickActions = [
    {
      label: "Register Member",
      href: "/membership",
      icon: UserPlus,
      iconColor: "text-blue-600",
      hoverBorder: "hover:border-blue-300 hover:bg-blue-50/40",
    },
    {
      label: "Record Attendance",
      href: "/attendance",
      icon: CalendarCheck,
      iconColor: "text-[#169B52]",
      hoverBorder: "hover:border-emerald-300 hover:bg-emerald-50/40",
    },
    {
      label: "Enter Offerings",
      href: "/finance",
      icon: Coins,
      iconColor: "text-purple-600",
      hoverBorder: "hover:border-purple-300 hover:bg-purple-50/40",
    },
    {
      label: "Record Donations",
      href: "/donations",
      icon: HeartHandshake,
      iconColor: "text-amber-600",
      hoverBorder: "hover:border-amber-300 hover:bg-amber-50/40",
    },
    {
      label: "Add Expenditure",
      href: "/expenses",
      icon: Receipt,
      iconColor: "text-emerald-700",
      hoverBorder: "hover:border-emerald-300 hover:bg-emerald-50/40",
    },
    {
      label: "Submit Weekly Report",
      href: "/weekly-reports",
      icon: FileText,
      iconColor: "text-[#1D548B]",
      hoverBorder: "hover:border-sky-300 hover:bg-sky-50/40",
    },
  ];

  const eventDateTints = [
    "bg-blue-50 text-blue-700 border-blue-100",
    "bg-emerald-50 text-[#186043] border-emerald-100",
    "bg-purple-50 text-purple-700 border-purple-100",
    "bg-rose-50 text-rose-700 border-rose-100",
  ];

  return (
    <div className="space-y-4">
      {/* 1. Branch Photo Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0A2240] px-5 py-5 text-white shadow-md sm:px-7 sm:py-6">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt={branchTitle}
            onError={() => setBannerError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-center opacity-75 sm:w-[62%]"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#091E3A] via-[#0B264A]/92 via-48% to-[#0B264A]/15" />

        <div className="relative z-10 flex items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/80 bg-[#0A2240] shadow-lg ring-2 ring-white/20 sm:h-[72px] sm:w-[72px]">
            {activeLogoSrc ? (
              <img
                src={activeLogoSrc}
                alt={branchTitle}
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
              {branchTitle}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 truncate text-xs font-medium text-sky-100/95 sm:text-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-200" />
              <span className="truncate">{branchLocation}</span>
            </p>
          </div>
        </div>
      </section>

      {/* 2. Four Branch KPI Cards with Soft Accent Waves */}
      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Members */}
        <Link
          href="/membership"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-6 -bottom-8 h-24 w-36 rounded-full bg-blue-100/65 blur-xl" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                Total Members
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0D2B4E]">
                {data.totalMembers.toLocaleString()}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-[#169B52]">
                {memberGrowthPct !== null
                  ? `↑ +${memberGrowthPct}% this period`
                  : `↑ ${activeMemberPct}% active`}
              </p>
            </div>
          </div>
        </Link>

        {/* Card 2: This Week Attendance */}
        <Link
          href="/attendance"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-6 -bottom-8 h-24 w-36 rounded-full bg-emerald-100/70 blur-xl" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#169B52]">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                This Week Attendance
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0D2B4E]">
                {data.latestAttendance.toLocaleString()}
              </p>
              <p
                className={`mt-1.5 text-xs font-semibold ${
                  attendanceDeltaPct !== null && attendanceDeltaPct < 0
                    ? "text-rose-600"
                    : "text-[#169B52]"
                }`}
              >
                {attendanceDeltaPct !== null
                  ? `${attendanceDeltaPct >= 0 ? "↑ +" : "↓ "}${attendanceDeltaPct}% vs last service`
                  : `${data.totalFirstTimers.toLocaleString()} first-timers`}
              </p>
            </div>
          </div>
        </Link>

        {/* Card 3: Total Offerings */}
        <Link
          href="/finance"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-6 -bottom-8 h-24 w-36 rounded-full bg-purple-100/65 blur-xl" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Coins className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                Total Offerings
              </p>
              <p className="mt-1 truncate text-xl font-extrabold tracking-tight text-[#0D2B4E] sm:text-2xl">
                {formatMoney(primaryOfferings, primaryCurrency)}
              </p>
              <p className="mt-1.5 truncate text-xs font-semibold text-[#169B52]">
                {secondaryOfferings > 0
                  ? `+ ${formatMoney(secondaryOfferings, secondaryCurrency)}`
                  : "Approved offerings"}
              </p>
            </div>
          </div>
        </Link>

        {/* Card 4: Available Balance */}
        <Link
          href="/finance"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-6 -bottom-8 h-24 w-36 rounded-full bg-amber-100/70 blur-xl" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                Available Balance
              </p>
              <p
                className={`mt-1 truncate text-xl font-extrabold tracking-tight sm:text-2xl ${
                  primaryBalance < 0 ? "text-rose-600" : "text-[#0D2B4E]"
                }`}
              >
                {formatMoney(primaryBalance, primaryCurrency)}
              </p>
              <p className="mt-1.5 truncate text-xs font-medium text-slate-500">
                {secondaryBalance !== 0
                  ? `${formatMoney(secondaryBalance, secondaryCurrency)} · After Expenditure`
                  : "After Expenditure"}
              </p>
            </div>
          </div>
        </Link>
      </section>

      {/* 3. Middle Analytics Row: Attendance Trend Bar Chart + Weekly Report Status */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Attendance Trend (7 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 shrink-0 text-[#0D2B4E]" />
              <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                Attendance Trend
              </h2>
            </div>

            <div className="relative">
              <select
                aria-label="Attendance trend timeframe"
                value={trendWindow}
                onChange={(e) => setTrendWindow(e.target.value as TrendWindow)}
                className="h-8 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 pl-3 pr-7 text-xs font-semibold text-slate-700 outline-none hover:border-[#169B52]"
              >
                <option value="7">Last 7 Services</option>
                <option value="12">Last 12 Services</option>
                <option value="all">All Recorded</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {barChartData.length === 0 ? (
            <div className="flex h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
              <BarChart3 className="h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-600">
                No attendance records yet
              </p>
              <Link
                href="/attendance"
                className="mt-2 text-xs font-semibold text-[#169B52] hover:underline"
              >
                Record your first service attendance →
              </Link>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barChartData}
                  margin={{ top: 22, right: 12, left: -16, bottom: 0 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#475569", fontWeight: 500 }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(v) => Number(v).toLocaleString()}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(22, 155, 82, 0.08)" }}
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
                  <Bar
                    dataKey="attendance"
                    fill="#189A52"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  >
                    <LabelList
                      dataKey="attendanceLabel"
                      position="top"
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        fill: "#334155",
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Weekly Report Status (5 cols) */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ReportHeaderIcon
                  className={`h-5 w-5 shrink-0 ${reportStatusUi.headerIconClass}`}
                />
                <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                  Weekly Report Status
                </h2>
              </div>

              {data.reportCounts.pendingApproval > 0 && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                  {data.reportCounts.pendingApproval} pending
                </span>
              )}
            </div>

            <div
              className={`flex items-center gap-3.5 rounded-xl border p-4 ${reportStatusUi.boxClasses}`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-xs ${reportStatusUi.badgeBg}`}
              >
                <ReportBadgeIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0D2B4E]">
                  {reportStatusUi.headline}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs font-medium text-slate-600">
                  {reportStatusUi.detail}
                </p>
              </div>
            </div>

            {/* Compact Status Summary Pills */}
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 px-2 py-2">
                <p className="text-sm font-bold text-[#169B52]">
                  {data.reportCounts.approved}
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  Approved
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2">
                <p className="text-sm font-bold text-amber-600">
                  {data.reportCounts.pendingApproval}
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  Pending
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2">
                <p className="text-sm font-bold text-rose-600">
                  {data.reportCounts.rejected}
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  Returned
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/weekly-reports"
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#0D2B4E] shadow-2xs transition-colors hover:border-[#169B52] hover:bg-emerald-50/40 hover:text-[#169B52]"
          >
            <Eye className="h-4 w-4" />
            <span>{reportStatusUi.ctaLabel}</span>
          </Link>
        </div>
      </section>

      {/* 4. Bottom Operations Row: Quick Actions | Upcoming Events | Recent Activity */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Quick Actions (4 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div className="mb-3.5 flex items-center gap-2">
            <Zap className="h-4.5 w-4.5 shrink-0 text-[#0D2B4E]" />
            <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
              Quick Actions
            </h2>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className={`flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/50 px-2 py-3.5 text-center transition-all ${action.hoverBorder}`}
                >
                  <Icon className={`h-6 w-6 shrink-0 ${action.iconColor}`} />
                  <span className="mt-2 text-[11px] font-bold leading-tight text-[#0D2B4E]">
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events (4 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4.5 w-4.5 shrink-0 text-[#169B52]" />
              <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                Upcoming Events
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1D548B] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.upcomingEvents.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center">
              <CalendarDays className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                No upcoming events scheduled
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.upcomingEvents.slice(0, 3).map((ev, idx) => {
                const parsed = parseISO(ev.event_date);
                const tint = eventDateTints[idx % eventDateTints.length];
                const evTime = formatEventTime(
                  ev.event_date,
                  ev as unknown as Record<string, unknown>
                );

                return (
                  <Link
                    key={ev.id}
                    href="/events"
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${tint}`}
                      >
                        <span className="text-[9px] font-bold uppercase tracking-wider">
                          {isValid(parsed) ? format(parsed, "MMM") : "EVT"}
                        </span>
                        <span className="text-sm font-extrabold leading-tight">
                          {isValid(parsed) ? format(parsed, "d") : "--"}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#0D2B4E] sm:text-[13px]">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {ev.location || branchTitle}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-500">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {evTime}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity (4 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4.5 w-4.5 shrink-0 text-[#0D2B4E]" />
              <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                Recent Activity
              </h2>
            </div>
            <Link
              href="/weekly-reports"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1D548B] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activityFeed.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center">
              <History className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                No recent branch activity yet
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activityFeed.map((item) => {
                const style =
                  item.kind === "attendance"
                    ? {
                        icon: CheckCircle2,
                        classes: "bg-emerald-50 text-[#169B52]",
                      }
                    : item.kind === "member"
                      ? {
                          icon: Users,
                          classes: "bg-purple-50 text-purple-600",
                        }
                      : item.kind === "finance"
                        ? {
                            icon: Coins,
                            classes: "bg-amber-50 text-amber-600",
                          }
                        : {
                            icon: FileText,
                            classes: "bg-blue-50 text-blue-600",
                          };
                const Icon = style.icon;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.classes}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="truncate text-xs font-semibold text-[#0D2B4E]">
                        {item.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-slate-400">
                      {getSafeRelativeTime(item.timestamp)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}