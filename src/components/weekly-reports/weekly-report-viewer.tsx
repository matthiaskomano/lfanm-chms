import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatLRD, formatUSD, REPORT_STATUS_STYLES } from "@/lib/format";
import type { WeeklyReportFull } from "@/types/weekly-report";

export function WeeklyReportViewer({ report }: { report: WeeklyReportFull }) {
  const badge =
    REPORT_STATUS_STYLES[report.status] ?? REPORT_STATUS_STYLES.draft;
  const fs = report.financial_summary;

  return (
    <div className="space-y-6">
      {/* Official Church Header */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {report.church_name}
              </h2>
              {report.church_branch && (
                <p className="text-sm font-medium text-emerald-800">
                  {report.church_branch}
                </p>
              )}
              {report.church_address && (
                <p className="text-xs text-slate-500">
                  {report.church_address}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono">
                {report.report_ref}
              </Badge>
              <Badge variant="outline" className={badge.className}>
                {badge.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                v{report.version}
              </Badge>
            </div>
          </div>

          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Reporting Period</p>
              <p className="font-medium text-slate-900">
                {report.reporting_period}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Service Date</p>
              <p className="font-medium text-slate-900">
                {format(parseISO(report.service_date), "EEEE, MMMM d, yyyy")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Prepared By</p>
              <p className="font-medium text-slate-900">
                {report.prepared_by_name || report.prepared_by_profile_name}
              </p>
            </div>
          </div>

          {report.status === "rejected" && report.rejection_reason && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <p className="font-semibold">Rejection Reason:</p>
              <p>{report.rejection_reason}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section B: Attendance & Section C: Message */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">Section B: Attendance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Men", val: report.men },
                { label: "Women", val: report.women },
                { label: "Boys", val: report.boys },
                { label: "Girls", val: report.girls },
                { label: "First-Timers", val: report.first_time_worshippers },
                { label: "Married Couples*", val: report.married_couples },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-md border border-slate-100 bg-slate-50 p-2.5"
                >
                  <p className="text-[11px] text-slate-500">{item.label}</p>
                  <p className="text-lg font-bold text-slate-900">{item.val}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm">
              <span className="font-medium text-emerald-900">
                Total Attendance
              </span>
              <span className="text-lg font-bold text-emerald-800">
                {report.total_attendance}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">Section C: Message</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Sunday School Teacher</p>
              <p className="font-medium text-slate-900">
                {report.sunday_school_teacher || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Preacher Name</p>
              <p className="font-medium text-slate-900">
                {report.preacher_name || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Theme</p>
              <p className="font-medium text-slate-900">
                {report.sermon_theme || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Scripture Text</p>
              <p className="font-medium text-slate-900">
                {report.scripture_text || "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section D: Offerings */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Section D: Financial Report (Offerings)
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-y border-slate-200">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-slate-600">
                  Category
                </th>
                <th className="px-3 py-2 text-right font-medium text-slate-600">
                  LRD
                </th>
                <th className="px-3 py-2 text-right font-medium text-slate-600">
                  USD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.offerings.map((o, i) => (
                <tr key={o.id ?? i}>
                  <td className="px-3 py-2 text-slate-800">
                    {o.category_name}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatLRD(o.amount_lrd)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatUSD(o.amount_usd)}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold">
                <td className="px-3 py-2 text-slate-900">Total Offerings</td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatLRD(fs.offerings_lrd)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatUSD(fs.offerings_usd)}
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Section E: Tithe Payment */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Section E: Tithe Payment ({report.tithes.length} entries)
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {report.tithes.length === 0 ? (
            <p className="text-sm text-slate-500">No tithes recorded.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-y border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-slate-600 w-12">
                    #
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-slate-600">
                    Contributor
                  </th>
                  <th className="px-3 py-2 text-right font-medium text-slate-600">
                    LRD
                  </th>
                  <th className="px-3 py-2 text-right font-medium text-slate-600">
                    USD
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.tithes.map((t, i) => (
                  <tr key={t.id ?? i}>
                    <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2 text-slate-800">
                      {t.contributor_name}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {formatLRD(t.amount_lrd)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {formatUSD(t.amount_usd)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={2} className="px-3 py-2 text-slate-900">
                    Total Tithes
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatLRD(fs.tithes_lrd)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatUSD(fs.tithes_usd)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Section F: Deduction List */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Section F: Deduction List</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
              <p className="text-xs text-slate-500">Children Dedicated</p>
              <p className="text-xl font-bold text-slate-900">
                {report.children_dedicated_count}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
              <p className="text-xs text-slate-500">Persons Rededicated</p>
              <p className="text-xl font-bold text-slate-900">
                {report.persons_rededicated_count}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
              <p className="text-xs text-slate-500">Persons Saved</p>
              <p className="text-xl font-bold text-slate-900">
                {report.persons_saved_count}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 p-3 border border-slate-100">
              <p className="text-xs text-slate-500">Persons Baptized</p>
              <p className="text-xl font-bold text-slate-900">
                {report.persons_baptized_count}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-1">
                Names of Children Dedicated
              </p>
              {report.dedicated_names.length === 0 ? (
                <p className="text-slate-500">None listed</p>
              ) : (
                <ol className="list-decimal list-inside space-y-0.5 text-slate-800">
                  {report.dedicated_names.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ol>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-1">
                Names of Persons Baptized
              </p>
              {report.baptized_names.length === 0 ? (
                <p className="text-slate-500">None listed</p>
              ) : (
                <ol className="list-decimal list-inside space-y-0.5 text-slate-800">
                  {report.baptized_names.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section G: Donations & Section H: Expenditure */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Section G: Donations ({report.donations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {report.donations.length === 0 ? (
              <p className="text-sm text-slate-500">No donations recorded.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium text-slate-600">
                      Donor &amp; Purpose
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-slate-600">
                      LRD
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-slate-600">
                      USD
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.donations.map((d, i) => (
                    <tr key={d.id ?? i}>
                      <td className="px-2 py-2">
                        <p className="font-medium text-slate-800">
                          {d.donor_name}
                        </p>
                        {d.purpose && (
                          <p className="text-xs text-slate-500">{d.purpose}</p>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right font-mono">
                        {formatLRD(d.amount_lrd)}
                      </td>
                      <td className="px-2 py-2 text-right font-mono">
                        {formatUSD(d.amount_usd)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold">
                    <td className="px-2 py-2">Total Donations</td>
                    <td className="px-2 py-2 text-right font-mono">
                      {formatLRD(fs.donations_lrd)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {formatUSD(fs.donations_usd)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Section H: Expenditure ({report.expenditures.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {report.expenditures.length === 0 ? (
              <p className="text-sm text-slate-500">No expenditure recorded.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-y border-slate-200">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium text-slate-600">
                      Item
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-slate-600">
                      Qty
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-slate-600">
                      LRD
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-slate-600">
                      USD
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.expenditures.map((ex, i) => (
                    <tr key={ex.id ?? i}>
                      <td className="px-2 py-2 text-slate-800">
                        {ex.item_description}
                      </td>
                      <td className="px-2 py-2 text-right text-slate-600">
                        {ex.quantity}
                      </td>
                      <td className="px-2 py-2 text-right font-mono">
                        {formatLRD(ex.total_lrd)}
                      </td>
                      <td className="px-2 py-2 text-right font-mono">
                        {formatUSD(ex.total_usd)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold text-red-700">
                    <td colSpan={2} className="px-2 py-2">
                      Total Expenditure
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {formatLRD(fs.total_expenditure_lrd)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {formatUSD(fs.total_expenditure_usd)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section I: Authoritative Financial Summary */}
      <Card className="border-emerald-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">
            Section I: Financial Summary (PostgreSQL Verified)
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-y border-slate-200">
              <tr>
                <th className="px-4 py-2 text-left font-semibold text-slate-700">
                  Line Item
                </th>
                <th className="px-4 py-2 text-right font-semibold text-slate-700">
                  LRD
                </th>
                <th className="px-4 py-2 text-right font-semibold text-slate-700">
                  USD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="font-semibold bg-slate-50">
                <td className="px-4 py-2">Grand Total (Offerings + Tithes)</td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatLRD(fs.grand_total_lrd)}
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatUSD(fs.grand_total_usd)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2">Donations</td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatLRD(fs.donations_lrd)}
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatUSD(fs.donations_usd)}
                </td>
              </tr>
              <tr className="font-semibold">
                <td className="px-4 py-2">
                  Total Income (Offerings + Tithes + Donations)
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatLRD(fs.total_income_lrd)}
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatUSD(fs.total_income_usd)}
                </td>
              </tr>
              <tr className="text-red-700">
                <td className="px-4 py-2">Total Expenditure</td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatLRD(fs.total_expenditure_lrd)}
                </td>
                <td className="px-4 py-2 text-right font-mono">
                  {formatUSD(fs.total_expenditure_usd)}
                </td>
              </tr>
              <tr className="bg-emerald-50 font-bold text-emerald-900">
                <td className="px-4 py-3">Balance</td>
                <td className="px-4 py-3 text-right font-mono">
                  {formatLRD(fs.balance_lrd)}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {formatUSD(fs.balance_usd)}
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Sections J, K & L: Signatures, Comments & Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Sections J &amp; K: Verification &amp; Signatures
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-slate-500">Received / Deposited By</p>
              <p className="font-medium text-slate-900">
                {report.received_deposited_by || "—"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Signature:{" "}
                <span className="italic text-slate-700">
                  {report.received_signature || "—"}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Report Prepared By</p>
              <p className="font-medium text-slate-900">
                {report.prepared_by_name || report.prepared_by_profile_name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Signature:{" "}
                <span className="italic text-slate-700">
                  {report.prepared_signature || "—"}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Section L: Comments &amp; Weekly Activities
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500">Comments</p>
              <p className="whitespace-pre-wrap text-slate-800">
                {report.comments || "No comments recorded."}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Activities During the Week
              </p>
              <p className="whitespace-pre-wrap text-slate-800">
                {report.activities_during_week || "No weekly activities listed."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}