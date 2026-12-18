import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Coins,
  Layers,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { getDashboardData } from "@/lib/dashboard/queries";

export const dynamic = "force-dynamic";

function formatMoney(amount: number, currency: "USD" | "LRD") {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${currency} ${formatted}`;
}

export default async function FinancialOverviewPage() {
  const ctx = await getActiveChurchContext();

  // Strictly restrict Ministry-Wide Financial Overview to Central Administrators
  if (!ctx.isCentralAdmin) {
    redirect("/finance");
  }

  // Always fetch ministry-wide consolidated figures (churchId = null)
  const data = await getDashboardData(null, true);
  const fin = data.financialSummary;
  const branchRows = data.branchComparison;

  const otherLrd = fin.other_programs_lrd ?? 0;
  const otherUsd = fin.other_programs_usd ?? 0;

  const activeBranches = branchRows.filter((b) => b.status === "active").length;

  const categories = [
    {
      name: "Offerings",
      usd: fin.offerings_usd,
      lrd: fin.offerings_lrd,
      barColor: "bg-[#22A06B]",
      dotColor: "bg-[#22A06B]",
    },
    {
      name: "Tithes",
      usd: fin.tithes_usd,
      lrd: fin.tithes_lrd,
      barColor: "bg-[#1D7AFC]",
      dotColor: "bg-[#1D7AFC]",
    },
    {
      name: "Donations",
      usd: fin.donations_usd,
      lrd: fin.donations_lrd,
      barColor: "bg-violet-500",
      dotColor: "bg-violet-500",
    },
    {
      name: "Other Programs",
      usd: otherUsd,
      lrd: otherLrd,
      barColor: "bg-amber-500",
      dotColor: "bg-amber-500",
    },
  ];

  const totalUsdBase =
    fin.total_income_usd > 0
      ? fin.total_income_usd
      : categories.reduce((sum, c) => sum + c.usd, 0);

  const ledgerTotals = branchRows.reduce(
    (acc, row) => ({
      incomeLrd: acc.incomeLrd + row.total_income_lrd,
      incomeUsd: acc.incomeUsd + row.total_income_usd,
      expLrd: acc.expLrd + row.expenditure_lrd,
      expUsd: acc.expUsd + row.expenditure_usd,
      balLrd: acc.balLrd + row.balance_lrd,
      balUsd: acc.balUsd + row.balance_usd,
    }),
    {
      incomeLrd: 0,
      incomeUsd: 0,
      expLrd: 0,
      expUsd: 0,
      balLrd: 0,
      balUsd: 0,
    }
  );

  return (
    <div className="min-w-0 space-y-5">
      {/* Page Header */}
      <section className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#091E3A] via-[#0D2B4E] to-[#164273] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#229653]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
            <Layers className="h-3 w-3" />
            <span>Ministry Management · All Churches</span>
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
            Financial Overview
          </h1>
          <p className="mt-0.5 text-xs text-sky-100/85 sm:text-sm">
            Consolidated dual-currency stewardship across all{" "}
            {branchRows.length} registered branches ({activeBranches} active).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/finance"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#229653] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B7B43]"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Finance Ledger</span>
          </Link>
          <Link
            href="/expenses"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <span>Expenses</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 4 Consolidated Dual-Currency KPI Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Total Consolidated Income
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#1F8A4C]">
              <Coins className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-2.5 text-lg font-bold text-[#0D2B4E]">
            {formatMoney(fin.total_income_lrd, "LRD")}
          </p>
          <p className="text-base font-bold text-[#1F8A4C]">
            {formatMoney(fin.total_income_usd, "USD")}
          </p>
          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <TrendingUp className="h-3 w-3 text-[#1F8A4C]" />
            <span>Approved offerings, tithes &amp; donations</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Total Consolidated Expenditure
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <TrendingDown className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-2.5 text-lg font-bold text-[#0D2B4E]">
            {formatMoney(fin.expenditure_lrd, "LRD")}
          </p>
          <p className="text-base font-bold text-rose-600">
            {formatMoney(fin.expenditure_usd, "USD")}
          </p>
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            Recorded disbursements across branches
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)] ${
            fin.balance_usd >= 0 && fin.balance_lrd >= 0
              ? "border-emerald-200/80 bg-[#EAF7F0]"
              : "border-rose-200 bg-rose-50/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">
              Ministry Available Balance
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-[#1F8A4C]">
              <Scale className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-2.5 text-lg font-bold text-[#0D2B4E]">
            {formatMoney(fin.balance_lrd, "LRD")}
          </p>
          <p className="text-base font-bold text-[#186043]">
            {formatMoney(fin.balance_usd, "USD")}
          </p>
          <p className="mt-2 text-[11px] font-medium text-[#186043]/80">
            Net reserves after branch expenditure
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">
              Reporting Branches
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-[#1D548B]">
              <Building2 className="h-4.5 w-4.5" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-[#0D2B4E]">
            {activeBranches}{" "}
            <span className="text-sm font-medium text-slate-400">
              / {branchRows.length}
            </span>
          </p>
          <p className="mt-1 text-xs font-semibold text-[#1F8A4C]">
            Active church branches
          </p>
          <Link
            href="/analytics"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D548B] hover:underline"
          >
            <span>Open Consolidated Reports</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </section>

      {/* Income Breakdown by Category */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0D2B4E]">
              Consolidated Income by Category
            </h2>
            <p className="text-xs text-slate-500">
              Ministry-wide distribution across offerings, tithes, donations,
              and special programs
            </p>
          </div>
          <Link
            href="/donations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F8A4C] hover:underline"
          >
            <span>View Donations &amp; Tithes</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const sharePct =
              totalUsdBase > 0 ? Math.round((cat.usd / totalUsdBase) * 100) : 0;
            return (
              <div
                key={cat.name}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className={`h-2.5 w-2.5 rounded-full ${cat.dotColor}`} />
                    {cat.name}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {sharePct}%
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-[#0D2B4E]">
                  {formatMoney(cat.usd, "USD")}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  {formatMoney(cat.lrd, "LRD")}
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${cat.barColor}`}
                    style={{ width: `${Math.min(100, sharePct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Branch-by-Branch Financial Comparison Table */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_4px_rgba(13,43,78,0.04)]">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0D2B4E]">
              Branch-by-Branch Financial Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Select any branch to inspect its dedicated dashboard and financial
              records
            </p>
          </div>
          <Link
            href="/branches"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F8A4C] hover:underline"
          >
            <span>Manage Church Branches</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {branchRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
            No church branches found. Register a branch to track consolidated
            finances.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                  <th className="rounded-tl-lg px-3 py-2.5">Church Branch</th>
                  <th className="px-3 py-2.5 text-right">Income (USD)</th>
                  <th className="px-3 py-2.5 text-right">Income (LRD)</th>
                  <th className="px-3 py-2.5 text-right">Expense (USD)</th>
                  <th className="px-3 py-2.5 text-right">Expense (LRD)</th>
                  <th className="px-3 py-2.5 text-right">Balance (USD)</th>
                  <th className="px-3 py-2.5 text-right">Balance (LRD)</th>
                  <th className="rounded-tr-lg px-3 py-2.5 text-right">
                    Scope
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branchRows.map((branch) => (
                  <tr
                    key={branch.church_id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0D2B4E]">
                            {branch.branch_name || branch.church_name}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {branch.branch_code}
                            {branch.location ? ` · ${branch.location}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-[#0D2B4E]">
                      {formatMoney(branch.total_income_usd, "USD")}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {formatMoney(branch.total_income_lrd, "LRD")}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-rose-600">
                      {formatMoney(branch.expenditure_usd, "USD")}
                    </td>
                    <td className="px-3 py-3 text-right text-rose-600/85">
                      {formatMoney(branch.expenditure_lrd, "LRD")}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-bold ${
                        branch.balance_usd >= 0
                          ? "text-[#186043]"
                          : "text-rose-600"
                      }`}
                    >
                      {formatMoney(branch.balance_usd, "USD")}
                    </td>
                    <td
                      className={`px-3 py-3 text-right font-semibold ${
                        branch.balance_lrd >= 0
                          ? "text-[#186043]"
                          : "text-rose-600"
                      }`}
                    >
                      {formatMoney(branch.balance_lrd, "LRD")}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Link
                        href={`/dashboard?branch=${branch.church_id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0D2B4E] transition-colors hover:border-[#1F8A4C] hover:text-[#1F8A4C]"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-[#0D2B4E]">
                  <td className="px-3 py-3">Ministry Total</td>
                  <td className="px-3 py-3 text-right">
                    {formatMoney(ledgerTotals.incomeUsd, "USD")}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {formatMoney(ledgerTotals.incomeLrd, "LRD")}
                  </td>
                  <td className="px-3 py-3 text-right text-rose-600">
                    {formatMoney(ledgerTotals.expUsd, "USD")}
                  </td>
                  <td className="px-3 py-3 text-right text-rose-600">
                    {formatMoney(ledgerTotals.expLrd, "LRD")}
                  </td>
                  <td className="px-3 py-3 text-right text-[#186043]">
                    {formatMoney(ledgerTotals.balUsd, "USD")}
                  </td>
                  <td className="px-3 py-3 text-right text-[#186043]">
                    {formatMoney(ledgerTotals.balLrd, "LRD")}
                  </td>
                  <td className="px-3 py-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}