export function formatLRD(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return `LRD ${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)}`;
}

export function formatUSD(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export const REPORT_STATUS_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  submitted: {
    label: "Submitted",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  under_review: {
    label: "Under Review",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  archived: {
    label: "Archived",
    className: "bg-slate-100 text-slate-500 border-slate-200",
  },
};