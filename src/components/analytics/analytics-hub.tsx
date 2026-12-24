"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Building2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatLRD, formatUSD, REPORT_STATUS_STYLES } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AnalyticsBundle } from "@/lib/analytics/queries";

export interface AnalyticsBranchOption {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
}

interface AnalyticsHubProps {
  data: AnalyticsBundle;
  branches?: AnalyticsBranchOption[];
  selectedBranchId?: string;
  isCentralAdmin?: boolean;
}

export function AnalyticsHub({
  data,
  branches = [],
  selectedBranchId = "all",
  isCentralAdmin = false,
}: AnalyticsHubProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(data.startDate);
  const [endDate, setEndDate] = useState(data.endDate);
  const [branchId, setBranchId] = useState(selectedBranchId);

  const buildAnalyticsUrl = (start: string, end: string, branch: string) => {
    const params = new URLSearchParams();
    params.set("start", start);
    params.set("end", end);
    if (isCentralAdmin && branch) {
      params.set("branch", branch);
    }
    return `/analytics?${params.toString()}`;
  };

  const buildPdfUrl = () => {
    const params = new URLSearchParams();
    params.set("start", startDate);
    params.set("end", endDate);
    if (isCentralAdmin && branchId) {
      params.set("branch", branchId);
    }
    return `/api/analytics/pdf?${params.toString()}`;
  };

  const applyFilter = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(buildAnalyticsUrl(startDate, endDate, branchId));
  };

  const handleBranchChange = (nextBranch: string) => {
    setBranchId(nextBranch);
    router.push(buildAnalyticsUrl(startDate, endDate, nextBranch));
  };

  const applyPreset = (preset: "month" | "quarter" | "year") => {
    const now = new Date();
    const end = now.toISOString().slice(0, 10);
    let start = `${now.getFullYear()}-01-01`;

    if (preset === "month") {
      start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        "0"
      )}-01`;
    } else if (preset === "quarter") {
      const q = new Date(now);
      q.setMonth(q.getMonth() - 3);
      start = q.toISOString().slice(0, 10);
    }

    setStartDate(start);
    setEndDate(end);
    router.push(buildAnalyticsUrl(start, end, branchId));
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Financial Summary (LRD & USD separate)
    const finSheet = XLSX.utils.json_to_sheet([
      {
        Category: "Offerings",
        LRD: data.finance.offeringsLrd,
        USD: data.finance.offeringsUsd,
      },
      {
        Category: "Tithes",
        LRD: data.finance.tithesLrd,
        USD: data.finance.tithesUsd,
      },
      {
        Category: "Donations",
        LRD: data.finance.donationsLrd,
        USD: data.finance.donationsUsd,
      },
      {
        Category: "Other Income",
        LRD: data.finance.otherIncomeLrd,
        USD: data.finance.otherIncomeUsd,
      },
      {
        Category: "Total Income",
        LRD: data.finance.totalIncomeLrd,
        USD: data.finance.totalIncomeUsd,
      },
      {
        Category: "Total Expenditure",
        LRD: data.finance.expenditureLrd,
        USD: data.finance.expenditureUsd,
      },
      {
        Category: "Net Balance",
        LRD: data.finance.balanceLrd,
        USD: data.finance.balanceUsd,
      },
    ]);
    XLSX.utils.book_append_sheet(wb, finSheet, "Financial Summary");

    // Sheet 2: Monthly Attendance
    const attSheet = XLSX.utils.json_to_sheet(
      data.attendance.monthly.map((m) => ({
        Month: m.monthLabel,
        Services: m.services,
        Men: m.men,
        Women: m.women,
        Boys: m.boys,
        Girls: m.girls,
        Total_Attendance: m.totalAttendance,
        Avg_Per_Service: m.avgAttendance,
        First_Timers: m.firstTimers,
        Married_Couples: m.marriedCouples,
      }))
    );
    XLSX.utils.book_append_sheet(wb, attSheet, "Attendance");

    // Sheet 3: Membership & Pastoral
    const ministrySheet = XLSX.utils.json_to_sheet([
      { Metric: "Total Registered Members", Count: data.membership.total },
      { Metric: "Active Members", Count: data.membership.active },
      { Metric: "New Members In Period", Count: data.membership.newInPeriod },
      { Metric: "Male Members", Count: data.membership.male },
      { Metric: "Female Members", Count: data.membership.female },
      { Metric: "Baptisms", Count: data.pastoral.baptisms },
      { Metric: "Children Dedicated", Count: data.pastoral.dedications },
      { Metric: "Persons Saved", Count: data.pastoral.salvations },
      { Metric: "Rededications", Count: data.pastoral.rededications },
      { Metric: "New Converts", Count: data.pastoral.newConverts },
      { Metric: "Pastoral Follow-Ups", Count: data.pastoral.followups },
    ]);
    XLSX.utils.book_append_sheet(wb, ministrySheet, "Membership & Pastoral");

    XLSX.writeFile(
      wb,
      `lifan-analytics-${data.startDate}-to-${data.endDate}.xlsx`
    );
    toast.success("Excel workbook (.xlsx) downloaded.");
  };

  return (
    <div className="space-y-6">
      {/* Branch, Date Filter & Export Bar */}
      <form
        onSubmit={applyFilter}
        className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 xl:flex-row xl:items-end xl:justify-between"
      >
        <div className="flex flex-wrap items-end gap-3">
          {isCentralAdmin && branches.length > 0 && (
            <div className="space-y-1">
              <Label htmlFor="analytics_branch" className="text-xs">
                Church Branch
              </Label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <select
                  id="analytics_branch"
                  value={branchId}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="h-9 min-w-[205px] cursor-pointer appearance-none rounded-md border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-900 outline-none focus:border-slate-900"
                >
                  <option value="all">All Churches (Ministry-Wide)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.branch_name || b.name} ({b.branch_code})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="start_date" className="text-xs">
              Start Date
            </Label>
            <Input
              id="start_date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 w-40"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="end_date" className="text-xs">
              End Date
            </Label>
            <Input
              id="end_date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 w-40"
            />
          </div>

          <Button
            type="submit"
            size="sm"
            className="h-9 bg-slate-900 text-white hover:bg-slate-800"
          >
            <Filter className="mr-1.5 h-3.5 w-3.5" />
            Apply Period
          </Button>

          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-xs"
              onClick={() => applyPreset("month")}
            >
              This Month
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-xs"
              onClick={() => applyPreset("quarter")}
            >
              Last 3 Months
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 text-xs"
              onClick={() => applyPreset("year")}
            >
              This Year
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            className="h-9 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="mr-1.5 h-4 w-4" />
            Export Excel (.xlsx)
          </Button>
          <a
            href={buildPdfUrl()}
            className={cn(
              buttonVariants({ size: "sm" }),
              "h-9 bg-slate-900 text-white hover:bg-slate-800"
            )}
          >
            <FileText className="mr-1.5 h-4 w-4" />
            Download PDF Report
          </a>
        </div>
      </form>

      {/* Analytical Tabs */}
      <Tabs defaultValue="financial" className="flex w-full flex-col space-y-4">
        <TabsList className="h-auto w-fit flex-wrap border border-slate-200 bg-white">
          <TabsTrigger value="financial">Financial Reports</TabsTrigger>
          <TabsTrigger value="attendance">Attendance Reports</TabsTrigger>
          <TabsTrigger value="membership">Membership Reports</TabsTrigger>
          <TabsTrigger value="pastoral">Pastoral &amp; General</TabsTrigger>
        </TabsList>

        {/* FINANCIAL TAB */}
        <TabsContent value="financial" className="w-full min-w-0 space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="min-w-0 border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">
                  Period Financial Statement (LRD &amp; USD Separate)
                </CardTitle>
                <CardDescription>
                  {data.startDate} to {data.endDate}
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">LRD</TableHead>
                      <TableHead className="text-right">USD</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>Offerings</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.offeringsLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.offeringsUsd)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Tithes</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.tithesLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.tithesUsd)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Donations</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.donationsLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.donationsUsd)}
                      </TableCell>
                    </TableRow>
                    <TableRow className="bg-slate-50 font-semibold">
                      <TableCell>Total Income</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.totalIncomeLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.totalIncomeUsd)}
                      </TableCell>
                    </TableRow>
                    <TableRow className="text-red-700">
                      <TableCell>Total Expenditure</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.expenditureLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.expenditureUsd)}
                      </TableCell>
                    </TableRow>
                    <TableRow className="bg-emerald-50 font-bold text-emerald-900">
                      <TableCell>Net Balance</TableCell>
                      <TableCell className="text-right font-mono">
                        {formatLRD(data.finance.balanceLrd)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatUSD(data.finance.balanceUsd)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="min-w-0 border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">
                  Monthly USD Income vs. Expenditure
                </CardTitle>
                <CardDescription>
                  Approved weekly reports &amp; standalone ledger
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.finance.monthly.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                    No financial records in this date range.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.finance.monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar
                          dataKey="incomeUsd"
                          name="Income (USD)"
                          fill="#059669"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="expenseUsd"
                          name="Expense (USD)"
                          fill="#dc2626"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ATTENDANCE TAB */}
        <TabsContent value="attendance" className="w-full min-w-0 space-y-6">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">
                Monthly Attendance Breakdown
              </CardTitle>
              <CardDescription>
                {data.attendance.servicesCount} service(s) · Avg Attendance:{" "}
                {data.attendance.avgAttendance}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Services</TableHead>
                    <TableHead className="text-right">Men</TableHead>
                    <TableHead className="text-right">Women</TableHead>
                    <TableHead className="text-right">Boys</TableHead>
                    <TableHead className="text-right">Girls</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Avg</TableHead>
                    <TableHead className="text-right">First-Timers</TableHead>
                    <TableHead className="text-right">Couples*</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.attendance.monthly.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className="py-8 text-center text-sm text-slate-500"
                      >
                        No attendance records in this period.
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.attendance.monthly.map((m) => (
                      <TableRow key={m.monthKey}>
                        <TableCell className="font-medium">
                          {m.monthLabel}
                        </TableCell>
                        <TableCell className="text-right">
                          {m.services}
                        </TableCell>
                        <TableCell className="text-right">{m.men}</TableCell>
                        <TableCell className="text-right">{m.women}</TableCell>
                        <TableCell className="text-right">{m.boys}</TableCell>
                        <TableCell className="text-right">{m.girls}</TableCell>
                        <TableCell className="text-right font-bold">
                          {m.totalAttendance}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-emerald-700">
                          {m.avgAttendance}
                        </TableCell>
                        <TableCell className="text-right">
                          {m.firstTimers}
                        </TableCell>
                        <TableCell className="text-right">
                          {m.marriedCouples}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MEMBERSHIP TAB */}
        <TabsContent value="membership" className="w-full min-w-0">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">
                  Membership Composition
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-600">Total Registered</span>
                  <span className="font-bold">{data.membership.total}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-600">New Members In Period</span>
                  <span className="font-bold text-emerald-700">
                    +{data.membership.newInPeriod}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-600">Male</span>
                  <span className="font-semibold">{data.membership.male}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Female</span>
                  <span className="font-semibold">
                    {data.membership.female}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base">Members by Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {data.membership.byStatus.map((s) => (
                  <div
                    key={s.status}
                    className="flex items-center justify-between border-b pb-2 last:border-b-0"
                  >
                    <span className="capitalize text-slate-700">
                      {s.status}
                    </span>
                    <Badge variant="secondary">{s.count}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* PASTORAL & GENERAL TAB */}
        <TabsContent value="pastoral" className="w-full min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Baptisms", val: data.pastoral.baptisms },
              { label: "Children Dedicated", val: data.pastoral.dedications },
              { label: "Persons Saved", val: data.pastoral.salvations },
              { label: "Rededications", val: data.pastoral.rededications },
              { label: "New Converts", val: data.pastoral.newConverts },
              { label: "Church Events Logged", val: data.general.eventsCount },
            ].map((item) => (
              <Card key={item.label} className="border-slate-200 bg-white">
                <CardContent className="flex items-center justify-between p-4">
                  <span className="text-sm text-slate-600">{item.label}</span>
                  <span className="text-2xl font-bold text-slate-900">
                    {item.val}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">
                Historical Weekly Reports In Period
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Reference</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Attendance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">PDF</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.general.recentReports.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-8 text-center text-sm text-slate-500"
                      >
                        No weekly reports in this date range.
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.general.recentReports.map((r) => {
                      const badge =
                        REPORT_STATUS_STYLES[r.status] ??
                        REPORT_STATUS_STYLES.draft;
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="font-mono text-xs font-semibold">
                            <Link
                              href={`/weekly-reports/${r.id}`}
                              className="text-emerald-700 hover:underline"
                            >
                              {r.report_ref}
                            </Link>
                          </TableCell>
                          <TableCell className="text-sm">
                            {r.service_date}
                          </TableCell>
                          <TableCell className="text-sm">
                            {r.reporting_period}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {r.total_attendance}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={badge.className}>
                              {badge.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <a
                              href={`/api/weekly-reports/${r.id}/pdf?download=1`}
                              className={cn(
                                buttonVariants({
                                  variant: "outline",
                                  size: "sm",
                                }),
                                "h-7 text-xs"
                              )}
                            >
                              <Download className="mr-1 h-3 w-3" />
                              PDF
                            </a>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}