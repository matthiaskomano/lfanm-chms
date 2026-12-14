"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Calendar,
  Download,
  Filter,
  Loader2,
  Plus,
  Receipt,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type CurrencyCode = "USD" | "LRD";

interface ExpenseRow {
  id: string;
  church_id: string;
  title: string;
  category: string;
  amount: number;
  currency: CurrencyCode;
  expense_date: string;
  notes: string | null;
  created_at: string;
}

const CATEGORIES = [
  "Utilities",
  "Maintenance & Repairs",
  "Ministry & Outreach",
  "Welfare & Benevolence",
  "Equipment & Media",
  "Staff & Allowances",
  "Transportation",
  "Office & Supplies",
  "General",
];

function formatMoney(amount: number, currency: CurrencyCode) {
  if (currency === "LRD") {
    return `L$${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

function escapeCsvCell(value: string | number | null | undefined) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function ExpensesPage() {
  const supabase = createClient();

  const [churchId, setChurchId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  // Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Utilities");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");

  const loadExpenses = async (activeChurchId: string) => {
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("church_id", activeChurchId)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setExpenses((data ?? []) as ExpenseRow[]);
    }
  };

  const logExpenseAudit = async (
    action: "create" | "delete",
    recordId?: string
  ) => {
    if (!churchId || !userId) return;

    const { error } = await supabase.from("audit_logs").insert({
      church_id: churchId,
      user_id: userId,
      action,
      record_type: "expense",
      ...(recordId ? { record_id: recordId } : {}),
    });

    if (error) {
      console.error("Failed to write expense audit log:", error.message);
    }
  };

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setIsLoading(false);
        return;
      }

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("church_id")
        .eq("id", user.id)
        .single();

      if (profile?.church_id) {
        setChurchId(profile.church_id);
        await loadExpenses(profile.church_id);
      }
      setIsLoading(false);
    };

    init();
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!churchId) {
      setErrorMsg("Unable to determine your church profile.");
      return;
    }

    const numericAmount = Number(amount);
    if (!title.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMsg("Please enter a valid title and amount greater than 0.");
      return;
    }

    setIsSubmitting(true);
    const { data: inserted, error } = await supabase
      .from("expenses")
      .insert({
        church_id: churchId,
        title: title.trim(),
        category,
        amount: numericAmount,
        currency,
        expense_date: expenseDate,
        notes: notes.trim() || null,
        recorded_by: userId,
      })
      .select("id")
      .single();

    if (error) {
      setErrorMsg(error.message);
    } else {
      await logExpenseAudit("create", inserted?.id);
      setTitle("");
      setAmount("");
      setNotes("");
      await loadExpenses(churchId);
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!churchId) return;
    setDeletingId(id);
    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id)
      .eq("church_id", churchId);

    if (error) {
      setErrorMsg(error.message);
    } else {
      await logExpenseAudit("delete", id);
      setExpenses((prev) => prev.filter((item) => item.id !== id));
    }
    setDeletingId(null);
  };

  const filteredExpenses =
    selectedCategory === "All"
      ? expenses
      : expenses.filter((item) => item.category === selectedCategory);

  const handleExportCsv = () => {
    if (filteredExpenses.length === 0) return;

    const headers = ["Date", "Title", "Category", "Currency", "Amount", "Notes"];
    const rows = filteredExpenses.map((item) => [
      escapeCsvCell(item.expense_date),
      escapeCsvCell(item.title),
      escapeCsvCell(item.category),
      escapeCsvCell(item.currency),
      escapeCsvCell(Number(item.amount).toFixed(2)),
      escapeCsvCell(item.notes ?? ""),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug =
      selectedCategory === "All"
        ? "all"
        : selectedCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const todayStr = new Date().toISOString().split("T")[0];

    link.href = url;
    link.setAttribute("download", `church-expenses-${slug}-${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalUsd = filteredExpenses
    .filter((e) => e.currency === "USD")
    .reduce((sum, e) => sum + Number(e.amount ?? 0), 0);

  const totalLrd = filteredExpenses
    .filter((e) => e.currency === "LRD")
    .reduce((sum, e) => sum + Number(e.amount ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-6 py-6 text-white shadow-md">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-100">
              <Receipt className="h-3.5 w-3.5" />
              Reports &amp; Finance
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              Church Expenses
            </h1>
            <p className="mt-0.5 text-xs text-sky-100/85 sm:text-sm">
              Record church expenditures. All entries are automatically deducted
              from your dashboard&apos;s Total Income and Available Balance.
            </p>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {selectedCategory === "All"
                ? "Total Expenses (USD)"
                : `${selectedCategory} (USD)`}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatMoney(totalUsd, "USD")}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {selectedCategory === "All"
                ? "Total Expenses (LRD)"
                : `${selectedCategory} (LRD)`}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatMoney(totalLrd, "LRD")}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Recorded Entries
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#0D2B4E]">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#0D2B4E]">
            {filteredExpenses.length}
          </p>
        </div>
      </section>

      {/* Main Content: Add Form + Expenses Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Record New Expense Form */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-xs lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-bold text-[#0D2B4E]">
              Record New Expense
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Enter details of the church expenditure
            </CardDescription>
          </CardHeader>
          <CardContent>
            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Expense Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Generator Fuel"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Amount *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) =>
                      setCurrency(e.target.value as CurrencyCode)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="LRD">LRD (L$)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Receipt number or additional details..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E8B57] focus:ring-2 focus:ring-[#2E8B57]/20"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E8B57] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#247246] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Add Expense
                  </>
                )}
              </button>
            </form>
          </CardContent>
        </Card>

        {/* Expenses List */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-xs lg:col-span-8">
          <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Expense History
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                All recorded expenditures for your church
              </CardDescription>
            </div>

            {/* Category Filter & CSV Export */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                <select
                  aria-label="Filter by category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-[#0D2B4E] outline-none focus:border-[#2E8B57] focus:bg-white"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredExpenses.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : filteredExpenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-12 text-center">
                <Receipt className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  {selectedCategory === "All"
                    ? "No expenses recorded yet"
                    : `No expenses in "${selectedCategory}"`}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {selectedCategory === "All"
                    ? "Use the form on the left to log your first church expense."
                    : "Try selecting another category or add a new expense."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-4">Expense</th>
                      <th className="pb-3 pr-4">Category</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 pr-4 text-right">Amount</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#0D2B4E]">
                            {item.title}
                          </p>
                          {item.notes && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {item.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {format(parseISO(item.expense_date), "MMM d, yyyy")}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-right font-bold text-rose-600">
                          -{formatMoney(Number(item.amount), item.currency)}
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            title="Delete expense"
                          >
                            {deletingId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}