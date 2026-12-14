import {
  Activity,
  Clock,
  History,
  Layers,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  AuditLogsHub,
  type AuditLogRow,
} from "@/components/audit/audit-logs-hub";

export const dynamic = "force-dynamic";

function formatModuleLabel(recordType: string) {
  return recordType
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default async function AuditLogsPage() {
  const profile = await requireRole(["administrator", "pastor"]);
  const supabase = await createClient();

  let query = supabase
    .from("audit_logs")
    .select(
      "id, action, record_type, record_id, details, created_at, profiles(full_name, role)"
    )
    .eq("church_id", profile.church_id)
    .order("created_at", { ascending: false })
    .limit(200);

  // Pastor views report-related and pastoral operational activities; Administrator views all
  if (profile.role === "pastor") {
    query = query.in("record_type", [
      "weekly_reports",
      "attendance_records",
      "pastoral_records",
      "events",
    ]);
  }

  const { data } = await query;

  const raw = (data ?? []) as Array<{
    id: string;
    action: string;
    record_type: string;
    record_id: string | null;
    details: Record<string, unknown> | null;
    created_at: string;
    profiles?:
      | { full_name: string; role: string }
      | Array<{ full_name: string; role: string }>
      | null;
  }>;

  const logs: AuditLogRow[] = raw.map((row) => {
    const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      action: row.action,
      record_type: row.record_type,
      record_id: row.record_id,
      details: row.details,
      created_at: row.created_at,
      user_name: prof?.full_name ?? "System",
      user_role: prof?.role ?? "system",
    };
  });

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayCount = logs.filter((l) =>
    l.created_at.startsWith(todayPrefix)
  ).length;
  const uniqueActors = new Set(logs.map((l) => l.user_name)).size;

  const moduleCountsMap = new Map<string, number>();
  for (const log of logs) {
    moduleCountsMap.set(
      log.record_type,
      (moduleCountsMap.get(log.record_type) ?? 0) + 1
    );
  }
  const topModules = Array.from(moduleCountsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const kpiCards = [
    {
      title: "Recorded Events",
      value: logs.length.toLocaleString(),
      meta: "Latest 200 immutable entries",
      metaColor: "text-sky-600",
      icon: History,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Activity Today",
      value: todayCount.toLocaleString(),
      meta: "Logged in the last 24h",
      metaColor: "text-[#2E8B57]",
      icon: Clock,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Active Contributors",
      value: uniqueActors.toLocaleString(),
      meta: "Staff & system actors",
      metaColor: "text-indigo-600",
      icon: UserCheck,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Modules Audited",
      value: moduleCountsMap.size.toLocaleString(),
      meta:
        profile.role === "administrator"
          ? "Full system coverage"
          : "Ministry & report scope",
      metaColor: "text-amber-600",
      icon: Layers,
      iconBg: "bg-amber-50 text-amber-600",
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
              <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                  Audit Logs
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Immutable Trail
                </span>
              </div>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                {profile.role === "administrator"
                  ? "Complete immutable trail of all system, user, membership, report, and financial activities"
                  : "Authorized report, attendance, and pastoral activity trail"}
              </p>
            </div>
          </div>

          {/* Right Emerald Telemetry Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[230px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Security Scope
              </p>
              <p className="text-base font-bold leading-tight text-white">
                {profile.role === "administrator"
                  ? "Full System Trail"
                  : "Pastoral & Reports"}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-100/90">
                {todayCount.toLocaleString()} event(s) today
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <Activity className="h-5 w-5 text-white" />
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

      {/* Module Activity Breakdown Strip */}
      {topModules.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(13,43,78,0.04)]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D2B4E]">
            <Layers className="h-4 w-4 text-[#2E8B57]" />
            <span>Top Audited Modules:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {topModules.map(([recordType, count]) => (
              <span
                key={recordType}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                <span>{formatModuleLabel(recordType)}</span>
                <span className="rounded-md bg-[#0D2B4E] px-1.5 py-0.2 text-[11px] font-bold text-white">
                  {count}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Audit Logs Hub */}
      <div className="min-w-0">
        <AuditLogsHub logs={logs} />
      </div>
    </div>
  );
}