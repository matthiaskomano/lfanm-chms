"use client";

import { format, parseISO } from "date-fns";
import { CalendarCheck, Sparkles, TrendingUp, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AttendanceTrendPoint } from "@/lib/dashboard/queries";

function formatShortDate(dateValue: string) {
  try {
    return format(parseISO(dateValue), "MMM d");
  } catch {
    return dateValue;
  }
}

export function AttendanceChart({ data }: { data: AttendanceTrendPoint[] }) {
  const formatted = data.map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }));

  const serviceCount = formatted.length;
  const totalAttendanceSum = formatted.reduce((sum, d) => sum + d.total, 0);
  const averageAttendance =
    serviceCount > 0 ? Math.round(totalAttendanceSum / serviceCount) : 0;
  const peakAttendance =
    serviceCount > 0 ? Math.max(...formatted.map((d) => d.total)) : 0;
  const totalFirstTimers = formatted.reduce((sum, d) => sum + d.firstTimers, 0);

  return (
    <Card className="flex h-full flex-col justify-between rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
      <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#123B6D]">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base font-bold text-[#0D2B4E]">
              Weekly Attendance Trends
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Total attendance and first-time worshippers across recent services
            </CardDescription>
          </div>
        </div>

        {/* Inline Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0D2B4E]" />
            Total Attendance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2E8B57]" />
            First-Timers
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
        {formatted.length === 0 ? (
          <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
            <CalendarCheck className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-600">
              No attendance records yet
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Recorded church services and first-time worshippers will appear
              here.
            </p>
          </div>
        ) : (
          <>
            {/* Compact Metrics Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-100 bg-slate-50/75 px-3 py-2.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Users className="h-3 w-3 text-[#123B6D]" />
                  Avg / Service
                </p>
                <p className="mt-0.5 text-base font-bold text-[#0D2B4E] sm:text-lg">
                  {averageAttendance.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/75 px-3 py-2.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <TrendingUp className="h-3 w-3 text-[#2E8B57]" />
                  Peak Service
                </p>
                <p className="mt-0.5 text-base font-bold text-[#0D2B4E] sm:text-lg">
                  {peakAttendance.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-[#186043]">
                  <Sparkles className="h-3 w-3 text-[#2E8B57]" />
                  First-Timers
                </p>
                <p className="mt-0.5 text-base font-bold text-[#186043] sm:text-lg">
                  {totalFirstTimers.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Responsive Recharts Bar Chart */}
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={formatted}
                  barGap={4}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "#64748B", fontWeight: 500 }}
                    tickLine={false}
                    axisLine={{ stroke: "#E2E8F0" }}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(13, 43, 78, 0.04)", radius: 6 }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E2E8F0",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                      boxShadow: "0 8px 20px rgba(13, 43, 78, 0.08)",
                    }}
                    labelStyle={{
                      color: "#0D2B4E",
                      fontWeight: 700,
                      marginBottom: "4px",
                    }}
                  />
                  <Bar
                    dataKey="total"
                    name="Total Attendance"
                    fill="#0D2B4E"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="firstTimers"
                    name="First-Time Worshippers"
                    fill="#2E8B57"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}