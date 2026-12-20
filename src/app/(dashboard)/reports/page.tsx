import Link from "next/link";
import { redirect } from "next/navigation";
import { format, isValid, parseISO } from "date-fns";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface AllBranchReportsPageProps {
  searchParams?: Promise<{
    status?: string | string[];
    branch?: string | string[];
    q?: string | string[];
  }>;
}

interface RawWeeklyReport {
  id: string;
  church_id: string;
  report_ref: string;
  reporting_period: string;
  service_date: string;
  status: string;
  total_attendance: number | null;
  preacher_name: string | null;
  rejection_reason: string | null;
  updated_at: string;
}

function getParam(value: string | string[] | undefined): string {
  if (!value) return "";
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

function formatDateSafe(dateStr: string) {
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? format(parsed, "MMM d, yyyy") : dateStr;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "approved":
      return {
        label: "Approved",
        classes: "border-emerald-200 bg-[#EAF7F0] text-[#186043]",
      };
    case "submitted":
      return {
        label: "Submitted",
        classes: "border-amber-200 bg-amber-50 text-amber-700",
      };
    case "under_review":
      return {
        label: "Under Review",
        classes: "border-sky-200 bg-sky-50 text-sky-700",
      };
    case "rejected":
      return {
        label: "Rejected",
        classes: "border-rose-200 bg-rose-50 text-rose-700",
      };
    default:
      return {
        label: "Draft",
        classes: "border-slate-200 bg-slate-100 text-slate-600",
      };
  }
}

