import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  getChurchDefaultPdfTemplate,
  getWeeklyReportById,
  getWeeklyReportWorkflowHistory,
} from "@/lib/weekly-reports/queries";
import { WeeklyReportViewer } from "@/components/weekly-reports/weekly-report-viewer";
import { ReportWorkflowBar } from "@/components/weekly-reports/report-workflow-bar";
import { PdfExportPanel } from "@/components/weekly-reports/pdf-export-panel";
import { ReportHistoryPanel } from "@/components/weekly-reports/report-history-panel";

export const dynamic = "force-dynamic";

export default async function WeeklyReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentProfile();

  const [report, history, defaultTemplate] = await Promise.all([
    getWeeklyReportById(profile.church_id, id),
    getWeeklyReportWorkflowHistory(profile.church_id, id),
    getChurchDefaultPdfTemplate(profile.church_id),
  ]);

  if (!report) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/weekly-reports"
          className="inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Weekly Reports
        </Link>

        <ReportWorkflowBar
          reportId={report.id}
          reportRef={report.report_ref}
          status={report.status}
          version={report.version}
          role={profile.role}
        />
      </div>

      <PdfExportPanel
        reportId={report.id}
        reportRef={report.report_ref}
        status={report.status}
        version={report.version}
        defaultTemplate={defaultTemplate}
      />

      <WeeklyReportViewer report={report} />

      <ReportHistoryPanel
        reportId={report.id}
        approvals={history.approvals}
        versions={history.versions}
      />
    </div>
  );
}