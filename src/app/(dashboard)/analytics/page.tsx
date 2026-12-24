import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  AlertCircle,
  BarChart3,
  Building2,
  CalendarRange,
  Globe,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { createClient } from "@/lib/supabase/server";
import { getAnalyticsBundle } from "@/lib/analytics/queries";
import { AnalyticsHub } from "@/components/analytics/analytics-hub";
import {
  BranchComparisonCharts,
  type BranchComparisonMetric,
} from "@/components/analytics/branch-comparison-charts";

export const dynamic = "force-dynamic";

function formatShortDate(value: string) {
  try {
    return format(parseISO(value), "MMM d, yyyy");
  } catch {
    return value;
  }
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    start?: string;
    end?: string;
    branch?: string | string[];
  }>;
}) {
  const profile = await requireRole(["administrator", "pastor"]);
  const ctx = await getActiveChurchContext();
  const { selectedChurchId, activeChurch, branches, isCentralAdmin } = ctx;

  const sp = await searchParams;
  const year = new Date().getFullYear();
  const startDate = sp.start || `${year}-01-01`;
  const endDate = sp.end || new Date().toISOString().slice(0, 10);

  const rawBranchParam = sp.branch;
  const branchParam = Array.isArray(rawBranchParam)
    ? rawBranchParam[0]
    : rawBranchParam;

  // Strict server-side branch resolution:
  // - Central Admin can scope via ?branch=<uuid> or ?branch=all
  // - Pastors are strictly locked to their assigned church_id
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
          accessing analytics.
        </p>
      </div>
    );
  }

  const isAllChurches = isCentralAdmin && !effectiveChurchId;
  const bundleChurchId =
    effectiveChurchId ?? branches[0]?.id ?? profile.church_id;

  const bundle = await getAnalyticsBundle(bundleChurchId, startDate, endDate);

  // Build side-by-side branch comparison metrics for Central Admin in All Churches view
  let branchComparison: BranchComparisonMetric[] = [];

  if (isAllChurches && branches.length > 0) {
    const supabase = await createClient();
    const [{ data: membersData }, { data: reportsData }, { data: txData }] =
      await Promise.all([
        supabase.from("members").select("church_id"),
        supabase
          .from("weekly_reports")
          .select("church_id, total_attendance")
          .gte("created_at", `${startDate}T00:00:00`)
          .lte("created_at", `${endDate}T23:59:59`),
        supabase
          .from("financial_transactions")
          .select("church_id, type, currency, amount, is_reversed")
          .eq("is_reversed", false)
          .gte("transaction_date", startDate)
          .lte("transaction_date", endDate),
      ]);

    const memberCounts = new Map<string, number>();
    for (const m of membersData ?? []) {
      if (m.church_id) {
        memberCounts.set(m.church_id, (memberCounts.get(m.church_id) ?? 0) + 1);
      }
    }

    const attendanceTotals = new Map<string, { sum: number; count: number }>();
    for (const r of reportsData ?? []) {
      if (r.church_id) {
        const current = attendanceTotals.get(r.church_id) ?? {
          sum: 0,
          count: 0,
        };
        current.sum += Number(r.total_attendance ?? 0);
        current.count += 1;
        attendanceTotals.set(r.church_id, current);
      }
    }

    const financeTotals = new Map<
      string,
      {
        incomeUsd: number;
        expensesUsd: number;
        incomeLrd: number;
        expensesLrd: number;
      }
    >();

    for (const tx of txData ?? []) {
      if (!tx.church_id) continue;
      const amt = Number(tx.amount ?? 0);
      const current = financeTotals.get(tx.church_id) ?? {
        incomeUsd: 0,
        expensesUsd: 0,
        incomeLrd: 0,
        expensesLrd: 0,
      };

      if (tx.type === "income") {
        if (tx.currency === "USD") current.incomeUsd += amt;
        if (tx.currency === "LRD") current.incomeLrd += amt;
      } else if (tx.type === "expense") {
        if (tx.currency === "USD") current.expensesUsd += amt;
        if (tx.currency === "LRD") current.expensesLrd += amt;
      }

      financeTotals.set(tx.church_id, current);
    }

    branchComparison = branches.map((branch) => {
      const att = attendanceTotals.get(branch.id);
      const fin = financeTotals.get(branch.id);
      return {
        branchId: branch.id,
        branchCode: branch.branch_code,
        branchName: branch.branch_name || branch.name,
        totalMembers: memberCounts.get(branch.id) ?? 0,
        avgAttendance:
          att && att.count > 0 ? Math.round(att.sum / att.count) : 0,
        incomeUsd: fin?.incomeUsd ?? 0,
        expensesUsd: fin?.expensesUsd ?? 0,
        incomeLrd: fin?.incomeLrd ?? 0,
        expensesLrd: fin?.expensesLrd ?? 0,
      };
    });
  }

  const scopeLabel = isAllChurches
    ? `All Churches (${branches.length})`
    : effectiveActiveChurch
      ? `${effectiveActiveChurch.branch_name || effectiveActiveChurch.name} (${effectiveActiveChurch.branch_code})`
      : "Assigned Branch";

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <BarChart3 className="h-6 w-6 sm:h-7 sm:w-7" />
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
                    href={`/analytics?branch=all&start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}`}
                    className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-white/20"
                  >
                    View All Churches
                  </Link>
                )}
              </div>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-2xl">
                Reports &amp; Analytics
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                {isAllChurches
                  ? "Ministry-wide branch comparison and detailed reporting center"
                  : `Reporting center for ${scopeLabel}`}
              </p>
            </div>
          </div>

          {/* Right Emerald Reporting Period Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[240px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Reporting Window
              </p>
              <p className="truncate text-sm font-bold leading-snug text-white">
                {formatShortDate(startDate)} – {formatShortDate(endDate)}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <CalendarRange className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Branch Comparison Charts (Central Admin — All Churches) */}
      {isAllChurches && branchComparison.length > 0 && (
        <BranchComparisonCharts data={branchComparison} />
      )}

      {/* Analytics Hub */}
      <div className="min-w-0">
        <AnalyticsHub
          data={bundle}
          branches={branches.map((b) => ({
            id: b.id,
            name: b.name,
            branch_name: b.branch_name,
            branch_code: b.branch_code,
          }))}
          selectedBranchId={effectiveChurchId ?? "all"}
          isCentralAdmin={isCentralAdmin}
        />
      </div>
    </div>
  );
}