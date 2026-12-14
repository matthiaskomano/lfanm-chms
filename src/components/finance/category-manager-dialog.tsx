"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FolderCog, Loader2 } from "lucide-react";
import {
  createFinancialCategoryAction,
  toggleFinancialCategoryAction,
} from "@/app/(dashboard)/finance/actions";
import { Badge } from "@/components/ui/badge";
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
import {
  DEPARTMENT_CATEGORIES,
  type FinancialCategory,
} from "@/types/finance";

export function CategoryManagerDialog({
  categories,
}: {
  categories: FinancialCategory[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense">("income");
  const [isOffering, setIsOffering] = useState(true);
  const [departmentTag, setDepartmentTag] = useState("General");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await createFinancialCategoryAction({
      name,
      type,
      is_offering: type === "income" ? isOffering : false,
      department_tag: departmentTag,
    });
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    setName("");
  };

  const handleToggle = async (id: string, nextActive: boolean) => {
    const res = await toggleFinancialCategoryAction(id, nextActive);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "bg-white border-slate-200"
        )}
      >
        <FolderCog className="mr-2 h-4 w-4" />
        Manage Categories
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Financial Categories</DialogTitle>
          <DialogDescription>
            Configure church income, offering, and expenditure categories.
            Departments appear as reporting tags only.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          <p className="text-xs font-semibold text-slate-700">
            Add New Category
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Category Name *</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Youth Revival Offering"
                className="bg-white"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select
                value={type}
                onValueChange={(val) => {
                  if (val === "income" || val === "expense") setType(val);
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Department Category Tag</Label>
              <Select
                value={departmentTag}
                onValueChange={(val) => {
                  if (val) setDepartmentTag(val);
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_CATEGORIES.map((dep) => (
                    <SelectItem key={dep} value={dep}>
                      {dep}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === "income" && (
              <label className="flex items-center gap-2 text-xs text-slate-700 pb-2">
                <input
                  type="checkbox"
                  checked={isOffering}
                  onChange={(e) => setIsOffering(e.target.checked)}
                />
                Include in Weekly Report Offerings
              </label>
            )}
          </div>

          <Button
            type="submit"
            size="sm"
            disabled={loading}
            className="bg-slate-900 text-white hover:bg-slate-800"
          >
            {loading && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Add Category
          </Button>
        </form>

        <div className="divide-y divide-slate-100 border rounded-lg">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between px-3 py-2 text-sm"
            >
              <div>
                <p className="font-medium text-slate-900">{cat.name}</p>
                <p className="text-xs text-slate-500 capitalize">
                  {cat.type}
                  {cat.is_offering ? " · Offering" : ""} ·{" "}
                  {cat.department_tag || "General"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    cat.is_active
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-500"
                  }
                >
                  {cat.is_active ? "Active" : "Disabled"}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => handleToggle(cat.id, !cat.is_active)}
                >
                  {cat.is_active ? "Disable" : "Enable"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}