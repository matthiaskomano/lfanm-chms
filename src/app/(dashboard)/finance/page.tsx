import { Landmark, ReceiptText } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  getAuthoritativeFinancialSummary,
  getDirectLedgerTransactions,
  getFinancialCategories,
  getOfferingBreakdown,
} from "@/lib/finance/queries";
import { FinancialSummaryGrid } from "@/components/dashboard/financial-summary-grid";
import { FinanceLedgerHub } from "@/components/finance/finance-ledger-hub";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const profile = await getCurrentProfile();

  const [summary, offeringBreakdown, categories, transactions] =
    await Promise.all([
      getAuthoritativeFinancialSummary(),
      getOfferingBreakdown(),
      getFinancialCategories(profile.church_id),
      getDirectLedgerTransactions(profile.church_id),
    ]);

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <Landmark className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Financial Management
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Centralized church ledger, offering breakdowns, receipts, and
                audit reversals (LRD &amp; USD separate)
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Ledger Entries
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {transactions.length.toLocaleString()}{" "}
                <span className="text-xs font-normal text-emerald-100">
                  ({categories.length} categories)
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <ReceiptText className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Authoritative LRD & USD Summary Grid */}
      <div className="min-w-0">
        <FinancialSummaryGrid summary={summary} />
      </div>

      {/* Finance Ledger Hub */}
      <div className="min-w-0">
        <FinanceLedgerHub
          role={profile.role}
          categories={categories}
          offeringBreakdown={offeringBreakdown}
          transactions={transactions}
        />
      </div>
    </div>
  );
}