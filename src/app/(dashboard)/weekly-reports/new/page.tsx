import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getWeeklyReportFormOptions } from "@/lib/weekly-reports/queries";
import { WeeklyReportForm } from "@/components/weekly-reports/weekly-report-form";

export const dynamic = "force-dynamic";

export default async function NewWeeklyReportPage() {
  const profile = await requireRole(["administrator", "secretary"]);
  const options = await getWeeklyReportFormOptions(profile.church_id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/weekly-reports"
          className="inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Weekly Reports
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Create Weekly Church Report
        </h1>
        <p className="text-sm text-slate-500">
          Complete Sections A–L. Report reference number is generated
          automatically on save.
        </p>
      </div>

      <WeeklyReportForm
        mode="create"
        options={options}
        defaultPreparerName={profile.full_name}
      />
    </div>
  );
}