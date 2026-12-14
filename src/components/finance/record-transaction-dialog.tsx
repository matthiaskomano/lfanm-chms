"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Landmark, Loader2, PlusCircle, Upload } from "lucide-react";
import { recordTransactionAction } from "@/app/(dashboard)/finance/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  CurrencyCode,
  FinancialCategory,
  SimpleMemberOption,
} from "@/types/finance";

interface RecordTransactionDialogProps {
  categories: FinancialCategory[];
  members?: SimpleMemberOption[];
  presetMode?: "general" | "donation" | "tithe";
  triggerLabel?: string;
}

export function RecordTransactionDialog({
  categories,
  members = [],
  presetMode = "general",
  triggerLabel = "Record Transaction",
}: RecordTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const defaultCat = useMemo(() => {
    if (presetMode === "donation") {
      return activeCategories.find((c) => c.name.toLowerCase() === "donations");
    }
    if (presetMode === "tithe") {
      return activeCategories.find((c) => c.name.toLowerCase() === "tithes");
    }
    return activeCategories.find((c) => c.type === "income");
  }, [activeCategories, presetMode]);

  const [type, setType] = useState<"income" | "expense">("income");
  const [categoryId, setCategoryId] = useState<string>(defaultCat?.id ?? "");
  const [currency, setCurrency] = useState<CurrencyCode>("LRD");
  const [memberId, setMemberId] = useState<string>("non_member");
  const [contributorName, setContributorName] = useState("");

  const filteredCategories = useMemo(
    () => activeCategories.filter((c) => c.type === type),
    [activeCategories, type]
  );

  const selectedCategory = useMemo(
    () => activeCategories.find((c) => c.id === categoryId) ?? null,
    [activeCategories, categoryId]
  );

  const selectedMember = useMemo(
    () =>
      memberId !== "non_member"
        ? (members.find((m) => m.id === memberId) ?? null)
        : null,
    [members, memberId]
  );

  const handleTypeChange = (nextType: "income" | "expense") => {
    setType(nextType);
    const firstMatch = activeCategories.find((c) => c.type === nextType);
    setCategoryId(firstMatch?.id ?? "");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!categoryId) {
      toast.error("Please select a financial category.");
      return;
    }

    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.set("type", presetMode === "general" ? type : "income");
    formData.set("category_id", categoryId);
    formData.set("currency", currency);
    if (memberId && memberId !== "non_member") {
      formData.set("member_id", memberId);
    } else {
      formData.delete("member_id");
    }
    if (contributorName) {
      formData.set("contributor_name", contributorName);
    }

    const res = await recordTransactionAction(formData);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    setContributorName("");
    setMemberId("non_member");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({ size: "sm" }),
          "h-10 rounded-xl bg-[#2E8B57] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#247246]"
        )}
      >
        <PlusCircle className="mr-2 h-4 w-4" />
        {triggerLabel}
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/90 p-0 shadow-2xl sm:max-w-lg [&>button]:text-white/80 [&>button]:hover:bg-white/10 [&>button]:hover:text-white">
        {/* Navy Gradient Header */}
        <div className="bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-6 py-5 text-white">
          <DialogHeader className="text-left">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2E8B57]/30 text-emerald-200 ring-1 ring-emerald-300/30">
                <Landmark className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white sm:text-lg">
                  {triggerLabel}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs text-sky-100/85">
                  Standalone ledger entry. Do not duplicate entries already
                  submitted in a Weekly Report.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="tx_date"
                className="text-xs font-semibold text-[#0D2B4E]"
              >
                Date *
              </Label>
              <Input
                id="tx_date"
                name="transaction_date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus-visible:border-[#2E8B57] focus-visible:bg-white"
              />
            </div>

            {presetMode === "general" ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0D2B4E]">
                  Transaction Type *
                </Label>
                <Select
                  value={type}
                  onValueChange={(val) => {
                    if (val === "income" || val === "expense") {
                      handleTypeChange(val);
                    }
                  }}
                >
                  <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-sm font-medium text-[#0D2B4E]">
                    <SelectValue>
                      {type === "income" ? "Income" : "Expenditure"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expenditure</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0D2B4E]">
                  Category
                </Label>
                <Input
                  readOnly
                  value={presetMode === "donation" ? "Donations" : "Tithes"}
                  className="h-10 rounded-xl border-slate-200 bg-slate-100/80 font-medium text-[#0D2B4E]"
                />
              </div>
            )}
          </div>

          {presetMode === "general" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#0D2B4E]">
                Financial Category *
              </Label>
              <Select
                value={categoryId}
                onValueChange={(val) => {
                  if (val) setCategoryId(val);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-sm font-medium text-[#0D2B4E]">
                  <SelectValue placeholder="Select category">
                    {selectedCategory ? selectedCategory.name : "Select category"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Currency & Amount */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#0D2B4E]">
                Currency *
              </Label>
              <Select
                value={currency}
                onValueChange={(val) => {
                  if (val === "LRD" || val === "USD") setCurrency(val);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-sm font-medium text-[#0D2B4E]">
                  <SelectValue>
                    {currency === "LRD"
                      ? "LRD (Liberian Dollar)"
                      : "USD (US Dollar)"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LRD">LRD (Liberian Dollar)</SelectItem>
                  <SelectItem value="USD">USD (US Dollar)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="tx_amount"
                className="text-xs font-semibold text-[#0D2B4E]"
              >
                Amount *
              </Label>
              <Input
                id="tx_amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 font-semibold text-[#0D2B4E] focus-visible:border-[#2E8B57] focus-visible:bg-white"
              />
            </div>
          </div>

          {/* Member Picker for Tithes */}
          {presetMode === "tithe" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#0D2B4E]">
                Select Church Member (Optional)
              </Label>
              <Select
                value={memberId}
                onValueChange={(val) => {
                  if (!val) return;
                  setMemberId(val);
                  if (val !== "non_member") {
                    const found = members.find((m) => m.id === val);
                    if (found) setContributorName(found.full_name);
                  }
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-sm font-medium text-[#0D2B4E]">
                  <SelectValue placeholder="Non-member / manual entry">
                    {selectedMember
                      ? `${selectedMember.full_name} (${selectedMember.member_code})`
                      : "Non-Member / Manual Entry"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="non_member">
                    Non-Member / Manual Entry
                  </SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.full_name} ({m.member_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="contributor_name"
                className="text-xs font-semibold text-[#0D2B4E]"
              >
                {presetMode === "donation"
                  ? "Donor Name *"
                  : presetMode === "tithe"
                    ? "Contributor Name *"
                    : "Payer / Vendor (Optional)"}
              </Label>
              <Input
                id="contributor_name"
                name="contributor_name"
                required={presetMode !== "general"}
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
                placeholder="Full name or vendor"
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus-visible:border-[#2E8B57] focus-visible:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="purpose"
                className="text-xs font-semibold text-[#0D2B4E]"
              >
                {presetMode === "donation"
                  ? "Donation Purpose *"
                  : "Purpose / Tag"}
              </Label>
              <Input
                id="purpose"
                name="purpose"
                required={presetMode === "donation"}
                placeholder={
                  presetMode === "donation"
                    ? "e.g., Building Project / Welfare"
                    : "Optional reference"
                }
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus-visible:border-[#2E8B57] focus-visible:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="description"
              className="text-xs font-semibold text-[#0D2B4E]"
            >
              Description *
            </Label>
            <Input
              id="description"
              name="description"
              required
              defaultValue={
                presetMode === "tithe"
                  ? "Direct tithe payment"
                  : presetMode === "donation"
                    ? "Special church donation"
                    : ""
              }
              placeholder="Clear description of the transaction"
              className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus-visible:border-[#2E8B57] focus-visible:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="receipt"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0D2B4E]"
            >
              <Upload className="h-3.5 w-3.5 text-[#2E8B57]" />
              Attach Receipt (JPG, PNG, PDF · Max 10 MB)
            </Label>
            <Input
              id="receipt"
              name="receipt"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="h-10 cursor-pointer rounded-xl border-slate-200 bg-slate-50/60 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#0D2B4E] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#123B6D]"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-10 rounded-xl border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-10 rounded-xl bg-[#2E8B57] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[#247246]"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Post to Ledger
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}