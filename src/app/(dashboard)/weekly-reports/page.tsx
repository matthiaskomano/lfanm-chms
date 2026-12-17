import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Globe,
} from "lucide-react";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { getWeeklyReportsList } from "@/lib/weekly-reports/queries";
import { WeeklyReportsList } from "@/components/weekly-reports/weekly-reports-list";

export const dynamic = "force-dynamic";

interface WeeklyReportsPageProps {
  searchParams?: Promise<{ branch?: string | string[] }>;
}

export default async function WeeklyReportsPage({
  searchParams,
}: WeeklyReportsPageProps) {
  const ctx = await getActiveChurchContext();
  const { profile, selectedChurchId, activeChurch, branches, isCentralAdmin } =
    ctx;

  const resolvedParams = searchParams ? await searchParams : undefined;
  const rawBranchParam = resolvedParams?.branch;
  const branchParam = Array.isArray(rawBranchParam)
    ? rawBranchParam[0]
    : rawBranchParam;

  // Strict server-side branch resolution:
  // - Central Admin can scope via ?branch=<uuid> (validated against registered branches) or ?branch=all
  // - Pastors & Secretaries are strictly locked to their assigned church_id
  let effectiveChurchId: string | null = selectedChurchId;
  let effectiveActiveChurch = activeChurch;

  if (isCentralAdmin && branchParam) {
    if (branchParam === "all") {
      effectiveChurchId = null;
      effectiveActiveChurch = null;
    } else {
      const matchedBranch = branches.find((b) => b.id === branchParam);
      if (matchedBranch) {
        effectiveChurchId = matchedBranch.id;
        effectiveActiveChurch = matchedBranch;
      }
    }
  }

  // Guard for unassigned branch-level users
  if (!isCentralAdmin && !effectiveChurchId) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-base font-bold text-[#0D2B4E]">
          No Church Branch Assigned
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Your account is not currently linked to a church branch. Please
          contact the Central Administrator to assign your branch before
          accessing weekly reports.
        </p>
      </div>
    );
  }

  // Fetch single branch when scoped, or aggregate across all branches for Central Admin
  const reports = effectiveChurchId
    ? await getWeeklyReportsList(effectiveChurchId)
    : (
        await Promise.all(
          branches.map((branch) => getWeeklyReportsList(branch.id))
        )
      ).flat();

  const totalCount = reports.length;
  const drafts = reports.filter((r) => r.status === "draft").length;
  const pending = reports.filter(
    (r) => r.status === "submitted" || r.status === "under_review"
  ).length;
  const approved = reports.filter((r) => r.status === "approved").length;
  const rejected = reports.filter((r) => r.status === "rejected").length;
  const approvalRate =
    totalCount > 0 ? Math.round((approved / totalCount) * 100) : 0;

  const canCreate =
    profile.role === "administrator" || profile.role === "secretary";

  const isAllChurches = isCentralAdmin && !effectiveChurchId;
  const scopeLabel = isAllChurches
    ? `All Churches (${branches.length})`
    : effectiveActiveChurch
      ? `${effectiveActiveChurch.branch_name || effectiveActiveChurch.name} (${effectiveActiveChurch.branch_code})`
      : "Assigned Branch";

  const kpiCards = [
    {
      title: "Total Reports",
      value: totalCount.toLocaleString(),
      meta: `${drafts} draft(s)`,
      metaColor: "text-sky-600",
      icon: FileSpreadsheet,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Awaiting Review",
      value: pending.toLocaleString(),
      meta: "Submitted / under review",
      metaColor: "text-amber-600",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Approved",
      value: approved.toLocaleString(),
      meta: `${approvalRate}% approval rate`,
      metaColor: "text-[#2E8B57]",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Rejected",
      value: rejected.toLocaleString(),
      meta: "Requires correction",
      metaColor: "text-rose-600",
      icon: AlertCircle,
      iconBg: "bg-rose-50 text-rose-500",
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
              <FileSpreadsheet className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#2E8B57]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {isAllChurches ? (
                    <Globe className="h-3 w-3 shrink-0" />
                  ) : (
                    <Building2 className="h-3 w-3 shrink-0" />
                  )}
                  <span>{scopeLabel}</span>
                </span>
                {isCentralAdmin && !isAllChurches && (
                  <Link
                    href="/weekly-reports?branch=all"
                    className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-white/20"
                  >
                    View All Churches
                  </Link>
                )}
              </div>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-2xl">
                Weekly Church Activities Reports
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                {isAllChurches
                  ? "Consolidated weekly reports across all registered ministry branches"
                  : `Weekly church activities reports for ${scopeLabel}`}
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Approved Reports
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {approvalRate}%{" "}
                <span className="text-xs font-normal text-emerald-100">
                  ({approved}/{totalCount})
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <CheckCircle2 className="h-5 w-5 text-white" />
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

      {/* Weekly Reports List */}
      <div className="min-w-0">
        <WeeklyReportsList reports={reports} canCreate={canCreate} />
      </div>
    </div>
  );
}