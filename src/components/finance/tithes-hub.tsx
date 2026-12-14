"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Download, Lock, Paperclip, Search } from "lucide-react";
import { getReceiptSignedUrlAction } from "@/app/(dashboard)/finance/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatLRD, formatUSD } from "@/lib/format";
import type {
  FinancialCategory,
  SimpleMemberOption,
  UnifiedTitheRow,
} from "@/types/finance";
import { RecordTransactionDialog } from "./record-transaction-dialog";

export function TithesHub({
  rows,
  categories,
  members,
  canRecord,
}: {
  rows: UnifiedTitheRow[];
  categories: FinancialCategory[];
  members: SimpleMemberOption[];
  canRecord: boolean;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.contributor_name.toLowerCase().includes(q) ||
        r.reference.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleOpenReceipt = async (path: string) => {
    const res = await getReceiptSignedUrlAction(path);
    if (res.error || !res.url) {
      toast.error(res.error ?? "Unable to open receipt.");
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Contributor", "LRD", "USD", "Source", "Reference"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csvRows = filtered
      .filter((r) => !r.is_reversed)
      .map((r) =>
        [
          r.date,
          r.contributor_name,
          r.amount_lrd.toFixed(2),
          r.amount_usd.toFixed(2),
          r.source === "weekly_report" ? "Weekly Report" : "Direct Ledger",
          r.reference,
        ]
          .map(esc)
          .join(",")
      );
    const csv = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lfanm-tithes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Tithe records exported to CSV.");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Confidential Tithe Ledger — restricted to authorized Administrator,
        Pastor, and Secretary accounts.
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search contributor name or reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="mr-1.5 h-4 w-4" />
            Export CSV
          </Button>
          {canRecord && (
            <RecordTransactionDialog
              categories={categories}
              members={members}
              presetMode="tithe"
              triggerLabel="Record Direct Tithe"
            />
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Date</TableHead>
              <TableHead>Contributor</TableHead>
              <TableHead>Source / Reference</TableHead>
              <TableHead className="text-right">LRD</TableHead>
              <TableHead className="text-right">USD</TableHead>
              <TableHead className="text-right">Receipt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No tithe records found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => (
                <TableRow
                  key={r.id}
                  className={r.is_reversed ? "opacity-55 line-through" : ""}
                >
                  <TableCell className="text-sm text-slate-600">
                    {r.date ? format(parseISO(r.date), "MMM d, yyyy") : "—"}
                  </TableCell>
                  <TableCell>
                    {r.member_id ? (
                      <Link
                        href={`/membership/${r.member_id}`}
                        className="font-medium text-slate-900 hover:text-emerald-700 hover:underline"
                      >
                        {r.contributor_name}
                      </Link>
                    ) : (
                      <span className="font-medium text-slate-900">
                        {r.contributor_name}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {r.source === "weekly_report" && r.report_id ? (
                      <Link
                        href={`/weekly-reports/${r.report_id}`}
                        className="font-mono text-xs text-emerald-700 hover:underline"
                      >
                        {r.reference}
                      </Link>
                    ) : (
                      <Badge variant="outline" className="font-mono text-xs">
                        {r.reference}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatLRD(r.amount_lrd)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatUSD(r.amount_usd)}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.receipt_url ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => handleOpenReceipt(r.receipt_url!)}
                      >
                        <Paperclip className="mr-1 h-3 w-3" />
                        View
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}