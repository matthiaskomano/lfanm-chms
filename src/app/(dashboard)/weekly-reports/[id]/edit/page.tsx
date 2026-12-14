import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import {
  getWeeklyReportById,
  getWeeklyReportFormOptions,
} from "@/lib/weekly-reports/queries";
import { WeeklyReportForm } from "@/components/weekly-reports/weekly-report-form";

export const dynamic = "force-dynamic";

export default async function EditWeeklyReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireRole(["administrator", "secretary"]);

  const [report, options] = await Promise.all([
    getWeeklyReportById(profile.church_id, id),
    getWeeklyReportFormOptions(profile.church_id),
  ]);

  if (!report) {
    notFound();
  }

  if (report.status !== "draft" && report.status !== "rejected") {
    redirect(`/weekly-reports/${report.id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/weekly-reports/${report.id}`}
          className="inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Report {report.report_ref}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Edit Weekly Report · {report.report_ref}
        </h1>
      </div>

      <WeeklyReportForm
        mode="edit"
        options={options}
        defaultPreparerName={profile.full_name}
        initialReport={report}
      />
    </div>
  );
}