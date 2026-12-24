import { AlertCircle } from "lucide-react";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import {
  getDashboardData,
  parseDashboardPeriod,
} from "@/lib/dashboard/queries";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { PastorDashboard } from "@/components/dashboard/pastor-dashboard";
import { SecretaryDashboard } from "@/components/dashboard/secretary-dashboard";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams?: Promise<{
    branch?: string | string[];
    period?: string | string[];
    from?: string | string[];
    to?: string | string[];
  }>;
}

function parseIsoDateParam(
  raw: string | string[] | undefined
): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const ctx = await getActiveChurchContext();
  const { profile, selectedChurchId, activeChurch, branches, isCentralAdmin } =
    ctx;

  const resolvedParams = searchParams ? await searchParams : undefined;
  const rawBranchParam = resolvedParams?.branch;
  const branchParam = Array.isArray(rawBranchParam)
    ? rawBranchParam[0]
    : rawBranchParam;

  const activePeriod = parseDashboardPeriod(resolvedParams?.period);
  const customFrom = parseIsoDateParam(resolvedParams?.from);
  const customTo = parseIsoDateParam(resolvedParams?.to);

  // Strict server-side branch resolution:
  // - Central Admin can scope via ?branch=<uuid> (validated against registered branches) or ?branch=all
  // - Pastors & Secretaries are strictly locked to their assigned church_id regardless of URL params
  let effectiveChurchId = selectedChurchId;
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
          accessing dashboard records.
        </p>
      </div>
    );
  }

  const data = await getDashboardData(
    effectiveChurchId,
    isCentralAdmin,
    activePeriod,
    { from: customFrom, to: customTo }
  );

  return (
    <div className="min-w-0 w-full space-y-4">
      {isCentralAdmin ? (
        <AdminDashboard
          data={data}
          selectedChurchId={effectiveChurchId}
          activeChurch={effectiveActiveChurch}
          branches={branches}
          selectedPeriod={activePeriod}
          customFrom={customFrom}
          customTo={customTo}
        />
      ) : profile.role === "pastor" ? (
        <PastorDashboard data={data} activeChurch={effectiveActiveChurch} />
      ) : (
        <SecretaryDashboard data={data} activeChurch={effectiveActiveChurch} />
      )}
    </div>
  );
}