"use client";

import { useState } from "react";
import { Building2, Landmark, Users } from "lucide-react";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface BranchComparisonMetric {
  branchId: string;
  branchCode: string;
  branchName: string;
  totalMembers: number;
  avgAttendance: number;
  incomeUsd: number;
  expensesUsd: number;
  incomeLrd: number;
  expensesLrd: number;
}

type CurrencyCode = "USD" | "LRD";

function formatMoney(value: number, currency: CurrencyCode) {
  if (currency === "LRD") {
    return `L$${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(value)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function BranchComparisonCharts({
  data,
}: {
  data: BranchComparisonMetric[];
}) {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  if (data.length === 0) {
    return null;
  }

  const financeData = data.map((b) => ({
    label: b.branchCode,
    fullName: b.branchName,
    income: currency === "USD" ? b.incomeUsd : b.incomeLrd,
    expenses: currency === "USD" ? b.expensesUsd : b.expensesLrd,
  }));

  const growthData = data.map((b) => ({
    label: b.branchCode,
    fullName: b.branchName,
    members: b.totalMembers,
    attendance: b.avgAttendance,
  }));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D2B4E] text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0D2B4E]">
              Branch-by-Branch Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Side-by-side ministry growth and financial stewardship across{" "}
              {data.length} registered branches
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Chart 1: Membership vs. Average Attendance */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Membership &amp; Attendance
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Total registered members vs. average service attendance
              </CardDescription>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#123B6D]">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>

          <CardContent className="pt-3">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={growthData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName ?? ""
                    }
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                      boxShadow: "0 6px 18px rgba(13,43,78,0.08)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="members"
                    name="Total Members"
                    fill="#0D2B4E"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="attendance"
                    name="Avg Attendance"
                    fill="#2E8B57"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Income vs. Expenses (USD / LRD Toggle) */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
          <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Income vs. Expenses ({currency})
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Separate {currency} financial totals per branch
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                {(["USD", "LRD"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      currency === code
                        ? "bg-[#0D2B4E] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#0D2B4E]"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#2E8B57] sm:flex">
                <Landmark className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-3">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={financeData}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      currency === "USD" ? `$${v}` : `L$${v}`
                    }
                  />
                  <Tooltip
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName ?? ""
                    }
                    formatter={(value) =>
                      formatMoney(Number(value ?? 0), currency)
                    }
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                      boxShadow: "0 6px 18px rgba(13,43,78,0.08)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="income"
                    name={`Income (${currency})`}
                    fill="#2E8B57"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="expenses"
                    name={`Expenses (${currency})`}
                    fill="#E11D48"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}