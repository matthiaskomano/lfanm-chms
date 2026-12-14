"use client";

import { format, parseISO } from "date-fns";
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
import type { AttendanceRecord } from "@/types/attendance";

export function AttendanceAnalytics({
  records,
}: {
  records: AttendanceRecord[];
}) {
  const chartData = [...records]
    .slice(0, 12)
    .reverse()
    .map((r) => ({
      date: format(parseISO(r.service_date), "MMM d"),
      Men: r.men,
      Women: r.women,
      Boys: r.boys,
      Girls: r.girls,
    }));

  return (
    <Card className="border-slate-200 bg-white shadow-xs">
      <CardHeader>
        <CardTitle className="text-base text-slate-900">
          Demographic Attendance Breakdown
        </CardTitle>
        <CardDescription>
          Men, Women, Boys, and Girls across the last {chartData.length} service(s)
        </CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
            Record service attendance to view demographic analytics.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={{ stroke: "#e2e8f0" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={{ stroke: "#e2e8f0" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Men" stackId="a" fill="#0f172a" />
                <Bar dataKey="Women" stackId="a" fill="#059669" />
                <Bar dataKey="Boys" stackId="a" fill="#3b82f6" />
                <Bar
                  dataKey="Girls"
                  stackId="a"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}