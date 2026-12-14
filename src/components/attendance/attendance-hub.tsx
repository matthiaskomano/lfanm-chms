"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Download, Eye, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { AttendanceRecord } from "@/types/attendance";
import { AttendanceFormDialog } from "./attendance-form-dialog";
import { AttendanceAnalytics } from "./attendance-analytics";

interface AttendanceHubProps {
  records: AttendanceRecord[];
  canEdit: boolean;
}

interface PeriodSummaryRow {
  periodKey: string;
  periodLabel: string;
  services: number;
  men: number;
  women: number;
  boys: number;
  girls: number;
  total: number;
  avgAttendance: number;
  firstTimers: number;
  marriedCouples: number;
}

function aggregateByPeriod(
  records: AttendanceRecord[],
  mode: "weekly" | "monthly" | "annual"
): PeriodSummaryRow[] {
  const map = new Map<string, PeriodSummaryRow>();

  for (const r of records) {
    const dt = parseISO(r.service_date);
    let key = r.service_date;
    let label = format(dt, "MMM d, yyyy");

    if (mode === "monthly") {
      key = format(dt, "yyyy-MM");
      label = format(dt, "MMMM yyyy");
    } else if (mode === "annual") {
      key = format(dt, "yyyy");
      label = key;
    }

    const existing = map.get(key) ?? {
      periodKey: key,
      periodLabel: label,
      services: 0,
      men: 0,
      women: 0,
      boys: 0,
      girls: 0,
      total: 0,
      avgAttendance: 0,
      firstTimers: 0,
      marriedCouples: 0,
    };

    existing.services += 1;
    existing.men += r.men;
    existing.women += r.women;
    existing.boys += r.boys;
    existing.girls += r.girls;
    existing.total += r.total_attendance;
    existing.firstTimers += r.first_time_worshippers;
    existing.marriedCouples += r.married_couples;
    existing.avgAttendance = Math.round(existing.total / existing.services);

    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    b.periodKey.localeCompare(a.periodKey)
  );
}

