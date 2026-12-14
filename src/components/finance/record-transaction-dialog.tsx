"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, PlusCircle } from "lucide-react";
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
          "bg-slate-900 text-white hover:bg-slate-800"
        )}
      >
        <PlusCircle className="mr-2 h-4 w-4" />
        {triggerLabel}
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{triggerLabel}</DialogTitle>
          <DialogDescription>
            Record a standalone church financial entry outside a weekly report.
            Entries already entered in a Weekly Report should not be entered
            again here to prevent double-counting.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx_date">Date *</Label>
              <Input
                id="tx_date"
                name="transaction_date"
                type="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </div>

            {presetMode === "general" ? (
              <div className="space-y-1.5">
                <Label>Transaction Type *</Label>
                <Select
                  value={type}
                  onValueChange={(val) => {
                    if (val === "income" || val === "expense") {
                      handleTypeChange(val);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expenditure</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input
                  readOnly
                  value={presetMode === "donation" ? "Donations" : "Tithes"}
                  className="bg-slate-50"
                />
              </div>
            )}
          </div>

          {presetMode === "general" && (
            <div className="space-y-1.5">
              <Label>Financial Category *</Label>
              <Select
                value={categoryId}
                onValueChange={(val) => {
                  if (val) setCategoryId(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Currency *</Label>
              <Select
                value={currency}
                onValueChange={(val) => {
                  if (val === "LRD" || val === "USD") setCurrency(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LRD">LRD (Liberian Dollar)</SelectItem>
                  <SelectItem value="USD">USD (US Dollar)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx_amount">Amount *</Label>
              <Input
                id="tx_amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Member Picker for Tithes */}
          {presetMode === "tithe" && (
            <div className="space-y-1.5">
              <Label>Select Church Member (Optional)</Label>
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
                <SelectTrigger>
                  <SelectValue placeholder="Non-member / manual entry" />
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contributor_name">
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
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="purpose">
                {presetMode === "donation" ? "Donation Purpose *" : "Purpose / Tag"}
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
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description *</Label>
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
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="receipt">Attach Receipt (JPG, PNG, PDF · Max 10 MB)</Label>
            <Input
              id="receipt"
              name="receipt"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-900 text-white hover:bg-slate-800"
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