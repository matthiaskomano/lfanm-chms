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
  ClipboardCheck,
  Clock,
  Coins,
  Eye,
  FileText,
  MapPin,
  Receipt,
  Shield,
  Users,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardData } from "@/lib/dashboard/queries";

export interface PastorBranchInfo {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
  location?: string | null;
  logo_url?: string | null;
  status: "active" | "inactive";
  is_headquarters?: boolean;
}

interface PastorDashboardProps {
  data: DashboardData;
  activeChurch?: PastorBranchInfo | null;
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

export function PastorDashboard({
  data,
  activeChurch = null,
}: PastorDashboardProps) {
  const fin = data.financialSummary;

  const defaultCurrency: CurrencyCode =
    fin.total_income_lrd > 0 ||
    fin.expenditure_lrd > 0 ||
    fin.balance_lrd !== 0
      ? "LRD"
      : fin.total_income_usd > 0 ||
          fin.expenditure_usd > 0 ||
          fin.balance_usd !== 0
        ? "USD"
        : "LRD";

  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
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
      : "Pastoral Oversight & Branch Care");

  const primaryLogo = activeChurch?.logo_url?.trim() || "/logo.png";
  const activeLogoSrc = !failedLogoSrcs.includes(primaryLogo)
    ? primaryLogo
    : !failedLogoSrcs.includes("/logo.png")
      ? "/logo.png"
      : null;

  const secondaryCurrency: CurrencyCode = currency === "LRD" ? "USD" : "LRD";

  const selectedIncome =
    currency === "LRD" ? fin.total_income_lrd : fin.total_income_usd;
  const secondaryIncome =
    secondaryCurrency === "LRD" ? fin.total_income_lrd : fin.total_income_usd;

  const selectedExpenditure =
    currency === "LRD" ? fin.expenditure_lrd : fin.expenditure_usd;
  const secondaryExpenditure =
    secondaryCurrency === "LRD" ? fin.expenditure_lrd : fin.expenditure_usd;

  const selectedOfferingsAndTithes =
    currency === "LRD"
      ? fin.offerings_lrd + fin.tithes_lrd
      : fin.offerings_usd + fin.tithes_usd;

  const selectedDonations =
    currency === "LRD" ? fin.donations_lrd : fin.donations_usd;

  const selectedBalance =
    currency === "LRD" ? fin.balance_lrd : fin.balance_usd;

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

  // Build area chart points from branch attendance trend
  const trendData = useMemo(() => {
    const allPoints = (data.attendanceTrend ?? []).map((pt) => {
      const parsed = parseISO(pt.date);
      const shortLabel = isValid(parsed) ? format(parsed, "MMM d") : pt.label;
      const count = pt.attendance ?? pt.total ?? 0;

      return {
        label: shortLabel,
        serviceName: pt.serviceName,
        attendance: count,
        attendanceLabel: count.toLocaleString(),
      };
    });

    if (trendWindow === "7") return allPoints.slice(-7);
    if (trendWindow === "12") return allPoints.slice(-12);
    return allPoints;
  }, [data.attendanceTrend, trendWindow]);

  const attendanceDeltaPct = useMemo(() => {
    const pts = data.attendanceTrend ?? [];
    if (pts.length < 2) return null;
    const latest =
      pts[pts.length - 1]?.attendance ?? pts[pts.length - 1]?.total ?? 0;
    const prev =
      pts[pts.length - 2]?.attendance ?? pts[pts.length - 2]?.total ?? 0;
    if (prev <= 0) return null;
    return Math.round(((latest - prev) / prev) * 100);
  }, [data.attendanceTrend]);

  // Weekly Report Status: prioritize pending approval queue for Pastors, else show latest report
  const pendingReport = data.awaitingApprovalReports[0] ?? null;
  const targetReport = pendingReport ?? data.recentReports[0] ?? null;

  const submittedCount =
    data.reportCounts.approved +
    data.reportCounts.pendingApproval +
    data.reportCounts.rejected;
  const ringRatio =
    submittedCount > 0 ? data.reportCounts.approved / submittedCount : 0;
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference -
    ringCircumference *
      (submittedCount > 0 ? Math.max(0.08, ringRatio) : 0);

