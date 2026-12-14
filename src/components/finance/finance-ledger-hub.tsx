"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  Landmark,
  Layers,
  Loader2,
  Paperclip,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  getReceiptSignedUrlAction,
  reverseTransactionAction,
  verifyTransactionAction,
} from "@/app/(dashboard)/finance/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import { formatLRD, formatUSD } from "@/lib/format";
import type { UserRole } from "@/types/auth";
import type {
  FinancialCategory,
  LedgerTransaction,
  OfferingCategoryTotal,
} from "@/types/finance";
import { RecordTransactionDialog } from "./record-transaction-dialog";
import { CategoryManagerDialog } from "./category-manager-dialog";

interface FinanceLedgerHubProps {
  role: UserRole;
  categories: FinancialCategory[];
  offeringBreakdown: OfferingCategoryTotal[];
  transactions: LedgerTransaction[];
}

const TYPE_FILTER_LABELS: Record<string, string> = {
  all: "All Types",
  income: "Income",
  expense: "Expense",
  reversal: "Reversal",
};

const CURRENCY_FILTER_LABELS: Record<string, string> = {
  all: "LRD & USD",
  LRD: "LRD Only",
  USD: "USD Only",
};

const CATEGORY_DOT_COLORS = [
  "bg-[#2E8B57]",
  "bg-[#1D548B]",
  "bg-amber-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-rose-500",
];

function formatTxDate(dateValue: string) {
  try {
    return format(parseISO(dateValue), "MMM d, yyyy");
  } catch {
    return dateValue;
  }
}

