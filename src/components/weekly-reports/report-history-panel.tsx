import { format, parseISO } from "date-fns";
import { Download, History, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLRD, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  ReportApprovalLog,
  ReportVersionSnapshot,
} from "@/types/weekly-report";

const ACTION_BADGES: Record<string, string> = {
  submitted: "bg-amber-50 text-amber-800 border-amber-200",
  under_review: "bg-blue-50 text-blue-800 border-blue-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  amended: "bg-purple-50 text-purple-800 border-purple-200",
  archived: "bg-slate-100 text-slate-600 border-slate-200",
};

export function ReportHistoryPanel({
  reportId,
  approvals,
  versions,
}: {
  reportId: string;
  approvals: ReportApprovalLog[];
  versions: ReportVersionSnapshot[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Approval & Workflow Timeline */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Approval &amp; Workflow History
            </CardTitle>
            <CardDescription>
              Audit trail of submissions, reviews, approvals, and rejections
            </CardDescription>
          </div>
          <History className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {approvals.length === 0 ? (
            <p className="text-sm text-slate-500">
              No workflow transitions recorded yet. Report is still in draft.
            </p>
          ) : (
            approvals.map((item) => (
              <div key={item.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`capitalize text-[11px] ${
                        ACTION_BADGES[item.action] ?? ""
                      }`}
                    >
                      {item.action.replace("_", " ")}
                    </Badge>
                    <span className="text-xs font-mono text-slate-500">
                      v{item.version}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {format(parseISO(item.created_at), "MMM d, yyyy h:mm a")}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800">
                  {item.actor_name}
                </p>
                {item.comment && (
                  <p className="text-xs text-slate-600">{item.comment}</p>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Preserved Historical Versions */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Preserved Approved Versions ({versions.length})
            </CardTitle>
            <CardDescription>
              Immutable snapshots saved prior to post-approval amendments
            </CardDescription>
          </div>
          <Layers className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-3">
          {versions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No prior amended versions exist for this report.
            </p>
          ) : (
            versions.map((ver) => {
              const fs = ver.snapshot?.financial_summary;
              return (
                <div
                  key={ver.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="font-mono text-xs">
                      Archived v{ver.version}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      {format(parseISO(ver.created_at), "MMM d, yyyy h:mm a")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">
                    <span className="font-medium">Amended by:</span>{" "}
                    {ver.amended_by_name}
                  </p>
                  {ver.amendment_reason && (
                    <p className="text-xs text-slate-600">
                      <span className="font-medium">Reason:</span>{" "}
                      {ver.amendment_reason}
                    </p>
                  )}
                  {fs && (
                    <div className="grid grid-cols-2 gap-2 rounded bg-white p-2 text-[11px] border border-slate-100">
                      <div>
                        <p className="text-slate-500">Attendance</p>
                        <p className="font-semibold text-slate-900">
                          {ver.snapshot.total_attendance}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Balance</p>
                        <p className="font-mono font-semibold text-emerald-700">
                          {formatUSD(fs.balance_usd)} ·{" "}
                          {formatLRD(fs.balance_lrd)}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={`/api/weekly-reports/${reportId}/pdf?template=original&versionId=${ver.id}&download=1`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-7 text-[11px] bg-white"
                      )}
                    >
                      <Download className="mr-1 h-3 w-3" />
                      Original PDF (v{ver.version})
                    </a>
                    <a
                      href={`/api/weekly-reports/${reportId}/pdf?template=modern&versionId=${ver.id}&download=1`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-7 text-[11px] bg-white"
                      )}
                    >
                      <Download className="mr-1 h-3 w-3" />
                      Modern PDF (v{ver.version})
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}