  const reportStatusUi = useMemo(() => {
    if (pendingReport) {
      const updatedParsed = parseISO(pendingReport.updated_at);
      const updatedLabel = isValid(updatedParsed)
        ? format(updatedParsed, "MMM d, yyyy 'at' hh:mm a")
        : pendingReport.service_date;

      return {
        ringStroke: "#F59E0B",
        ringIconClass: "text-amber-600",
        ringRatioText: `${data.reportCounts.pendingApproval}/${Math.max(1, submittedCount)}`,
        ringCaption: "Awaiting Review",
        boxClasses: "border-amber-200/80 bg-amber-50/90",
        badgeBg: "bg-amber-500 text-white",
        badgeIcon: ClipboardCheck,
        headline: `${data.reportCounts.pendingApproval} weekly ${
          data.reportCounts.pendingApproval === 1 ? "report awaits" : "reports await"
        } your approval`,
        detail: `${pendingReport.report_ref} · Submitted ${updatedLabel}`,
        ctaLabel: "Review & Approve Report",
        ctaHref: `/weekly-reports/${pendingReport.id}`,
      };
    }

    if (!targetReport) {
      return {
        ringStroke: "#CBD5E1",
        ringIconClass: "text-slate-400",
        ringRatioText: "0/1",
        ringCaption: "Submitted",
        boxClasses: "border-slate-200 bg-slate-50",
        badgeBg: "bg-slate-500 text-white",
        badgeIcon: FileText,
        headline: "No weekly reports submitted yet",
        detail: `Submitted service reports from ${branchTitle} will appear here.`,
        ctaLabel: "View Weekly Reports",
        ctaHref: "/weekly-reports",
      };
    }

    const updatedParsed = parseISO(targetReport.updated_at);
    const updatedLabel = isValid(updatedParsed)
      ? format(updatedParsed, "MMM d, yyyy 'at' hh:mm a")
      : targetReport.service_date;

    if (targetReport.status === "rejected") {
      return {
        ringStroke: "#E11D48",
        ringIconClass: "text-rose-600",
        ringRatioText: `${data.reportCounts.approved}/${Math.max(1, submittedCount)}`,
        ringCaption: "Approved",
        boxClasses: "border-rose-200/80 bg-rose-50/90",
        badgeBg: "bg-rose-500 text-white",
        badgeIcon: XCircle,
        headline: "Latest weekly report was returned",
        detail:
          targetReport.rejection_reason ||
          `${targetReport.report_ref} · Returned on ${updatedLabel}`,
        ctaLabel: "View Report",
        ctaHref: `/weekly-reports/${targetReport.id}`,
      };
    }

    return {
      ringStroke: "#18A957",
      ringIconClass: "text-[#169B52]",
      ringRatioText: `${data.reportCounts.approved}/${Math.max(1, submittedCount)}`,
      ringCaption: "Submitted",
      boxClasses: "border-emerald-200/80 bg-[#EAF7F0]",
      badgeBg: "bg-[#169B52] text-white",
      badgeIcon: CheckCircle2,
      headline: "Your weekly report has been approved!",
      detail: `${targetReport.report_ref} · Approved on ${updatedLabel}`,
      ctaLabel: "View Report",
      ctaHref: `/weekly-reports/${targetReport.id}`,
    };
  }, [
    pendingReport,
    targetReport,
    data.reportCounts.approved,
    data.reportCounts.pendingApproval,
    submittedCount,
    branchTitle,
  ]);

  const ReportBadgeIcon = reportStatusUi.badgeIcon;

