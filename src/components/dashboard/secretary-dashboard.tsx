"use client";

import { useState } from "react";
import Link from "next/link";
import { endOfWeek, format, parseISO, startOfWeek } from "date-fns";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Clock,
  FileEdit,
  FilePlus2,
  FileText,
  Send,
  Shield,
  UserPlus,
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

export function SecretaryDashboard({ data }: { data: DashboardData }) {
  const [logoError, setLogoError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 0 });
  const reportingRange = `${format(weekStart, "MMM d")} – ${format(
    weekEnd,
    "MMM d, yyyy"
  )}`;

  const kpiCards = [
    {
      title: "Registered Members",
      value: data.totalMembers.toLocaleString(),
      meta: `${data.activeMembers.toLocaleString()} active on roll`,
      metaTone: "text-[#2E8B57]",
      href: "/membership",
      icon: Users,
      iconBg: "bg-emerald-50 text-[#2E8B57]",
    },
    {
      title: "Draft Reports",
      value: data.reportCounts.draft.toLocaleString(),
      meta: "In progress",
      metaTone: "text-sky-600",
      href: "/weekly-reports",
      icon: FileEdit,
      iconBg: "bg-sky-50 text-[#123B6D]",
    },
    {
      title: "Submitted",
      value: data.reportCounts.submitted.toLocaleString(),
      meta: "Sent to leadership",
      metaTone: "text-indigo-600",
      href: "/weekly-reports",
      icon: Send,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Awaiting Review",
      value: data.reportCounts.pendingApproval.toLocaleString(),
      meta: "Pending pastoral sign-off",
      metaTone: "text-amber-600",
      href: "/weekly-reports",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Rejected Reports",
      value: data.reportCounts.rejected.toLocaleString(),
      meta:
        data.reportCounts.rejected > 0
          ? "Requires correction"
          : "No corrections needed",
      metaTone:
        data.reportCounts.rejected > 0 ? "text-rose-600" : "text-[#2E8B57]",
      href: "/weekly-reports",
      icon: AlertCircle,
      iconBg:
        data.reportCounts.rejected > 0
          ? "bg-rose-50 text-rose-600"
          : "bg-emerald-50 text-[#2E8B57]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Ministry Hero Banner + Daily Entry Shortcuts */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md sm:px-7">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt="Word of Life Victory Center"
            onError={() => setBannerError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-25 mix-blend-luminosity md:block"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A2547] via-[#0A2547]/85 to-transparent" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#2E8B57]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-start justify-between gap-5 xl:flex-row xl:items-center">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-lg sm:h-20 sm:w-20">
              {!logoError ? (
                <img
                  src="/logo.png"
                  alt="Life for All Nations Ministry"
                  className="h-full w-full object-cover"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <Shield className="h-9 w-9 text-[#0D2B4E]" />
              )}
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#2E8B57]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Church Secretariat · Word of Life Victory Center
              </div>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Life for All Nations Ministry
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Daily data entry, member records, and weekly church reporting ·{" "}
                <span className="font-semibold text-emerald-200">
                  {reportingRange}
                </span>
              </p>
            </div>
          </div>

          {/* Daily Entry Action Shortcuts */}
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap xl:w-auto xl:justify-end">
            <Link
              href="/membership"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <UserPlus className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Register Member</span>
            </Link>
            <Link
              href="/attendance"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
            >
              <CalendarCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Record Attendance</span>
            </Link>
            <Link
              href="/weekly-reports"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E8B57] px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-colors hover:bg-[#247246]"
            >
              <FilePlus2 className="h-4 w-4 shrink-0" />
              <span>Create Weekly Report</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5-Card Report Status & Membership KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
                <p className="truncate text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  {item.value}
                </p>
                <p
                  className={`mt-1.5 truncate text-xs font-semibold ${item.metaTone}`}
                >
                  {item.meta}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* 3 Operational Activity Panels */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Recent Report Activities */}
        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Recent Report Activities
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Drafts, submissions, and Pastor feedback
              </CardDescription>
            </div>
            <Link
              href="/weekly-reports"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
            >
              <span>All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 divide-y divide-slate-100 pt-2">
            {data.recentReports.length === 0 ? (
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center my-2">
                <FileText className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No reports created yet
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Create your first weekly church activities report.
                </p>
              </div>
            ) : (
              data.recentReports.map((rep) => {
                const badge =
                  REPORT_STATUS_STYLES[rep.status] ??
                  REPORT_STATUS_STYLES.draft;
                return (
                  <Link
                    key={rep.id}
                    href={`/weekly-reports/${rep.id}`}
                    className="block space-y-1.5 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[#0D2B4E]">
                        {rep.report_ref}
                      </span>
                      <Badge
                        variant="outline"
                        className={`shrink-0 ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {rep.reporting_period}
                    </p>
                    {rep.status === "rejected" && rep.rejection_reason && (
                      <div className="flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>Note: {rep.rejection_reason}</span>
                      </div>
                    )}
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Member Registrations */}
        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Recent Member Registrations
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Newest directory additions
              </CardDescription>
            </div>
            <Link
              href="/membership"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
            >
              <span>Directory</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 divide-y divide-slate-100 pt-2">
            {data.recentMembers.length === 0 ? (
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center my-2">
                <Users className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No members registered yet
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  New member registrations will appear here.
                </p>
              </div>
            ) : (
              data.recentMembers.map((m) => {
                const initials = `${m.first_name?.[0] ?? ""}${
                  m.last_name?.[0] ?? ""
                }`.toUpperCase();
                return (
                  <Link
                    key={m.id}
                    href={`/membership/${m.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D2B4E] text-xs font-bold text-white">
                        {initials || "M"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0D2B4E]">
                          {m.first_name} {m.last_name}
                        </p>
                        <p className="truncate font-mono text-xs text-slate-500">
                          {m.member_code}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-400">
                      {format(parseISO(m.created_at), "MMM d")}
                    </span>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Attendance Records */}
        <Card className="flex flex-col rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Recent Attendance Records
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Latest recorded services
              </CardDescription>
            </div>
            <Link
              href="/attendance"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
            >
              <span>Records</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="flex-1 divide-y divide-slate-100 pt-2">
            {data.recentAttendance.length === 0 ? (
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center my-2">
                <CalendarCheck className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  No attendance recorded yet
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Record weekly service totals and first-time guests.
                </p>
              </div>
            ) : (
              data.recentAttendance.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#2E8B57]">
                      <CalendarCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0D2B4E]">
                        {att.service_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {format(parseISO(att.service_date), "MMM d, yyyy")} ·{" "}
                        {att.first_time_worshippers} first-timers
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="shrink-0 border-emerald-200 bg-emerald-50 font-bold text-[#186043]"
                  >
                    {att.total_attendance.toLocaleString()}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}