export default async function AllBranchReportsPage({
  searchParams,
}: AllBranchReportsPageProps) {
  const ctx = await getActiveChurchContext();

  // Strictly restrict cross-branch report oversight to Central Administrators
  if (!ctx.isCentralAdmin) {
    redirect("/weekly-reports");
  }

  const resolvedParams = searchParams ? await searchParams : undefined;
  const statusFilter = getParam(resolvedParams?.status) || "all";
  const branchFilter = getParam(resolvedParams?.branch) || "all";
  const searchTerm = getParam(resolvedParams?.q).trim();

  const supabase = await createClient();
  const { data: reportsData } = await supabase
    .from("weekly_reports")
    .select(
      "id, church_id, report_ref, reporting_period, service_date, status, total_attendance, preacher_name, rejection_reason, updated_at"
    )
    .order("service_date", { ascending: false })
    .limit(200);

  const allReports = (reportsData ?? []) as RawWeeklyReport[];

  const branchMap = new Map(
    ctx.branches.map((b) => [
      b.id,
      {
        name: b.branch_name || b.name,
        code: b.branch_code,
      },
    ])
  );

  // Summary counts across all branches
  const counts = {
    all: allReports.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    draft: 0,
  };

  for (const r of allReports) {
    if (r.status === "submitted" || r.status === "under_review") {
      counts.pending++;
    } else if (r.status === "approved") {
      counts.approved++;
    } else if (r.status === "rejected") {
      counts.rejected++;
    } else if (r.status === "draft") {
      counts.draft++;
    }
  }

  // Apply active URL filters
  const filteredReports = allReports.filter((report) => {
    if (branchFilter !== "all" && report.church_id !== branchFilter) {
      return false;
    }

    if (statusFilter === "pending") {
      if (report.status !== "submitted" && report.status !== "under_review") {
        return false;
      }
    } else if (statusFilter !== "all" && report.status !== statusFilter) {
      return false;
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const branchInfo = branchMap.get(report.church_id);
      const haystack = [
        report.report_ref,
        report.reporting_period,
        report.preacher_name ?? "",
        branchInfo?.name ?? "",
        branchInfo?.code ?? "",
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const buildFilterHref = (nextStatus: string) => {
    const params = new URLSearchParams();
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (branchFilter !== "all") params.set("branch", branchFilter);
    if (searchTerm) params.set("q", searchTerm);
    const qs = params.toString();
    return qs ? `/reports?${qs}` : "/reports";
  };

  const statusCards = [
    {
      key: "all",
      label: "Total Reports",
      count: counts.all,
      icon: FileText,
      activeRing: "ring-2 ring-[#0D2B4E] border-[#0D2B4E]",
      iconBg: "bg-slate-100 text-[#0D2B4E]",
    },
    {
      key: "pending",
      label: "Pending Review",
      count: counts.pending,
      icon: Clock,
      activeRing: "ring-2 ring-amber-500 border-amber-400",
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      key: "approved",
      label: "Approved",
      count: counts.approved,
      icon: CheckCircle2,
      activeRing: "ring-2 ring-[#1F8A4C] border-[#1F8A4C]",
      iconBg: "bg-[#EAF7F0] text-[#1F8A4C]",
    },
    {
      key: "rejected",
      label: "Rejected",
      count: counts.rejected,
      icon: XCircle,
      activeRing: "ring-2 ring-rose-500 border-rose-400",
      iconBg: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      {/* Page Header */}
      <section className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#091E3A] via-[#0D2B4E] to-[#164273] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#229653]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
            <FileText className="h-3 w-3" />
            <span>Ministry Management · Cross-Branch Oversight</span>
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
            Reports (All Branches)
          </h1>
          <p className="mt-0.5 text-xs text-sky-100/85 sm:text-sm">
            Monitor weekly service submissions, approvals, and pending reviews
            across every LIFAN branch.
          </p>
        </div>

        <Link
          href="/weekly-reports"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#229653] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1B7B43]"
        >
          <span>Open Weekly Reports Module</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* Clickable Status Filter Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statusCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.key;
          return (
            <Link
              key={card.key}
              href={buildFilterHref(card.key)}
              className={`flex items-center justify-between rounded-xl border bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] transition-all hover:shadow-sm ${
                isSelected ? card.activeRing : "border-slate-200/80"
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#0D2B4E]">
                  {card.count}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Filter Bar */}
      <form
        method="GET"
        action="/reports"
        className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_4px_rgba(13,43,78,0.04)] md:flex-row md:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="q"
            defaultValue={searchTerm}
            placeholder="Search by report ref, branch, preacher, or period..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-[#0D2B4E] outline-none focus:border-[#1F8A4C] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            name="branch"
            defaultValue={branchFilter}
            aria-label="Filter by church branch"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-[#0D2B4E] outline-none focus:border-[#1F8A4C] focus:bg-white"
          >
            <option value="all">All Branches ({ctx.branches.length})</option>
            {ctx.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.branch_name || b.name} ({b.branch_code})
              </option>
            ))}
          </select>

          <select
            name="status"
            defaultValue={statusFilter}
            aria-label="Filter by report status"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-[#0D2B4E] outline-none focus:border-[#1F8A4C] focus:bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="draft">Draft</option>
          </select>

          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0D2B4E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#163F70]"
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Apply</span>
          </button>

          {(statusFilter !== "all" || branchFilter !== "all" || searchTerm) && (
            <Link
              href="/reports"
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Consolidated Reports Table */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0D2B4E]">
            Submitted Reports ({filteredReports.length})
          </h2>
          <span className="text-xs text-slate-400">
            Showing newest service dates first
          </span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
            <FileText className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-600">
              No weekly reports match these filters
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Try clearing your search or switching the branch/status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                  <th className="rounded-tl-lg px-3 py-2.5">Report Ref</th>
                  <th className="px-3 py-2.5">Church Branch</th>
                  <th className="px-3 py-2.5">Service Date &amp; Period</th>
                  <th className="px-3 py-2.5">Preacher</th>
                  <th className="px-3 py-2.5 text-right">Attendance</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="rounded-tr-lg px-3 py-2.5 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((report) => {
                  const branchInfo = branchMap.get(report.church_id);
                  const badge = getStatusBadge(report.status);

                  return (
                    <tr
                      key={report.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-3 py-3 font-mono font-semibold text-[#0D2B4E]">
                        {report.report_ref}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#0D2B4E]">
                              {branchInfo?.name ?? "Unknown Branch"}
                            </p>
                            {branchInfo?.code && (
                              <p className="font-mono text-[10px] text-slate-400">
                                {branchInfo.code}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-800">
                          {formatDateSafe(report.service_date)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {report.reporting_period}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {report.preacher_name || "—"}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-[#0D2B4E]">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-slate-400" />
                          {(report.total_attendance ?? 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        {report.status === "rejected" &&
                          report.rejection_reason && (
                            <p className="mt-1 max-w-[180px] truncate text-[10px] text-rose-600">
                              {report.rejection_reason}
                            </p>
                          )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Link
                          href="/weekly-reports"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0D2B4E] transition-colors hover:border-[#1F8A4C] hover:text-[#1F8A4C]"
                        >
                          <span>Review</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}