  // Build Recent Activities timeline from branch attendance, reports, members, and audits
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
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/80 bg-[#0A2240] shadow-lg ring-2 ring-white/20 sm:h-[74px] sm:w-[74px]">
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
            <p className="mt-1 truncate text-xs italic text-sky-200/90 sm:text-[13px]">
              &ldquo;Together in Faith, Growing in Christ&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* 2. Four Pastoral KPI Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Members */}
        <Link
          href="/membership"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-5 -bottom-7 h-24 w-32 rounded-full bg-blue-100/65 blur-xl" />
          <Users className="pointer-events-none absolute right-3 bottom-2.5 h-11 w-11 text-blue-500/12" />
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
          <div className="pointer-events-none absolute -right-5 -bottom-7 h-24 w-32 rounded-full bg-emerald-100/70 blur-xl" />
          <Users className="pointer-events-none absolute right-3 bottom-2.5 h-11 w-11 text-emerald-600/12" />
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

        {/* Card 3: Total Income */}
        <Link
          href="/finance"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-5 -bottom-7 h-24 w-32 rounded-full bg-purple-100/65 blur-xl" />
          <Coins className="pointer-events-none absolute right-3 bottom-2.5 h-11 w-11 text-purple-600/12" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                Total Income
              </p>
              <p className="mt-1 truncate text-xl font-extrabold tracking-tight text-[#0D2B4E] sm:text-2xl">
                {formatMoney(selectedIncome, currency)}
              </p>
              <p className="mt-1.5 truncate text-xs font-semibold text-[#169B52]">
                {secondaryIncome > 0
                  ? `+ ${formatMoney(secondaryIncome, secondaryCurrency)}`
                  : "Approved inflows"}
              </p>
            </div>
          </div>
        </Link>

        {/* Card 4: Total Expenditure */}
        <Link
          href="/expenses"
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
        >
          <div className="pointer-events-none absolute -right-5 -bottom-7 h-24 w-32 rounded-full bg-amber-100/70 blur-xl" />
          <BarChart3 className="pointer-events-none absolute right-3 bottom-2.5 h-11 w-11 text-amber-600/12" />
          <div className="relative z-10 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Receipt className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">
                Total Expenditure
              </p>
              <p className="mt-1 truncate text-xl font-extrabold tracking-tight text-[#0D2B4E] sm:text-2xl">
                {formatMoney(selectedExpenditure, currency)}
              </p>
              <p className="mt-1.5 truncate text-xs font-semibold text-[#169B52]">
                {secondaryExpenditure > 0
                  ? `+ ${formatMoney(secondaryExpenditure, secondaryCurrency)}`
                  : "Recorded outflows"}
              </p>
            </div>
          </div>
        </Link>
      </section>