export function FinanceLedgerHub({
  role,
  categories,
  offeringBreakdown,
  transactions,
}: FinanceLedgerHubProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Reversal Modal State (Admin only)
  const [reverseTarget, setReverseTarget] = useState<LedgerTransaction | null>(
    null
  );
  const [reverseReason, setReverseReason] = useState("");

  const canRecord = role === "administrator" || role === "secretary";
  const isAdmin = role === "administrator";

  const offeringTotals = useMemo(() => {
    return offeringBreakdown.reduce(
      (acc, item) => ({
        lrd: acc.lrd + Number(item.total_lrd || 0),
        usd: acc.usd + Number(item.total_usd || 0),
      }),
      { lrd: 0, usd: 0 }
    );
  }, [offeringBreakdown]);

  const ledgerStats = useMemo(() => {
    let verified = 0;
    let unverified = 0;
    let reversed = 0;
    for (const tx of transactions) {
      if (tx.is_reversed || tx.type === "reversal") {
        reversed += 1;
      } else if (tx.verified_by_name) {
        verified += 1;
      } else {
        unverified += 1;
      }
    }
    return { verified, unverified, reversed };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (currencyFilter !== "all" && tx.currency !== currencyFilter)
        return false;
      if (!q) return true;
      return (
        tx.reference_code.toLowerCase().includes(q) ||
        tx.category_name.toLowerCase().includes(q) ||
        (tx.description ?? "").toLowerCase().includes(q) ||
        (tx.contributor_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [transactions, search, typeFilter, currencyFilter]);

  const hasActiveFilters =
    search.trim().length > 0 || typeFilter !== "all" || currencyFilter !== "all";

  const handleClearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setCurrencyFilter("all");
  };

  const handleOpenReceipt = async (path: string) => {
    const res = await getReceiptSignedUrlAction(path);
    if (res.error || !res.url) {
      toast.error(res.error ?? "Unable to open receipt.");
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  };

  const handleVerify = async (id: string) => {
    setBusyId(id);
    const res = await verifyTransactionAction(id);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleConfirmReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    setBusyId(reverseTarget.id);
    const res = await reverseTransactionAction(reverseTarget.id, reverseReason);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setReverseTarget(null);
    setReverseReason("");
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No ledger transactions to export.");
      return;
    }
    const headers = [
      "Transaction ID",
      "Date",
      "Type",
      "Category",
      "Currency",
      "Amount",
      "Contributor/Vendor",
      "Description",
      "Status",
      "Entered By",
      "Verified By",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((tx) =>
      [
        tx.reference_code,
        tx.transaction_date,
        tx.type,
        tx.category_name,
        tx.currency,
        tx.amount.toFixed(2),
        tx.contributor_name ?? "",
        tx.description ?? "",
        tx.is_reversed
          ? "Reversed"
          : tx.verified_by_name
            ? "Verified"
            : "Posted",
        tx.entered_by_name,
        tx.verified_by_name ?? "",
      ]
        .map(esc)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lfanm-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} transactions.`);
  };

  return (
    <div className="space-y-6">
      {/* Offerings Breakdown by Category */}
      <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white py-0 shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-emerald-300">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-white">
                Offerings Breakdown by Category
              </CardTitle>
              <CardDescription className="text-xs text-sky-100/85">
                Combined totals from Approved Weekly Reports and standalone
                offering entries (LRD &amp; USD separate)
              </CardDescription>
            </div>
          </div>

          {offeringBreakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-sky-100">
                <Coins className="h-3.5 w-3.5 text-amber-300" />
                {formatLRD(offeringTotals.lrd)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E8B57] px-3 py-1.5 text-xs font-bold text-white shadow-xs">
                <Landmark className="h-3.5 w-3.5 text-emerald-100" />
                {formatUSD(offeringTotals.usd)}
              </span>
            </div>
          )}
        </CardHeader>

        <CardContent className="overflow-x-auto p-0">
          {offeringBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-[#2E8B57]">
                <Coins className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0D2B4E]">
                No approved offerings recorded yet
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Approved weekly reports and offering ledger entries will break
                down automatically by category here.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-100 bg-slate-50/90 hover:bg-slate-50/90">
                  <TableHead className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Offering Category
                  </TableHead>
                  <TableHead className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                    Total LRD
                  </TableHead>
                  <TableHead className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                    Total USD
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offeringBreakdown.map((item, idx) => (
                  <TableRow
                    key={item.category_name}
                    className="border-slate-100 transition-colors hover:bg-slate-50/70"
                  >
                    <TableCell className="px-5 py-3.5 font-semibold text-[#0D2B4E]">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            CATEGORY_DOT_COLORS[idx % CATEGORY_DOT_COLORS.length]
                          }`}
                        />
                        <span>{item.category_name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <span className="inline-flex rounded-lg border border-sky-100 bg-sky-50/80 px-2.5 py-1 font-mono text-xs font-bold text-[#123B6D]">
                        {formatLRD(item.total_lrd)}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right">
                      <span className="inline-flex rounded-lg border border-emerald-200/70 bg-[#E9F7EF] px-2.5 py-1 font-mono text-xs font-bold text-[#186043]">
                        {formatUSD(item.total_usd)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2 border-slate-200 bg-slate-50/90 font-bold hover:bg-slate-50/90">
                  <TableCell className="px-5 py-3.5 text-xs uppercase tracking-wider text-[#0D2B4E]">
                    Combined Offerings Total
                  </TableCell>
                  <TableCell className="px-5 py-3.5 text-right font-mono text-sm font-bold text-[#0D2B4E]">
                    {formatLRD(offeringTotals.lrd)}
                  </TableCell>
                  <TableCell className="px-5 py-3.5 text-right font-mono text-sm font-bold text-[#186043]">
                    {formatUSD(offeringTotals.usd)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Filter & Actions Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search TX ID, category, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Select
              value={typeFilter}
              onValueChange={(val) => {
                if (val) setTypeFilter(val);
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-xs font-semibold text-[#0D2B4E] sm:w-36">
                <SelectValue placeholder="Type">
                  {TYPE_FILTER_LABELS[typeFilter] ?? "All Types"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="reversal">Reversal</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={currencyFilter}
              onValueChange={(val) => {
                if (val) setCurrencyFilter(val);
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-xs font-semibold text-[#0D2B4E] sm:w-34">
                <SelectValue placeholder="Currency">
                  {CURRENCY_FILTER_LABELS[currencyFilter] ?? "LRD & USD"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">LRD &amp; USD</SelectItem>
                <SelectItem value="LRD">LRD Only</SelectItem>
                <SelectItem value="USD">USD Only</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-10 rounded-xl px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="h-10 rounded-xl border-emerald-200 bg-emerald-50/60 px-3.5 text-xs font-semibold text-[#186043] hover:bg-emerald-100/70 hover:text-[#186043]"
            >
              <Download className="mr-1.5 h-4 w-4 text-[#2E8B57]" />
              Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-10 rounded-xl border-sky-200 bg-sky-50/60 px-3.5 text-xs font-semibold text-[#123B6D] hover:bg-sky-100/70 hover:text-[#0D2B4E]"
            >
              <Printer className="mr-1.5 h-4 w-4 text-[#1D548B]" />
              Print
            </Button>
            {isAdmin && <CategoryManagerDialog categories={categories} />}
            {canRecord && (
              <RecordTransactionDialog
                categories={categories}
                presetMode="general"
                triggerLabel="Record Transaction"
              />
            )}
          </div>
        </div>
      </div>

      {/* Central Financial Ledger Table */}
      <Card className="overflow-hidden rounded-2xl border-slate-200/80 bg-white py-0 shadow-[0_2px_10px_rgba(13,43,78,0.04)]">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D2B4E] text-white shadow-xs">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Central Financial Ledger
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Immutable audit-tracked direct entries &amp; reversals. Posted
                entries cannot be deleted.
              </CardDescription>
            </div>
          </div>

          {/* Live Ledger Status Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-[#186043]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2E8B57]" />
              {ledgerStats.verified} Verified
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              {ledgerStats.unverified} Pending
            </span>
            {ledgerStats.reversed > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 font-semibold text-purple-700">
                <RotateCcw className="h-3.5 w-3.5 text-purple-600" />
                {ledgerStats.reversed} Reversed
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-100 bg-slate-50/90 hover:bg-slate-50/90">
                <TableHead className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  TX ID &amp; Date
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Category &amp; Description
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Type
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                  Amount
                </TableHead>
                <TableHead className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Accountability
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <Landmark className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#0D2B4E]">
                        {hasActiveFilters
                          ? "No matching transactions found"
                          : "No standalone financial transactions recorded yet"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {hasActiveFilters
                          ? "Try adjusting your search term or currency/type filters."
                          : "Use Record Transaction above to post a direct church income or expense entry."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((tx) => {
                  const formattedAmt =
                    tx.currency === "USD"
                      ? formatUSD(tx.amount)
                      : formatLRD(tx.amount);

                  return (
                    <TableRow
                      key={tx.id}
                      className={`border-slate-100 transition-colors ${
                        tx.is_reversed
                          ? "bg-slate-50/75 opacity-65"
                          : "hover:bg-slate-50/70"
                      }`}
                    >
                      <TableCell className="px-5 py-3.5 align-top">
                        <span className="inline-flex rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-[#0D2B4E]">
                          {tx.reference_code}
                        </span>
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {formatTxDate(tx.transaction_date)}
                        </p>
                      </TableCell>

                      <TableCell className="px-5 py-3.5 align-top">
                        <p className="text-sm font-semibold text-[#0D2B4E]">
                          {tx.category_name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {tx.description || "—"}
                        </p>
                        {tx.contributor_name && (
                          <span className="mt-1 inline-flex rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-[#123B6D]">
                            Party: {tx.contributor_name}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-5 py-3.5 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={
                              tx.type === "income"
                                ? "inline-flex items-center gap-1 border-emerald-200 bg-emerald-50 font-semibold capitalize text-[#186043]"
                                : tx.type === "expense"
                                  ? "inline-flex items-center gap-1 border-rose-200 bg-rose-50 font-semibold capitalize text-rose-700"
                                  : "inline-flex items-center gap-1 border-purple-200 bg-purple-50 font-semibold capitalize text-purple-700"
                            }
                          >
                            {tx.type === "income" && (
                              <ArrowDownLeft className="h-3 w-3 text-[#2E8B57]" />
                            )}
                            {tx.type === "expense" && (
                              <ArrowUpRight className="h-3 w-3 text-rose-600" />
                            )}
                            {tx.type === "reversal" && (
                              <RotateCcw className="h-3 w-3 text-purple-600" />
                            )}
                            {tx.type}
                          </Badge>

                          {tx.is_reversed && (
                            <Badge
                              variant="outline"
                              className="border-slate-300 bg-slate-100 text-[10px] font-semibold text-slate-600"
                            >
                              Reversed
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="px-5 py-3.5 text-right align-top">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 font-mono text-sm font-bold ${
                            tx.is_reversed
                              ? "bg-slate-100 text-slate-400 line-through"
                              : tx.type === "expense"
                                ? "bg-rose-50 text-rose-700"
                                : tx.type === "reversal"
                                  ? "bg-purple-50 text-purple-700"
                                  : "bg-[#E9F7EF] text-[#186043]"
                          }`}
                        >
                          {tx.type === "expense" && !tx.is_reversed ? "-" : ""}
                          {formattedAmt}
                        </span>
                      </TableCell>

                      <TableCell className="px-5 py-3.5 align-top text-xs">
                        <p className="font-semibold text-[#0D2B4E]">
                          {tx.entered_by_name}
                        </p>
                        {tx.verified_by_name ? (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#186043]">
                            <CheckCircle2 className="h-3 w-3 text-[#2E8B57]" />
                            {tx.verified_by_name}
                          </span>
                        ) : (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            <Clock className="h-3 w-3 text-amber-600" />
                            Unverified
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-5 py-3.5 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {tx.receipt_url && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg border-sky-200 bg-sky-50/70 px-2.5 text-xs font-semibold text-[#123B6D] hover:bg-sky-100"
                              onClick={() => handleOpenReceipt(tx.receipt_url!)}
                            >
                              <Paperclip className="mr-1 h-3.5 w-3.5" />
                              Receipt
                            </Button>
                          )}

                          {isAdmin &&
                            !tx.is_reversed &&
                            tx.type !== "reversal" &&
                            !tx.verified_by_name && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === tx.id}
                                onClick={() => handleVerify(tx.id)}
                                className="h-8 rounded-lg border-emerald-200 bg-emerald-50/80 px-2.5 text-xs font-semibold text-[#186043] hover:bg-[#2E8B57] hover:text-white"
                              >
                                {busyId === tx.id ? (
                                  <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                )}
                                Verify
                              </Button>
                            )}

                          {isAdmin &&
                            !tx.is_reversed &&
                            tx.type !== "reversal" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === tx.id}
                                onClick={() => setReverseTarget(tx)}
                                className="h-8 rounded-lg border-rose-200 bg-rose-50/80 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white"
                              >
                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                Reverse
                              </Button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>

        {transactions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs font-medium text-slate-500">
            <span>
              Showing{" "}
              <span className="font-bold text-[#0D2B4E]">
                {filtered.length.toLocaleString()}
              </span>{" "}
              of{" "}
              <span className="font-bold text-[#0D2B4E]">
                {transactions.length.toLocaleString()}
              </span>{" "}
              ledger entries
            </span>
            <span className="text-[11px] text-slate-400">
              All reversals preserve full audit history
            </span>
          </div>
        )}
      </Card>

      {/* Controlled Reversal Dialog (Admin only) */}
      <Dialog
        open={Boolean(reverseTarget)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setReverseTarget(null);
            setReverseReason("");
          }
        }}
      >
        <DialogContent className="overflow-hidden rounded-2xl border-slate-200 p-0 sm:max-w-md">
          {/* Colored Warning Header */}
          <div className="bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-rose-800 px-6 py-5 text-white">
            <DialogHeader className="space-y-1.5 text-left">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-100">
                <AlertTriangle className="h-3.5 w-3.5" />
                Immutable Audit Reversal
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                Reverse {reverseTarget?.reference_code}
              </DialogTitle>
              <DialogDescription className="text-xs text-sky-100/85">
                Marks the original transaction as Reversed and appends a
                compensating ledger entry. No record is permanently deleted.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleConfirmReverse} className="space-y-4 p-6">
            {reverseTarget && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0D2B4E]">
                    {reverseTarget.category_name}
                  </span>
                  <span className="font-mono font-bold text-rose-700">
                    {reverseTarget.currency === "USD"
                      ? formatUSD(reverseTarget.amount)
                      : formatLRD(reverseTarget.amount)}
                  </span>
                </div>
                <p className="mt-1 text-slate-500">
                  {formatTxDate(reverseTarget.transaction_date)} ·{" "}
                  {reverseTarget.description || "No description"}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label
                htmlFor="rev_reason"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Reason for Reversal *
              </Label>
              <Textarea
                id="rev_reason"
                required
                minLength={5}
                rows={3}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g., Duplicate entry or incorrect currency selected..."
                className="rounded-xl border-slate-200 bg-slate-50/60 text-sm text-[#0D2B4E] focus:border-rose-500 focus:bg-white"
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReverseTarget(null)}
                className="rounded-xl border-slate-200 font-semibold text-slate-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={Boolean(busyId)}
                className="rounded-xl bg-rose-600 font-semibold text-white shadow-xs hover:bg-rose-700"
              >
                {busyId ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Confirm Reversal
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}