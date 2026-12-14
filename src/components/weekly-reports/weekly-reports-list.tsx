"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Eye, FilePlus2, Pencil, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { REPORT_STATUS_STYLES } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { WeeklyReportRecord } from "@/types/weekly-report";

interface WeeklyReportsListProps {
  reports: WeeklyReportRecord[];
  canCreate: boolean;
}

export function WeeklyReportsList({
  reports,
  canCreate,
}: WeeklyReportsListProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.report_ref.toLowerCase().includes(q) ||
        r.reporting_period.toLowerCase().includes(q) ||
        (r.preacher_name ?? "").toLowerCase().includes(q) ||
        (r.sermon_theme ?? "").toLowerCase().includes(q)
      );
    });
  }, [reports, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search ref, period, preacher, theme..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val);
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="under_review">Under Review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {canCreate && (
          <Link
            href="/weekly-reports/new"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-slate-900 text-white hover:bg-slate-800"
            )}
          >
            <FilePlus2 className="mr-2 h-4 w-4" />
            New Weekly Report
          </Link>
        )}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No weekly reports found.
            </CardContent>
          </Card>
        ) : (
          filtered.map((r) => {
            const badge =
              REPORT_STATUS_STYLES[r.status] ?? REPORT_STATUS_STYLES.draft;
            const editable =
              canCreate && (r.status === "draft" || r.status === "rejected");
            return (
              <Card key={r.id} className="border-slate-200 bg-white">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-900">
                        {r.report_ref}
                      </p>
                      <p className="text-xs text-slate-600">
                        {r.reporting_period}
                      </p>
                    </div>
                    <Badge variant="outline" className={badge.className}>
                      {badge.label}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500 space-y-0.5">
                    <p>
                      Service:{" "}
                      {format(parseISO(r.service_date), "MMM d, yyyy")} ·
                      Attendance: <strong>{r.total_attendance}</strong>
                    </p>
                    <p>Preacher: {r.preacher_name || "—"}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/weekly-reports/${r.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "flex-1"
                      )}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Open Report
                    </Link>
                    {editable && (
                      <Link
                        href={`/weekly-reports/${r.id}/edit`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" })
                        )}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Reference</TableHead>
              <TableHead>Reporting Period</TableHead>
              <TableHead>Service Date</TableHead>
              <TableHead>Preacher &amp; Theme</TableHead>
              <TableHead className="text-right">Attendance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No weekly reports found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => {
                const badge =
                  REPORT_STATUS_STYLES[r.status] ?? REPORT_STATUS_STYLES.draft;
                const editable =
                  canCreate &&
                  (r.status === "draft" || r.status === "rejected");
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-semibold text-slate-900">
                      {r.report_ref}
                    </TableCell>
                    <TableCell className="text-sm text-slate-800">
                      {r.reporting_period}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {format(parseISO(r.service_date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-slate-800">
                        {r.preacher_name || "—"}
                      </p>
                      {r.sermon_theme && (
                        <p className="text-xs text-slate-500 truncate max-w-xs">
                          {r.sermon_theme}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-slate-900">
                      {r.total_attendance}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={badge.className}>
                        {badge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Link
                        href={`/weekly-reports/${r.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-8 text-xs"
                        )}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        View
                      </Link>
                      {editable && (
                        <Link
                          href={`/weekly-reports/${r.id}/edit`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-8 text-xs"
                          )}
                        >
                          <Pencil className="mr-1 h-3.5 w-3.5" />
                          Edit
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}