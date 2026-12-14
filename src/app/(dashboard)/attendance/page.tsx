import {
  CalendarCheck,
  Heart,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AttendanceHub } from "@/components/attendance/attendance-hub";
import type { AttendanceRecord } from "@/types/attendance";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("attendance_records")
    .select("*")
    .eq("church_id", profile.church_id)
    .order("service_date", { ascending: false });

  const records = (data ?? []) as AttendanceRecord[];
  const latest = records[0];
  const latestTotal = latest?.total_attendance ?? 0;
  const avgAttendance =
    records.length > 0
      ? Math.round(
          records.reduce((sum, r) => sum + r.total_attendance, 0) /
            records.length
        )
      : 0;
  const totalFirstTimers = records.reduce(
    (sum, r) => sum + r.first_time_worshippers,
    0
  );
  const latestCouples = latest?.married_couples ?? 0;

  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";

  const kpiCards = [
    {
      title: "Latest Service Total",
      value: latestTotal.toLocaleString(),
      meta: latest ? latest.service_date : "No records yet",
      metaColor: "text-[#2E8B57]",
      icon: CalendarCheck,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Average Attendance",
      value: avgAttendance.toLocaleString(),
      meta: `Across ${records.length} service(s)`,
      metaColor: "text-sky-600",
      icon: TrendingUp,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "First-Time Worshippers",
      value: totalFirstTimers.toLocaleString(),
      meta: "Cumulative recorded",
      metaColor: "text-indigo-600",
      icon: UserPlus,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Married Couples",
      value: latestCouples.toLocaleString(),
      meta: "Latest service (separate stat)",
      metaColor: "text-amber-600",
      icon: Heart,
      iconBg: "bg-amber-50 text-amber-500",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <CalendarCheck className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Attendance Management
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Service attendance counts, individual member check-in, and
                first-time worshippers
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Services Recorded
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {records.length.toLocaleString()}{" "}
                <span className="text-xs font-normal text-emerald-100">
                  (Avg {avgAttendance.toLocaleString()})
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <Users className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Card KPI Row (1-col mobile, 2-col tablet, 4-col desktop) */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-shadow hover:shadow-md"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12 ${item.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xl font-bold tracking-tight text-[#0D2B4E] sm:text-2xl">
                  {item.value}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] font-semibold ${item.metaColor}`}
                >
                  {item.meta}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Attendance Hub */}
      <div className="min-w-0">
        <AttendanceHub records={records} canEdit={canEdit} />
      </div>
    </div>
  );
}