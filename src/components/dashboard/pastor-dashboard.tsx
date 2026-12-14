"use client";

import { useState } from "react";
import Link from "next/link";
import { endOfWeek, format, parseISO, startOfWeek } from "date-fns";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Landmark,
  MapPin,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REPORT_STATUS_STYLES } from "@/lib/format";
import type { DashboardData } from "@/lib/dashboard/queries";
import { FinancialSummaryGrid } from "./financial-summary-grid";
import { AttendanceChart } from "./attendance-chart";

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

export function PastorDashboard({
  data,
  activeChurch = null,
}: PastorDashboardProps) {
  const [failedLogoSrcs, setFailedLogoSrcs] = useState<string[]>([]);
  const [bannerError, setBannerError] = useState(false);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  const reportingRange = `${format(weekStart, "MMM d")} – ${format(
    weekEnd,
    "MMM d, yyyy"
  )}`;

  const branchTitle = activeChurch?.name || "Life for All Nations Ministry";
  const branchLabel =
    activeChurch?.branch_name ||
    activeChurch?.name ||
    "Word of Life Victory Center";
  const showDistinctBranchLabel =
    Boolean(activeChurch?.branch_name) &&
    activeChurch?.branch_name?.trim().toLowerCase() !==
      branchTitle.trim().toLowerCase();

  const primaryLogo = activeChurch?.logo_url?.trim() || "/logo.png";
  const activeLogoSrc = !failedLogoSrcs.includes(primaryLogo)
    ? primaryLogo
    : !failedLogoSrcs.includes("/logo.png")
      ? "/logo.png"
      : null;

  const activeRate =
    data.totalMembers > 0
      ? Math.round((data.activeMembers / data.totalMembers) * 100)
      : 0;

  const kpiCards = [
    {
      title: "Latest Attendance",
      value: data.latestAttendance.toLocaleString(),
      meta: `${data.totalFirstTimers.toLocaleString()} first-timers (recent 8)`,
      metaTone: "text-[#2E8B57]",
      href: "/attendance",
      icon: CalendarCheck,
      iconBg: "bg-sky-50 text-[#123B6D]",
    },
    {
      title: "Branch Membership",
      value: data.totalMembers.toLocaleString(),
      meta: `${data.activeMembers.toLocaleString()} active (${activeRate}%)`,
      metaTone: "text-[#2E8B57]",
      href: "/membership",
      icon: Users,
      iconBg: "bg-emerald-50 text-[#2E8B57]",
    },
    {
      title: "Awaiting Approval",
      value: data.reportCounts.pendingApproval.toLocaleString(),
      meta:
        data.reportCounts.pendingApproval === 0
          ? "All caught up"
          : "Branch reports to review",
      metaTone:
        data.reportCounts.pendingApproval > 0
          ? "text-amber-600"
          : "text-[#2E8B57]",
      href: "/weekly-reports",
      icon: ClipboardCheck,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Approved Reports",
      value: data.reportCounts.approved.toLocaleString(),
      meta: "Signed off & finalized",
      metaTone: "text-[#1D548B]",
      href: "/weekly-reports",
      icon: CheckCircle2,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Branch-Locked Pastoral Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md sm:px-7">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt={branchTitle}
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
                <Shield className="h-9 w-9 text-[#0D2B4E]" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#2E8B57]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Pastoral Oversight
                  {activeChurch?.branch_code
                    ? ` · ${activeChurch.branch_code}`
                    : ""}
                </span>
                {activeChurch?.is_headquarters && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-sky-100">
                    <Building2 className="h-3 w-3" />
                    Headquarters
                  </span>
                )}
              </div>

              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                {branchTitle}
              </h2>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-sky-100/90 sm:text-sm">
                {showDistinctBranchLabel && (
                  <span className="font-medium text-white">{branchLabel}</span>
                )}
                {activeChurch?.location && (
                  <span className="inline-flex items-center gap-1">
                    {showDistinctBranchLabel && (
                      <span className="text-sky-200/60">·</span>
                    )}
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    <span>{activeChurch.location}</span>
                  </span>
                )}
                {(showDistinctBranchLabel || activeChurch?.location) && (
                  <span className="text-sky-200/60">·</span>
                )}
                <span className="font-semibold text-emerald-200">
                  {reportingRange}
                </span>
              </div>
            </div>
          </div>

          {/* Right Primary CTA */}
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/weekly-reports"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E8B57] px-5 py-3 text-xs font-semibold text-white shadow-md transition-all hover:bg-[#247246] sm:w-auto sm:text-sm"
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" />
              <span>
                Review Pending Reports ({data.reportCounts.pendingApproval})
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Primary Pastoral KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  {item.value}
                </p>
                <p
                  className={`mt-1.5 flex items-center gap-1 text-xs font-semibold ${item.metaTone}`}
                >
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.meta}</span>
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Read-Only Branch Financial Summary (LRD & USD Separate) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D2B4E] text-white">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0D2B4E]">
                Branch Financial Stewardship
              </h3>
              <p className="text-xs text-slate-500">
                Read-only totals for {branchLabel} across LRD &amp; USD accounts
              </p>
            </div>
          </div>
          <Link
            href="/finance"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E8B57] hover:underline"
          >
            <span>View Branch Ledger</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="min-w-0">
          <FinancialSummaryGrid summary={data.financialSummary} />
        </div>
      </section>

      {/* Attendance Trend + Reports Awaiting Approval Queue */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AttendanceChart data={data.attendanceTrend} />
        </div>

        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)] lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Reports Awaiting Approval
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Weekly reports submitted by your branch secretary
              </CardDescription>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>

          <CardContent className="flex-1 space-y-3 pt-4">
            {data.awaitingApprovalReports.length === 0 ? (
              <div className="flex h-full min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#2E8B57]" />
                <p className="mt-2 text-sm font-semibold text-[#0D2B4E]">
                  All submitted reports reviewed
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  No weekly reports from {branchLabel} are waiting for sign-off.
                </p>
              </div>
            ) : (
              data.awaitingApprovalReports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 transition-colors hover:bg-amber-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-amber-600" />
                      <p className="truncate text-sm font-bold text-[#0D2B4E]">
                        {rep.report_ref}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {rep.reporting_period} · Attendance:{" "}
                      <span className="font-semibold text-[#0D2B4E]">
                        {rep.total_attendance.toLocaleString()}
                      </span>
                    </p>
                  </div>

                  <Link
                    href={`/weekly-reports/${rep.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#2E8B57] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#247246]"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent Weekly Reports + Upcoming Branch Events */}
      <section className="grid gap-5 lg:grid-cols-2">
        {/* Recent Weekly Reports */}
        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Recent Weekly Reports
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Latest submissions for {branchLabel}
              </CardDescription>
            </div>
            <Link
              href="/weekly-reports"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
            >
              <span>All Reports</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 divide-y divide-slate-100 pt-2">
            {data.recentReports.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No weekly reports submitted for this branch yet.
              </p>
            ) : (
              data.recentReports.map((rep) => {
                const badge =
                  REPORT_STATUS_STYLES[rep.status] ??
                  REPORT_STATUS_STYLES.draft;
                return (
                  <Link
                    key={rep.id}
                    href={`/weekly-reports/${rep.id}`}
                    className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0D2B4E]">
                        {rep.report_ref}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {rep.reporting_period} ·{" "}
                        {rep.preacher_name || "No preacher recorded"}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`w-fit shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </Badge>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Upcoming Branch Events */}
        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Upcoming Branch Events
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Scheduled services and ministry programs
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

          <CardContent className="flex-1 space-y-3 pt-4">
            {data.upcomingEvents.length === 0 ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <CalendarDays className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No upcoming events
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Scheduled services and revivals for {branchLabel} will appear
                  here.
                </p>
              </div>
            ) : (
              data.upcomingEvents.map((ev) => {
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
                        {format(parsed, "EEE, MMM d, yyyy · h:mm a")}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}