      {/* 3. Middle Row: Attendance Trend Area Chart + Weekly Report Status Ring */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Attendance Trend Area Chart (7 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 shrink-0 text-[#169B52]" />
              <h2 className="truncate text-sm font-bold text-[#0D2B4E] sm:text-base">
                Attendance Trend – {branchTitle}
              </h2>
            </div>

            <div className="relative shrink-0">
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

          {trendData.length === 0 ? (
            <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center">
              <BarChart3 className="h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-600">
                No attendance records logged for this branch yet
              </p>
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendData}
                  margin={{ top: 24, right: 16, left: -14, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="pastorAttendanceGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#22A06B"
                        stopOpacity={0.32}
                      />
                      <stop
                        offset="95%"
                        stopColor="#22A06B"
                        stopOpacity={0.04}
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
                    stroke="#169B52"
                    strokeWidth={2.5}
                    fill="url(#pastorAttendanceGradient)"
                    dot={{
                      r: 4.5,
                      fill: "#169B52",
                      stroke: "#FFFFFF",
                      strokeWidth: 2,
                    }}
                    activeDot={{ r: 6, fill: "#169B52" }}
                  >
                    <LabelList
                      dataKey="attendanceLabel"
                      position="top"
                      offset={10}
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        fill: "#334155",
                      }}
                    />
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Weekly Report Status with Progress Ring (5 cols) */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#169B52]">
                <FileText className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                Weekly Report Status
              </h2>
            </div>

            <Link
              href="/weekly-reports"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#169B52] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-1 flex-col items-center gap-4 sm:flex-row">
            {/* Circular Progress Ring */}
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 112 112"
                aria-hidden="true"
              >
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="10"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke={reportStatusUi.ringStroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <FileText
                  className={`h-4 w-4 ${reportStatusUi.ringIconClass}`}
                />
                <span className="mt-0.5 text-base font-extrabold leading-tight text-[#0D2B4E]">
                  {reportStatusUi.ringRatioText}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  {reportStatusUi.ringCaption}
                </span>
              </div>
            </div>

            {/* Right Status Callout + CTA */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
              <div
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${reportStatusUi.boxClasses}`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-xs ${reportStatusUi.badgeBg}`}
                >
                  <ReportBadgeIcon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-snug text-[#0D2B4E]">
                    {reportStatusUi.headline}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] font-medium text-slate-600">
                    {reportStatusUi.detail}
                  </p>
                </div>
              </div>

              <Link
                href={reportStatusUi.ctaHref}
                className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors ${
                  pendingReport
                    ? "bg-[#169B52] text-white shadow-xs hover:bg-[#138144]"
                    : "border border-slate-200 bg-white text-[#0D2B4E] hover:border-[#169B52] hover:bg-emerald-50/40 hover:text-[#169B52]"
                }`}
              >
                {pendingReport ? (
                  <ClipboardCheck className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span>{reportStatusUi.ctaLabel}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Bottom Row: Church Financial Summary | Upcoming Church Activities | Recent Activities */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Church Financial Summary (4 cols) */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#169B52]">
                  <Wallet className="h-4 w-4" />
                </div>
                <h2 className="truncate text-sm font-bold text-[#0D2B4E] sm:text-base">
                  Church Financial Summary
                </h2>
              </div>

              <div className="inline-flex shrink-0 rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-semibold">
                {(["LRD", "USD"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`rounded-xs px-2 py-0.5 transition-colors ${
                      currency === code
                        ? "bg-[#0D2B4E] text-white"
                        : "text-slate-600 hover:text-[#0D2B4E]"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-600">
                  Offerings &amp; Tithes
                </span>
                <span className="font-bold text-[#0D2B4E]">
                  {formatMoney(selectedOfferingsAndTithes, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-600">Donations</span>
                <span className="font-bold text-[#0D2B4E]">
                  {formatMoney(selectedDonations, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-600">Expenditures</span>
                <span className="font-bold text-[#0D2B4E]">
                  {formatMoney(selectedExpenditure, currency)}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/finance"
            className={`mt-3 flex items-center justify-between rounded-xl border px-3.5 py-3 transition-colors ${
              selectedBalance >= 0
                ? "border-emerald-200/80 bg-[#EAF7F0] hover:bg-emerald-100/70"
                : "border-rose-200 bg-rose-50 hover:bg-rose-100/70"
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-bold text-[#0D2B4E] sm:text-sm">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  selectedBalance >= 0
                    ? "bg-[#169B52] text-white"
                    : "bg-rose-600 text-white"
                }`}
              >
                <Coins className="h-3.5 w-3.5" />
              </span>
              <span>Available Balance</span>
            </span>
            <span
              className={`text-sm font-extrabold sm:text-base ${
                selectedBalance >= 0 ? "text-[#169B52]" : "text-rose-600"
              }`}
            >
              {formatMoney(selectedBalance, currency)}
            </span>
          </Link>
        </div>

        {/* Upcoming Church Activities (4 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <CalendarDays className="h-4.5 w-4.5 shrink-0 text-[#169B52]" />
              <h2 className="truncate text-sm font-bold text-[#0D2B4E] sm:text-base">
                Upcoming Church Activities
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#169B52] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.upcomingEvents.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center">
              <CalendarDays className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-500">
                No upcoming church activities scheduled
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

        {/* Recent Activities (4 cols) */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] sm:p-5 lg:col-span-4">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="h-4.5 w-4.5 shrink-0 text-[#0D2B4E]" />
              <h2 className="text-sm font-bold text-[#0D2B4E] sm:text-base">
                Recent Activities
              </h2>
            </div>
            <Link
              href="/audit-logs"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#169B52] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activityFeed.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center">
              <Zap className="h-6 w-6 text-slate-300" />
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