export function AttendanceHub({ records, canEdit }: AttendanceHubProps) {
  const years = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) set.add(r.service_date.slice(0, 4));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const [yearFilter, setYearFilter] = useState("all");
  const [reportPeriod, setReportPeriod] = useState<
    "weekly" | "monthly" | "annual"
  >("monthly");

  const filteredRecords = useMemo(() => {
    if (yearFilter === "all") return records;
    return records.filter((r) => r.service_date.startsWith(yearFilter));
  }, [records, yearFilter]);

  const summaryRows = useMemo(
    () => aggregateByPeriod(filteredRecords, reportPeriod),
    [filteredRecords, reportPeriod]
  );

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      toast.error("No attendance records to export.");
      return;
    }

    const headers = [
      "Service Date",
      "Service Name",
      "Men",
      "Women",
      "Boys",
      "Girls",
      "Total Attendance",
      "First-Time Worshippers",
      "Married Couples",
      "Notes",
    ];

    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    const rows = filteredRecords.map((r) =>
      [
        r.service_date,
        r.service_name,
        r.men,
        r.women,
        r.boys,
        r.girls,
        r.total_attendance,
        r.first_time_worshippers,
        r.married_couples,
        r.notes ?? "",
      ]
        .map(esc)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lfanm-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredRecords.length} attendance records.`);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Select
            value={yearFilter}
            onValueChange={(val) => {
              if (val) setYearFilter(val);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All Years" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-slate-500">
            {filteredRecords.length} service record(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          {canEdit && <AttendanceFormDialog mode="create" />}
        </div>
      </div>

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="history">Attendance History</TabsTrigger>
          <TabsTrigger value="reports">Weekly / Monthly / Annual</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* TAB 1: SERVICE HISTORY */}
        <TabsContent value="history" className="space-y-3">
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filteredRecords.length === 0 ? (
              <Card className="border-slate-200 bg-white">
                <CardContent className="p-6 text-center text-sm text-slate-500">
                  No attendance records found.
                </CardContent>
              </Card>
            ) : (
              filteredRecords.map((r) => (
                <Card key={r.id} className="border-slate-200 bg-white">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {r.service_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {format(parseISO(r.service_date), "EEE, MMM d, yyyy")}
                        </p>
                      </div>
                      <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Total: {r.total_attendance}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-md bg-slate-50 p-2 text-center text-xs">
                      <div>
                        <p className="text-slate-500">Men</p>
                        <p className="font-semibold text-slate-900">{r.men}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Women</p>
                        <p className="font-semibold text-slate-900">
                          {r.women}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Boys / Girls</p>
                        <p className="font-semibold text-slate-900">
                          {r.boys} / {r.girls}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600">
                      First-Timers: <strong>{r.first_time_worshippers}</strong>{" "}
                      · Married Couples: <strong>{r.married_couples}</strong>
                    </p>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/attendance/${r.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "flex-1"
                        )}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Check-In &amp; Visitors
                      </Link>
                      {canEdit && (
                        <AttendanceFormDialog mode="edit" record={r} />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Date &amp; Service</TableHead>
                  <TableHead className="text-right">Men</TableHead>
                  <TableHead className="text-right">Women</TableHead>
                  <TableHead className="text-right">Boys</TableHead>
                  <TableHead className="text-right">Girls</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">First-Timers</TableHead>
                  <TableHead className="text-right">Couples</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      No attendance records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRecords.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {format(parseISO(r.service_date), "MMM d, yyyy")}
                        </p>
                        <p className="text-xs text-slate-500">
                          {r.service_name}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">{r.men}</TableCell>
                      <TableCell className="text-right">{r.women}</TableCell>
                      <TableCell className="text-right">{r.boys}</TableCell>
                      <TableCell className="text-right">{r.girls}</TableCell>
                      <TableCell className="text-right font-bold text-emerald-700">
                        {r.total_attendance}
                      </TableCell>
                      <TableCell className="text-right">
                        {r.first_time_worshippers}
                      </TableCell>
                      <TableCell className="text-right">
                        {r.married_couples}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Link
                          href={`/attendance/${r.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-8 text-xs"
                          )}
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Details
                        </Link>
                        {canEdit && (
                          <AttendanceFormDialog mode="edit" record={r} />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* TAB 2: WEEKLY / MONTHLY / ANNUAL REPORTS */}
        <TabsContent value="reports" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">
              Aggregated Attendance Summary
            </p>
            <Select
              value={reportPeriod}
              onValueChange={(val) => {
                if (val)
                  setReportPeriod(val as "weekly" | "monthly" | "annual");
              }}
            >
              <SelectTrigger className="w-44 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly (Per Service)</SelectItem>
                <SelectItem value="monthly">Monthly Report</SelectItem>
                <SelectItem value="annual">Annual Report</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Services</TableHead>
                  <TableHead className="text-right">Men</TableHead>
                  <TableHead className="text-right">Women</TableHead>
                  <TableHead className="text-right">Boys</TableHead>
                  <TableHead className="text-right">Girls</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Avg / Service</TableHead>
                  <TableHead className="text-right">First-Timers</TableHead>
                  <TableHead className="text-right">Couples</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaryRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="py-10 text-center text-sm text-slate-500"
                    >
                      No data available for this reporting period.
                    </TableCell>
                  </TableRow>
                ) : (
                  summaryRows.map((row) => (
                    <TableRow key={row.periodKey}>
                      <TableCell className="font-medium text-slate-900">
                        {row.periodLabel}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.services}
                      </TableCell>
                      <TableCell className="text-right">{row.men}</TableCell>
                      <TableCell className="text-right">{row.women}</TableCell>
                      <TableCell className="text-right">{row.boys}</TableCell>
                      <TableCell className="text-right">{row.girls}</TableCell>
                      <TableCell className="text-right font-bold text-slate-900">
                        {row.total}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-700">
                        {row.avgAttendance}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.firstTimers}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.marriedCouples}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* TAB 3: ANALYTICS */}
        <TabsContent value="analytics">
          <AttendanceAnalytics records={filteredRecords} />
        </TabsContent>
      </Tabs>
    </div>
  );
}